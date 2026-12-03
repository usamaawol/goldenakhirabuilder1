import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PrivacyPolicyPage from "./PrivacyPolicyPage";
import DeleteAccountPage from "./DeleteAccountPage";

const mockUseAuth = vi.fn();
const mockDeleteAuthenticatedAccount = vi.fn();

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({ lang: "en", dir: "ltr" }),
}));

vi.mock("@/lib/accountDeletionService", () => ({
  deleteAuthenticatedAccount: (...args: unknown[]) => mockDeleteAuthenticatedAccount(...args),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("PrivacyPolicyPage and DeleteAccountPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the Privacy Policy page with Golden Ahkira disclosures and deletion link", () => {
    render(
      <MemoryRouter initialEntries={["/privacy"]}>
        <Routes>
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Privacy Policy")).toBeInTheDocument();
    expect(screen.getByText("Golden Ahkira")).toBeInTheDocument();
    expect(screen.getByText(/1\. Information We Collect and Why/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Delete Account/i })).toHaveAttribute(
      "href",
      "/delete-account",
    );
  });

  it("requires sign-in on /delete-account when unauthenticated", () => {
    mockUseAuth.mockReturnValue({ user: null, userData: null });
    render(
      <MemoryRouter initialEntries={["/delete-account"]}>
        <Routes>
          <Route path="/delete-account" element={<DeleteAccountPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Sign in required/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign In to Continue/i })).toHaveAttribute("href", "/auth");
  });

  it("requires explicit confirmation and surfaces backend failure without false success", async () => {
    mockUseAuth.mockReturnValue({
      user: { uid: "u1", email: "user@example.com", providerData: [{ providerId: "google.com" }] },
      userData: { name: "Test User" },
    });
    mockDeleteAuthenticatedAccount.mockRejectedValueOnce(
      new Error("Account deletion could not be completed (HTTP 500). Your account was not deleted."),
    );

    render(
      <MemoryRouter initialEntries={["/delete-account"]}>
        <Routes>
          <Route path="/delete-account" element={<DeleteAccountPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const submitBtn = screen.getByRole("button", { name: /Permanently Delete Account/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(screen.getByPlaceholderText("DELETE"), { target: { value: "DELETE" } });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Account deletion could not be completed (HTTP 500). Your account was not deleted.",
      );
    });
  });

  it("navigates away only when backend deletion succeeds", async () => {
    mockUseAuth.mockReturnValue({
      user: { uid: "u1", email: "user@example.com", providerData: [{ providerId: "google.com" }] },
      userData: { name: "Test User" },
    });
    mockDeleteAuthenticatedAccount.mockResolvedValueOnce({ ok: true, deletedDocs: 12 });

    render(
      <MemoryRouter initialEntries={["/delete-account"]}>
        <Routes>
          <Route path="/delete-account" element={<DeleteAccountPage />} />
          <Route path="/" element={<div>Home Screen</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(screen.getByPlaceholderText("DELETE"), { target: { value: "DELETE" } });
    fireEvent.click(screen.getByRole("button", { name: /Permanently Delete Account/i }));

    await waitFor(() => {
      expect(screen.getByText("Home Screen")).toBeInTheDocument();
    });
  });
});
