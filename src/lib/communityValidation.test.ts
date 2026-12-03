import { describe, expect, it } from "vitest";
import {
  CommunityConflictError,
  CommunityOwnershipError,
  CommunityValidationError,
} from "./communityErrors";
import {
  assertNoDuplicateLike,
  assertPostOwner,
  buildReportId,
  canDeleteComment,
  canDeletePost,
  canEditPost,
  countLikes,
  formatCommunityTime,
  isLikedBy,
  normalizeAuthorName,
  normalizeCommentText,
  normalizePostContent,
  normalizeReportInput,
  normalizeUserId,
  parseComment,
  parseLike,
  parsePost,
  sortPostsChronologically,
} from "./communityValidation";
import {
  COMMUNITY_COMMENT_MAX_LENGTH,
  COMMUNITY_POST_MAX_LENGTH,
  type CommunityLike,
  type CommunityPost,
  type CommunityTimeLabels,
} from "./communityTypes";

const labels: CommunityTimeLabels = {
  communityTimeNow: "now",
  communityTimeMinutes: "{count}m ago",
  communityTimeHours: "{count}h ago",
  communityTimeDays: "{count}d ago",
};

function post(id: string, authorId: string, timestamp: unknown): CommunityPost {
  return {
    id,
    authorId,
    author: "Author",
    content: "Content",
    timestamp: timestamp as CommunityPost["timestamp"],
    comments: [],
  };
}

function like(userId: string): CommunityLike {
  return { postId: "p1", userId, createdAt: null };
}

describe("community input validation", () => {
  it("trims and bounds post content", () => {
    expect(normalizePostContent("  Salam  ")).toBe("Salam");
    expect(() => normalizePostContent("   ")).toThrowError(expect.objectContaining({ code: "contentRequired" }));
    expect(() => normalizePostContent("x".repeat(COMMUNITY_POST_MAX_LENGTH + 1)))
      .toThrowError(expect.objectContaining({ code: "contentTooLong" }));
  });

  it("trims and bounds comments", () => {
    expect(normalizeCommentText("  Jazakallah  ")).toBe("Jazakallah");
    expect(() => normalizeCommentText(" ")).toThrowError(expect.objectContaining({ code: "commentRequired" }));
    expect(() => normalizeCommentText("x".repeat(COMMUNITY_COMMENT_MAX_LENGTH + 1)))
      .toThrowError(expect.objectContaining({ code: "commentTooLong" }));
  });

  it("validates report reasons, details and user ids", () => {
    expect(normalizeReportInput("abuse", "  insult  ")).toEqual({ reason: "abuse", details: "insult" });
    expect(() => normalizeReportInput("unknown", "")).toThrow(CommunityValidationError);
    expect(() => normalizeReportInput("spam", "x".repeat(301)))
      .toThrowError(expect.objectContaining({ code: "reportDetailsTooLong" }));
    expect(normalizeUserId("  user-1 ")).toBe("user-1");
    expect(() => normalizeUserId(" ")).toThrow(CommunityValidationError);
    expect(normalizeAuthorName(" ")).toBe("User");
    expect(buildReportId("p1", "user-1")).toBe("p1_user-1");
  });
});

describe("community ownership helpers", () => {
  it("allows only the owner to edit and the owner or admin to delete a post", () => {
    const ownPost = post("p1", "user-1", "2026-01-01T00:00:00.000Z");
    expect(canEditPost(ownPost, "user-1")).toBe(true);
    expect(canEditPost(ownPost, "user-2")).toBe(false);
    expect(canEditPost(ownPost, undefined)).toBe(false);
    expect(canDeletePost(ownPost, "user-2", true)).toBe(true);
    expect(canDeletePost(ownPost, "user-2", false)).toBe(false);
    expect(() => assertPostOwner(ownPost, "user-2")).toThrow(CommunityOwnershipError);
    expect(() => assertPostOwner(ownPost, "user-1")).not.toThrow();
  });

  it("allows only the comment author to delete their comment", () => {
    expect(canDeleteComment({ authorId: "user-2" }, "user-2")).toBe(true);
    expect(canDeleteComment({ authorId: "user-2" }, "user-1")).toBe(false);
  });
});

describe("derived like counts", () => {
  it("counts, detects duplicates and resolves the current user's like", () => {
    const likes = [like("user-1"), like("user-2")];
    expect(countLikes(likes)).toBe(2);
    expect(isLikedBy(likes, "user-1")).toBe(true);
    expect(isLikedBy(likes, "user-3")).toBe(false);
    expect(() => assertNoDuplicateLike([...likes, like("user-1")], "user-1"))
      .toThrow(CommunityConflictError);
    expect(() => assertNoDuplicateLike(likes, "user-1")).not.toThrow();
  });
});

describe("chronological feed and relative time", () => {
  it("sorts newest first and handles Firestore-like timestamps, strings and malformed dates", () => {
    const timestampLike = { toDate: () => new Date("2026-03-01T00:00:00.000Z") };
    const posts = [
      post("old", "u", "2026-01-01T00:00:00.000Z"),
      post("new", "u", timestampLike),
      post("invalid", "u", "not-a-date"),
    ];
    expect(sortPostsChronologically(posts).map((item) => item.id)).toEqual(["new", "old", "invalid"]);
  });

  it("formats time labels for English and Arabic templates", () => {
    const now = new Date("2026-01-01T12:00:00.000Z");
    expect(formatCommunityTime("2026-01-01T11:59:30.000Z", now, labels)).toBe("now");
    expect(formatCommunityTime("2026-01-01T11:58:00.000Z", now, labels)).toBe("2m ago");
    expect(formatCommunityTime("2026-01-01T10:00:00.000Z", now, labels)).toBe("2h ago");
    expect(formatCommunityTime("2025-12-30T12:00:00.000Z", now, {
      ...labels,
      communityTimeDays: "منذ {count} يوم",
    })).toBe("منذ 2 يوم");
    expect(formatCommunityTime(null, now, labels)).toBe("now");
  });
});

describe("foreign record normalization", () => {
  it("drops malformed comments and likes but keeps usable posts", () => {
    expect(parsePost("p1", {
      author: "Author",
      authorId: "u1",
      content: "Hello",
      timestamp: "2026-01-01T00:00:00.000Z",
      comments: [
        { id: "c1", author: "A", authorId: "u2", text: "Hi", timestamp: "now" },
        { id: "c2", author: "B" },
      ],
    })).toMatchObject({ id: "p1", comments: [{ id: "c1" }] });
    expect(parsePost("p2", { author: "A", content: "x" })).toBeNull();
    expect(parseComment("not-an-object")).toBeNull();
    expect(parseLike("p1", { postId: "other", userId: "u1" })?.postId).toBe("");
  });
});
