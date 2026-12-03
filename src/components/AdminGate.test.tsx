import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  loading: false,
  role: "user" as "user" | "admin",
  lang: "en" as "en" | "ar",
  userData: null as null | { role: "user" | "admin" },
}));

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({
    user: state.userData ? { uid: "u1" } : null,
    loading: state.loading,
    userData: state.userData,
  }),
}));

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: state.lang,
    dir: state.lang === "ar" ? "rtl" : "ltr",
    t: {
      adminForbidden: state.lang === "ar" ? "مخصص للمسؤولين فقط" : "Administrator access only",
      adminAccessHelp: state.lang === "ar" ? "لا صلاحية" : "No administrator access",
    },
  }),
}));

import AdminGate from "./AdminGate";

function renderGate() {
  return render(<AdminGate><div data-testid="admin-child">child</div></AdminGate>);
}

beforeEach(() => {
  state.loading = false;
  state.role = "user";
  state.lang = "en";
  state.userData = { role: state.role };
});

describe("AdminGate", () => {
  it("shows a loading state while auth is unresolved", () => {
    state.loading = true;
    renderGate();
    expect(screen.getByTestId("admin-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-child")).toBeNull();
  });

  it("blocks non-admin users even when signed in", () => {
    state.userData = { role: "user" };
    renderGate();
    expect(screen.getByTestId("admin-forbidden")).toBeInTheDocument();
    expect(screen.getByText("Administrator access only")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-child")).toBeNull();
  });

  it("renders admin children and respects RTL for the forbidden state", () => {
    state.userData = { role: "admin" };
    const { unmount } = renderGate();
    expect(screen.getByTestId("admin-child")).toBeInTheDocument();
    unmount();

    state.userData = { role: "user" };
    state.lang = "ar";
    const { container } = renderGate();
    expect(container.querySelector('[dir="rtl"]')).not.toBeNull();
    expect(screen.getByText("مخصص للمسؤولين فقط")).toBeInTheDocument();
  });
});
