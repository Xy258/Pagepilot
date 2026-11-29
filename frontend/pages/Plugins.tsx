/**
 * Plugin Marketplace Page
 * Displays available and installed modular extensions for the platform.
 */

import { Plug, Plus, Shield, Zap, ExternalLink, Settings, Loader2, X, Code2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { api } from '../lib/api';

export default function Plugins() {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useNotifications();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [showDevModal, setShowDevModal] = useState(false);

  const availablePlugins = [
    { id: 'ai-optimizer', name: 'AI Image Optimizer', dev: 'Page Pilot', desc: 'Automatically optimizes and compresses images using AI algorithms for faster load times.' },
    { id: 'analytics-pro', name: 'Analytics Pro', dev: 'MetricFlow', desc: 'Advanced real-time analytics and engagement metrics for your published articles and pages.' },
    { id: 'social-connect', name: 'Social Connect', dev: 'Nexus', desc: 'Sync your content automatically with Instagram, Twitter, and LinkedIn.' },
    { id: 'newsletter-forge', name: 'Newsletter Forge', dev: 'Page Pilot', desc: 'Build and send clean newsletters directly from your content dashboard.' },
  ];

  useEffect(() => {
    if (profile) {
      setLoading(false);
    }
  }, [profile]);

  const togglePlugin = async (pluginId: string) => {
    if (!profile) {
      toast('Sign In Required', 'Please sign in to install or manage extensions.', 'warning');
      return;
    }
    setProcessing(pluginId);
    try {
      const currentPlugins = profile.plugins || [];
      const isInstalled = currentPlugins.includes(pluginId);

      const updatedPlugins = isInstalled
        ? currentPlugins.filter((id: string) => id !== pluginId)
        : [...currentPlugins, pluginId];

      const userId = profile._id || profile.id;
      if (!userId) {
        throw new Error('User ID is missing from profile');
      }

      await api.users.update(userId, { plugins: updatedPlugins });
      await refreshProfile();
      const pluginName = availablePlugins.find((p) => p.id === pluginId)?.name || 'Extension';
      toast(
        isInstalled ? 'Extension Uninstalled' : 'Extension Installed',
        isInstalled ? `${pluginName} was removed from your workspace.` : `${pluginName} is now active in your sidebar.`,
        'success'
      );
    } catch (error: any) {
      console.error('Plugin action failed:', error);
      toast('Extension Error', error?.message || 'Could not update extension status.', 'error');
    } finally {
      setProcessing(null);
    }
  };

  const installedPlugins = profile?.plugins || [];

  return (
    <div className="space-y-6 sm:space-y-8 pb-12 font-display">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-1">Plugin Marketplace</h2>
          <p className="text-stone-500 dark:text-stone-400 text-sm">Extend your workspace capabilities with modular extensions.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowDevModal(true)}
          className="bg-stone-900 dark:bg-emerald-600 text-white min-h-[44px] px-5 py-2.5 rounded-xl sm:rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors text-xs uppercase tracking-wider shadow-sm whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Code2 size={16} /> Developer Mode
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4" role="status" aria-label="Loading plugins">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
          <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Loading extensions...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {availablePlugins.map((plugin, i) => {
            const isInstalled = installedPlugins.includes(plugin.id);
            const isProcessing = processing === plugin.id;

            return (
              <motion.div
                key={plugin.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.2 }}
                className="bg-white dark:bg-stone-900 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm hover:shadow-lg dark:hover:shadow-black/30 transition-all group overflow-hidden relative flex flex-col"
              >
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/40 transition-colors shrink-0">
                    <Plug size={24} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold ${
                      isInstalled
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}>
                      {isInstalled ? 'Installed' : 'Available'}
                    </span>
                    {isInstalled && (
                      <button
                        type="button"
                        onClick={() => navigate(`/plugin/${plugin.id}`)}
                        aria-label={`Open ${plugin.name}`}
                        title={`Open ${plugin.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white rounded-xl transition-colors border border-stone-200/70 dark:border-stone-700"
                      >
                        <Settings size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white mb-1">{plugin.name}</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 font-semibold mb-3">by {plugin.dev}</p>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed mb-6 text-sm flex-1">{plugin.desc}</p>

                <button
                  type="button"
                  onClick={() => togglePlugin(plugin.id)}
                  disabled={isProcessing}
                  className={`w-full min-h-[44px] py-3 rounded-xl sm:rounded-2xl font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${
                    isInstalled
                      ? 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400'
                      : 'bg-stone-900 dark:bg-emerald-600 text-white hover:bg-emerald-600 dark:hover:bg-emerald-500'
                  }`}
                >
                  {isProcessing ? <Loader2 size={16} className="animate-spin" /> : (isInstalled ? <Zap size={16} /> : <Plus size={16} />)}
                  {isInstalled ? 'Uninstall Extension' : 'Install Now'}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      <div className="bg-emerald-900 dark:bg-emerald-950 rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-10 text-white overflow-hidden relative mt-8 border border-emerald-800/60 shadow-sm">
        <div className="relative z-10 max-w-lg">
          <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-5 border border-emerald-400/20">
            <Shield size={24} className="text-emerald-300" />
          </div>
          <h3 className="text-2xl md:text-3xl font-serif font-bold mb-3 leading-tight">Build Custom Modules</h3>
          <p className="text-emerald-100/90 mb-6 leading-relaxed text-sm sm:text-base">
            Page Pilot uses a modular extension architecture. Create internal tools or workflow integrations using our extension SDK.
          </p>
          <button
            type="button"
            onClick={() => setShowDevModal(true)}
            className="inline-flex items-center justify-center gap-2 bg-white text-emerald-950 min-h-[44px] px-6 py-3 rounded-xl sm:rounded-2xl font-bold transition-colors hover:bg-emerald-50 text-xs uppercase tracking-wider whitespace-nowrap"
          >
            Developer Documentation <ExternalLink size={16} />
          </button>
        </div>
        <div className="hidden md:flex absolute right-0 top-0 bottom-0 w-1/2 items-center justify-center overflow-hidden pointer-events-none">
          <Shield size={240} className="text-emerald-700/15" />
          <Plug size={96} className="absolute text-emerald-400/20" />
        </div>
      </div>

      <AnimatePresence>
        {showDevModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDevModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-lg bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl p-6 sm:p-7 z-10"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Code2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Extension SDK</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">Modular Page Pilot integration spec</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDevModal(false)}
                  aria-label="Close developer dialog"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-4">
                Extensions register route modules under <code className="font-mono text-xs bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded">/plugin/:id</code> and persist per-workspace activation via the user profile <code className="font-mono text-xs bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded">plugins</code> array.
              </p>
              <pre className="p-4 rounded-2xl bg-stone-950 text-emerald-300 font-mono text-xs overflow-x-auto mb-6">
{`export const pluginManifest = {
  id: 'custom-module',
  name: 'Custom Module',
  mountPath: '/plugin/custom-module',
  permissions: ['posts:read', 'media:read'],
};`}
              </pre>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowDevModal(false)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-stone-900 dark:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
