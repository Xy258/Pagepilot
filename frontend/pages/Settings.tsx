/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { 
  Globe, 
  Palette, 
  Settings as SettingsIcon, 
  Shield, 
  Bell, 
  Key,
  Save,
  Check,
  ChevronRight,
  Plus,
  User,
  Camera,
  Mail,
  User as UserIcon,
  Briefcase,
  MapPin,
  Link as LinkIcon,
  ExternalLink,
  Cpu,
  Zap,
  Loader2,
  X,
  Trash2,
  CreditCard,
  Target,
  BadgePercent,
  IndianRupee,
  Sun,
  Moon,
  MessageSquare,
  CheckCircle,
  ThumbsUp,
  Bug,
  Lightbulb,
  History,
  Activity,
  Terminal,
  Clock,
  Sparkles,
  Bot
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications } from '../contexts/NotificationContext';

export default function Settings() {
  const { profile, user, logout, refreshProfile } = useAuth();
  const { theme: appTheme, toggleTheme, palette, setPalette } = useTheme();
  const { toast } = useNotifications();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showPurgeLocalModal, setShowPurgeLocalModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [digitalResilience, setDigitalResilience] = useState(() => {
    return localStorage.getItem('digitalResilience') !== 'false';
  });

  const [siteName, setSiteName] = useState('Artisan Workshop');
  const [siteDescription, setSiteDescription] = useState('');
  const [languages, setLanguages] = useState(['English', 'French']);
  const [theme, setTheme] = useState(palette || 'Natural');
  const [timezone, setTimezone] = useState('UTC');
  const [primaryColor, setPrimaryColor] = useState('#10b981');
  const [accentColor, setAccentColor] = useState('#064e3b');
  const [aiProvider, setAiProvider] = useState<'gemini' | 'openai' | 'groq'>('gemini');
  const [notificationToggles, setNotificationToggles] = useState({
    email: true,
    system: true,
    marketing: false
  });

  const [pricingPlans, setPricingPlans] = useState([
    { id: '1', name: 'Apprentice', price: 0, interval: 'month', features: ['1 Workshop', 'Basic AI', 'Community Support'] },
    { id: '2', name: 'Artisan', price: 2999, interval: 'month', features: ['5 Workshops', 'Pro AI Sculptor', 'Priority Support', 'Custom Domains'] },
    { id: '3', name: 'Master', price: 9999, interval: 'month', features: ['Unlimited Workshops', 'Neural Prime Engine', '24/7 Concierge', 'White-label'] }
  ]);

  // Profile State
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [website, setWebsite] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  
  // Feedback State
  const [feedbackType, setFeedbackType] = useState<'bug' | 'feature' | 'general' | 'praise'>('general');
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState<any[]>([]);
  const [adminLogs, setAdminLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  
  const [planToDelete, setPlanToDelete] = useState<number | null>(null);

  useEffect(() => {
    if (profile?.role === 'admin' && activeTab === 'audit') {
      const fetchLogs = async () => {
        setLogsLoading(true);
        try {
          const list = await api.adminLogs.list();
          setAdminLogs(list || []);
        } catch (err) {
          console.error('Failed to fetch logs:', err);
        } finally {
          setLogsLoading(false);
        }
      };
      fetchLogs();
    }
  }, [profile, activeTab]);

  useEffect(() => {
    if (profile?.role === 'admin' && activeTab === 'security') {
      const fetchFeedback = async () => {
        try {
          const list = await api.feedback.list();
          setAdminFeedback(list || []);
        } catch (err) {
          console.error('Failed to fetch feedback:', err);
        }
      };
      fetchFeedback();
    }
  }, [profile, activeTab]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      setOccupation(profile.occupation || profile.jobTitle || '');
      setWebsite(profile.website || '');
      setAvatarUrl(profile.avatarUrl || '');
    }
  }, [profile]);

  useEffect(() => {
    const fetchSiteSettings = async () => {
      try {
        const data = await api.settings.get();
        if (data) {
          setSiteName(data.siteName || 'My Sculpted Site');
          setSiteDescription(data.siteDescription || '');
          setLanguages(data.languages || ['English', 'French']);
          setTheme(data.theme || 'Natural');
          setTimezone(data.timezone || 'UTC');
          setPrimaryColor(data.primaryColor || '#10b981');
          setAccentColor(data.accentColor || '#064e3b');
          setAiProvider(data.aiProvider || 'gemini');
          setNotificationToggles(data.notificationToggles || { email: true, system: true, marketing: false });
          if (data.pricingPlans) setPricingPlans(data.pricingPlans);
        }
      } catch (err) {
        console.error('Failed to fetch site settings:', err);
      }
    };
    fetchSiteSettings();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      if (activeTab === 'site') {
        await api.settings.update({
          siteName,
          siteDescription,
          languages,
          theme,
          timezone,
          primaryColor,
          accentColor,
          aiProvider,
          notificationToggles,
          pricingPlans
        });
        await api.adminLogs.record('Update Site Settings', `Global workshop settings updated. Site name: ${siteName}`);
      } else if (activeTab === 'pricing') {
        await api.settings.update({ pricingPlans });
        await api.adminLogs.record('Update Pricing Strategy', 'Administrative modification of monetization tiers.');
      } else if ((activeTab === 'profile' || activeTab === 'notifications') && profile) {
        const userId = profile._id || profile.id;
        await api.users.update(userId, {
          displayName,
          bio,
          location,
          occupation,
          jobTitle: occupation,
          website,
          avatarUrl,
          notificationToggles
        });
        await refreshProfile();
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await api.media.upload(file);
      setAvatarUrl(response.url);
    } catch (err) {
      console.error('Avatar upload failed:', err);
      toast('Upload Failed', 'Avatar upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSendFeedback = async () => {
    if (!feedbackMessage.trim()) return;
    setFeedbackSending(true);
    try {
      await api.feedback.send({
        type: feedbackType,
        subject: feedbackSubject,
        message: feedbackMessage
      });
      setFeedbackSent(true);
      setFeedbackMessage('');
      setFeedbackSubject('');
      setTimeout(() => setFeedbackSent(false), 3000);
    } catch (err) {
      console.error('Failed to send feedback:', err);
      toast('Send Failed', 'Failed to send feedback. Please try again.', 'error');
    } finally {
      setFeedbackSending(false);
    }
  };

  const menuItems = [
    { id: 'profile', label: 'My Profile', icon: User, roles: ['admin', 'editor', 'author', 'viewer'] },
    { id: 'appearance', label: 'Appearance', icon: Palette, roles: ['admin', 'editor', 'author', 'viewer'] },
    { id: 'notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'editor', 'author', 'viewer'] },
    { id: 'feedback', label: 'Feedback', icon: MessageSquare, roles: ['admin', 'editor', 'author', 'viewer'] },
    { id: 'site', label: 'Site Settings', icon: Globe, roles: ['admin', 'editor'] },
    { id: 'pricing', label: 'Pricing Plans', icon: CreditCard, roles: ['admin'] },
    { id: 'audit', label: 'Audit Trail', icon: History, roles: ['admin'] },
    { id: 'security', label: 'Security & System', icon: Shield, roles: ['admin'] }
  ];

  const role = profile?.role || 'author';
  const filteredMenuItems = menuItems.filter(item => item.roles.includes(role));

  const handleSeed = async () => {
    setLoading(true);
    try {
       await api.system.seed();
       await api.adminLogs.record('Emergency System Seed', 'Triggered global system seed to populate environment artifacts.');
       setSaved(true);
       setTimeout(() => setSaved(false), 2000);
       toast('Workspace Seeded', 'Sample content has been populated across your workspace.', 'success');
    } catch (err) {
      console.error('Seed failed:', err);
      toast('Seed Unavailable', 'System is already seeded or you lack permission.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 max-w-6xl pb-16">
      <nav aria-label="Settings sections" className="w-full lg:w-64 shrink-0 space-y-1.5">
        <div className="px-1 lg:px-3 mb-3 lg:mb-5">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-white mb-0.5">Preferences</h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Workspace &amp; account settings</p>
        </div>
        <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
          {filteredMenuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 lg:px-4 lg:py-3 rounded-xl lg:rounded-2xl transition-colors whitespace-nowrap shrink-0 lg:w-full min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeTab === item.id 
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm' 
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/70 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 lg:gap-3">
                <item.icon size={17} className={activeTab === item.id ? 'text-emerald-400 dark:text-emerald-600' : 'text-stone-400 dark:text-stone-500'} />
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
              <ChevronRight size={15} className={`hidden lg:block transition-opacity ${activeTab === item.id ? 'opacity-90' : 'opacity-0'}`} />
            </button>
          ))}
        </div>
      </nav>

      <div className="flex-1 bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden flex flex-col min-h-[520px] transition-colors">
        <AnimatePresence>
          {planToDelete !== null && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPlanToDelete(null)}
                className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.96, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0, y: 12 }}
                className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Trash2 size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete Pricing Tier</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">This action cannot be undone</p>
                  </div>
                </div>

                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                  Are you sure you want to remove the <span className="font-bold text-stone-900 dark:text-white">{pricingPlans[planToDelete]?.name || 'selected'}</span> pricing tier?
                </p>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPricingPlans(pricingPlans.filter((_, i) => i !== planToDelete));
                      setPlanToDelete(null);
                    }}
                    className="flex-1 bg-rose-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors"
                  >
                    Delete Tier
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanToDelete(null)}
                    className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        <div className="p-5 sm:p-8 lg:p-10 flex-1 overflow-y-auto custom-scrollbar">
          {activeTab === 'appearance' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Appearance</h2>
                <p className="text-stone-600 dark:text-stone-400 text-sm">Choose your preferred workspace theme across sessions.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <button 
                  type="button"
                  onClick={() => appTheme === 'dark' && toggleTheme()}
                  className={`p-6 sm:p-7 rounded-2xl sm:rounded-3xl border transition-colors text-left relative ${
                    appTheme === 'light' 
                      ? 'border-emerald-600 bg-white dark:bg-stone-900 shadow-sm ring-1 ring-emerald-600/20' 
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 text-stone-600 dark:text-stone-400 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${
                    appTheme === 'light' ? 'bg-emerald-600 text-white' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                  }`}>
                    <Sun size={24} />
                  </div>
                  <h3 className={`text-lg font-bold mb-1.5 ${appTheme === 'light' ? 'text-stone-900' : 'text-stone-700 dark:text-stone-300'}`}>Light Mode</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">High clarity and crisp contrast for daytime writing and layout editing.</p>
                  {appTheme === 'light' && (
                    <div className="absolute top-5 right-5 bg-emerald-600 text-white rounded-full p-1">
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}
                </button>

                <button 
                  type="button"
                  onClick={() => appTheme === 'light' && toggleTheme()}
                  className={`p-6 sm:p-7 rounded-2xl sm:rounded-3xl border transition-colors text-left relative ${
                    appTheme === 'dark' 
                      ? 'border-emerald-500 bg-stone-950 shadow-sm ring-1 ring-emerald-500/20' 
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${
                    appTheme === 'dark' ? 'bg-emerald-500 text-stone-950' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                  }`}>
                    <Moon size={24} />
                  </div>
                  <h3 className={`text-lg font-bold mb-1.5 ${appTheme === 'dark' ? 'text-white' : 'text-stone-700 dark:text-stone-300'}`}>Dark Mode</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">Low-glare dark surface palette designed to reduce eye strain at night.</p>
                  {appTheme === 'dark' && (
                    <div className="absolute top-5 right-5 bg-emerald-500 text-stone-950 rounded-full p-1">
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Notification Preferences</h2>
                <p className="text-stone-600 dark:text-stone-400 text-sm">Choose how updates and alerts are delivered to your workspace.</p>
              </div>

              <div className="space-y-4">
                {[
                  { id: 'email', label: 'Email Notifications', desc: 'Important workspace updates and team activity summaries.' },
                  { id: 'system', label: 'System Alerts', desc: 'Security notifications, role updates, and service health alerts.' },
                  { id: 'marketing', label: 'Product Updates', desc: 'Release notes, guides, and editorial tips.' }
                ].map((type) => {
                  const enabled = notificationToggles[type.id as keyof typeof notificationToggles];
                  return (
                    <div key={type.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200/70 dark:border-stone-700/80 transition-colors">
                      <div>
                        <p className="font-bold text-stone-900 dark:text-white mb-0.5">{type.label}</p>
                        <p className="text-xs text-stone-600 dark:text-stone-400">{type.desc}</p>
                      </div>
                      <button 
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={type.label}
                        onClick={() => setNotificationToggles(prev => ({ ...prev, [type.id]: !prev[type.id as keyof typeof prev] }))}
                        className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${enabled ? 'bg-emerald-600' : 'bg-stone-300 dark:bg-stone-700'}`}
                      >
                        <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Share Feedback</h2>
                <p className="text-stone-600 dark:text-stone-400 text-sm">Help us improve PagePilot. Your notes go directly to the product team.</p>
              </div>

              <div className="bg-stone-50 dark:bg-stone-800/50 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-stone-200/70 dark:border-stone-700/80 space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'bug', label: 'Bug Report', icon: Bug, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-500/10' },
                    { id: 'feature', label: 'New Idea', icon: Lightbulb, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' },
                    { id: 'general', label: 'Thoughts', icon: MessageSquare, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10' },
                    { id: 'praise', label: 'Praise', icon: ThumbsUp, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFeedbackType(item.id as any)}
                      className={`p-4 rounded-2xl border transition-colors flex flex-col items-center gap-2.5 min-h-[44px] ${
                        feedbackType === item.id 
                          ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm' 
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-700'
                      }`}
                    >
                      <div className={`p-2.5 rounded-xl ${feedbackType === item.id ? 'bg-white/15 dark:bg-black/10' : `${item.bg} ${item.color}`}`}>
                        <item.icon size={18} />
                      </div>
                      <span className="text-xs font-semibold whitespace-nowrap">{item.label}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Subject (Optional)</label>
                    <input 
                      type="text" 
                      value={feedbackSubject}
                      onChange={(e) => setFeedbackSubject(e.target.value)}
                      placeholder="Brief summary of your feedback..."
                      className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white" 
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Message</label>
                    <textarea 
                      value={feedbackMessage}
                      onChange={(e) => setFeedbackMessage(e.target.value)}
                      placeholder="Share your experience, feature requests, or report issues encountered..."
                      className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white h-36 resize-none" 
                    />
                  </div>
                  
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={handleSendFeedback}
                      disabled={feedbackSending || !feedbackMessage.trim()}
                      className={`w-full sm:w-auto px-7 py-3 min-h-[44px] rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
                        feedbackSent 
                          ? 'bg-emerald-600 text-white' 
                          : 'bg-stone-900 dark:bg-emerald-600 text-white hover:bg-stone-800 dark:hover:bg-emerald-500'
                      } disabled:opacity-50`}
                    >
                      {feedbackSending ? <Loader2 size={17} className="animate-spin" /> : feedbackSent ? <CheckCircle size={17} /> : null}
                      {feedbackSending ? 'Sending...' : feedbackSent ? 'Feedback Sent' : 'Send Feedback'}
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="p-5 sm:p-6 border border-stone-200/80 dark:border-stone-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-500 dark:text-stone-400 shrink-0">
                  <Shield size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900 dark:text-white mb-0.5">Privacy Assurance</p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">Your email is included so we can follow up if needed, and your account data remains protected.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Profile &amp; Identity</h2>
                <p className="text-stone-600 dark:text-stone-400 text-sm max-w-md">Update your display name, avatar, and public details shown across articles and team lists.</p>
              </div>

              <div className="space-y-7">
                {/* Profile Picture */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8">
                  <div className="relative w-fit">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 overflow-hidden relative transition-colors">
                      {avatarUrl ? (
                        <img src={avatarUrl} referrerPolicy="no-referrer" alt={displayName || 'Profile avatar'} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400 dark:text-stone-500 bg-stone-100 dark:bg-stone-800">
                          <UserIcon size={44} strokeWidth={1.25} />
                        </div>
                      )}
                      {uploading && (
                        <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-[2px] flex items-center justify-center">
                          <Loader2 size={24} className="text-emerald-500 animate-spin" />
                        </div>
                      )}
                    </div>
                    <label className="absolute -bottom-2 -right-2 min-w-[40px] min-h-[40px] flex items-center justify-center bg-emerald-600 text-white rounded-xl cursor-pointer hover:bg-stone-900 dark:hover:bg-emerald-500 transition-colors shadow-md">
                      <Camera size={17} />
                      <input type="file" className="hidden" accept="image/*" aria-label="Upload profile photo" onChange={handleAvatarUpload} />
                    </label>
                  </div>
                  <div>
                    <h4 className="text-stone-900 dark:text-white font-bold text-base mb-1">Profile Photo</h4>
                    <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">Supports JPG, PNG, or WEBP formats.<br/>Square high-resolution photos work best.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Display Name</label>
                    <input 
                      type="text" 
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Email Address</label>
                    <div className="w-full bg-stone-100 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-500 dark:text-stone-400 flex items-center gap-2.5 cursor-not-allowed font-medium truncate">
                      <Mail size={16} className="shrink-0" /> <span className="truncate">{profile?.email}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Short Bio</label>
                  <textarea 
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell readers a bit about yourself..."
                    className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors h-28 resize-none text-stone-900 dark:text-white" 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 flex items-center gap-1.5">
                       <Briefcase size={13} /> Role / Occupation
                    </label>
                    <input 
                      type="text" 
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="e.g. Lead Editor"
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 flex items-center gap-1.5">
                       <MapPin size={13} /> Location
                    </label>
                    <input 
                      type="text" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. San Francisco, CA"
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white" 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 flex items-center gap-1.5">
                    <LinkIcon size={13} /> Personal Website
                  </label>
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://yourportfolio.com"
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white pr-14" 
                    />
                    {website && (
                      <a 
                        href={website.startsWith('http') ? website : `https://${website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open personal website"
                        className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-500 hover:text-emerald-600 transition-colors"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>
            </div>
          </div>
        )}

        {activeTab === 'site' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Site Settings</h2>
              <p className="text-stone-600 dark:text-stone-400 text-sm">Configure your publication title, default language, visual palette, and AI provider.</p>
            </div>

            <div className="space-y-6">
              <div className="p-5 sm:p-7 bg-stone-50 dark:bg-stone-800/50 rounded-2xl sm:rounded-3xl border border-stone-200/70 dark:border-stone-700/80 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Workspace Title</label>
                    <input 
                      type="text" 
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Default Language</label>
                    <select 
                      value={languages[0]}
                      onChange={(e) => setLanguages([e.target.value])}
                      className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none cursor-pointer text-stone-900 dark:text-white transition-colors"
                    >
                      <option value="English">English (Global)</option>
                      <option value="French">French</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Sanskrit">Sanskrit</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Site Tagline</label>
                  <textarea 
                    value={siteDescription}
                    onChange={(e) => setSiteDescription(e.target.value)}
                    placeholder="Describe your publication or storefront..."
                    className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-colors text-stone-900 dark:text-white h-24 resize-none" 
                  />
                </div>
              </div>

              {/* SEO and Workspace Sync Toggles */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-stone-900 dark:text-white px-1">Automation &amp; Sync</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200/70 dark:border-stone-700/80 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-stone-900 dark:text-white mb-0.5 text-sm">SEO Auto-Tagging</p>
                      <p className="text-xs text-stone-600 dark:text-stone-400">Automatically suggest meta titles and descriptions.</p>
                    </div>
                    <button 
                      type="button"
                      role="switch"
                      aria-checked={Boolean((notificationToggles as any).seo)}
                      aria-label="Toggle SEO Auto-Tagging"
                      onClick={() => setNotificationToggles(prev => ({ ...prev, seo: !((prev as any).seo) }))}
                      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${(notificationToggles as any).seo ? 'bg-blue-600' : 'bg-stone-300 dark:bg-stone-700'}`}
                    >
                      <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform ${(notificationToggles as any).seo ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  <div className="p-5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200/70 dark:border-stone-700/80 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-stone-900 dark:text-white mb-0.5 text-sm">Workspace Sync</p>
                      <p className="text-xs text-stone-600 dark:text-stone-400">Sync workspace preferences across connected sessions.</p>
                    </div>
                    <button 
                      type="button"
                      role="switch"
                      aria-checked={Boolean((notificationToggles as any).artisanSync)}
                      aria-label="Toggle Workspace Sync"
                      onClick={() => setNotificationToggles(prev => ({ ...prev, artisanSync: !((prev as any).artisanSync) }))}
                      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${(notificationToggles as any).artisanSync ? 'bg-emerald-600' : 'bg-stone-300 dark:bg-stone-700'}`}
                    >
                      <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform ${(notificationToggles as any).artisanSync ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-stone-100 dark:border-stone-800">
                <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Color Palette</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {['Natural', 'Obsidian', 'Snow', 'Midnight'].map((t) => (
                    <button 
                      key={t}
                      type="button"
                      onClick={() => {
                        setTheme(t as any);
                        setPalette(t as any);
                      }}
                      className={`p-4 sm:p-5 rounded-2xl border transition-colors text-center space-y-2.5 min-h-[44px] ${
                        theme === t ? 'border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm' : 'border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/60 text-stone-700 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-700'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-full mx-auto ${t === 'Obsidian' ? 'bg-stone-800' : t === 'Snow' ? 'bg-white border border-stone-200' : t === 'Midnight' ? 'bg-blue-900' : 'bg-emerald-600'}`} />
                      <span className="text-xs font-semibold block">{t}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl sm:rounded-3xl border border-emerald-200/70 dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-stone-900 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-stone-800 shrink-0">
                    <Zap size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-stone-900 dark:text-white">AI Provider</p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">Active engine: <span className="capitalize text-emerald-700 dark:text-emerald-400 font-semibold">{aiProvider}</span></p>
                  </div>
                </div>
                <div className="flex bg-white dark:bg-stone-900 p-1 rounded-xl border border-emerald-200/70 dark:border-emerald-900/40 w-full sm:w-auto">
                  {(['gemini', 'openai', 'groq'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setAiProvider(p)}
                      className={`flex-1 sm:flex-none justify-center px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                        aiProvider === p 
                          ? 'bg-stone-900 dark:bg-emerald-600 text-white shadow-sm' 
                          : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      {p === 'gemini' ? <Sparkles size={13} /> : p === 'openai' ? <Bot size={13} /> : <Cpu size={13} />}
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Security &amp; System</h2>
              <p className="text-stone-600 dark:text-stone-400 text-sm">Manage workspace reliability, exports, and submitted feedback.</p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-6 bg-stone-900 dark:bg-stone-950 text-white rounded-2xl sm:rounded-3xl border border-stone-800">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Cpu size={20} />
                    </div>
                    <p className="text-xs font-semibold text-stone-300">AI Infrastructure</p>
                  </div>
                  <p className="text-2xl font-serif font-bold mb-1.5">Multi-Provider Core</p>
                  <p className="text-xs text-stone-300 mb-6 leading-relaxed">Server-side Gemini, OpenAI, and Groq integrations are configured on the backend.</p>
                  
                  <div className="flex -space-x-2.5">
                    <div className="w-9 h-9 rounded-xl border-2 border-stone-900 flex items-center justify-center bg-emerald-600 text-white" title="Gemini Ready"><Sparkles size={15} /></div>
                    <div className="w-9 h-9 rounded-xl border-2 border-stone-900 flex items-center justify-center bg-blue-600 text-white" title="OpenAI Ready"><Bot size={15} /></div>
                    <div className="w-9 h-9 rounded-xl border-2 border-stone-900 flex items-center justify-center bg-violet-600 text-white" title="Groq Ready"><Cpu size={15} /></div>
                  </div>
                </div>

                <div className="p-6 bg-stone-50 dark:bg-stone-800/60 rounded-2xl sm:rounded-3xl border border-stone-200/70 dark:border-stone-700/80 flex flex-col justify-between gap-6">
                  <div>
                    <h3 className="text-base font-bold text-stone-900 dark:text-white mb-1.5">Local Resilience Mode</h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">Keep local caching enabled for smoother transitions across workspace views.</p>
                  </div>
                  <div className="p-4 bg-white dark:bg-stone-900 rounded-xl border border-stone-200/70 dark:border-stone-700 flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Status: {digitalResilience ? 'Active' : 'Disabled'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={digitalResilience}
                      aria-label="Toggle Local Resilience Mode"
                      onClick={() => {
                        const newState = !digitalResilience;
                        setDigitalResilience(newState);
                        localStorage.setItem('digitalResilience', String(newState));
                        window.dispatchEvent(new Event('digitalResilienceChange'));
                      }}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors shrink-0 ${digitalResilience ? 'bg-emerald-600' : 'bg-stone-300 dark:bg-stone-700'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${digitalResilience ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-6 bg-stone-50 dark:bg-stone-800/60 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-700/80 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-sm font-bold text-stone-900 dark:text-white mb-1">Workspace Backup</p>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">Export your articles and profile configuration as a JSON file.</p>
                  </div>
                  <button 
                    type="button"
                    onClick={async () => {
                      try {
                        const posts = await api.posts.list();
                        const data = JSON.stringify({ posts, profile, timestamp: new Date().toISOString() }, null, 2);
                        const blob = new Blob([data], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `pagepilot-backup-${new Date().getTime()}.json`;
                        a.click();
                      } catch (err) {
                         console.error('Export failed:', err);
                      }
                    }}
                    className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-white py-3 min-h-[44px] rounded-xl text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    Export JSON Backup
                  </button>
                </div>
                <div className="p-6 bg-rose-50 dark:bg-rose-950/20 rounded-2xl sm:rounded-3xl border border-rose-200/80 dark:border-rose-900/50 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-sm font-bold text-rose-900 dark:text-rose-300 mb-1">Reset Local Data</p>
                    <p className="text-xs text-rose-700 dark:text-rose-400 leading-relaxed">Caution: This clears local browser preferences and signs you out.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPurgeLocalModal(true)}
                    className="w-full bg-rose-600 text-white py-3 min-h-[44px] rounded-xl text-xs font-semibold hover:bg-rose-700 transition-colors"
                  >
                    Clear Local Data
                  </button>
                </div>
              </div>

              {profile?.role === 'admin' && (
                <div className="pt-8 border-t border-stone-100 dark:border-stone-800">
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div>
                      <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">Feedback Archive</h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400">Messages submitted by workspace members.</p>
                    </div>
                    <button 
                      type="button"
                      aria-label="Refresh feedback archive"
                      onClick={async () => {
                        const list = await api.feedback.list();
                        setAdminFeedback(list);
                      }}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors shrink-0"
                    >
                      <Zap size={17} />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {adminFeedback.length === 0 ? (
                      <div className="p-8 border border-dashed border-stone-200 dark:border-stone-800 rounded-2xl text-center">
                        <p className="text-sm text-stone-500 dark:text-stone-400">No feedback submitted yet.</p>
                      </div>
                    ) : (
                      adminFeedback.map((fb: any) => (
                        <div key={fb.id} className="p-5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200/70 dark:border-stone-700/80 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-semibold capitalize ${
                                fb.type === 'bug' ? 'text-rose-600 dark:text-rose-400' :
                                fb.type === 'feature' ? 'text-amber-600 dark:text-amber-400' :
                                fb.type === 'praise' ? 'text-emerald-600 dark:text-emerald-400' :
                                'text-blue-600 dark:text-blue-400'
                              }`}>
                                {fb.type}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-stone-700 dark:text-stone-300">{fb.userEmail}</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{fb.status}</span>
                            </div>
                            <span className="tabular-nums">
                              {new Date(fb.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div>
                            {fb.subject && <h4 className="font-bold text-stone-900 dark:text-white mb-0.5">{fb.subject}</h4>}
                            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{fb.message}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'pricing' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Pricing Plans</h2>
              <p className="text-stone-600 dark:text-stone-400 text-sm">Define subscription tiers and billing intervals for your storefront.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {pricingPlans.map((plan, index) => (
                <motion.div 
                  key={plan.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`p-5 sm:p-6 rounded-2xl border transition-colors ${
                    index === 1 
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20' 
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900'
                  } space-y-5 relative`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <input 
                        value={plan.name}
                        aria-label="Plan name"
                        onChange={(e) => {
                          const newPlans = [...pricingPlans];
                          newPlans[index].name = e.target.value;
                          setPricingPlans(newPlans);
                        }}
                        className="bg-transparent border-none text-xs font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wider w-full focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setPlanToDelete(index)}
                        aria-label={`Remove ${plan.name} plan`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                        title="Remove Plan"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {index === 1 && (
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Recommended Tier</p>
                    )}
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-serif font-bold text-stone-900 dark:text-white">₹</span>
                      <input 
                        type="number"
                        aria-label={`${plan.name} price`}
                        value={plan.price}
                        onChange={(e) => {
                          const newPlans = [...pricingPlans];
                          newPlans[index].price = parseInt(e.target.value) || 0;
                          setPricingPlans(newPlans);
                        }}
                        className="bg-transparent border-none text-3xl font-serif font-bold text-stone-900 dark:text-white w-full focus:outline-none tabular-nums"
                      />
                      <select 
                        value={plan.interval || 'month'}
                        aria-label={`${plan.name} billing interval`}
                        onChange={(e) => {
                          const newPlans = [...pricingPlans];
                          newPlans[index].interval = e.target.value;
                          setPricingPlans(newPlans);
                        }}
                        className="bg-transparent border-none text-stone-500 dark:text-stone-400 text-xs font-semibold focus:outline-none cursor-pointer px-1"
                      >
                        <option value="month">/mo</option>
                        <option value="year">/yr</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-stone-100 dark:border-stone-800">
                    {plan.features.map((feature, fIndex) => (
                      <div key={fIndex} className="flex items-center gap-2.5 group/feature">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Check size={11} strokeWidth={3} />
                        </div>
                        <input 
                          value={feature}
                          aria-label="Plan feature"
                          onChange={(e) => {
                            const newPlans = [...pricingPlans];
                            newPlans[index].features[fIndex] = e.target.value;
                            setPricingPlans(newPlans);
                          }}
                          className="bg-transparent border-none text-xs text-stone-600 dark:text-stone-300 font-medium w-full focus:outline-none focus:text-stone-900 dark:focus:text-white"
                        />
                        <button 
                          type="button"
                          aria-label="Remove feature"
                          onClick={() => {
                            const newPlans = [...pricingPlans];
                            newPlans[index].features = newPlans[index].features.filter((_, i) => i !== fIndex);
                            setPricingPlans(newPlans);
                          }}
                          className="opacity-100 sm:opacity-0 sm:group-hover/feature:opacity-100 min-w-[32px] min-h-[32px] flex items-center justify-center text-stone-400 hover:text-rose-500 transition-colors"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                    <button 
                      type="button"
                      onClick={() => {
                        const newPlans = [...pricingPlans];
                        newPlans[index].features.push('New Feature');
                        setPricingPlans(newPlans);
                      }}
                      className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-2 hover:text-emerald-800 dark:hover:text-emerald-300"
                    >
                      <Plus size={13} /> Add Feature
                    </button>
                  </div>
                </motion.div>
              ))}

              {pricingPlans.length < 6 && (
                <button
                  type="button"
                  onClick={() => {
                    const newId = String(Date.now());
                    setPricingPlans([
                      ...pricingPlans,
                      {
                        id: newId,
                        name: 'Custom Tier',
                        price: 4999,
                        interval: 'month',
                        features: ['Custom Feature']
                      }
                    ]);
                  }}
                  className="p-6 rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-800 hover:border-emerald-500 bg-stone-50/50 dark:bg-stone-900/20 transition-colors flex flex-col items-center justify-center gap-3 text-center min-h-[240px] group"
                >
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-stone-500 group-hover:text-emerald-600 group-hover:border-emerald-500 transition-colors">
                    <Plus size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900 dark:text-white">Create Custom Plan</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-[200px]">Add another pricing tier to your storefront.</p>
                  </div>
                </button>
              )}
            </div>

            <div className="p-6 bg-stone-900 dark:bg-stone-950 rounded-2xl sm:rounded-3xl border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
               <div>
                  <h4 className="text-lg font-serif font-bold mb-1">Billing &amp; Plan Sync</h4>
                  <p className="text-stone-300 text-xs max-w-md">Saved pricing updates apply across your public storefront and checkout screens.</p>
               </div>
               <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <BadgePercent size={24} className="text-emerald-400" />
               </div>
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-2 tracking-tight">Audit Log</h2>
              <p className="text-stone-600 dark:text-stone-400 text-sm">Review recent administrative updates across the workspace.</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Recent Events</p>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">{adminLogs.length} entries</span>
              </div>

              <div className="bg-stone-50 dark:bg-stone-950/50 border border-stone-200/80 dark:border-stone-800 rounded-2xl sm:rounded-3xl overflow-hidden">
                {logsLoading ? (
                  <div className="p-16 flex flex-col items-center justify-center gap-3">
                    <Loader2 size={28} className="text-emerald-500 animate-spin" />
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Loading audit log...</p>
                  </div>
                ) : adminLogs.length === 0 ? (
                  <div className="p-16 flex flex-col items-center justify-center gap-4 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 dark:text-stone-500">
                      <Terminal size={28} />
                    </div>
                    <p className="text-sm text-stone-500 dark:text-stone-400">No administrative activities recorded yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200/70 dark:divide-stone-800">
                    {adminLogs.map((log: any) => (
                      <div key={log.id} className="p-4 sm:p-5 hover:bg-white dark:hover:bg-stone-900/70 transition-colors group">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3.5">
                            <div className="mt-0.5 p-2 bg-white dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700 rounded-xl text-stone-500 dark:text-stone-400 group-hover:text-emerald-600 transition-colors shrink-0">
                              {log.action.toLowerCase().includes('delete') ? <X size={14} /> : 
                               log.action.toLowerCase().includes('update') ? <Zap size={14} /> : 
                               log.action.toLowerCase().includes('create') ? <Plus size={14} /> : 
                               <Activity size={14} />}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-stone-900 dark:text-white mb-0.5">{log.action}</p>
                              <p className="text-xs text-stone-600 dark:text-stone-400">{log.detail}</p>
                            </div>
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5 pl-11 sm:pl-0 text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-stone-700 dark:text-stone-300">
                              <User size={11} className="text-emerald-500" />
                              {log.adminName || log.adminEmail || 'Admin'}
                            </div>
                            <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 tabular-nums">
                              <Clock size={11} />
                              {log.createdAt ? new Date(log.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Unknown Date'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {['profile', 'site', 'pricing', 'general', 'localization', 'notifications'].includes(activeTab) && (
          <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 flex items-center justify-end">
             <button 
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="w-full sm:w-auto justify-center bg-emerald-600 text-white px-7 py-3 min-h-[44px] rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-emerald-700 dark:hover:bg-emerald-500 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : saved ? (
                <Check size={18} />
              ) : (
                <Save size={18} />
              )}
              {loading ? 'Saving...' : saved ? 'Saved' : 'Save Changes'}
            </button>
          </div>
        )}

      </div>
    </div>

      <AnimatePresence>
        {showPurgeLocalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPurgeLocalModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl p-7 z-10"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Clear Local Data?</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Resets local preferences and cached session</p>
                </div>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                This will clear your local browser preferences and cached workspace data and return you to the home page.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.clear();
                    window.location.href = '/';
                  }}
                  className="flex-1 bg-rose-600 text-white py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-rose-700 transition-colors"
                >
                  Clear Data
                </button>
                <button
                  type="button"
                  onClick={() => setShowPurgeLocalModal(false)}
                  className="px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
