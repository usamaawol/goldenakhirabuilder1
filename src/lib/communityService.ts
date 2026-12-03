import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { CommunityConflictError, CommunityOwnershipError, CommunityValidationError } from "./communityErrors";
import {
  buildReportId,
  canDeleteComment,
  normalizeAuthorName,
  normalizeCommentText,
  normalizePostContent,
  normalizeReportInput,
  normalizeUserId,
  parseLike,
  parsePost,
  sortPostsChronologically,
} from "./communityValidation";
import {
  COMMUNITY_FEED_LIMIT,
  COMMUNITY_LIKE_LIMIT,
  COMMUNITY_MAX_COMMENTS,
  type CommunityComment,
  type CommunityLike,
  type CommunityPost,
  type CommunityReportReason,
} from "./communityTypes";

/** Backwards-compatible aliases for existing imports. */
export type Post = CommunityPost;
export type Comment = CommunityComment;

const POSTS = "posts";
const POST_REPORTS = "postReports";

function clampLimit(requested: number | undefined, maximum: number): number {
  const value = Math.floor(requested ?? maximum);
  return Math.min(maximum, Math.max(1, Number.isFinite(value) ? value : maximum));
}

export async function createPost(userId: string, authorName: string, content: string): Promise<string> {
  const ownerId = normalizeUserId(userId);
  const cleanContent = normalizePostContent(content);

  const created = await addDoc(collection(db, POSTS), {
    author: normalizeAuthorName(authorName),
    authorId: ownerId,
    content: cleanContent,
    timestamp: serverTimestamp(),
    comments: [],
  });
  return created.id;
}

/**
 * Newest-first, capped feed. Author display names come from the validated snapshot on the
 * post rather than reading whole user documents, so private profile fields are never exposed
 * to the community feed.
 *
 * Silently returns an empty array only for Firestore permission/auth errors, so the UI
 * can show a sign-in prompt rather than an error banner. All other errors (network, quota,
 * internal) are re-thrown so the caller can display a retryable error state.
 */
export async function getPosts(options: { limitCount?: number } = {}): Promise<CommunityPost[]> {
  try {
    const feedQuery = query(
      collection(db, POSTS),
      orderBy("timestamp", "desc"),
      limit(clampLimit(options.limitCount, COMMUNITY_FEED_LIMIT)),
    );
    const snapshot = await getDocs(feedQuery);
    const posts = snapshot.docs
      .map((postDoc) => parsePost(postDoc.id, postDoc.data()))
      .filter((post): post is CommunityPost => post !== null);
    return sortPostsChronologically(posts);
  } catch (error) {
    // Only swallow Firestore permission / unauthenticated errors.
    // Network failures, quota errors, and other unexpected errors are re-thrown
    // so the UI shows a retryable error banner rather than silently hiding the failure.
    const code = (error as { code?: string })?.code ?? "";
    if (code === "permission-denied" || code === "unauthenticated") {
      console.warn("getPosts: Firestore permission denied (user may not be authenticated).", code);
      return [];
    }
    throw error;
  }
}

export async function updatePost(userId: string, postId: string, content: string): Promise<void> {
  const ownerId = normalizeUserId(userId);
  const cleanContent = normalizePostContent(content);
  const postRef = doc(db, POSTS, postId);
  const snapshot = await getDoc(postRef);
  if (!snapshot.exists()) throw new Error("Post not found");

  const post = parsePost(postId, snapshot.data() as Record<string, unknown>);
  if (!post) throw new Error("Post not found");
  if (post.authorId !== ownerId) throw new CommunityOwnershipError();

  await updateDoc(postRef, { content: cleanContent });
}

export async function deletePost(userId: string, postId: string, isAdmin = false): Promise<void> {
  const ownerId = normalizeUserId(userId);
  const postRef = doc(db, POSTS, postId);
  const snapshot = await getDoc(postRef);
  if (!snapshot.exists()) throw new Error("Post not found");

  const post = parsePost(postId, snapshot.data() as Record<string, unknown>);
  if (!post) throw new Error("Post not found");
  if (post.authorId !== ownerId && !isAdmin) throw new CommunityOwnershipError();

  await deleteDoc(postRef);
}

