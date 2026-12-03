import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  userData: null as { name: string; role: "user" | "admin" } | null,
  lang: "en" as "en" | "ar",
  posts: [] as Array<{
    id: string;
    author: string;
    authorId: string;
    content: string;
    timestamp: string;
    comments: Array<{ id: string; author: string; authorId: string; text: string; timestamp: string }>;
  }>,
  likes: {} as Record<string, Array<{ postId: string; userId: string; createdAt: null }>>,
  loadError: false,
  getPosts: vi.fn(),
  getPostLikes: vi.fn(),
  createPost: vi.fn(),
  updatePost: vi.fn(),
  deletePost: vi.fn(),
  addComment: vi.fn(),
  deleteComment: vi.fn(),
  likePost: vi.fn(),
  unlikePost: vi.fn(),
  createReport: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({ user: state.user, loading: false, userData: state.userData, loginWithGoogle: async () => {}, logout: async () => {} }),
}));

vi.mock("@/contexts/langContext", () => {
  const translations = new Proxy({}, { get: (_target, key) => String(key) });
  return {
    useLang: () => ({
      lang: state.lang,
      dir: state.lang === "ar" ? "rtl" : "ltr",
      t: translations,
      setLang: () => {},
    }),
    LanguageProvider: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  };
});

vi.mock("sonner", () => ({
  toast: {
    success: (message: string) => state.toastSuccess(message),
    error: (message: string) => state.toastError(message),
  },
}));

vi.mock("@/lib/communityService", () => ({
  getPosts: (options: unknown) => state.getPosts(options),
  getPostLikes: (postId: string) => state.getPostLikes(postId),
  getPostReactions: () => Promise.resolve([]),
  toggleReaction: () => Promise.resolve(),
  createPost: (...args: unknown[]) => state.createPost(...args),
  updatePost: (...args: unknown[]) => state.updatePost(...args),
  deletePost: (...args: unknown[]) => state.deletePost(...args),
  addComment: (...args: unknown[]) => state.addComment(...args),
  deleteComment: (...args: unknown[]) => state.deleteComment(...args),
  likePost: (...args: unknown[]) => state.likePost(...args),
  unlikePost: (...args: unknown[]) => state.unlikePost(...args),
  createReport: (...args: unknown[]) => state.createReport(...args),
}));

import CommunityPage, { maskAuthorName } from "./CommunityPage";

function ownPost() {
  return {
    id: "p1",
    author: "Aisha",
    authorId: "user-1",
    content: "My first post",
    timestamp: "2026-06-15T11:00:00.000Z",
    comments: [],
  };
}

function foreignPost() {
  return {
    id: "p2",
    author: "Omar",
    authorId: "user-2",
    content: "Another post",
    timestamp: "2026-06-15T10:00:00.000Z",
    comments: [{ id: "c1", author: "Omar", authorId: "user-2", text: "A comment", timestamp: "2026-06-15T10:05:00.000Z" }],
  };
}

function renderPage() {
  return render(<CommunityPage />);
}

beforeEach(() => {
  state.user = { uid: "user-1" };
  state.userData = { name: "Aisha", role: "user" };
  state.lang = "en";
  state.posts = [];
  state.likes = {};
  state.loadError = false;
  state.getPosts.mockReset().mockImplementation(async () => {
    if (state.loadError) throw new Error("load failed");
    return state.posts;
  });
  state.getPostLikes.mockReset().mockImplementation(async (postId: string) => state.likes[postId] ?? []);
  state.createPost.mockReset().mockResolvedValue(undefined);
  state.updatePost.mockReset().mockResolvedValue(undefined);
  state.deletePost.mockReset().mockResolvedValue(undefined);
  state.addComment.mockReset().mockResolvedValue(undefined);
  state.deleteComment.mockReset().mockResolvedValue(undefined);
  state.likePost.mockReset().mockResolvedValue(undefined);
  state.unlikePost.mockReset().mockResolvedValue(undefined);
  state.createReport.mockReset().mockResolvedValue(undefined);
  state.toastSuccess.mockReset();
  state.toastError.mockReset();
});

