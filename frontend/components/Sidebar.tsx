/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Layout,
  FileText, 
  ShoppingBag, 
  Settings, 
  Users, 
  Plug, 
  Shapes,
  ExternalLink,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';

import Logo from './Logo';

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const location = useLocation();
  const { profile } = useAuth();
  const role = profile?.role || 'author';

  const installedPlugins = profile?.plugins || [];
  
  const pluginItems: any = [];
  if (installedPlugins.includes('analytics-pro')) {
    pluginItems.push({ name: 'Analytics Pro', path: '/plugin/analytics-pro', icon: LayoutDashboard, roles: ['admin', 'editor'], color: 'text-sky-400' });
  }
  if (installedPlugins.includes('newsletter-forge')) {
    pluginItems.push({ name: 'Newsletters', path: '/plugin/newsletter-forge', icon: FileText, roles: ['admin', 'editor', 'author'], color: 'text-orange-400' });
  }
  if (installedPlugins.includes('social-connect')) {
    pluginItems.push({ name: 'Social Connect', path: '/plugin/social-connect', icon: Users, roles: ['admin', 'editor'], color: 'text-pink-400' });
  }

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'editor', 'author', 'viewer'], color: 'text-blue-400' },
    ...pluginItems,
    { name: 'Pages & Themes', path: '/builder', icon: Layout, roles: ['admin', 'editor'], color: 'text-amber-400' },
    { name: 'Site Projects', path: '/designs', icon: Shapes, roles: ['admin', 'editor'], color: 'text-indigo-400' },
    { name: 'Content & Articles', path: '/content', icon: FileText, roles: ['admin', 'editor', 'author'], color: 'text-emerald-400' },
    { name: 'Media Library', path: '/media', icon: ImageIcon, roles: ['admin', 'editor', 'author'], color: 'text-purple-400' },
    { name: 'Store Manager', path: '/ecommerce', icon: ShoppingBag, roles: ['admin'], color: 'text-rose-400' },
    { name: 'User Management', path: '/users', icon: Users, roles: ['admin'], color: 'text-indigo-400' },
    { name: 'Plugins & Add-ons', path: '/plugins', icon: Plug, roles: ['admin', 'editor'], color: 'text-pink-400' },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['admin', 'editor', 'author'], color: 'text-stone-400' },
  ];

  const filteredItems = navItems.filter(item => item.roles.includes(role));

  return (
    <aside aria-label="Workspace navigation" className="w-full lg:w-64 h-full bg-stone-950 text-stone-300 flex flex-col shrink-0 relative border-r border-stone-900">
      <div className="h-16 sm:h-18 md:h-20 flex items-center justify-between px-5 relative z-10 border-b border-stone-900 shrink-0">
        <Link to="/dashboard" onClick={onClose} className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-xl">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-colors shrink-0">
            <Logo size={22} textColor="text-emerald-500" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-extrabold text-white tracking-tight block leading-none group-hover:text-emerald-400 transition-colors">Page Pilot</span>
            <span className="text-[11px] font-medium text-stone-400 mt-1 block group-hover:text-stone-300 transition-colors">Content workspace</span>
          </div>
        </Link>
        <button 
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="lg:hidden min-w-[38px] min-h-[38px] flex items-center justify-center text-stone-300 hover:text-white bg-stone-900 rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 px-3.5 mt-5 space-y-1 relative z-10 overflow-y-auto no-scrollbar pb-6">
        <div className="px-3 mb-2">
          <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
            Workspace
          </p>
        </div>
        
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors group relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive 
                  ? 'text-white font-semibold' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/60 font-medium'
              }`}
            >
              <item.icon size={18} strokeWidth={isActive ? 2.25 : 1.9} className={isActive ? 'text-emerald-400 relative z-10 shrink-0' : `${item.color} opacity-80 group-hover:opacity-100 relative z-10 transition-opacity shrink-0`} />
              <span className="text-[13px] tracking-tight relative z-10 whitespace-nowrap truncate">
                {item.name}
              </span>
              {isActive && (
                <motion.div 
                  layoutId="sidebarActive"
                  className="absolute inset-0 bg-stone-900 border border-stone-800/80 rounded-xl"
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                />
              )}
            </Link>
          );
        })}

        <div className="pt-6 px-3 mb-2">
          <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
            Resources
          </p>
        </div>
        <a 
          href="/blog" 
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Read the Page Pilot blog (opens in a new tab)"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-stone-400 hover:text-stone-100 hover:bg-stone-900/60 transition-colors font-medium text-[13px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Shapes aria-hidden="true" size={18} className="text-stone-400 group-hover:text-emerald-400 transition-colors shrink-0" />
          <span className="truncate">Public Blog</span>
          <ExternalLink size={14} className="ml-auto text-stone-500 group-hover:text-stone-300 transition-colors shrink-0" />
        </a>
      </nav>
    </aside>
  );
}
