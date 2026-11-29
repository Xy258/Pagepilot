/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import NotificationDropdown from '../components/NotificationDropdown';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LogOut, User as UserIcon, Menu, Sun, Moon } from 'lucide-react';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

class RouteErrorBoundary extends React.Component<
  { resetKey: string; children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { resetKey: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 sm:p-8 rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/60 dark:bg-rose-950/20 text-center space-y-3">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Unable to open this view</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ROUTE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  content: 'Content & Articles',
  builder: 'Pages & Themes',
  designs: 'Site Projects',
  media: 'Media Library',
  ecommerce: 'Store Manager',
  users: 'User Management',
  plugins: 'Plugins & Add-ons',
  plugin: 'Extension',
  settings: 'Settings',
};

export default function MainLayout() {
  const { profile, user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const getPageTitle = () => {
    const path = location.pathname.split('/')[1];
    return ROUTE_TITLES[path] || (path ? path.charAt(0).toUpperCase() + path.slice(1) : 'Dashboard');
  };

  const handleLogout = async () => {
    await logout();
    setShowLogoutConfirm(false);
    navigate('/login');
  };

  const displayName = profile?.displayName || user?.email?.split('@')[0] || 'Member';
  const roleLabel = profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Author';

  return (
    <div className="flex h-dvh bg-stone-50 dark:bg-stone-950 font-sans text-stone-900 dark:text-stone-100 leading-relaxed overflow-hidden transition-colors duration-200">
      {/* Logout Confirm Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              className="relative w-full max-w-sm bg-white dark:bg-stone-900 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <LogOut size={22} />
                </div>
                <div>
                  <h3 id="logout-modal-title" className="text-lg font-serif font-bold text-stone-900 dark:text-white">Sign Out</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">End your current session</p>
                </div>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed mb-7">
                Are you sure you want to sign out? You&apos;ll need to log in again to access the workspace.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 whitespace-nowrap"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3 rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full shrink-0">
        <Sidebar onClose={() => setIsSidebarOpen(false)} />
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 border-0 p-0 bg-stone-900/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 w-[min(18rem,calc(100vw_-_2rem))] z-50 lg:hidden shadow-2xl"
            >
              <Sidebar onClose={() => setIsSidebarOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 sm:h-18 md:h-20 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 shrink-0 z-30 sticky top-0 transition-colors duration-200">
          <div className="flex items-center gap-3 md:gap-4 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={isSidebarOpen}
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-colors active:scale-95 shrink-0 border border-stone-200 dark:border-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Menu size={18} />
            </button>
            <div className="flex flex-col min-w-0">
              <span className="hidden sm:block text-[11px] font-semibold text-stone-500 dark:text-stone-400 tracking-wide leading-none mb-1">
                Workspace <span aria-hidden="true" className="mx-1 text-stone-300 dark:text-stone-700">/</span> {getPageTitle()}
              </span>
              <h1 className="text-lg sm:text-xl md:text-2xl font-serif font-bold text-stone-900 dark:text-white tracking-tight truncate">{getPageTitle()}</h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-500 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <NotificationDropdown />

            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-stone-200/80 dark:border-stone-800">
              <Link
                to="/settings"
                className="flex items-center gap-2.5 rounded-xl p-1 -m-1 hover:bg-stone-100/80 dark:hover:bg-stone-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                title="Account settings"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold text-stone-900 dark:text-white leading-tight truncate max-w-[140px]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium leading-tight">
                    {profile?.jobTitle ? `${profile.jobTitle} · ${roleLabel}` : roleLabel}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-500 dark:text-stone-300 overflow-hidden border border-stone-200 dark:border-stone-700 shrink-0">
                  {profile?.avatarUrl || user?.photoURL || profile?.photoURL ? (
                    <img
                      src={profile?.avatarUrl || user?.photoURL || profile?.photoURL}
                      referrerPolicy="no-referrer"
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon size={16} />
                  )}
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-500 dark:text-stone-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-stone-50/50 dark:bg-stone-950 transition-colors duration-200">
          <div className="max-w-7xl mx-auto min-h-full">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
            >
              <RouteErrorBoundary resetKey={location.pathname}>
                <Outlet />
              </RouteErrorBoundary>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
