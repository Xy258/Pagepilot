/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ThemeProvider } from './contexts/ThemeContext';
import MainLayout from './layout/MainLayout';
import LoadingScreen from './components/LoadingScreen';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ContentEditor = lazy(() => import('./pages/ContentEditor'));
const Ecommerce = lazy(() => import('./pages/Ecommerce'));
const Settings = lazy(() => import('./pages/Settings'));
const Plugins = lazy(() => import('./pages/Plugins'));
const PluginApp = lazy(() => import('./pages/PluginApp'));
const Users = lazy(() => import('./pages/Users'));
const SiteBuilder = lazy(() => import('./pages/SiteBuilder'));
const MySites = lazy(() => import('./pages/MySites'));
const Media = lazy(() => import('./pages/Media'));

function WorkspaceFallback() {
  return (
    <div className="space-y-6 py-4" role="status" aria-label="Loading view">
      <div className="h-9 w-56 rounded-xl bg-stone-100 dark:bg-stone-800/80" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-3xl bg-stone-100 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800" />
        ))}
      </div>
      <div className="h-72 rounded-3xl bg-stone-100 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800" />
    </div>
  );
}

function PublicPageFallback() {
  return (
    <div className="min-h-screen bg-white dark:bg-stone-950 flex items-center justify-center" role="status" aria-label="Loading page">
      <div className="w-7 h-7 rounded-full border-2 border-stone-200 dark:border-stone-800 border-t-emerald-600 animate-spin" />
    </div>
  );
}

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: string[] }) {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" />;
  if (role && profile && !role.includes(profile.role)) return <Navigate to="/dashboard" />;

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Suspense fallback={<PublicPageFallback />}><LandingPage /></Suspense>} />
      <Route path="/blog" element={<Suspense fallback={<PublicPageFallback />}><Blog /></Suspense>} />
      <Route path="/blog/:slug" element={<Suspense fallback={<PublicPageFallback />}><BlogPost /></Suspense>} />
      <Route path="/login" element={<Suspense fallback={<PublicPageFallback />}><Login /></Suspense>} />
      <Route path="/signup" element={<Suspense fallback={<PublicPageFallback />}><Signup /></Suspense>} />

      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Suspense fallback={<WorkspaceFallback />}><Dashboard /></Suspense>} />
        <Route path="/designs" element={<ProtectedRoute role={['admin', 'editor']}><Suspense fallback={<WorkspaceFallback />}><MySites /></Suspense></ProtectedRoute>} />
        <Route path="/content" element={<Suspense fallback={<WorkspaceFallback />}><ContentEditor /></Suspense>} />
        <Route path="/builder" element={<ProtectedRoute role={['admin', 'editor']}><Suspense fallback={<WorkspaceFallback />}><SiteBuilder /></Suspense></ProtectedRoute>} />
        <Route path="/media" element={<ProtectedRoute role={['admin', 'editor', 'author']}><Suspense fallback={<WorkspaceFallback />}><Media /></Suspense></ProtectedRoute>} />
        <Route path="/ecommerce" element={<ProtectedRoute role={['admin', 'editor']}><Suspense fallback={<WorkspaceFallback />}><Ecommerce /></Suspense></ProtectedRoute>} />
        <Route path="/plugins" element={<Suspense fallback={<WorkspaceFallback />}><Plugins /></Suspense>} />
        <Route path="/plugin/:id" element={<Suspense fallback={<WorkspaceFallback />}><PluginApp /></Suspense>} />
        <Route path="/users" element={<ProtectedRoute role={['admin']}><Suspense fallback={<WorkspaceFallback />}><Users /></Suspense></ProtectedRoute>} />
        <Route path="/settings" element={<Suspense fallback={<WorkspaceFallback />}><Settings /></Suspense>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
