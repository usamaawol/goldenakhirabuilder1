import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export interface LeaderboardEntry {
  userId: string;
  name: string;
  photoURL: string | null;
  totalPoints: number;
  streak: number;
}

export async function getLeaderboard(limitCount: number = 50): Promise<LeaderboardEntry[]> {
  try {
    const usersRef = collection(db, "users");
    const q = query(usersRef, orderBy("totalPoints", "desc"), limit(limitCount));
    const snapshot = await getDocs(q);
    
    const leaderboard: LeaderboardEntry[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      leaderboard.push({
        userId: doc.id,
        name: data.name || "User",
        photoURL: data.photoURL || null,
        totalPoints: data.totalPoints || 0,
        streak: data.streak || 0,
      });
    });
    
    return leaderboard;
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return [];
  }
}
