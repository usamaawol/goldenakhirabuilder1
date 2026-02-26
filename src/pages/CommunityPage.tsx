import { motion } from "framer-motion";
import { Users, MessageCircle, Send, Trash2, Edit2, X, Check } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { createPost, getPosts, updatePost, deletePost, addComment, deleteComment, type Post } from "@/lib/communityService";
import { toast } from "sonner";

export default function CommunityPage() {
  const { user, userData } = useAuth();
  const { t } = useLang();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [showCommentsForPost, setShowCommentsForPost] = useState<string | null>(null);

  const isAdmin = userData?.role === "admin";

  useEffect(() => {
    let isMounted = true;
    
    const loadPostsData = async () => {
      try {
        const data = await getPosts();
        if (isMounted) {
          setPosts(data);
          setLoading(false);
        }
      } catch (error) {
        console.error("Error loading posts:", error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadPostsData();
    
    return () => {
      isMounted = false;
    };
  }, []);

  const loadPosts = async () => {
    try {
      const data = await getPosts();
      setPosts(data);
    } catch (error) {
      console.error("Error reloading posts:", error);
    }
  };

  const handlePost = async () => {
    if (!newPost.trim()) {
      toast.error("Please write something");
      return;
    }
    
    if (!user) {
      toast.error("Please login first");
      return;
    }
    
    if (!userData) {
      toast.error("Loading user data...");
      return;
    }
    
    try {
      await createPost(user.uid, userData.name || "User", newPost);
      setNewPost("");
      await loadPosts();
      toast.success("Post created!");
    } catch (error) {
      console.error("Post creation error:", error);
      toast.error("Failed to create post");
    }
  };

  const handleEdit = (post: Post) => {
    setEditingPostId(post.id);
    setEditContent(post.content);
  };

  const handleSaveEdit = async (postId: string) => {
    if (!editContent.trim()) return;
    
    try {
      await updatePost(postId, editContent);
      setEditingPostId(null);
      setEditContent("");
      await loadPosts();
      toast.success("Post updated!");
    } catch (error) {
      toast.error("Failed to update post");
      console.error(error);
    }
  };

  const handleCancelEdit = () => {
    setEditingPostId(null);
    setEditContent("");
  };

  const handleDelete = async (postId: string) => {
    try {
      await deletePost(postId);
      await loadPosts();
      toast.success("Post deleted!");
    } catch (error) {
      toast.error("Failed to delete post");
      console.error(error);
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!commentText.trim() || !user) return;
    
    try {
      await addComment(postId, user.uid, commentText);
      setCommentText("");
      setCommentingPostId(null);
      await loadPosts();
      toast.success("Comment added!");
    } catch (error) {
      toast.error("Failed to add comment");
      console.error(error);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      await deleteComment(postId, commentId);
      await loadPosts();
      toast.success("Comment deleted!");
    } catch (error) {
      toast.error("Failed to delete comment");
      console.error(error);
    }
  };

  const toggleComments = (postId: string) => {
    setShowCommentsForPost(showCommentsForPost === postId ? null : postId);
  };

  const getTimeAgo = (timestamp: any) => {
    if (!timestamp) return "now";
    
    let date: Date;
    if (timestamp.toDate) {
      // Firestore Timestamp
      date = timestamp.toDate();
    } else if (typeof timestamp === 'string') {
      // ISO string
      date = new Date(timestamp);
    } else {
      date = new Date(timestamp);
    }
    
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return "now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <Users size={22} className="text-primary" /> {t.community}
        </h1>
        <div className="card-elevated mb-4">
          <div className="h-10 bg-secondary rounded-xl animate-pulse" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-elevated animate-pulse">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-secondary" />
                <div className="flex-1">
                  <div className="h-4 bg-secondary rounded w-24 mb-1" />
                  <div className="h-3 bg-secondary rounded w-16" />
                </div>
              </div>
              <div className="h-12 bg-secondary rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <Users size={22} className="text-primary" /> {t.community}
        </h1>

        <div className="card-elevated mb-4">
          <div className="flex gap-2">
            <input value={newPost} onChange={e => setNewPost(e.target.value)}
              placeholder={t.shareWithCommunity}
              className="flex-1 bg-secondary rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
              onKeyDown={e => e.key === "Enter" && handlePost()}
              disabled={!user || !userData} />
            <button onClick={handlePost}
              disabled={!user || !userData || !newPost.trim()}
              className="w-10 h-10 rounded-xl gold-gradient-bg flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed">
              <Send size={16} className="text-primary-foreground" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {posts.map((post, i) => (
            <motion.div key={post.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }} className="card-elevated">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full gold-gradient-bg flex items-center justify-center text-xs font-bold text-primary-foreground">
                    {post.author.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{post.author}</p>
                    <p className="text-[10px] text-muted-foreground">{getTimeAgo(post.timestamp)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {post.authorId === user?.uid && (
                    <button onClick={() => handleEdit(post)}
                      className="text-muted-foreground hover:text-primary transition-colors p-1">
                      <Edit2 size={14} />
                    </button>
                  )}
                  {(post.authorId === user?.uid || isAdmin) && (
                    <button onClick={() => handleDelete(post.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              
              {editingPostId === post.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full bg-secondary rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 min-h-[60px]"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleSaveEdit(post.id)}
                      className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1">
                      <Check size={14} /> Save
                    </button>
                    <button onClick={handleCancelEdit}
                      className="flex-1 py-2 rounded-lg bg-secondary text-foreground text-sm font-medium flex items-center justify-center gap-1">
                      <X size={14} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm text-foreground/90 mb-3">{post.content}</p>
                  
                  {/* Comment Button */}
                  <div className="flex items-center gap-3 pt-2 border-t border-border">
                    <button 
                      onClick={() => toggleComments(post.id)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      <MessageCircle size={14} />
                      <span>{post.comments?.length || 0} {post.comments?.length === 1 ? 'Comment' : 'Comments'}</span>
                    </button>
                    <button 
                      onClick={() => setCommentingPostId(commentingPostId === post.id ? null : post.id)}
                      className="text-xs text-primary hover:text-primary/80 transition-colors"
                    >
                      Add Comment
                    </button>
                  </div>

                  {/* Add Comment Input */}
                  {commentingPostId === post.id && (
                    <div className="mt-3 flex gap-2">
                      <input
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1 bg-secondary rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                        onKeyDown={(e) => e.key === "Enter" && handleAddComment(post.id)}
                      />
                      <button
                        onClick={() => handleAddComment(post.id)}
                        className="px-3 py-2 rounded-lg gold-gradient-bg text-primary-foreground text-xs font-medium"
                      >
                        Post
                      </button>
                    </div>
                  )}

                  {/* Comments List */}
                  {showCommentsForPost === post.id && post.comments && post.comments.length > 0 && (
                    <div className="mt-3 space-y-2 pl-4 border-l-2 border-primary/20">
                      {post.comments.map((comment) => (
                        <div key={comment.id} className="bg-secondary/50 rounded-lg p-2">
                          <div className="flex items-start justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                                {comment.author.charAt(0)}
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-foreground">{comment.author}</p>
                                <p className="text-[9px] text-muted-foreground">{getTimeAgo(comment.timestamp)}</p>
                              </div>
                            </div>
                            {comment.authorId === user?.uid && (
                              <button
                                onClick={() => handleDeleteComment(post.id, comment.id)}
                                className="text-muted-foreground hover:text-destructive transition-colors p-1"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-foreground/90 pl-8">{comment.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          ))}
        </div>

        {posts.length === 0 && (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No posts yet. Be the first to share!</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
