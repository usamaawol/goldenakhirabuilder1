import { motion } from "framer-motion";
import {
  AlertCircle, Check, Edit2, Flag, Heart, MessageCircle, RefreshCw, Send, Trash2, Users, X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { tr } from "@/lib/i18n";
import {
  addComment,
  createPost,
  createReport,
  deleteComment,
  deletePost,
  getPostLikes,
  getPostReactions,
  getPosts,
  likePost,
  toggleReaction,
  unlikePost,
  updatePost,
  type CommunityReaction,
  type Post,
} from "@/lib/communityService";
import {
  CommunityValidationError,
  isCommunityConflictError,
  isCommunityOwnershipError,
} from "@/lib/communityErrors";
import {
  COMMUNITY_FEED_LIMIT,
  COMMUNITY_REPORT_REASONS,
  type CommunityLike,
  type CommunityReportReason,
} from "@/lib/communityTypes";
import {
  canDeleteComment,
  canDeletePost,
  canEditPost,
  countLikes,
  formatCommunityTime,
  isLikedBy,
} from "@/lib/communityValidation";
import { toast } from "sonner";

type Confirmation =
  | { kind: "deletePost"; postId: string }
  | { kind: "deleteComment"; postId: string; commentId: string }
  | { kind: "report"; postId: string };

function withCount(template: string, count: number): string {
  return template.replace("{count}", String(count));
}

const POST_EMOJIS = ["❤️", "👍", "🤲", "🌟", "😊"] as const;
const COMMENT_EMOJIS = ["❤️", "👍", "🤲", "😊"] as const;
const COMPOSER_EMOJIS = ["🤲", "❤️", "🌟", "😊", "🕌", "📖"] as const;

export function maskAuthorName(name: string): string {
  const chars = Array.from(name.trim());
  if (chars.length === 0) return "****";
  if (chars.length <= 2) return `${chars[0]}****`;
  return `${chars[0]}${chars[1]}****${chars[chars.length - 1]}`;
}

export default function CommunityPage() {
  const { user, userData } = useAuth();
  const { t, lang, dir } = useLang();
  const isAdmin = userData?.role === "admin";

  const [posts, setPosts] = useState<Post[]>([]);
  const [likesByPost, setLikesByPost] = useState<Record<string, CommunityLike[]>>({});
  const [reactionsByPost, setReactionsByPost] = useState<Record<string, CommunityReaction[]>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [newPost, setNewPost] = useState("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<{ postId: string; commentId: string; author: string; isOwn: boolean } | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [showCommentsForPost, setShowCommentsForPost] = useState<string | null>(null);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<CommunityReportReason>("spam");
  const [reportDetails, setReportDetails] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [busyPosts, setBusyPosts] = useState<Record<string, boolean>>({});
  const mounted = useRef(true);

  const loadFeed = useCallback(async (initial = false) => {
    if (!mounted.current) return;
    if (initial) setLoading(true);
    else setRefreshing(true);
    setLoadError(false);

    try {
      const feed = await getPosts({ limitCount: COMMUNITY_FEED_LIMIT });
      const likeEntries = await Promise.all(feed.map(async (post) => {
        const [likes, reactions] = await Promise.all([
          getPostLikes(post.id),
          typeof getPostReactions === "function" ? getPostReactions(post.id).catch(() => []) : Promise.resolve([]),
        ]);
        return { postId: post.id, likes, reactions };
      }));
      if (!mounted.current) return;
      setPosts(feed);
      setLikesByPost(Object.fromEntries(likeEntries.map((entry) => [entry.postId, entry.likes])));
      setReactionsByPost(Object.fromEntries(likeEntries.map((entry) => [entry.postId, entry.reactions])));
    } catch (error) {
      console.error("Error loading community feed:", error);
      if (mounted.current) setLoadError(true);
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [user]);

  useEffect(() => {
    mounted.current = true;
    void loadFeed(true);
    return () => {
      mounted.current = false;
    };
  }, [loadFeed]);

  const setBusy = (postId: string, value: boolean) => {
    setBusyPosts((previous) => ({ ...previous, [postId]: value }));
  };

  const errorMessage = (error: unknown, fallback: string): string => {
    if (error instanceof CommunityValidationError) {
      switch (error.code) {
        case "contentRequired":
        case "commentRequired": return t.communityContentRequired;
        case "contentTooLong": return t.communityContentTooLong;
        case "commentTooLong": return t.communityCommentTooLong;
        case "reportDetailsTooLong": return t.communityReportDetailsTooLong;
        case "userIdRequired": return t.communityLoginRequired;
        default: return fallback;
      }
    }
    if (isCommunityOwnershipError(error)) return t.communityNotOwner;
    if (isCommunityConflictError(error)) return t.communityReportDuplicate;
    return fallback;
  };

  const handlePost = async () => {
    if (!user) {
      toast.error(t.communityLoginRequired);
      return;
    }
    if (!userData) {
      toast.error(t.communityProfileLoading);
      return;
    }
    try {
      await createPost(user.uid, userData.name, newPost);
      setNewPost("");
      await loadFeed();
      toast.success(t.communityCreated);
    } catch (error) {
      toast.error(errorMessage(error, t.communityCreateFailed));
      console.error("Post creation error:", error);
    }
  };

  const handleSaveEdit = async (postId: string) => {
    if (!user) return;
    setBusy(postId, true);
    try {
      await updatePost(user.uid, postId, editContent);
      setEditingPostId(null);
      setEditContent("");
      await loadFeed();
      toast.success(t.communityUpdated);
    } catch (error) {
      toast.error(errorMessage(error, t.communityUpdateFailed));
      console.error("Post update error:", error);
    } finally {
      setBusy(postId, false);
    }
  };

  const handleConfirm = async () => {
    if (!confirmation || !user) return;
    const { kind, postId } = confirmation;
    setBusy(postId, true);
    try {
      if (kind === "deletePost") {
        await deletePost(user.uid, postId, isAdmin);
        toast.success(t.communityDeleted);
      } else if (kind === "deleteComment" && "commentId" in confirmation) {
        await deleteComment(user.uid, postId, confirmation.commentId);
        toast.success(t.communityCommentDeleted);
      } else {
        await createReport(postId, user.uid, reportReason, reportDetails);
        setReportingPostId(null);
        setReportDetails("");
        setReportReason("spam");
        toast.success(t.communityReportSent);
      }
      setConfirmation(null);
      await loadFeed();
    } catch (error) {
      const fallback = kind === "deletePost" ? t.communityDeleteFailed
        : kind === "deleteComment" ? t.communityCommentFailed : t.communityReportFailed;
      toast.error(errorMessage(error, fallback));
      console.error("Community action error:", error);
    } finally {
      setBusy(postId, false);
    }
  };

  const handleLike = async (post: Post) => {
    if (!user) {
      toast.error(t.communityLoginRequired);
      return;
    }
    if (busyPosts[post.id]) return;
    const wasLiked = isLikedBy(likesByPost[post.id] ?? [], user.uid);
    setBusy(post.id, true);
    try {
      if (wasLiked) {
        await unlikePost(post.id, user.uid);
        toast.success(t.communityUnlike);
      } else {
        await likePost(post.id, user.uid);
        toast.success(t.communityLike);
      }
      await loadFeed();
    } catch (error) {
      toast.error(wasLiked ? t.communityUnlikeFailed : t.communityLikeFailed);
      console.error("Like error:", error);
    } finally {
      setBusy(post.id, false);
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!user) {
      toast.error(t.communityLoginRequired);
      return;
    }
    setBusy(postId, true);
    try {
      await addComment(user.uid, userData?.name ?? t.communityDefaultAuthor, postId, commentDrafts[postId] ?? "");
      setCommentDrafts((previous) => ({ ...previous, [postId]: "" }));
      setCommentingPostId(null);
      await loadFeed();
      toast.success(t.communityCommentAdded);
    } catch (error) {
      toast.error(errorMessage(error, t.communityCommentFailed));
      console.error("Comment error:", error);
    } finally {
      setBusy(postId, false);
    }
  };

  const handleReplyComment = async () => {
    if (!user || !userData || !replyTarget) return;
    const trimmed = replyDraft.trim();
    if (!trimmed) return;
    const masked = maskAuthorName(replyTarget.author);
    const prefix = replyTarget.isOwn
      ? `↩ @${masked} (${tr(lang, { en: "clarification", ar: "توضيح", om: "ibsaa", am: "ማብራሪያ" })}): `
      : `↩ @${masked}: `;
    setBusy(replyTarget.postId, true);
    try {
      await addComment(user.uid, userData.name, replyTarget.postId, `${prefix}${trimmed}`);
      setReplyDraft("");
      setReplyTarget(null);
      setShowCommentsForPost(replyTarget.postId);
      await loadFeed();
      toast.success(t.communityCommentAdded);
    } catch (error) {
      toast.error(errorMessage(error, t.communityCommentFailed));
      console.error("Reply error:", error);
    } finally {
      setBusy(replyTarget.postId, false);
    }
  };

  const handleReaction = async (
    postId: string,
    targetType: "post" | "comment",
    targetId: string,
    emoji: string,
  ) => {
    if (!user) {
      toast.error(t.communityLoginRequired);
      return;
    }
    if (typeof toggleReaction !== "function") return;
    setBusy(postId, true);
    try {
      await toggleReaction(postId, user.uid, targetType, targetId, emoji);
      const updated = await getPostReactions(postId);
      setReactionsByPost((prev) => ({ ...prev, [postId]: updated }));
    } catch (error) {
      toast.error(errorMessage(error, t.communityLikeFailed));
    } finally {
      setBusy(postId, false);
    }
  };

  const timeLabels = {
    communityTimeNow: t.communityTimeNow,
    communityTimeMinutes: t.communityTimeMinutes,
    communityTimeHours: t.communityTimeHours,
    communityTimeDays: t.communityTimeDays,
  };

  const reasonLabels: Record<CommunityReportReason, string> = {
    spam: t.communityReportReasonSpam,
    abuse: t.communityReportReasonAbuse,
    inappropriate: t.communityReportReasonInappropriate,
    other: t.communityReportReasonOther,
  };

  const confirmationTitle = !confirmation ? ""
    : confirmation.kind === "report" ? t.communityReportTitle
    : confirmation.kind === "deleteComment" ? t.communityDeleteCommentTitle
    : t.communityDeletePostTitle;

  if (!user && !loading) {
    return (
      <div dir={dir} className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
        <div className="rounded-3xl emerald-gradient-bg p-5 mb-4 premium-shadow">
          <p className="text-[10px] font-bold text-ivory/75 uppercase tracking-widest mb-1">{t.islamicEducation ?? "Islamic Education"}</p>
          <h1 className="text-xl font-bold text-ivory flex items-center gap-2">
            <Users size={22} /> {t.community}
          </h1>
        </div>
        <div className="bg-card border border-border rounded-3xl premium-shadow p-8 text-center">
          <Users size={40} className="text-primary/40 mx-auto mb-4" />
          <p className="text-base font-semibold text-foreground mb-2">{t.communityLoginRequired}</p>
          <p className="text-xs text-muted-foreground mb-4">{t.signInToTrack}</p>
          <button
            type="button"
            onClick={() => window.location.assign("/profile")}
            className="px-5 py-2.5 rounded-2xl emerald-gradient-bg text-primary-foreground text-sm font-semibold"
          >
            {t.signIn}
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div dir={dir} data-testid="community-loading" className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <Users size={22} className="text-primary" /> {t.community}
        </h1>
        <div className="bg-card border border-border rounded-3xl premium-shadow p-3 mb-4">
          <div className="h-10 bg-secondary rounded-xl animate-pulse" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="bg-card border border-border rounded-3xl premium-shadow p-4 animate-pulse">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-full bg-secondary" />
                <div className="flex-1">
                  <div className="h-4 bg-secondary rounded w-24 mb-1" />
                  <div className="h-3 bg-secondary rounded w-16" />
                </div>
              </div>
              <div className="h-12 bg-secondary rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div dir={dir} className="min-h-screen pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Emerald header */}
        <div className="rounded-3xl emerald-gradient-bg p-5 mb-4 premium-shadow flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold text-primary-foreground/70 uppercase tracking-widest mb-1">{t.islamicEducation ?? "Islamic Education"}</p>
            <h1 className="text-xl font-bold text-primary-foreground flex items-center gap-2">
              <Users size={22} /> {t.community}
            </h1>
            <p className="text-xs text-primary-foreground/70 mt-1">
              {withCount(t.communityFeedLimit, COMMUNITY_FEED_LIMIT)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadFeed()}
            disabled={refreshing}
            aria-label={t.communityRefresh}
            className="w-10 h-10 rounded-2xl bg-white/20 text-primary-foreground flex items-center justify-center hover:bg-white/30 disabled:opacity-50 shrink-0"
          >
            <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="bg-card border border-border rounded-3xl premium-shadow p-3 mb-4">
          <div className="flex gap-2">
            <input
              data-testid="community-composer"
              value={newPost}
              onChange={(event) => setNewPost(event.target.value)}
              placeholder={t.shareWithCommunity}
              aria-label={t.shareWithCommunity}
              className="flex-1 min-w-0 bg-secondary rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
              onKeyDown={(event) => {
                if (event.key === "Enter") void handlePost();
              }}
              disabled={!user || !userData}
            />
            <button
              type="button"
              data-testid="community-submit"
              onClick={() => void handlePost()}
              disabled={!user || !userData || !newPost.trim()}
              aria-label={t.communityCreated}
              className="w-10 h-10 shrink-0 rounded-xl bg-primary text-primary-foreground flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {COMPOSER_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={!user}
                onClick={() => setNewPost((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${emoji} `)}
                className="px-2 py-0.5 rounded-lg bg-secondary/70 hover:bg-secondary text-xs transition-colors disabled:opacity-40"
                aria-label={`Insert ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
          {!user && <p className="text-[11px] text-muted-foreground mt-2">{t.communityLoginRequired}</p>}
        </div>

        {loadError && (
          <div role="alert" data-testid="community-error" className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 mb-4 flex items-center gap-3">
            <AlertCircle size={18} className="text-destructive shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-foreground">{t.communityLoadError}</p>
              <button
                type="button"
                data-testid="community-retry"
                onClick={() => void loadFeed()}
                className="text-xs font-semibold text-primary mt-1 underline"
              >
                {t.communityRetry}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {posts.map((post, index) => {
            const likedIds = likesByPost[post.id] ?? [];
            const liked = isLikedBy(likedIds, user?.uid);
            const canEdit = canEditPost(post, user?.uid);
            const canDelete = canDeletePost(post, user?.uid, isAdmin);

            return (
              <motion.article
                key={post.id}
                data-testid="community-post"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.3) }}
                className="bg-card border border-border rounded-3xl premium-shadow p-4"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                      {post.author.charAt(0) || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{maskAuthorName(post.author)}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatCommunityTime(post.timestamp, new Date(), timeLabels)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {canEdit && (
                      <button
                        type="button"
                        data-testid="community-edit"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setEditContent(post.content);
                        }}
                        aria-label={t.communityEdit}
                        className="p-1.5 rounded-full text-muted-foreground hover:text-primary hover:bg-secondary"
                      >
                        <Edit2 size={14} />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        data-testid="community-delete"
                        onClick={() => setConfirmation({ kind: "deletePost", postId: post.id })}
                        aria-label={t.communityDelete}
                        className="p-1.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    {!canEdit && (
                      <button
                        type="button"
                        data-testid="community-report"
                        onClick={() => {
                          setReportingPostId(reportingPostId === post.id ? null : post.id);
                          setReportDetails("");
                          setReportReason("spam");
                        }}
                        aria-label={t.communityReport}
                        className="p-1.5 rounded-full text-muted-foreground hover:text-primary hover:bg-secondary"
                      >
                        <Flag size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {editingPostId === post.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(event) => setEditContent(event.target.value)}
                      aria-label={t.communityEdit}
                      className="w-full bg-secondary rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 min-h-[72px]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        data-testid="community-save"
                        onClick={() => void handleSaveEdit(post.id)}
                        disabled={Boolean(busyPosts[post.id])}
                        className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-50"
                      >
                        <Check size={14} /> {t.communitySave}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(null);
                          setEditContent("");
                        }}
                        className="flex-1 py-2 rounded-xl bg-secondary text-foreground text-sm font-medium flex items-center justify-center gap-1"
                      >
                        <X size={14} /> {t.communityCancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-foreground/90 mb-3 whitespace-pre-wrap break-words">
                      {post.content}
                    </p>

                    {reportingPostId === post.id && (
                      <div className="mb-3 p-3 rounded-xl bg-secondary/60 border border-border space-y-2">
                        <p className="text-xs font-semibold text-foreground">{t.communityReportTitle}</p>
                        <label className="block text-[11px] text-muted-foreground">
                          {t.communityReportReason}
                          <select
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value as CommunityReportReason)}
                            className="mt-1 w-full rounded-lg bg-card border border-border px-2 py-2 text-xs text-foreground"
                          >
                            {COMMUNITY_REPORT_REASONS.map((reason) => (
                              <option key={reason} value={reason}>{reasonLabels[reason]}</option>
                            ))}
                          </select>
                        </label>
                        <textarea
                          value={reportDetails}
                          onChange={(event) => setReportDetails(event.target.value)}
                          placeholder={t.communityReportDetails}
                          aria-label={t.communityReportDetails}
                          className="w-full rounded-lg bg-card border border-border px-2 py-2 text-xs text-foreground min-h-[56px]"
                        />
                        <button
                          type="button"
                          onClick={() => setConfirmation({ kind: "report", postId: post.id })}
                          className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
                        >
                          {t.communityReportSubmit}
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
                      <button
                        type="button"
                        data-testid="community-like"
                        onClick={() => void handleLike(post)}
                        disabled={Boolean(busyPosts[post.id]) || !user}
                        aria-label={liked ? t.communityUnlike : t.communityLike}
                        aria-pressed={liked}
                        className={`flex items-center gap-1 text-xs font-medium transition-colors disabled:opacity-50 ${liked ? "text-destructive" : "text-muted-foreground hover:text-primary"}`}
                      >
                        <Heart size={14} fill={liked ? "currentColor" : "none"} />
                        <span>{withCount(t.communityLikes, countLikes(likedIds))}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCommentsForPost(showCommentsForPost === post.id ? null : post.id)}
                        aria-label={t.communityComments}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                      >
                        <MessageCircle size={14} />
                        <span>{withCount(t.communityComments, post.comments.length)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCommentingPostId(commentingPostId === post.id ? null : post.id)}
                        disabled={!user}
                        className="text-xs text-primary hover:text-primary/80 disabled:opacity-50"
                      >
                        {t.communityAddComment}
                      </button>
                    </div>

                    {/* Emoji feeling reactions for post */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {POST_EMOJIS.map((emoji) => {
                        const postReactions = (reactionsByPost[post.id] ?? []).filter(
                          (r) => r.targetType === "post" && r.emoji === emoji,
                        );
                        const active = Boolean(user && postReactions.some((r) => r.userId === user.uid));
                        return (
                          <button
                            key={emoji}
                            type="button"
                            disabled={!user || Boolean(busyPosts[post.id])}
                            onClick={() => void handleReaction(post.id, "post", post.id, emoji)}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors disabled:opacity-50 ${
                              active
                                ? "bg-primary/15 border-primary/40 text-primary font-semibold"
                                : "bg-secondary/50 border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <span>{emoji}</span>
                            {postReactions.length > 0 && <span className="tabular-nums">{postReactions.length}</span>}
                          </button>
                        );
                      })}
                    </div>

                    {commentingPostId === post.id && (
                      <div className="mt-3 flex gap-2">
                        <input
                          value={commentDrafts[post.id] ?? ""}
                          onChange={(event) => setCommentDrafts((previous) => ({ ...previous, [post.id]: event.target.value }))}
                          placeholder={t.communityCommentPlaceholder}
                          aria-label={t.communityCommentPlaceholder}
                          className="flex-1 min-w-0 bg-secondary rounded-xl px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void handleAddComment(post.id);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => void handleAddComment(post.id)}
                          disabled={Boolean(busyPosts[post.id])}
                          className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                        >
                          {t.communityCommentSubmit}
                        </button>
                      </div>
                    )}

                    {showCommentsForPost === post.id && post.comments.length > 0 && (
                      <div className="mt-3 space-y-2 ps-3 border-s-2 border-primary/20">
                        {post.comments.map((comment) => {
                          const isReply = comment.text.startsWith("↩ ");
                          const isOwnComment = Boolean(user && comment.authorId === user.uid);
                          const commentReactions = (reactionsByPost[post.id] ?? []).filter(
                            (r) => r.targetType === "comment" && r.targetId === comment.id,
                          );
                          return (
                            <div
                              key={comment.id}
                              className={`bg-secondary/50 rounded-xl p-2 ${isReply ? "ms-4 border-s-2 border-primary/30" : ""}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 shrink-0 rounded-full bg-primary/15 flex items-center justify-center text-[10px] font-bold text-primary">
                                    {comment.author.charAt(0) || "?"}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-foreground truncate">{maskAuthorName(comment.author)}</p>
                                    <p className="text-[9px] text-muted-foreground">
                                      {formatCommunityTime(comment.timestamp, new Date(), timeLabels)}
                                    </p>
                                  </div>
                                </div>
                                {canDeleteComment(comment, user?.uid) && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmation({ kind: "deleteComment", postId: post.id, commentId: comment.id })}
                                    aria-label={t.communityDelete}
                                    className="p-1 rounded-full text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-foreground/90 ps-8 whitespace-pre-wrap break-words">{comment.text}</p>

                              {/* Comment reactions + Reply / Clarify */}
                              <div className="flex flex-wrap items-center gap-1.5 ps-8 mt-1.5">
                                {COMMENT_EMOJIS.map((emoji) => {
                                  const matching = commentReactions.filter((r) => r.emoji === emoji);
                                  const active = Boolean(user && matching.some((r) => r.userId === user.uid));
                                  return (
                                    <button
                                      key={emoji}
                                      type="button"
                                      disabled={!user || Boolean(busyPosts[post.id])}
                                      onClick={() => void handleReaction(post.id, "comment", comment.id, emoji)}
                                      aria-pressed={active}
                                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] border transition-colors disabled:opacity-50 ${
                                        active
                                          ? "bg-primary/15 border-primary/40 text-primary font-semibold"
                                          : "bg-card/70 border-border text-muted-foreground hover:text-foreground"
                                      }`}
                                    >
                                      <span>{emoji}</span>
                                      {matching.length > 0 && <span className="tabular-nums">{matching.length}</span>}
                                    </button>
                                  );
                                })}
                                {user && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyTarget({
                                        postId: post.id,
                                        commentId: comment.id,
                                        author: comment.author,
                                        isOwn: isOwnComment,
                                      });
                                      setReplyDraft("");
                                    }}
                                    className="text-[10px] font-medium text-primary hover:underline ms-1"
                                  >
                                    {isOwnComment
                                      ? tr(lang, { en: "Clarify / Reply", ar: "توضيح / رد", om: "Ibsi / Deebisi", am: "አብራራ / መልስ" })
                                      : tr(lang, { en: "Reply", ar: "رد", om: "Deebisi", am: "መልስ" })}
                                  </button>
                                )}
                              </div>

                              {replyTarget?.commentId === comment.id && replyTarget.postId === post.id && (
                                <div className="mt-2 ps-8 flex gap-1.5">
                                  <input
                                    value={replyDraft}
                                    onChange={(e) => setReplyDraft(e.target.value)}
                                    placeholder={
                                      isOwnComment
                                        ? tr(lang, { en: "Clarify your comment...", ar: "وضّح تعليقك...", om: "Yaada kee ibsi...", am: "አስተያየትዎን ያብራሩ..." })
                                        : tr(lang, {
                                            en: `Reply to ${maskAuthorName(comment.author)}...`,
                                            ar: `رد على ${maskAuthorName(comment.author)}...`,
                                            om: `${maskAuthorName(comment.author)} f deebisi...`,
                                            am: `ለ${maskAuthorName(comment.author)} መልስ ስጥ...`,
                                          })
                                    }
                                    className="flex-1 min-w-0 bg-card border border-border rounded-xl px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") void handleReplyComment();
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleReplyComment()}
                                    disabled={Boolean(busyPosts[post.id]) || !replyDraft.trim()}
                                    className="px-2.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-[11px] font-semibold disabled:opacity-50"
                                  >
                                    {t.communityCommentSubmit}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </motion.article>
            );
          })}
        </div>

        {posts.length === 0 && !loadError && (
          <div data-testid="community-empty" className="text-center py-10">
            <p className="text-muted-foreground text-sm">{t.communityEmpty}</p>
          </div>
        )}
      </motion.div>

      {confirmation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmationTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm bg-card border border-border rounded-3xl premium-shadow p-5">
            <h2 className="text-base font-bold text-foreground">{confirmationTitle}</h2>
            <p className="text-sm text-muted-foreground mt-2">
              {confirmation.kind === "report" ? t.communityReportConfirmBody
                : confirmation.kind === "deleteComment" ? t.communityDeleteCommentBody
                : t.communityDeletePostBody}
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="px-4 py-2 rounded-xl bg-secondary text-foreground text-sm font-medium"
              >
                {t.communityCancel}
              </button>
              <button
                type="button"
                data-testid="community-confirm"
                onClick={() => void handleConfirm()}
                className={`px-4 py-2 rounded-xl text-sm font-medium text-primary-foreground ${confirmation.kind === "report" ? "bg-primary" : "bg-destructive"}`}
              >
                {confirmation.kind === "report" ? t.communityReportSubmit : t.communityDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
