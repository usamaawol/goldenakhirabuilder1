import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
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

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  console.warn("Firestore persistence failed:", err.code);
});

// Analytics (only in browser)
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined") {
  try {
    analytics = getAnalytics(app);
  } catch (e) {
    console.warn("Analytics not available");
  }
}
export { analytics };

export default app;
