import { beforeEach, describe, expect, it, vi } from "vitest";

interface MockQuery {
  ref: { path: string };
  clauses: Array<{ type: string; count?: number }>;
}

const state = vi.hoisted(() => ({
  docs: new Map<string, Record<string, unknown>>(),
  nextId: 1,
  writes: 0,
  queryPaths: [] as string[],
  failGetDocs: false,
}));

vi.mock("./firebase", () => ({ db: { name: "mock-db" } }));

vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join("/") }),
  doc: (_db: unknown, ...segments: string[]) => ({
    id: segments[segments.length - 1],
    path: segments.join("/"),
  }),
  orderBy: (field: string, direction: string) => ({ type: "orderBy", field, direction }),
  limit: (count: number) => ({ type: "limit", count }),
  query: (ref: { path: string }, ...clauses: Array<{ type: string; count?: number }>) => ({ ref, clauses }),
  getDocs: async (q: MockQuery) => {
    state.queryPaths.push(q.ref.path);
    if (state.failGetDocs) throw new Error("firestore read failed");
    const prefix = `${q.ref.path}/`;
    const matches = [...state.docs.entries()]
      .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes("/"));
    const limitClause = q.clauses.find((clause) => clause.type === "limit");
    const chosen = limitClause ? matches.slice(0, limitClause.count) : matches;
    return {
      docs: chosen.map(([path, data]) => ({ id: path.split("/").pop(), data: () => data })),
    };
  },
  getDoc: async (ref: { path: string }) => {
    const data = state.docs.get(ref.path);
    return { exists: () => Boolean(data), data: () => data };
  },
  setDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
    state.writes += 1;
    state.docs.set(ref.path, data);
  },
  updateDoc: async (ref: { path: string }, patch: Record<string, unknown>) => {
    state.writes += 1;
    state.docs.set(ref.path, { ...state.docs.get(ref.path), ...patch });
  },
  deleteDoc: async (ref: { path: string }) => {
    state.writes += 1;
    state.docs.delete(ref.path);
  },
  addDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
    state.writes += 1;
    const id = `generated-${state.nextId++}`;
    state.docs.set(`${ref.path}/${id}`, data);
    return { id };
  },
  runTransaction: async (
    _db: unknown,
    callback: (tx: {
      get: (ref: { path: string }) => Promise<{ exists: () => boolean; data: () => Record<string, unknown> }>;
      update: (ref: { path: string }, patch: Record<string, unknown>) => void;
    }) => Promise<unknown>,
  ) => callback({
    get: async (ref) => {
      const data = state.docs.get(ref.path);
      return { exists: () => Boolean(data), data: () => data };
    },
    update: (ref, patch) => {
      state.writes += 1;
      state.docs.set(ref.path, { ...state.docs.get(ref.path), ...patch });
    },
  }),
  serverTimestamp: () => "SERVER_TIMESTAMP",
}));

import {
  addComment,
  createPost,
  createReport,
  deleteComment,
  deletePost,
  getPostLikes,
  getPosts,
  likePost,
  unlikePost,
  updatePost,
} from "./communityService";
import { CommunityConflictError, CommunityOwnershipError, CommunityValidationError } from "./communityErrors";
import { COMMUNITY_FEED_LIMIT, COMMUNITY_POST_MAX_LENGTH } from "./communityTypes";

function seedPost(id: string, overrides: Record<string, unknown> = {}) {
  state.docs.set(`posts/${id}`, {
    id,
    author: "Author",
    authorId: "user-1",
    content: "Original content",
    timestamp: "SERVER_TIMESTAMP",
    comments: [],
    ...overrides,
  });
}

beforeEach(() => {
  state.docs.clear();
  state.nextId = 1;
  state.writes = 0;
  state.queryPaths = [];
  state.failGetDocs = false;
});

