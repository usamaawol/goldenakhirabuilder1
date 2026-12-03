import {
  COMMUNITY_AUTHOR_MAX_LENGTH,
  COMMUNITY_COMMENT_MAX_LENGTH,
  COMMUNITY_POST_MAX_LENGTH,
  COMMUNITY_REPORT_DETAILS_MAX_LENGTH,
  COMMUNITY_REPORT_REASONS,
  type CommunityComment,
  type CommunityLike,
  type CommunityPost,
  type CommunityReportReason,
  type CommunityTimeLabels,
} from "./communityTypes";
import {
  CommunityConflictError,
  CommunityOwnershipError,
  CommunityValidationError,
} from "./communityErrors";

export function normalizeUserId(userId: string): string {
  const normalized = userId.trim();
  if (!normalized) throw new CommunityValidationError("userIdRequired");
  return normalized;
}

export function normalizePostContent(content: string): string {
  const normalized = content.trim();
  if (!normalized) throw new CommunityValidationError("contentRequired");
  if (normalized.length > COMMUNITY_POST_MAX_LENGTH) {
    throw new CommunityValidationError("contentTooLong");
  }
  return normalized;
}

export function normalizeCommentText(text: string): string {
  const normalized = text.trim();
  if (!normalized) throw new CommunityValidationError("commentRequired");
  if (normalized.length > COMMUNITY_COMMENT_MAX_LENGTH) {
    throw new CommunityValidationError("commentTooLong");
  }
  return normalized;
}

export function normalizeReportInput(reason: string, details: string): {
  reason: CommunityReportReason;
  details: string;
} {
  if (!COMMUNITY_REPORT_REASONS.includes(reason as CommunityReportReason)) {
    throw new CommunityValidationError("invalidReportReason");
  }
  const normalizedDetails = details.trim();
  if (normalizedDetails.length > COMMUNITY_REPORT_DETAILS_MAX_LENGTH) {
    throw new CommunityValidationError("reportDetailsTooLong");
  }
  return { reason: reason as CommunityReportReason, details: normalizedDetails };
}

export function normalizeAuthorName(name: string): string {
  const normalized = name.trim();
  if (!normalized) return "User";
  return normalized.slice(0, COMMUNITY_AUTHOR_MAX_LENGTH);
}

/** Ownership helpers are UI/service guards only; Firestore rules remain the real boundary. */
export function assertPostOwner(post: Pick<CommunityPost, "authorId">, userId: string): void {
  if (post.authorId !== userId) throw new CommunityOwnershipError();
}

export function canEditPost(post: Pick<CommunityPost, "authorId">, userId: string | undefined): boolean {
  return Boolean(userId) && post.authorId === userId;
}

export function canDeletePost(
  post: Pick<CommunityPost, "authorId">,
  userId: string | undefined,
  isAdmin: boolean,
): boolean {
  return canEditPost(post, userId) || isAdmin;
}

export function canDeleteComment(
  comment: Pick<CommunityComment, "authorId">,
  userId: string | undefined,
): boolean {
  return Boolean(userId) && comment.authorId === userId;
}

export function buildReportId(postId: string, reporterId: string): string {
  return `${postId}_${reporterId}`;
}

export function countLikes(likes: CommunityLike[]): number {
  return likes.filter((like) => Boolean(like.userId)).length;
}

export function isLikedBy(likes: CommunityLike[], userId: string | undefined): boolean {
  return Boolean(userId) && likes.some((like) => like.userId === userId);
}

export function assertNoDuplicateLike(likes: CommunityLike[], userId: string): void {
  if (countLikes(likes.filter((like) => like.userId === userId)) > 1) {
    throw new CommunityConflictError();
  }
}

function timestampMillis(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value === "object" && "toDate" in value) {
    const candidate = value as { toDate?: unknown };
    if (typeof candidate.toDate === "function") {
      const date = (candidate.toDate as () => unknown)();
      if (date instanceof Date && Number.isFinite(date.getTime())) return date.getTime();
    }
  }
  return 0;
}

/** Newest first; malformed or undated records sort to the end without being dropped. */
export function sortPostsChronologically(posts: CommunityPost[]): CommunityPost[] {
  return [...posts].sort((a, b) => timestampMillis(b.timestamp) - timestampMillis(a.timestamp));
}

export function formatCommunityTime(
  timestamp: unknown,
  now: Date,
  labels: CommunityTimeLabels,
): string {
  const timestampMs = timestampMillis(timestamp);
  if (!timestampMs) return labels.communityTimeNow;

  const seconds = Math.max(0, Math.floor((now.getTime() - timestampMs) / 1000));
  if (seconds < 60) return labels.communityTimeNow;
  if (seconds < 3600) return labels.communityTimeMinutes.replace("{count}", String(Math.floor(seconds / 60)));
  if (seconds < 86400) return labels.communityTimeHours.replace("{count}", String(Math.floor(seconds / 3600)));
  return labels.communityTimeDays.replace("{count}", String(Math.floor(seconds / 86400)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseComment(value: unknown): CommunityComment | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.authorId !== "string" || typeof value.text !== "string") {
    return null;
  }
  return {
    id: value.id,
    author: typeof value.author === "string" ? value.author : "User",
    authorId: value.authorId,
    text: value.text,
    timestamp: (value.timestamp as CommunityComment["timestamp"]) ?? "",
  };
}

export function parsePost(id: string, data: Record<string, unknown>): CommunityPost | null {
  if (
    typeof data.authorId !== "string"
    || typeof data.content !== "string"
    || typeof data.author !== "string"
  ) return null;

  const comments = Array.isArray(data.comments)
    ? data.comments.map(parseComment).filter((comment): comment is CommunityComment => comment !== null)
    : [];

  return {
    id,
    author: data.author,
    authorId: data.authorId,
    content: data.content,
    timestamp: (data.timestamp as CommunityPost["timestamp"]) ?? null,
    comments,
  };
}

export function parseLike(postId: string, data: Record<string, unknown>): CommunityLike | null {
  if (typeof data.userId !== "string" || typeof data.postId !== "string") return null;
  return {
    postId: data.postId === postId ? postId : "",
    userId: data.userId,
    createdAt: (data.createdAt as CommunityLike["createdAt"]) ?? null,
  };
}
