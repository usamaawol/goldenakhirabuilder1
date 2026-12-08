import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider, mapGoogleAuthError, shouldUseGoogleRedirect } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/authContext";
import AuthPage from "@/pages/AuthPage";
import { LanguageProvider } from "@/contexts/LanguageContext";

const mockSignInWithPopup = vi.fn();
const mockSignInWithRedirect = vi.fn();
const mockGetRedirectResult = vi.fn();
const mockOnAuthStateChanged = vi.fn();
const mockGetDoc = vi.fn();
const mockSetDoc = vi.fn();
const mockToastError = vi.fn();

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
  signInWithRedirect: (...args: unknown[]) => mockSignInWithRedirect(...args),
  getRedirectResult: (...args: unknown[]) => mockGetRedirectResult(...args),
  signOut: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("@/lib/firebase", () => ({
  auth: { currentUser: null },
  googleProvider: { providerId: "google.com" },
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn((_db, _col, uid: string) => ({ path: `users/${uid}` })),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  serverTimestamp: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

function AuthProbe() {
  const { loginWithGoogle, authError, googleAuthLoading } = useAuth();
  return (
    <div>
      <span data-testid="auth-loading">{String(Boolean(googleAuthLoading))}</span>
      <span data-testid="auth-error">{authError ?? ""}</span>
      <button
        type="button"
        onClick={() => {
          void loginWithGoogle().catch(() => {});
        }}
      >
        Google
      </button>
    </div>
  );
}

describe("TWA & Desktop Google Sign-In", () => {
  const originalReferrer = Object.getOwnPropertyDescriptor(document, "referrer");
  const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, "userAgent");
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    mockSignInWithPopup.mockReset();
    mockSignInWithRedirect.mockReset();
    mockGetRedirectResult.mockReset().mockResolvedValue(null);
    mockGetDoc.mockReset().mockResolvedValue({ exists: () => false });
    mockSetDoc.mockReset().mockResolvedValue(undefined);
    mockToastError.mockReset();
    mockOnAuthStateChanged.mockImplementation((_auth, cb: (user: null) => void) => {
      cb(null);
      return () => {};
    });
  });

  afterEach(() => {
    if (originalReferrer) {
      Object.defineProperty(document, "referrer", originalReferrer);
    }
    if (originalUserAgent) {
      Object.defineProperty(navigator, "userAgent", originalUserAgent);
    }
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it("detects TWA via android-app referrer, persisted TWA session, and standalone mobile display mode while preserving desktop popup", () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });
    expect(shouldUseGoogleRedirect()).toBe(true);
    expect(sessionStorage.getItem("golden-akhira-twa-session")).toBe("1");

    // Even after referrer is empty on subsequent SPA route, TWA session hint persists
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "",
    });
    expect(shouldUseGoogleRedirect()).toBe(true);

    // Clear session hint; standalone Android mobile still uses redirect
    sessionStorage.clear();
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      get: () => "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36",
    });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(display-mode: standalone)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    expect(shouldUseGoogleRedirect()).toBe(true);

    // Desktop Chrome (non-standalone, non-mobile) uses popup
    window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false }));
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      get: () => "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36",
    });
    expect(shouldUseGoogleRedirect()).toBe(false);
  });

  it("preserves googleAuthLoading during redirect navigation and clears it on failure or pageshow bfcache restore", async () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });
    mockSignInWithRedirect.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </MemoryRouter>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Google" }));
    });

    // Stays loading while browser navigates away to Google
    expect(screen.getByTestId("auth-loading")).toHaveTextContent("true");
    expect(sessionStorage.getItem("golden-akhira-google-redirect-pending")).toBeTruthy();

    // If user presses Back (bfcache pageshow persisted=true), loading and pending flag clear
    act(() => {
      const evt = new Event("pageshow") as PageTransitionEvent;
      Object.defineProperty(evt, "persisted", { value: true });
      window.dispatchEvent(evt);
    });

    expect(screen.getByTestId("auth-loading")).toHaveTextContent("false");
    expect(sessionStorage.getItem("golden-akhira-google-redirect-pending")).toBeNull();

    // If signInWithRedirect rejects, pending flag clears and button restores
    mockSignInWithRedirect.mockRejectedValueOnce(
      Object.assign(new Error("network"), { code: "auth/network-request-failed" }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Google" }));
    });

    expect(screen.getByTestId("auth-loading")).toHaveTextContent("false");
    expect(sessionStorage.getItem("golden-akhira-google-redirect-pending")).toBeNull();
  });

  it("displays each Google sign-in error only once on AuthPage (no duplicate toasts)", async () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "",
    });
    window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false }));
    mockSignInWithPopup.mockRejectedValueOnce(
      Object.assign(new Error("network"), { code: "auth/network-request-failed" }),
    );

    render(
      <MemoryRouter initialEntries={["/auth"]}>
        <LanguageProvider>
          <AuthProvider>
            <AuthPage />
          </AuthProvider>
        </LanguageProvider>
      </MemoryRouter>,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("google-signin-button"));
    });

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledTimes(1);
    });
    expect(mockToastError).toHaveBeenCalledWith(
      "Network error during sign-in. Please check your connection and try again.",
    );
  });

  it("creates or restores user profile only once even if onAuthStateChanged fires repeatedly for the same uid", async () => {
    let authCb: ((user: unknown) => void) | null = null;
    mockOnAuthStateChanged.mockImplementation((_auth, cb: (user: unknown) => void) => {
      authCb = cb;
      cb(null);
      return () => {};
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </MemoryRouter>,
    );

    const fakeUser = { uid: "u-123", displayName: "Amina", email: "amina@example.com", photoURL: null };
    await act(async () => {
      authCb?.(fakeUser);
      authCb?.(fakeUser);
    });

    await waitFor(() => {
      expect(mockGetDoc).toHaveBeenCalledTimes(1);
      expect(mockSetDoc).toHaveBeenCalledTimes(1);
    });
  });

  it("surfaces redirect errors from getRedirectResult and maps cancellation cleanly", async () => {
    mockGetRedirectResult.mockRejectedValueOnce(
      Object.assign(new Error("network"), { code: "auth/network-request-failed" }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-error")).toHaveTextContent(
        "Network error during sign-in. Please check your connection and try again.",
      );
    });

    expect(mapGoogleAuthError({ code: "auth/popup-closed-by-user" })).toEqual({
      message: "Google sign-in was cancelled.",
      cancelled: true,
    });
  });
});
