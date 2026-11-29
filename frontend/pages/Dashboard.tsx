/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  FileText, 
  IndianRupee,
  Eye, 
  ArrowUpRight, 
  Sparkles,
  Clock,
  BarChart2,
  Plus,
  Layout
} from 'lucide-react';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { recommendationService } from '../services/recommendationService';
import { QuotaErrorBox } from '../components/QuotaErrorBox';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const formatDuration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
};

export default function Dashboard() {
  const { user, profile } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [topPosts, setTopPosts] = useState<any[]>([]);
  const [recommendedPosts, setRecommendedPosts] = useState<any[]>([]);
  const [recLoading, setRecLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState(false);
  const [stats, setStats] = useState({
    totalViews: 0,
    totalPosts: 0,
    avgTime: 0,
    totalRevenue: 0,
  });
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const lastInsightSignature = useRef<string>('');
  const profileId = profile?._id || profile?.id || profile?.uid || '';
  const historyKey = JSON.stringify(profile?.recentHistory || []);

  useEffect(() => {
    let active = true;
    const fetchRecommendations = async () => {
      if (!profileId) return;
      setRecLoading(true);
      setRecommendationError(false);
      try {
        const recentHistory = JSON.parse(historyKey);
        const recommendations = await recommendationService.getPersonalizedRecommendations(profileId, recentHistory);
        if (active) {
          setRecommendedPosts(Array.isArray(recommendations) ? recommendations : []);
        }
      } catch (err) {
        console.error('Failed to load content recommendations:', err);
        if (active) {
          setRecommendedPosts([]);
          setRecommendationError(true);
        }
      } finally {
        if (active) setRecLoading(false);
      }
    };
    if (profileId) {
      fetchRecommendations();
    }
    return () => { active = false; };
  }, [profileId, historyKey]);

  useEffect(() => {
    let active = true;
    const fetchAnalytics = async () => {
      if (!user) return;
      try {
        setError(null);
        const [allPostsData, allOrders] = await Promise.all([
          api.posts.list({ limit: 50 }),
          api.orders.list().catch(() => [])
        ]);
        if (!active) return;

        const postsList = Array.isArray(allPostsData) ? allPostsData : [];
        const ordersList = Array.isArray(allOrders) ? allOrders : [];
        const sortedByViews = [...postsList].sort((a, b) => (b.views || 0) - (a.views || 0));
        setTopPosts(sortedByViews.filter((post) => (post.views || 0) > 0).slice(0, 5));

        let views = 0;
        let totalSeconds = 0;
        postsList.forEach((p: any) => {
          views += (p.views || 0);
          totalSeconds += (p.secondsSpent || 0);
        });

        const revenue = ordersList.reduce((acc: number, o: any) => acc + (o.total || 0), 0);

        setStats({
          totalViews: views,
          totalPosts: postsList.length,
          avgTime: views > 0 ? Math.round(totalSeconds / views) : 0,
          totalRevenue: revenue,
        });

        const categories = [...new Set(postsList.map((p: any) => p.category || 'General'))];
        const categoryData = categories.map(cat => {
          const catPosts = postsList.filter((p: any) => (p.category || 'General') === cat);
          const catViews = catPosts.reduce((acc, p) => acc + (p.views || 0), 0);
          return {
            label: cat,
            value: catViews > 1000 ? (catViews / 1000).toFixed(1) + 'k' : catViews.toString(),
            percent: Math.round((catViews / (views || 1)) * 100) + '%'
          };
        });
        setHistoricalData(categoryData.slice(0, 4));
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
        if (active) setError(err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAnalytics();
    return () => { active = false; };
  }, [user?.uid]);

  const chartData = useMemo(() => topPosts.map(p => ({
    name: (p.title || '').substring(0, 14) + ((p.title || '').length > 14 ? '...' : ''),
    views: p.views || 0,
  })), [topPosts]);

  const [insight, setInsight] = useState({
    title: 'Your next idea',
    text: 'Publish a few articles to see a writing suggestion based on what your readers view most.'
  });

  useEffect(() => {
    if (topPosts.length === 0) return;
    const signature = topPosts.map(p => `${p._id || p.id}:${p.views}`).join('|');
    if (lastInsightSignature.current === signature) return;
    lastInsightSignature.current = signature;

    const generateGrowthInsight = async () => {
      const context = topPosts.map(p => `Post: ${p.title} | Views: ${p.views} | Category: ${p.category}`).join('\n');
      const prompt = `Based on these top performing blog posts, provide a one-sentence growth recommendation for the creator.
      Focus on what they should write next to keep the momentum.
      Context:\n${context}
      
      Return ONLY a JSON object with "title" and "text" fields.
      Example: {"title": "Trending: Minimalism", "text": "Your minimalist design post is peaking; consider a deep dive into Zen interfaces."}`;

      try {
        const { geminiService } = await import('../services/geminiService');
        const aiResponse = await geminiService.generateContent(prompt, 'You are a senior content strategist for a high-end CMS.');
        const cleanJson = aiResponse.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed?.title && parsed?.text) {
          setInsight(parsed);
        }
      } catch {
        setInsight({
          title: 'Keep building your audience',
          text: 'Publish regularly to learn which topics resonate with your readers.'
        });
      }
    };

    generateGrowthInsight();
  }, [topPosts]);

  const readingDepthPosts = useMemo(() => {
    return [...topPosts]
      .sort((a, b) => ((b.secondsSpent || 0) / (b.views || 1)) - ((a.secondsSpent || 0) / (a.views || 1)))
      .slice(0, 4);
  }, [topPosts]);

  if (loading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading dashboard data">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/70 dark:border-stone-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          <div className="lg:col-span-2 h-[360px] bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/70 dark:border-stone-800" />
          <div className="space-y-5">
            <div className="h-[190px] bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/70 dark:border-stone-800" />
            <div className="h-[150px] bg-emerald-950/10 dark:bg-emerald-950/20 rounded-2xl border border-emerald-500/20" />
          </div>
        </div>
      </div>
    );
  }

  const canBuildSites = profile?.role === 'admin' || profile?.role === 'editor';

  return (
    <div className="space-y-6 pb-10">
      {error && <QuotaErrorBox error={error.message || String(error)} />}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white tracking-tight">Site Insights</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 font-medium mt-1">Analyze your website&apos;s performance and audience engagement.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canBuildSites && (
            <Link
              to="/builder"
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Layout size={16} aria-hidden="true" />
              Page Builder
            </Link>
          )}
          <Link
            to="/content"
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Plus size={16} aria-hidden="true" />
            New Article
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[
          { label: 'Views', value: stats.totalViews.toLocaleString(), detail: 'Recent articles', icon: Eye, color: 'text-emerald-600 dark:text-emerald-400', bgColor: 'bg-emerald-50 dark:bg-emerald-950/30' },
          { label: 'Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, detail: 'Recorded orders', icon: IndianRupee, color: 'text-amber-600 dark:text-amber-400', bgColor: 'bg-amber-50 dark:bg-amber-950/30' },
          { label: 'Articles', value: stats.totalPosts.toLocaleString(), detail: 'Latest 50', icon: FileText, color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-950/30' },
          { label: 'Avg. read time', value: formatDuration(stats.avgTime), detail: 'Per view', icon: Clock, color: 'text-indigo-600 dark:text-indigo-400', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03, duration: 0.18 }}
            className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200/80 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <p className="text-stone-500 dark:text-stone-400 text-xs font-semibold uppercase tracking-wider">{stat.label}</p>
              <span className="text-xs font-medium text-stone-400 dark:text-stone-500 whitespace-nowrap">{stat.detail}</span>
            </div>
            <div className="flex items-end justify-between gap-3">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white tracking-tight tabular-nums leading-none">{stat.value}</h3>
              <div className={`w-10 h-10 rounded-xl ${stat.bgColor} flex items-center justify-center ${stat.color} border border-stone-200/40 dark:border-stone-800 shrink-0`}>
                <stat.icon size={18} strokeWidth={2} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Blog Analytics Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-stone-900 p-5 sm:p-7 rounded-2xl border border-stone-200/80 dark:border-stone-800 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 sm:mb-7">
            <div>
              <h3 className="text-lg sm:text-xl font-serif font-bold text-stone-900 dark:text-white">Post Performance</h3>
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mt-0.5">Views across your five most-viewed recent articles</p>
            </div>
          </div>
          <div className="h-56 sm:h-72 w-full overflow-hidden" role={chartData.length > 0 ? 'img' : undefined} aria-label={chartData.length > 0 ? 'Article views chart' : undefined}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#292524' : '#e7e5e4'} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#a8a29e' : '#78716c', fontSize: 11, fontWeight: 600 }}
                    dy={8}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#a8a29e' : '#78716c', fontSize: 11, fontWeight: 600 }}
                    dx={-4}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: isDark ? '1px solid #292524' : '1px solid #e7e5e4',
                      boxShadow: '0 16px 32px -12px rgb(0 0 0 / 0.15)',
                      padding: '10px 14px',
                      background: isDark ? '#1c1917' : '#ffffff'
                    }}
                    itemStyle={{ fontWeight: 700, fontSize: '12px', color: '#10b981' }}
                    labelStyle={{ fontWeight: 700, color: isDark ? '#fff' : '#1c1917', marginBottom: '4px', fontSize: '13px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorViews)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 dark:text-stone-500 text-center px-4">
                <BarChart2 size={36} className="mb-3 opacity-60" />
                <p className="text-sm font-medium text-stone-600 dark:text-stone-400">Your chart will appear after your articles receive views.</p>
                <Link to="/content" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
                  Draft an article <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Analytics Breakdown */}
        <div className="flex flex-col gap-5 sm:gap-6">
          <div className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Longest Read Time</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">Highest engagement per reader</p>
              </div>
              <Clock size={18} className="text-stone-400 dark:text-stone-500 shrink-0" />
            </div>
            <div className="space-y-4 flex-1">
              {readingDepthPosts.length === 0 ? (
                <p className="py-6 text-sm text-stone-500 dark:text-stone-400">Read-time data will appear when readers start viewing your articles.</p>
              ) : readingDepthPosts.map((post, i) => (
                <div key={post._id || post.id} className="space-y-1.5">
                  <div className="flex justify-between items-baseline gap-3">
                    <span className="font-semibold text-stone-800 dark:text-stone-200 truncate text-sm">{post.title}</span>
                    <span className="text-xs font-mono font-medium text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
                      {formatDuration(Math.round((post.secondsSpent || 0) / (post.views || 1)))}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(8, ((post.secondsSpent || 0) / (post.views || 1)) / 180 * 100))}%` }}
                      className={`h-full rounded-full ${i === 0 ? 'bg-emerald-500' : 'bg-stone-400 dark:bg-stone-600'}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-stone-900 dark:bg-emerald-950/30 text-white p-5 sm:p-6 rounded-2xl border border-stone-800 dark:border-emerald-900/40">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center mb-3.5 border border-emerald-500/20">
              <Sparkles size={17} className="text-emerald-400" />
            </div>
            <h3 className="text-lg font-serif font-bold mb-1.5 tracking-tight">{insight.title}</h3>
            <p className="text-stone-300 dark:text-emerald-100/80 text-sm mb-4 leading-relaxed">
              {insight.text}
            </p>
            <Link to="/content" className="w-full bg-white dark:bg-stone-900 text-stone-900 dark:text-emerald-300 font-semibold py-2.5 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 text-sm border border-stone-200 dark:border-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 whitespace-nowrap">
              Create an article <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        <div className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Personalized for You</h3>
            <div className="p-2 bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 rounded-xl">
              <Sparkles size={16} />
            </div>
          </div>
          <div className="divide-y divide-stone-100 dark:divide-stone-800 flex-1">
            {recLoading ? (
              <div className="flex items-center justify-center h-40">
                <div className="w-7 h-7 border-2 border-stone-200 dark:border-stone-800 border-t-emerald-600 rounded-full animate-spin" />
              </div>
            ) : recommendedPosts.length > 0 ? (
              recommendedPosts.map((item) => (
                <div key={item._id || item.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <div className="w-9 h-9 rounded-xl bg-stone-50 dark:bg-stone-950 flex items-center justify-center text-stone-500 dark:text-stone-400 border border-stone-200/60 dark:border-stone-800 shrink-0">
                    <FileText size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">{item.title}</h4>
                    <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">{item.category || 'General'}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10">
                <p className="text-sm text-stone-500 dark:text-stone-400">{recommendationError ? 'Suggestions are temporarily unavailable.' : 'Publish a few articles to get tailored suggestions.'}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200/80 dark:border-stone-800">
          <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white mb-4">Top Performing Content</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {topPosts.length === 0 ? (
              <p className="py-8 text-sm text-stone-500 dark:text-stone-400">Your most-viewed articles will appear here.</p>
            ) : topPosts.slice(0, 4).map((item, i) => (
              <div key={item._id || item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 text-xs font-mono font-bold text-stone-400 dark:text-stone-500 tabular-nums shrink-0">0{i + 1}</span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">{item.title}</h4>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">{(item.views || 0).toLocaleString()} views · {formatDuration(Math.round((item.secondsSpent || 0) / (item.views || 1)))}</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                  #{i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200/80 dark:border-stone-800 md:col-span-2 lg:col-span-1">
          <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white mb-4">Category Distribution</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {historicalData.length === 0 ? (
              <div className="py-8 text-center text-sm text-stone-500 dark:text-stone-400">
                <p className="mb-4">Category views will appear after you publish articles.</p>
                <Link to="/content" className="inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-700 px-4 py-2 text-sm font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">Create an article</Link>
              </div>
            ) : historicalData.map((stat, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-xs font-bold text-stone-600 dark:text-stone-300 shrink-0">
                    {stat.label.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-white truncate">{stat.label}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">{stat.value} total views</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {stat.percent}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
