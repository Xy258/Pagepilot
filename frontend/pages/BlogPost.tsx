/**
 * Blog Post Detail View
 * Renders full article content with interactive features like comments and sharing.
 */

import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, User, Share2, Check, MessageSquare, Send, BarChart2, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import { formatDistanceToNow } from 'date-fns';

const safeFormatDistanceToNow = (date: any) => {
  if (!date) return 'just now';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'just now';
    return formatDistanceToNow(d, { addSuffix: true });
  } catch (e) {
    return 'just now';
  }
};

export default function BlogPost() {
  const { slug } = useParams();
  const { profile, user } = useAuth();
  const { toast } = useNotifications();
  const navigate = useNavigate();
  const [post, setPost] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchPost = async () => {
    try {
      const data = await api.posts.get(slug!);
      if (data) {
        setPost(data);
      }
    } catch (err) {
      console.error('Failed to fetch post:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPost();
  }, [slug]);

  useEffect(() => {
    if (!post?._id) return;

    const actualId = post._id;

    // Track view — skip if the viewer is the author
    const isAuthor = user && (post.authorId === user.uid || post.authorId === user._id || post.authorId === user.id);
    const trackView = async () => {
      if (isAuthor) return;
      try {
        await api.posts.trackView(actualId);

        // Add to user's history if logged in
        if (profile) {
           const userId = profile._id || profile.id;
           const visitData = {
            postId: actualId,
            title: post.title,
            category: post.category,
            visitedAt: new Date().toISOString()
          };
          
          const updatedHistory = [...(profile.recentHistory || []), visitData].slice(-10);
          await api.users.update(userId, { recentHistory: updatedHistory });
        }
      } catch (err) {
        console.error("Tracking view error:", err);
      }
    };
    trackView();

    // Track time spent
    const startTime = Date.now();
    return () => {
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);
      if (timeSpent > 2) {
        api.posts.trackTime(actualId, timeSpent).catch(err => console.error("Tracking time error:", err));
      }
    };
  }, [post?._id]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !profile || !post?._id) return;

    setIsSubmitting(true);
    try {
      await api.posts.addComment(post._id, {
        content: newComment,
        authorName: profile.displayName || profile.email?.split('@')[0] || 'Anonymous',
        authorAvatar: profile.avatarUrl || profile.photoURL || '',
      });
      setNewComment('');
      fetchPost(); // Refresh post to get new comments
    } catch (err) {
      console.error('Failed to post comment:', err);
      toast('Comment Failed', 'Could not post your comment. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!profile || !user || !replyContent.trim()) return;

    setIsSubmittingReply(true);
    try {
      const replyData = {
        authorId: user.uid,
        authorName: profile.displayName || profile.email?.split('@')[0],
        authorAvatar: profile.avatarUrl || profile.photoURL,
        content: replyContent.trim(),
      };

      const updatedPost = await api.posts.addReply(post._id || post.id, commentId, replyData);
      setPost(updatedPost);
      setReplyingTo(null);
      setReplyContent('');
    } catch (err) {
      console.error('Failed to post reply:', err);
      toast('Reply Failed', 'Could not post your reply. Please try again.', 'error');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex flex-col items-center justify-center gap-4 transition-colors duration-300">
        <Loader2 className="w-12 h-12 text-emerald-600 animate-spin" />
        <p className="text-xs font-bold text-stone-400 dark:text-stone-600 uppercase tracking-widest">Gathering the elements...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex flex-col items-center justify-center p-8 text-center text-stone-900 dark:text-white font-display transition-colors duration-300">
        <Logo size={120} className="mb-8 opacity-20" />
        <h1 className="text-4xl font-serif font-bold mb-4">Post Not Found</h1>
        <p className="text-stone-500 dark:text-stone-400 mb-8 max-w-md">The story you're looking for has drifted away into the digital forest.</p>
        <Link to="/blog" className="bg-stone-900 dark:bg-white text-white dark:text-stone-950 px-8 py-3 rounded-2xl font-bold uppercase tracking-widest text-sm hover:bg-stone-800 dark:hover:bg-stone-100 transition-all">Return to Library</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 selection:bg-emerald-100 dark:selection:bg-emerald-900 selection:text-emerald-900 dark:selection:text-emerald-100 transition-colors duration-300">
      <header className="border-b border-stone-200/70 dark:border-stone-900 bg-stone-50/90 dark:bg-stone-950/90 backdrop-blur-md sticky top-0 z-30">
        <nav className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <Logo size={26} />
            <span className="text-lg sm:text-xl font-black text-stone-900 dark:text-white tracking-tight font-serif whitespace-nowrap">Page Pilot</span>
          </Link>
          <div className="flex items-center gap-4 shrink-0">
            <Link to="/blog" className="text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap">
              <ArrowLeft size={15} /> All stories
            </Link>
          </div>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <motion.header 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 sm:mb-14 text-center max-w-3xl mx-auto"
        >
          <div className="flex items-center justify-center gap-2.5 mb-5 text-xs font-bold uppercase tracking-widest">
            <span className="text-emerald-700 dark:text-emerald-400">
              {post.category || 'Stories'}
            </span>
            <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
            <span className="text-stone-500 dark:text-stone-400 font-semibold tabular-nums">
              {Math.max(1, Math.round((post.content || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length / 200))} min read
            </span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-serif font-black text-stone-900 dark:text-white leading-[1.08] mb-8 tracking-tight transition-colors text-balance">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 py-6 sm:py-8 border-y border-stone-200/80 dark:border-stone-800 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 dark:text-stone-500 overflow-hidden border border-stone-200/70 dark:border-stone-700 transition-colors shrink-0">
                {post.authorPhotoURL ? (
                  <img src={post.authorPhotoURL} referrerPolicy="no-referrer" alt={post.authorName || 'Author'} className="w-full h-full object-cover" />
                ) : (
                  <User size={20} />
                )}
              </div>
              <div className="text-left font-sans">
                <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider leading-none mb-1">Written by</p>
                <p className="text-sm font-bold text-stone-900 dark:text-stone-100 leading-none">{post.authorName || 'Page Pilot Team'}</p>
              </div>
            </div>
            <div className="hidden sm:block w-px h-7 bg-stone-200 dark:bg-stone-800" />
            <div className="text-left font-sans">
                <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider leading-none mb-1">Published</p>
                <p className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100 leading-none">
                  {post.createdAt ? new Date(post.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Draft'}
                </p>
            </div>
            <div className="hidden sm:block w-px h-7 bg-stone-200 dark:bg-stone-800" />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  setCopiedLink(true);
                  toast('Link Copied', 'Article URL copied to your clipboard.', 'success');
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                aria-label="Copy article link"
                title="Share link"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors active:scale-95 flex items-center justify-center border border-stone-200 dark:border-stone-800 shadow-xs"
              >
                {copiedLink ? <Check size={17} className="text-emerald-600 dark:text-emerald-400" /> : <Share2 size={17} />}
              </button>
              {user && post.authorId === user.uid && (
                <button
                  type="button"
                  onClick={() => navigate('/content')}
                  aria-label="Edit in Content & Articles"
                  title="Edit in Content & Articles"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors active:scale-95 flex items-center justify-center border border-stone-200 dark:border-stone-800 shadow-xs"
                >
                  <BarChart2 size={17} />
                </button>
              )}
            </div>
          </div>
        </motion.header>

        {post.featuredImage && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            className="aspect-[16/9] sm:aspect-[21/10] bg-stone-100 dark:bg-stone-900 rounded-2xl sm:rounded-3xl overflow-hidden mb-10 sm:mb-12 shadow-lg shadow-stone-200/60 dark:shadow-black/30 border border-stone-200/70 dark:border-stone-800"
          >
            <img src={post.featuredImage} alt={post.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </motion.div>
        )}

        <article className="max-w-3xl mx-auto quill-container">
          <div className="bg-white dark:bg-stone-900 p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
            <div 
              className="ql-editor rich-text-content"
              dangerouslySetInnerHTML={{ __html: post.content }} 
            />
          </div>
          <style>{`
            .quill-container .ql-editor {
              padding: 0;
              color: #1c1917;
              line-height: 1.75;
              font-size: clamp(1rem, 1.5vw, 1.125rem);
            }
            .dark .quill-container .ql-editor {
              color: #e7e5e4;
            }
            .quill-container .ql-editor h1 { font-family: var(--font-serif); font-size: clamp(1.75rem, 3vw, 2.25rem); font-weight: 700; margin-bottom: 1.25rem; line-height: 1.2; }
            .quill-container .ql-editor h2 { font-family: var(--font-serif); font-size: clamp(1.4rem, 2.5vw, 1.75rem); font-weight: 700; margin-top: 2rem; margin-bottom: 0.85rem; line-height: 1.25; }
            .quill-container .ql-editor h3 { font-family: var(--font-serif); font-size: 1.25rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 0.65rem; }
            .quill-container .ql-editor p { margin-bottom: 1.15rem; }
            .quill-container .ql-editor blockquote { padding-left: 1.25rem; font-style: italic; color: #57534e; margin: 1.75rem 0; opacity: 0.9; }
            .dark .quill-container .ql-editor blockquote { color: #a8a29e; }
            .quill-container .ql-editor img { border-radius: 1rem; max-width: 100%; height: auto; margin: 1.5rem auto; }
            .quill-container .ql-editor a { color: #059669; text-decoration: underline; text-underline-offset: 2px; }
            .dark .quill-container .ql-editor a { color: #34d399; }
          `}</style>
        </article>

        {/* Comment Section */}
        <section className="max-w-3xl mx-auto mt-14 sm:mt-16 pt-10 border-t border-stone-200 dark:border-stone-800 transition-colors">
          <div className="flex items-center gap-3 mb-7">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <MessageSquare size={18} />
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-white">Conversations</h2>
            <span className="text-stone-500 dark:text-stone-400 font-medium tabular-nums">({post.comments?.length || 0})</span>
          </div>

          {profile ? (
            <form onSubmit={handleSubmitComment} className="mb-10">
              <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all shadow-xs">
                <textarea 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share your thoughts..."
                  className="w-full h-24 bg-transparent text-stone-700 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none resize-none text-sm sm:text-[15px] leading-relaxed font-medium"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden border border-stone-200/70 dark:border-stone-700 shrink-0">
                      {(profile.avatarUrl || profile.photoURL) && <img src={profile.avatarUrl || profile.photoURL} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" />}
                    </div>
                    <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 truncate">Posting as {profile.displayName || profile.email?.split('@')[0]}</span>
                  </div>
                  <button 
                    disabled={isSubmitting || !newComment.trim()}
                    className="bg-stone-900 dark:bg-emerald-600 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors disabled:opacity-50 active:scale-95 whitespace-nowrap"
                  >
                    {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <><Send size={14} /> Post Comment</>}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="p-6 sm:p-8 bg-stone-100/80 dark:bg-stone-900 rounded-2xl text-center mb-10 border border-stone-200/70 dark:border-stone-800 transition-colors">
              <p className="text-sm text-stone-600 dark:text-stone-300 font-medium mb-4">Sign in to join the conversation.</p>
              <Link to="/login" className="inline-flex bg-stone-900 dark:bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-xs font-bold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap">
                Sign in to comment
              </Link>
            </div>
          )}

          <div className="space-y-6">
            <AnimatePresence mode="popLayout">
              {(post.comments || []).map((comment: any, i: number) => (
                <motion.div 
                  key={comment._id || i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="flex gap-3 sm:gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-stone-900 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 border border-emerald-200/50 dark:border-stone-800 overflow-hidden">
                    {comment.authorAvatar ? (
                      <img src={comment.authorAvatar} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" />
                    ) : (
                      <User size={18} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                       <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate">{comment.authorName}</h4>
                       <span className="text-xs font-medium text-stone-500 dark:text-stone-400 whitespace-nowrap tabular-nums">
                         {safeFormatDistanceToNow(comment.createdAt)}
                       </span>
                    </div>
                    <div className="text-sm sm:text-[15px] text-stone-700 dark:text-stone-300 leading-relaxed bg-white dark:bg-stone-900 p-4 rounded-2xl rounded-tl-sm border border-stone-200/70 dark:border-stone-800 shadow-xs">
                      {comment.content}
                    </div>
                    {profile && (
                      <button 
                        type="button"
                        onClick={() => { setReplyingTo(replyingTo === (comment._id || i) ? null : (comment._id || i)); setReplyContent(''); }}
                        className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        Reply
                      </button>
                    )}

                    <AnimatePresence>
                      {replyingTo === (comment._id || i) && (
                        <motion.form 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          onSubmit={(e) => handleSubmitReply(e, comment._id || i)} 
                          className="mt-3"
                        >
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              value={replyContent}
                              onChange={(e) => setReplyContent(e.target.value)}
                              placeholder="Write a reply..."
                              className="flex-1 min-w-0 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-stone-900 dark:text-white"
                            />
                            <button 
                              disabled={isSubmittingReply || !replyContent.trim()}
                              className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
                            >
                              {isSubmittingReply ? '...' : 'Reply'}
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-4 space-y-3 pl-4 sm:pl-6">
                        {comment.replies.map((reply: any, ri: number) => (
                          <div key={reply._id || ri} className="flex gap-3">
                            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-stone-900 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 border border-emerald-200/50 dark:border-stone-800 overflow-hidden">
                              {reply.authorAvatar ? (
                                <img src={reply.authorAvatar} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" />
                              ) : (
                                <User size={14} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                 <h4 className="text-xs font-bold text-stone-900 dark:text-white truncate">{reply.authorName}</h4>
                                 <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 whitespace-nowrap tabular-nums">{safeFormatDistanceToNow(reply.createdAt)}</span>
                              </div>
                              <div className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed bg-white dark:bg-stone-900 p-3.5 rounded-2xl rounded-tl-sm border border-stone-200/70 dark:border-stone-800">
                                {reply.content}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {(post.comments || []).length === 0 && (
              <div className="text-center py-12">
                 <div className="w-11 h-11 bg-stone-100 dark:bg-stone-900 rounded-xl flex items-center justify-center mx-auto mb-3 text-stone-400 dark:text-stone-500 border border-stone-200/70 dark:border-stone-800">
                    <MessageSquare size={18} />
                 </div>
                <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">No comments yet. Be the first to share a thought.</p>
              </div>
            )}
          </div>
        </section>

        <footer className="max-w-3xl mx-auto mt-16 pt-10 border-t border-stone-200 dark:border-stone-800 text-center">
            <div className="p-8 sm:p-10 bg-stone-900 dark:bg-stone-900 border border-stone-800 rounded-3xl text-white">
                <Logo size={40} className="mx-auto mb-5 opacity-80" />
                <h3 className="text-2xl font-serif font-bold mb-2">Enjoyed this article?</h3>
                <p className="text-stone-300 mb-6 max-w-sm mx-auto text-sm leading-relaxed">Sign in to your workspace to publish stories, customize pages, and engage with readers.</p>
                <Link to="/login" className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-emerald-500 transition-colors text-sm inline-flex items-center whitespace-nowrap">
                  Open workspace
                </Link>
            </div>
        </footer>
      </main>
    </div>
  );
}
