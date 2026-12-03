import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import PwaInstallPrompt from "./PwaInstallPrompt";

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({ lang: "en", dir: "ltr" }),
}));

describe("PwaInstallPrompt", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  it("shows install popup on beforeinstallprompt and invokes prompt() when Install App is clicked", async () => {
    render(<PwaInstallPrompt />);

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const event = new Event("beforeinstallprompt") as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
    };
    event.prompt = promptMock;
    event.userChoice = Promise.resolve({ outcome: "accepted", platform: "web" });

    act(() => {
      window.dispatchEvent(event);
    });

    expect(screen.getByRole("dialog", { name: /Install Golden Ahkira/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Install App/i }));

    await waitFor(() => {
      expect(promptMock).toHaveBeenCalledTimes(1);
    });
  });

  it("hides popup when dismissed with Not now", () => {
    render(<PwaInstallPrompt />);

    const event = new Event("beforeinstallprompt") as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
    };
    event.prompt = vi.fn().mockResolvedValue(undefined);
    event.userChoice = Promise.resolve({ outcome: "dismissed", platform: "web" });

    act(() => {
      window.dispatchEvent(event);
    });

    fireEvent.click(screen.getByRole("button", { name: /Not now/i }));
    expect(screen.queryByRole("dialog", { name: /Install Golden Ahkira/i })).not.toBeInTheDocument();
  });
});
