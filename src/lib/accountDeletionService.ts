import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { clearUserSyncQueue } from "./quranOfflineDb";

const DEFAULT_DELETION_ENDPOINT = "/api/delete-account";

const USER_LOCAL_PREFIXES = [
  "golden-akhira-user:",
  "golden-akhira-islamic-learning:",
  "golden-akhira-five-pillars:",
  "golden-akhira-learning-goal:",
  "golden-akhira-azkar-progress:",
  "golden-akhira-pending-azkar:",
  "golden-akhira-quran-memorization:",
  "golden-akhira-quran-bookmarks:",
  "golden-akhira-quran-notes:",
  "golden-akhira-quiz-attempts:",
  "golden-akhira-quran-goal:",
  "golden-akhira-daily-challenges:",
  "golden-akhira-quran-last-read:",
];

export function getAccountDeletionEndpoint(): string {
  const configured = import.meta.env.VITE_ACCOUNT_DELETION_URL;
  return typeof configured === "string" && configured.trim().length > 0
    ? configured.trim()
    : DEFAULT_DELETION_ENDPOINT;
}

export async function clearLocalUserData(uid: string): Promise<void> {
  if (!uid) return;
  if (typeof localStorage !== "undefined") {
    for (const prefix of USER_LOCAL_PREFIXES) {
      try {
        localStorage.removeItem(`${prefix}${uid}`);
      } catch {
        // Ignore storage restrictions
      }
    }
  }
  try {
    await clearUserSyncQueue(uid);
  } catch {
    // Ignore IndexedDB cleanup errors in restricted environments
  }
}

export async function reauthenticateUserForDeletion(
  user: User,
  password?: string,
): Promise<void> {
  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === "password",
  );
  if (hasPasswordProvider) {
    if (!user.email || !password) {
      throw new Error("Please enter your current password to confirm deletion.");
    }
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
    return;
  }

  await reauthenticateWithPopup(user, googleProvider);
}

export interface AccountDeletionResult {
  ok: true;
  deletedDocs: number;
}

export async function deleteAuthenticatedAccount(
  user: User,
  options: {
    password?: string;
    fetchImpl?: typeof fetch;
    endpoint?: string;
  } = {},
): Promise<AccountDeletionResult> {
  if (!user?.uid) {
    throw new Error("You must be signed in to delete your account.");
  }

  // Re-authenticate before requesting permanent backend deletion so recent-login
  // requirements are satisfied safely for both email/password and Google accounts.
  await reauthenticateUserForDeletion(user, options.password);

  const idToken = await user.getIdToken(true);
  const fetchFn = options.fetchImpl ?? fetch;
  const endpoint = options.endpoint ?? getAccountDeletionEndpoint();

  const response = await fetchFn(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ confirm: true }),
  });

  let payload: { ok?: boolean; deletedDocs?: number; error?: string } | null = null;
  try {
    payload = (await response.json()) as {
      ok?: boolean;
      deletedDocs?: number;
      error?: string;
    };
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.ok) {
    throw new Error(
      payload?.error ||
        `Account deletion could not be completed (HTTP ${response.status}). Your account was not deleted.`,
    );
  }

  await clearLocalUserData(user.uid);
  try {
    await signOut(auth);
  } catch {
    // Auth user was already deleted on the backend; ignore local signOut errors
  }

  return {
    ok: true,
    deletedDocs: payload.deletedDocs ?? 0,
  };
}
