import { doc, getDoc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export interface AzkarCompletion {
  userId: string;
  categoryId: string;
  completedAt: string; // ISO date string
  reward: number;
}

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

export async function markAzkarCompleted(userId: string, categoryId: string, reward: number): Promise<void> {
  const today = getTodayKey();
  const completionRef = doc(db, "azkarProgress", userId);
  
  try {
    const snap = await getDoc(completionRef);
    const data = snap.exists() ? snap.data() : {};
    
    // For salah azkar, track count instead of just date
    if (categoryId === "salah") {
      const salahKey = `${categoryId}_${today}`;
      const currentCount = data[salahKey] || 0;
      
      await setDoc(completionRef, {
        ...data,
        [salahKey]: currentCount + 1,
        lastUpdated: serverTimestamp(),
      }, { merge: true });
    } else {
      // For other azkar, just mark as completed for today
      await setDoc(completionRef, {
        ...data,
        [categoryId]: today,
        lastUpdated: serverTimestamp(),
      }, { merge: true });
    }
    
    // Update user points and streak
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      const userData = userSnap.data();
      const lastActiveDate = userData.lastActiveDate || "";
      const currentStreak = userData.streak || 0;
      
      // Calculate new streak
      let newStreak = currentStreak;
      if (lastActiveDate !== today) {
        // Check if it's consecutive day
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = yesterday.toISOString().split("T")[0];
        
        if (lastActiveDate === yesterdayKey) {
          // Consecutive day - increment streak
          newStreak = currentStreak + 1;
        } else if (lastActiveDate === today) {
          // Same day - keep streak
          newStreak = currentStreak;
        } else {
          // Streak broken - reset to 1
          newStreak = 1;
        }
      }
      
      await updateDoc(userRef, {
        totalPoints: increment(reward),
        streak: newStreak,
        lastActiveDate: today,
      });
    }
  } catch (error) {
    console.error("Error marking azkar completed:", error);
    throw error;
  }
}

export async function isAzkarCompletedToday(userId: string, categoryId: string): Promise<boolean> {
  const today = getTodayKey();
  const completionRef = doc(db, "azkarProgress", userId);
  
  try {
    const snap = await getDoc(completionRef);
    if (!snap.exists()) return false;
    
    const data = snap.data();
    
    // For salah, check if completed 5 times today
    if (categoryId === "salah") {
      const salahKey = `${categoryId}_${today}`;
      const count = data[salahKey] || 0;
      return count >= 5;
    }
    
    return data[categoryId] === today;
  } catch (error) {
    console.error("Error checking azkar completion:", error);
    return false;
  }
}

export async function getSalahCompletionCount(userId: string): Promise<number> {
  const today = getTodayKey();
  const completionRef = doc(db, "azkarProgress", userId);
  
  try {
    const snap = await getDoc(completionRef);
    if (!snap.exists()) return 0;
    
    const data = snap.data();
    const salahKey = `salah_${today}`;
    return data[salahKey] || 0;
  } catch (error) {
    console.error("Error getting salah count:", error);
    return 0;
  }
}