describe("CommunityPage", () => {
  it("shows a sign-in gate for guests without exposing feed actions", async () => {
    state.user = null;
    state.userData = null;
    renderPage();

    expect(await screen.findByText("communityLoginRequired")).toBeInTheDocument();
    expect(screen.getByText("signIn")).toBeInTheDocument();
    expect(screen.queryByLabelText("communityDelete")).not.toBeInTheDocument();
  });

  it("shows a capped feed with loading and empty states for authenticated users", async () => {
    renderPage();

    expect(await screen.findByText("communityFeedLimit")).toBeInTheDocument();
    expect(screen.getByText("communityEmpty")).toBeInTheDocument();
    expect(state.getPosts).toHaveBeenCalledWith({ limitCount: 20 });
  });

  it("shows a retryable error state when the feed fails to load", async () => {
    state.loadError = true;
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("communityLoadError");
    fireEvent.click(screen.getByText("communityRetry"));
    await waitFor(() => expect(state.getPosts).toHaveBeenCalledTimes(2));
  });

  it("creates a post with a busy-safe composer and localized success toast", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByText("communityEmpty")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText("shareWithCommunity"), { target: { value: "  New post  " } });
    fireEvent.click(screen.getByLabelText("communityCreated"));
    await waitFor(() => expect(state.createPost).toHaveBeenCalledWith("user-1", "Aisha", "  New post  "));
    expect(state.toastSuccess).toHaveBeenCalledWith("communityCreated");
  });

  it("shows owner controls only on the author's post and confirms deletion first", async () => {
    state.posts = [ownPost(), foreignPost()];
    renderPage();

    expect(await screen.findByText("My first post")).toBeInTheDocument();
    expect(screen.getByText("Another post")).toBeInTheDocument();
    expect(screen.getAllByLabelText("communityDelete")).toHaveLength(1);
    expect(screen.getAllByLabelText("communityReport")).toHaveLength(1);

    fireEvent.click(screen.getByLabelText("communityDelete"));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("communityDeletePostTitle")).toBeInTheDocument();
    expect(state.deletePost).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByText("communityDelete"));
    await waitFor(() => expect(state.deletePost).toHaveBeenCalledWith("user-1", "p1", false));
  });

  it("likes and unlikes using identity documents, never a client count", async () => {
    state.posts = [foreignPost()];
    renderPage();
    expect(await screen.findByText("Another post")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("communityLike"));
    await waitFor(() => expect(state.likePost).toHaveBeenCalledWith("p2", "user-1"));

    state.likes.p2 = [{ postId: "p2", userId: "user-1", createdAt: null }];
    fireEvent.click(screen.getByLabelText("communityRefresh"));
    await waitFor(() => expect(screen.getByLabelText("communityUnlike")).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText("communityUnlike"));
    await waitFor(() => expect(state.unlikePost).toHaveBeenCalledWith("p2", "user-1"));
  });

  it("requires confirmation before submitting a report", async () => {
    state.posts = [foreignPost()];
    renderPage();
    expect(await screen.findByText("Another post")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("communityReport"));
    fireEvent.change(screen.getByLabelText("communityReportDetails"), { target: { value: "Not appropriate" } });
    fireEvent.click(screen.getAllByText("communityReportSubmit")[0]);

    const dialog = screen.getByRole("dialog");
    expect(state.createReport).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByText("communityReportSubmit"));
    await waitFor(() => expect(state.createReport).toHaveBeenCalledWith("p2", "user-1", "spam", "Not appropriate"));
    expect(state.toastSuccess).toHaveBeenCalledWith("communityReportSent");
  });

  it("renders Arabic as RTL", async () => {
    state.lang = "ar";
    const { container } = renderPage();
    expect(await screen.findByText("communityEmpty")).toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute("dir", "rtl");
  });

  it("masks author names with first two letters, asterisks, and last letter", async () => {
    expect(maskAuthorName("first one")).toBe("fi****e");
    expect(maskAuthorName("One Day")).toBe("On****y");
    state.posts = [ownPost()];
    renderPage();
    expect(await screen.findByText("Ai****a")).toBeInTheDocument();
    expect(screen.queryByText("Aisha")).toBeNull();
  });
});
