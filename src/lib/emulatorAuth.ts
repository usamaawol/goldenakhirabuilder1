import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  type UserCredential,
} from "firebase/auth";
import { auth } from "./firebase";

/**
 * Test-only helpers for browser automation against the Firebase Auth emulator.
 * This module is not imported by the app and is therefore absent from production bundles.
 */
export function emulatorSignUp(email: string, password: string): Promise<UserCredential> {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function emulatorSignIn(email: string, password: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(auth, email, password);
}

export function emulatorSignOut(): Promise<void> {
  return signOut(auth);
}
