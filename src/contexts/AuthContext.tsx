import { useEffect, useState, type ReactNode } from "react";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  type User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from "firebase/auth";
import { auth, googleProvider, db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { AuthContext, type UserData } from "@/contexts/authContext";

const PENDING_REF_KEY = "golden-akhira-pending-ref";

function generateReferralCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function consumePendingReferral(ownCode: string): string | null {
  try {
    const raw = localStorage.getItem(PENDING_REF_KEY);
    localStorage.removeItem(PENDING_REF_KEY);
    const cleaned = raw?.trim().toUpperCase();
    if (!cleaned || cleaned === ownCode) return null;
    return cleaned;
  } catch {
    return null;
  }
}

const USER_CACHE_PREFIX = "golden-akhira-user:";

function readCachedUser(uid: string): UserData | null {
  try {
    const raw = localStorage.getItem(`${USER_CACHE_PREFIX}${uid}`);
    return raw ? (JSON.parse(raw) as UserData) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(uid: string, data: UserData): void {
  try {
    localStorage.setItem(`${USER_CACHE_PREFIX}${uid}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const cached = readCachedUser(firebaseUser.uid);
        if (cached) setUserData(cached);
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data() as UserData;
            setUserData(data);
            writeCachedUser(firebaseUser.uid, data);
          } else {
            const ownCode = generateReferralCode();
            const newUser: UserData = {
              name: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              streak: 0,
              totalPoints: 0,
              role: "user",
              referralCode: ownCode,
              referredBy: consumePendingReferral(ownCode),
              lastActiveDate: new Date().toISOString().split("T")[0],
              photoURL: firebaseUser.photoURL,
            };
            await setDoc(userRef, { ...newUser, createdAt: serverTimestamp() });
            setUserData(newUser);
            writeCachedUser(firebaseUser.uid, newUser);
          }
        } catch (err) {
          console.warn("Auth profile fetch failed (using offline cache if available):", err);
          if (!cached) {
            const fallbackCode = generateReferralCode();
            setUserData({
              name: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              streak: 0,
              totalPoints: 0,
              role: "user",
              referralCode: fallbackCode,
              referredBy: null,
              lastActiveDate: new Date().toISOString().split("T")[0],
              photoURL: firebaseUser.photoURL,
            });
          }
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

  const signInWithEmail = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await updateProfile(res.user, { displayName: name });
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUserData(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      userData, 
      loginWithGoogle, 
      signInWithEmail,
      signUpWithEmail,
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
}
