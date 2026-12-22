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
import {
  claimReferralInTransaction,
  clearPendingReferralCode,
  generateReferralCode,
  getPendingReferralCode,
  resolveReferrerByCode,
} from "@/lib/referralService";
import { toast } from "sonner";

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

export function mapEmailAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Invalid email or password. Please check your details and try again.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "auth/weak-password") {
    return "Password must be at least 6 characters long.";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Email/password sign-in is not enabled yet. Please use Sign in with Google.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error during sign-in. Please check your connection and try again.";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Authentication failed. Please try again.";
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
  const pendingEmailNameRef = useRef<string | null>(null);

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
            // Existing users who simply sign in must never consume or earn referral attribution
            clearPendingReferralCode();
          } else {
            const ownCode = generateReferralCode();
            const pendingCode = getPendingReferralCode();
            let resolvedReferrer: { uid: string; referralCode: string } | null = null;
            if (pendingCode && pendingCode !== ownCode) {
              try {
                resolvedReferrer = await resolveReferrerByCode(pendingCode, firebaseUser.uid);
              } catch (refErr) {
                console.warn("Referrer lookup failed:", refErr);
              }
            }

            const newUser: UserData = {
              name: firebaseUser.displayName || pendingEmailNameRef.current || "User",
              email: firebaseUser.email || "",
              streak: 0,
              totalPoints: 0,
              role: "user",
              referralCode: ownCode,
              referredBy: resolvedReferrer?.referralCode ?? null,
              lastActiveDate: new Date().toISOString().split("T")[0],
              photoURL: firebaseUser.photoURL,
            };
            await setDoc(userRef, { ...newUser, createdAt: serverTimestamp() });
            setUserData(newUser);
            writeCachedUser(firebaseUser.uid, newUser);
            clearPendingReferralCode();

            if (resolvedReferrer) {
              try {
                const claim = await claimReferralInTransaction({
                  newUserId: firebaseUser.uid,
                  referrerUserId: resolvedReferrer.uid,
                  referralCode: resolvedReferrer.referralCode,
                });
                if (claim.awarded) {
                  toast.success(
                    `Welcome to Golden Ahkira! You joined via referral code ${resolvedReferrer.referralCode}.`,
                  );
                }
              } catch (claimErr) {
                console.warn("Referral claim failed:", claimErr);
              }
            }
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
    setAuthError(null);
    await signInWithEmailAndPassword(auth, email.trim(), pass);
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    setAuthError(null);
    const trimmedName = name.trim();
    pendingEmailNameRef.current = trimmedName || null;
    try {
      const res = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      if (res.user && trimmedName) {
        await updateProfile(res.user, { displayName: trimmedName });
        await setDoc(doc(db, "users", res.user.uid), { name: trimmedName }, { merge: true }).catch(() => {});
        setUserData((prev) => (prev ? { ...prev, name: trimmedName } : prev));
      }
    } finally {
      pendingEmailNameRef.current = null;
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