export async function addComment(userId: string, authorName: string, postId: string, text: string): Promise<void> {
  const commenterId = normalizeUserId(userId);
  const cleanText = normalizeCommentText(text);
  const postRef = doc(db, POSTS, postId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(postRef);
    if (!snapshot.exists()) throw new Error("Post not found");
    const post = parsePost(postId, snapshot.data() as Record<string, unknown>);
    if (!post) throw new Error("Post not found");
    if (post.comments.length >= COMMUNITY_MAX_COMMENTS) {
      throw new CommunityValidationError("commentLimitReached");
    }

    const comment: CommunityComment = {
      id: `comment_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      author: normalizeAuthorName(authorName),
      authorId: commenterId,
      text: cleanText,
      timestamp: new Date().toISOString(),
    };
    transaction.update(postRef, { comments: [...post.comments, comment] });
  });
}

export async function deleteComment(userId: string, postId: string, commentId: string): Promise<void> {
  const commenterId = normalizeUserId(userId);
  const postRef = doc(db, POSTS, postId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(postRef);
    if (!snapshot.exists()) throw new Error("Post not found");
    const post = parsePost(postId, snapshot.data() as Record<string, unknown>);
    if (!post) throw new Error("Post not found");

    const comment = post.comments.find((item) => item.id === commentId);
    if (!comment) throw new Error("Comment not found");
    if (!canDeleteComment(comment, commenterId) && post.authorId !== commenterId) {
      throw new CommunityOwnershipError();
    }

    transaction.update(postRef, { comments: post.comments.filter((item) => item.id !== commentId) });
  });
}

/** Like identities are the source of truth; no mutable counter is stored on the post.
 *  Permission errors return an empty array (the post is still shown without a like count).
 *  Other errors are re-thrown. */
export async function getPostLikes(postId: string): Promise<CommunityLike[]> {
  try {
    const likesQuery = query(
      collection(db, POSTS, postId, "likes"),
      limit(clampLimit(COMMUNITY_LIKE_LIMIT, COMMUNITY_LIKE_LIMIT)),
    );
    const snapshot = await getDocs(likesQuery);
    return snapshot.docs
      .map((likeDoc) => parseLike(postId, likeDoc.data()))
      .filter((like): like is CommunityLike => like !== null && like.postId === postId);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "permission-denied" || code === "unauthenticated") {
      console.warn("getPostLikes: permission denied for post", postId);
      return [];
    }
    throw err;
  }
}

export async function likePost(postId: string, userId: string): Promise<void> {
  const likerId = normalizeUserId(userId);
  const likeRef = doc(db, POSTS, postId, "likes", likerId);
  const snapshot = await getDoc(likeRef);
  if (snapshot.exists()) return;

  await setDoc(likeRef, {
    postId,
    userId: likerId,
    createdAt: serverTimestamp(),
  });
}

export async function unlikePost(postId: string, userId: string): Promise<void> {
  const likerId = normalizeUserId(userId);
  const likeRef = doc(db, POSTS, postId, "likes", likerId);
  const snapshot = await getDoc(likeRef);
  if (!snapshot.exists()) return;

  await deleteDoc(likeRef);
}

export interface CommunityReaction {
  id: string;
  targetType: "post" | "comment";
  targetId: string;
  userId: string;
  emoji: string;
}

export async function getPostReactions(postId: string): Promise<CommunityReaction[]> {
  try {
    const snapshot = await getDocs(
      query(collection(db, POSTS, postId, "comments"), limit(COMMUNITY_LIKE_LIMIT)),
    );
    const reactions: CommunityReaction[] = [];
    for (const d of snapshot.docs) {
      const data = d.data();
      if (data?.author !== "reaction" || typeof data.content !== "string" || typeof data.authorId !== "string") continue;
      if (data.content.startsWith("post:")) {
        const emoji = data.content.slice(5);
        if (emoji) reactions.push({ id: d.id, targetType: "post", targetId: postId, userId: data.authorId, emoji });
      } else if (data.content.startsWith("comment:")) {
        const rest = data.content.slice(8);
        const sep = rest.lastIndexOf(":");
        if (sep > 0) {
          const commentId = rest.slice(0, sep);
          const emoji = rest.slice(sep + 1);
          if (commentId && emoji) reactions.push({ id: d.id, targetType: "comment", targetId: commentId, userId: data.authorId, emoji });
        }
      }
    }
    return reactions;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "permission-denied" || code === "unauthenticated") return [];
    throw err;
  }
}

export async function toggleReaction(
  postId: string,
  userId: string,
  targetType: "post" | "comment",
  targetId: string,
  emoji: string,
): Promise<void> {
  const reactorId = normalizeUserId(userId);
  const docId = targetType === "post"
    ? `react_post_${reactorId}`
    : `react_comment_${targetId}_${reactorId}`;
  const content = targetType === "post"
    ? `post:${emoji}`
    : `comment:${targetId}:${emoji}`;
  const ref = doc(db, POSTS, postId, "comments", docId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const existing = snap.data()?.content;
    if (existing === content) {
      await deleteDoc(ref);
    } else {
      await updateDoc(ref, {
        content,
        timestamp: new Date().toISOString(),
      });
    }
    return;
  }
  await setDoc(ref, {
    authorId: reactorId,
    postId,
    author: "reaction",
    content,
    timestamp: new Date().toISOString(),
  });
}

/** Reports are append-only for clients; moderation fields are controlled by rules. */
export async function createReport(
  postId: string,
  reporterId: string,
  reason: string,
  details: string,
): Promise<void> {
  const ownerId = normalizeUserId(reporterId);
  const clean = normalizeReportInput(reason, details);
  const reportId = buildReportId(postId, ownerId);
  const reportRef = doc(db, POST_REPORTS, reportId);
  const snapshot = await getDoc(reportRef);
  if (snapshot.exists()) throw new CommunityConflictError();

  await setDoc(reportRef, {
    id: reportId,
    postId,
    reporterId: ownerId,
    reason: clean.reason as CommunityReportReason,
    details: clean.details,
    status: "open",
    createdAt: serverTimestamp(),
  });
}
