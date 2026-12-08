import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { 
  onAuthStateChanged, 
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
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
const GOOGLE_REDIRECT_PENDING_KEY = "golden-akhira-google-redirect-pending";
const TWA_SESSION_KEY = "golden-akhira-twa-session";

export function shouldUseGoogleRedirect(): boolean {
  if (typeof window === "undefined") return false;
  const referrer = typeof document !== "undefined" ? document.referrer : "";
  if (referrer.startsWith("android-app://")) {
    try {
      sessionStorage.setItem(TWA_SESSION_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
    return true;
  }
  try {
    if (sessionStorage.getItem(TWA_SESSION_KEY) === "1") return true;
  } catch {
    // Ignore storage restrictions
  }
  const isStandalone =
    Boolean(window.matchMedia?.("(display-mode: standalone)")?.matches) ||
    Boolean(window.matchMedia?.("(display-mode: fullscreen)")?.matches) ||
    Boolean((navigator as { standalone?: boolean }).standalone);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  return isStandalone && isMobile;
}

export function mapGoogleAuthError(error: unknown): { message: string; cancelled: boolean } {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  if (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request" ||
    code === "auth/user-cancelled"
  ) {
    return { message: "Google sign-in was cancelled.", cancelled: true };
  }
  if (code === "auth/network-request-failed") {
    return { message: "Network error during sign-in. Please check your connection and try again.", cancelled: false };
  }
  if (code === "auth/unauthorized-domain") {
    return { message: "This app domain is not authorized for Google Sign-In.", cancelled: false };
  }
  if (code === "auth/account-exists-with-different-credential") {
    return { message: "An account already exists with this email using another sign-in method.", cancelled: false };
  }
  if (error instanceof Error && error.message) {
    return { message: error.message, cancelled: false };
  }
  return { message: "Google sign-in failed. Please try again.", cancelled: false };
}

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
  const [googleAuthLoading, setGoogleAuthLoading] = useState(() => {
    try {
      const ts = sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY);
      return Boolean(ts && Date.now() - Number(ts) < 120_000);
    } catch {
      return false;
    }
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const googleSignInInFlightRef = useRef(false);
  const syncedProfileUidRef = useRef<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    // Persist TWA session hint on initial mount if launched from Android TWA
    if (typeof document !== "undefined" && document.referrer.startsWith("android-app://")) {
      try {
        sessionStorage.setItem(TWA_SESSION_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    }

    let active = true;
    void getRedirectResult(auth)
      .catch((err) => {
        if (!active) return;
        const mapped = mapGoogleAuthError(err);
        setAuthError(mapped.message);
      })
      .finally(() => {
        if (active && !googleSignInInFlightRef.current) {
          try {
            sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
          } catch {
            // Ignore storage restrictions
          }
          setGoogleAuthLoading(false);
        }
      });

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        try {
          sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        } catch {
          // Ignore storage restrictions
        }
        googleSignInInFlightRef.current = false;
        setGoogleAuthLoading(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      active = false;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const cached = readCachedUser(firebaseUser.uid);
        if (cached) setUserData(cached);
        if (syncedProfileUidRef.current === firebaseUser.uid) {
          setLoading(false);
          return;
        }
        syncedProfileUidRef.current = firebaseUser.uid;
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
          syncedProfileUidRef.current = null;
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
        syncedProfileUidRef.current = null;
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = async () => {
    if (googleSignInInFlightRef.current) return;
    googleSignInInFlightRef.current = true;
    setAuthError(null);
    setGoogleAuthLoading(true);
    let redirectInitiated = false;
    try {
      if (shouldUseGoogleRedirect()) {
        try {
          sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, String(Date.now()));
        } catch {
          // Ignore storage restrictions
        }
        await signInWithRedirect(auth, googleProvider);
        redirectInitiated = true;
        return;
      }

      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
          try {
            sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, String(Date.now()));
          } catch {
            // Ignore storage restrictions
          }
          await signInWithRedirect(auth, googleProvider);
          redirectInitiated = true;
          return;
        }
        throw err;
      }
    } catch (err) {
      try {
        sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      } catch {
        // Ignore storage restrictions
      }
      const mapped = mapGoogleAuthError(err);
      setAuthError(mapped.message);
      throw err;
    } finally {
      if (!redirectInitiated) {
        googleSignInInFlightRef.current = false;
        setGoogleAuthLoading(false);
      }
    }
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
      googleAuthLoading,
      authError,
      clearAuthError,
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
