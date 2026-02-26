import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { requestNotificationPermission, scheduleDailyReminders } from "@/lib/notificationService";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  userData: UserData | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

export interface UserData {
  name: string;
  email: string;
  streak: number;
  totalPoints: number;
  role: "user" | "admin";
  referralCode: string;
  referredBy: string | null;
  lastActiveDate: string;
  photoURL: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userData: null,
  loginWithGoogle: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

function generateReferralCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const userRef = doc(db, "users", firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUserData(snap.data() as UserData);
        } else {
          const newUser: UserData = {
            name: firebaseUser.displayName || "User",
            email: firebaseUser.email || "",
            streak: 0,
            totalPoints: 0,
            role: "user",
            referralCode: generateReferralCode(),
            referredBy: null,
            lastActiveDate: new Date().toISOString().split("T")[0],
            photoURL: firebaseUser.photoURL,
          };
          await setDoc(userRef, { ...newUser, createdAt: serverTimestamp() });
          setUserData(newUser);
        }
        
        // Request notification permission and schedule reminders
        const hasPermission = await requestNotificationPermission();
        if (hasPermission) {
          scheduleDailyReminders();
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
    setUserData(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, userData, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