describe("community post service", () => {
  it("creates a validated, owner-scoped post with an empty comment array", async () => {
    const id = await createPost(" user-1 ", "  Aisha  ", "  Assalamu alaikum  ");
    expect(state.docs.get(`posts/${id}`)).toEqual({
      author: "Aisha",
      authorId: "user-1",
      content: "Assalamu alaikum",
      timestamp: "SERVER_TIMESTAMP",
      comments: [],
    });
  });

  it("does not write invalid post content", async () => {
    await expect(createPost("user-1", "Aisha", "   ")).rejects.toBeInstanceOf(CommunityValidationError);
    await expect(createPost("user-1", "Aisha", "x".repeat(COMMUNITY_POST_MAX_LENGTH + 1)))
      .rejects.toBeInstanceOf(CommunityValidationError);
    expect(state.writes).toBe(0);
  });

  it("caps feed reads and propagates read errors", async () => {
    seedPost("newest");
    const posts = await getPosts({ limitCount: 999 });
    expect(state.queryPaths).toEqual(["posts"]);
    expect(posts.map((post) => post.id)).toEqual(["newest"]);
    expect(posts.length).toBeLessThanOrEqual(COMMUNITY_FEED_LIMIT);

    state.failGetDocs = true;
    await expect(getPosts()).rejects.toThrow("firestore read failed");
  });

  it("only lets the owner update or delete a post", async () => {
    seedPost("p1");
    await expect(updatePost("user-2", "p1", "Hacked")).rejects.toBeInstanceOf(CommunityOwnershipError);
    await expect(deletePost("user-2", "p1")).rejects.toBeInstanceOf(CommunityOwnershipError);
    expect(state.writes).toBe(0);
    expect(state.docs.has("posts/p1")).toBe(true);

    await updatePost("user-1", "p1", "  Updated  ");
    expect(state.docs.get("posts/p1")?.content).toBe("Updated");
    await deletePost("user-1", "p1");
    expect(state.docs.has("posts/p1")).toBe(false);
  });

  it("allows an admin UI flag to delete a foreign post while rules stay authoritative", async () => {
    seedPost("p1");
    await deletePost("admin-1", "p1", true);
    expect(state.docs.has("posts/p1")).toBe(false);
  });
});

describe("community comments", () => {
  it("appends a validated comment atomically and lets its author remove it", async () => {
    seedPost("p1");
    await addComment("user-2", "Omar", "p1", "  Jazakallahu khayran  ");
    const comments = state.docs.get("posts/p1")?.comments as Array<Record<string, unknown>>;
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({ author: "Omar", authorId: "user-2", text: "Jazakallahu khayran" });

    await deleteComment("user-2", "p1", comments[0].id as string);
    expect((state.docs.get("posts/p1")?.comments as unknown[])).toHaveLength(0);
  });

  it("refuses another user's comment deletion without mutating the post", async () => {
    seedPost("p1", {
      comments: [{ id: "c1", author: "Omar", authorId: "user-2", text: "Hello", timestamp: "now" }],
    });
    await expect(deleteComment("user-3", "p1", "c1")).rejects.toBeInstanceOf(CommunityOwnershipError);
    expect((state.docs.get("posts/p1")?.comments as unknown[])).toHaveLength(1);
  });
});

describe("community likes", () => {
  it("uses one deterministic like document per user and never stores a counter", async () => {
    await likePost("p1", "user-1");
    const stored = state.docs.get("posts/p1/likes/user-1");
    expect(stored).toEqual({ postId: "p1", userId: "user-1", createdAt: "SERVER_TIMESTAMP" });

    const writesAfterFirstLike = state.writes;
    await likePost("p1", "user-1");
    expect(state.writes).toBe(writesAfterFirstLike);

    const likes = await getPostLikes("p1");
    expect(likes).toHaveLength(1);
    expect(likes[0].userId).toBe("user-1");

    await unlikePost("p1", "user-1");
    expect(state.docs.has("posts/p1/likes/user-1")).toBe(false);
  });

  it("rejects an empty user id before any write", async () => {
    await expect(likePost("p1", " ")).rejects.toBeInstanceOf(CommunityValidationError);
    expect(state.writes).toBe(0);
  });
});

describe("community reports", () => {
  it("creates an open report with a deterministic id and no moderation decision", async () => {
    seedPost("p1");
    await createReport("p1", "user-2", "spam", "  Repeated links  ");
    expect(state.docs.get("postReports/p1_user-2")).toEqual({
      id: "p1_user-2",
      postId: "p1",
      reporterId: "user-2",
      reason: "spam",
      details: "Repeated links",
      status: "open",
      createdAt: "SERVER_TIMESTAMP",
    });
  });

  it("blocks duplicate and invalid reports without writes", async () => {
    seedPost("p1");
    await createReport("p1", "user-2", "abuse", "");
    const writesAfterFirst = state.writes;

    await expect(createReport("p1", "user-2", "spam", "")).rejects.toBeInstanceOf(CommunityConflictError);
    await expect(createReport("p1", "user-3", "unknown", "")).rejects.toBeInstanceOf(CommunityValidationError);
    await expect(createReport("p1", "user-3", "spam", "x".repeat(301)))
      .rejects.toBeInstanceOf(CommunityValidationError);
    expect(state.writes).toBe(writesAfterFirst);
  });
});
