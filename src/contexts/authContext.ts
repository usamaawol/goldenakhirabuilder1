import { createContext, useContext } from "react";
import type { User } from "firebase/auth";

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

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  googleAuthLoading?: boolean;
  authError?: string | null;
  clearAuthError?: () => void;
  userData: UserData | null;
  loginWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  googleAuthLoading: false,
  authError: null,
  clearAuthError: () => {},
  userData: null,
  loginWithGoogle: async () => {},
  signInWithEmail: async () => {},
  signUpWithEmail: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);
