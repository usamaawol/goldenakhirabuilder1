import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  connectFirestoreEmulator,
  enableIndexedDbPersistence,
  getFirestore,
} from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAv5tdPBMDxsf0L02PwTQw7bcmzQGcutvE",
  authDomain: "faithapp-e701c.firebaseapp.com",
  projectId: "faithapp-e701c",
  storageBucket: "faithapp-e701c.firebasestorage.app",
  messagingSenderId: "882547165244",
  appId: "1:882547165244:web:9097b9fcc44b697fa65b39",
  measurementId: "G-GBJ8L8W9P8",
};

/** Explicit opt-in only. Tests set VITE_USE_FIREBASE_EMULATORS=true for a demo project. */
const emulatorMode = import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true";

const PRODUCTION_AUTH_HOSTS = new Set([
  "goldenahkira.vercel.app",
  "goldenakhirabuilder1.vercel.app",
]);

const resolvedAuthDomain =
  typeof window !== "undefined" && PRODUCTION_AUTH_HOSTS.has(window.location.hostname)
    ? window.location.host
    : firebaseConfig.authDomain;

const activeConfig = emulatorMode
  ? { ...firebaseConfig, projectId: "demo-goldenakhira", authDomain: "demo-goldenakhira.firebaseapp.com" }
  : { ...firebaseConfig, authDomain: resolvedAuthDomain };

const app = initializeApp(activeConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

if (emulatorMode) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
} else {
  // Enable offline persistence only for the real app; emulator tests use a clean state.
  enableIndexedDbPersistence(db).catch((err) => {
    console.warn("Firestore persistence failed:", err.code);
  });
}

// Analytics (only in the real browser app; emulator runs never call production Analytics).
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined" && !emulatorMode) {
  try {
    analytics = getAnalytics(app);
  } catch (e) {
    console.warn("Analytics not available");
  }
}
export { analytics };

export default app;
