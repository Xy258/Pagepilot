/**
 * Blog Listing Page
 * Displays a curated feed of published articles with featured and regular layouts.
 */

import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, User, Calendar, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';

export default function Blog() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const data = await api.posts.list({ status: 'published', limit: 20 });
        // MongoDB returns all, we might want to filter on server but let's be sure
        setPosts(data.filter((p: any) => p.status === 'published'));
      } catch (err) {
        console.error('Failed to fetch posts:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 selection:bg-emerald-100 dark:selection:bg-emerald-900 selection:text-emerald-900 dark:selection:text-emerald-100 transition-colors duration-300">
      <header className="border-b border-stone-200/70 dark:border-stone-900 bg-stone-50/90 dark:bg-stone-950/90 backdrop-blur-md sticky top-0 z-30">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <Logo size={26} />
            <span className="text-lg sm:text-xl font-black text-stone-900 dark:text-white tracking-tight font-serif whitespace-nowrap">Page Pilot</span>
          </Link>
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            <Link to="/" className="text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white font-semibold text-sm transition-colors whitespace-nowrap">
              Home
            </Link>
            <Link to="/login" className="bg-stone-900 dark:bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap">
              Workspace
            </Link>
          </div>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20">
        <header className="mb-12 sm:mb-16 text-center">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-[0.2em] mb-3">Editorial Journal</p>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-serif font-black text-stone-900 dark:text-white mb-4 tracking-tight leading-[1.08] text-balance">
            Sculpted <span className="italic font-medium text-emerald-600 dark:text-emerald-400">Stories.</span>
          </h1>
          <p className="text-stone-600 dark:text-stone-300 font-medium max-w-xl mx-auto leading-relaxed text-base sm:text-lg">
            Insights on thoughtful design, digital craftsmanship, and modern publishing workflows.
          </p>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3" role="status" aria-label="Loading blog articles">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-widest">Loading articles...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16 sm:py-20 px-6 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 transition-colors">
             <div className="w-14 h-14 bg-stone-50 dark:bg-stone-800 rounded-2xl flex items-center justify-center mx-auto mb-5 text-stone-400 dark:text-stone-500">
                <Logo size={36} className="grayscale opacity-30" />
             </div>
             <h2 className="text-xl font-serif font-bold text-stone-900 dark:text-white mb-2">No published stories yet</h2>
             <p className="text-stone-500 dark:text-stone-400 text-sm">Check back soon for new articles.</p>
          </div>
        ) : (
          <div className="space-y-16 sm:space-y-20">
            {posts.length > 0 && (
              <motion.article 
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center group bg-white dark:bg-stone-900/70 p-4 sm:p-6 lg:p-8 rounded-3xl border border-stone-200/80 dark:border-stone-800"
              >
                <div className="lg:col-span-7">
                  <Link to={`/blog/${posts[0].slug}`} className="block">
                    <div className="aspect-[16/10] bg-stone-100 dark:bg-stone-900 rounded-2xl overflow-hidden relative border border-stone-200/60 dark:border-stone-800 transition-colors">
                      {posts[0].featuredImage ? (
                        <img src={posts[0].featuredImage} alt={posts[0].title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-stone-50 dark:bg-stone-900">
                          <Logo size={96} className="opacity-10" />
                        </div>
                      )}
                    </div>
                  </Link>
                </div>
                <div className="lg:col-span-5 space-y-4 sm:space-y-5 px-1 sm:px-0">
                  <header>
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs uppercase font-bold tracking-wider mb-3">
                      <span>Featured</span>
                      <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
                      <span>{posts[0].category || 'Craftsmanship'}</span>
                    </div>
                    <Link to={`/blog/${posts[0].slug}`}>
                      <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-stone-900 dark:text-white leading-[1.15] group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors mb-3 text-balance">
                        {posts[0].title}
                      </h2>
                    </Link>
                    <div className="flex flex-wrap items-center gap-4 text-stone-500 dark:text-stone-400 text-xs font-medium">
                       <span className="flex items-center gap-1.5 tabular-nums"><Calendar size={13} /> {posts[0].createdAt ? new Date(posts[0].createdAt).toLocaleDateString() : 'Draft'}</span>
                       <span className="flex items-center gap-1.5"><User size={13} /> {posts[0].authorName || 'Editor Choice'}</span>
                    </div>
                  </header>
                  <div className="text-stone-600 dark:text-stone-300 leading-relaxed text-sm sm:text-base font-sans line-clamp-3 rich-text-content"
                    dangerouslySetInnerHTML={{ __html: posts[0].excerpt || posts[0].content }} 
                  />
                  <Link 
                    to={`/blog/${posts[0].slug}`}
                    className="inline-flex items-center gap-2.5 text-sm text-stone-900 dark:text-white font-bold border-b-2 border-emerald-500 dark:border-emerald-600 pb-0.5 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors group/link"
                  >
                    Read article <ArrowRight size={16} className="group-hover/link:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </motion.article>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 sm:gap-y-14">
              {posts.slice(1).map((post) => (
                <article
                  key={post._id || post.id}
                  className="group flex flex-col"
                >
                  <Link to={`/blog/${post.slug}`} className="flex flex-col flex-1">
                    <div className="aspect-[16/9] bg-stone-100 dark:bg-stone-900 rounded-2xl overflow-hidden mb-5 relative border border-stone-200/70 dark:border-stone-800 transition-colors">
                      {post.featuredImage ? (
                        <img src={post.featuredImage} alt={post.title} className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-stone-50 dark:bg-stone-900">
                          <Logo size={48} className="opacity-10" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2">
                      {post.category || 'Opinion'}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-white mb-2.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors tracking-tight leading-snug text-balance">
                      {post.title}
                    </h2>
                    <div className="text-stone-600 dark:text-stone-400 leading-relaxed text-sm font-sans line-clamp-2 rich-text-content mb-5 flex-1"
                      dangerouslySetInnerHTML={{ __html: post.excerpt || post.content }} 
                    />
                    <div className="flex items-center justify-between pt-4 border-t border-stone-200/70 dark:border-stone-800 transition-colors">
                      <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
                        <span className="w-5 h-5 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 dark:text-stone-500 overflow-hidden shrink-0">
                          {post.authorPhotoURL ? <img src={post.authorPhotoURL} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt="" /> : <User size={11} />}
                        </span>
                        <span className="truncate">{post.authorName || post.authorId?.substring(0, 8) || 'Staff'}</span>
                      </div>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap">
                        Read more <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
