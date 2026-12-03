import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: "en",
    dir: "ltr",
    t: {
      adminLoadError: "We could not load this information. Please try again.",
      retry: "Retry",
    },
  }),
}));

import { AdminError } from "./AdminUi";

describe("AdminError", () => {
  it("uses a load error message and keeps the Retry action label", () => {
    render(<AdminError onRetry={() => {}} testId="admin-error" />);

    expect(screen.getByText("We could not load this information. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByText("Not measurable")).toBeNull();
  });

  it("does not turn a custom message into a button label", () => {
    render(<AdminError message="Custom problem" onRetry={() => {}} />);

    expect(screen.getByText("Custom problem")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
