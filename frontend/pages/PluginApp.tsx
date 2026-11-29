import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { LineChart, Mail, AlertCircle, BarChart3, Users, MousePointerClick, Send, Instagram, Twitter, Linkedin, ArrowLeft } from 'lucide-react';

export default function PluginApp() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { toast } = useNotifications();

  if (!profile?.plugins?.includes(id || '')) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-28 text-stone-500 dark:text-stone-400 text-center">
        <AlertCircle size={44} className="mb-4 text-stone-300 dark:text-stone-600" />
        <h2 className="text-xl font-bold text-stone-900 dark:text-white mb-2">Extension Not Installed</h2>
        <p className="text-sm mb-6">You need to install this extension from the Plugin Marketplace first.</p>
        <Link
          to="/plugins"
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap"
        >
          <ArrowLeft size={14} /> Browse Marketplace
        </Link>
      </div>
    );
  }

  // Analytics Pro
  if (id === 'analytics-pro') {
    return (
      <div className="space-y-6 sm:space-y-8 font-display pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-1">Analytics Pro</h2>
            <p className="text-stone-500 dark:text-stone-400 text-sm">Real-time engagement and audience metrics.</p>
          </div>
          <Link
            to="/plugins"
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors self-start whitespace-nowrap"
          >
            <ArrowLeft size={14} /> All Extensions
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {[
            { label: 'Total Visitors', value: '124.5K', change: '+12%', icon: Users },
            { label: 'Avg. Session', value: '4m 32s', change: '+4%', icon: BarChart3 },
            { label: 'Bounce Rate', value: '24.1%', change: '-2%', icon: MousePointerClick }
          ].map((stat, i) => (
            <div key={i} className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col justify-between min-h-[152px]">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-stone-50 dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300">
                  <stat.icon size={20} />
                </div>
                <span className={`text-xs font-bold tabular-nums ${stat.change.startsWith('+') ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {stat.change}
                </span>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white tabular-nums">{stat.value}</p>
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mt-0.5">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 p-6 sm:p-8 min-h-[260px] flex flex-col items-center justify-center text-stone-500 dark:text-stone-400 text-center">
          <LineChart size={40} className="opacity-40 mb-3" />
          <p className="text-sm font-medium text-stone-600 dark:text-stone-400">Detailed audience breakdown will appear as traffic accumulates.</p>
        </div>
      </div>
    );
  }

  // Newsletter Forge
  if (id === 'newsletter-forge') {
    return (
      <div className="space-y-6 sm:space-y-8 font-display pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-1">Newsletter Forge</h2>
            <p className="text-stone-500 dark:text-stone-400 text-sm">Design and broadcast your stories to subscribers.</p>
          </div>
          <button
            type="button"
            onClick={() => toast('Draft Ready', 'Select an article in Content & Articles to send as a newsletter.', 'info')}
            className="bg-stone-900 dark:bg-emerald-600 text-white min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors flex items-center gap-2 self-start whitespace-nowrap"
          >
            <Send size={16} /> New Broadcast
          </button>
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 p-5 sm:p-8 shadow-sm">
          <h3 className="text-lg font-bold text-stone-900 dark:text-white mb-5">Recent Campaigns</h3>
          <div className="space-y-3">
            {[
              { title: 'The Artisan Weekly - Issue #42', date: 'Oct 24, 2026', opens: '45%', status: 'Sent' },
              { title: 'New Collection Announcement', date: 'Oct 18, 2026', opens: '52%', status: 'Sent' },
              { title: 'Holiday Special Preview', date: 'Draft', opens: '-', status: 'Draft' }
            ].map((camp, i) => (
              <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors border border-stone-200/70 dark:border-stone-800">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Mail size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-stone-900 dark:text-white truncate">{camp.title}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">{camp.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6 justify-between sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Open Rate</p>
                    <p className="font-bold text-stone-900 dark:text-white tabular-nums">{camp.opens}</p>
                  </div>
                  <span className={`text-xs font-bold ${
                    camp.status === 'Sent'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}>
                    {camp.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Social Connect
  if (id === 'social-connect') {
    return (
      <div className="space-y-6 sm:space-y-8 font-display pb-12">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-1">Social Connect</h2>
          <p className="text-stone-500 dark:text-stone-400 text-sm">Synchronize your published stories across social channels.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {[
            { platform: 'Instagram', icon: Instagram, color: 'text-pink-600 dark:text-pink-400', bg: 'bg-pink-50 dark:bg-pink-950/40', connected: true },
            { platform: 'Twitter', icon: Twitter, color: 'text-sky-500 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-950/40', connected: true },
            { platform: 'LinkedIn', icon: Linkedin, color: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40', connected: false }
          ].map((social, i) => (
            <div key={i} className="bg-white dark:bg-stone-900 p-6 sm:p-7 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col items-center text-center">
              <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${social.bg} ${social.color} flex items-center justify-center mb-4`}>
                <social.icon size={28} />
              </div>
              <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-2">{social.platform}</h3>
              <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 flex-1">
                {social.connected ? 'Account synchronized. Cross-posting enabled.' : 'Not connected. Connect to enable auto-sharing.'}
              </p>
              <button
                type="button"
                onClick={() => toast(
                  `${social.platform}`,
                  social.connected ? `${social.platform} cross-posting settings are up to date.` : `OAuth credentials are required to link ${social.platform}.`,
                  'info'
                )}
                className={`w-full min-h-[44px] py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                  social.connected
                    ? 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700'
                    : 'bg-stone-900 dark:bg-emerald-600 text-white hover:bg-stone-800 dark:hover:bg-emerald-500'
                }`}
              >
                {social.connected ? 'Manage Sync' : 'Connect Account'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full py-20 text-stone-500 dark:text-stone-400 text-center px-4">
      <AlertCircle size={44} className="mb-4 text-stone-400 dark:text-stone-500" />
      <h2 className="text-xl font-bold text-stone-900 dark:text-white mb-2">Extension Ready</h2>
      <p className="text-sm mb-6">This module operates automatically in the background across your workspace.</p>
      <Link
        to="/plugins"
        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors"
      >
        <ArrowLeft size={14} /> Back to Marketplace
      </Link>
    </div>
  );
}
