/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Globe, PenTool, ArrowRight, ShoppingBag, Plug, Loader2, Sparkles, Layout, Image as ImageIcon } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';

interface Section {
  id: string;
  type: 'hero' | 'features' | 'testimonials' | 'cta' | 'contact' | 'text' | 'image' | 'gallery' | 'pricing' | 'footer';
  content: any;
  style: 'minimal' | 'bold' | 'glass' | 'brutalist';
}

interface SiteStyle {
  primaryColor: string;
  accentColor: string;
  fontFamily: 'serif' | 'sans' | 'mono' | 'display';
  borderRadius: 'none' | 'small' | 'medium' | 'large' | 'full';
}

function RenderSection({ section, style }: { section: Section, style: SiteStyle }) {
  const getFontClass = () => {
    switch (style.fontFamily) {
      case 'serif': return 'font-serif';
      case 'mono': return 'font-mono';
      case 'display': return 'font-display';
      default: return 'font-sans';
    }
  };

  const getRadiusClass = () => {
    switch (style.borderRadius) {
      case 'none': return 'rounded-none';
      case 'small': return 'rounded-lg';
      case 'medium': return 'rounded-2xl';
      case 'large': return 'rounded-[2.5rem]';
      case 'full': return 'rounded-[4rem]';
      default: return 'rounded-[2rem]';
    }
  };

  return (
    <div className={`w-full py-10 sm:py-14 md:py-20 px-4 sm:px-6 ${getFontClass()}`}>
      <div className="max-w-6xl mx-auto">
        {section.type === 'hero' && (
          <div className="text-center space-y-6 sm:space-y-8 py-12 sm:py-20">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.04] text-balance" style={{ color: style.primaryColor }}>
              {section.content.title}
            </h1>
            <p className="text-base sm:text-xl text-stone-600 dark:text-stone-300 max-w-2xl mx-auto leading-relaxed">
              {section.content.subtitle}
            </p>
            <button 
              className={`px-7 sm:px-9 py-3.5 sm:py-4 text-white ${getRadiusClass()} text-sm font-bold tracking-wide hover:opacity-90 transition-all shadow-lg whitespace-nowrap`}
              style={{ backgroundColor: style.accentColor }}
            >
              {section.content.buttonText}
            </button>
          </div>
        )}

        {section.type === 'features' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {section.content.items?.map((item: any, i: number) => (
              <div key={i} className="p-6 sm:p-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-stone-50 dark:bg-stone-800 flex items-center justify-center mb-6" style={{ color: style.accentColor }}>
                  <Sparkles size={22} />
                </div>
                <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-3">{item.title}</h3>
                <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        )}

        {section.type === 'text' && (
          <div className="max-w-3xl mx-auto py-8 sm:py-10 space-y-5">
             <h3 className="text-2xl sm:text-3xl font-bold text-balance" style={{ color: style.primaryColor }}>{section.content.title}</h3>
             <div className="text-base sm:text-lg text-stone-600 dark:text-stone-300 leading-relaxed whitespace-pre-wrap">
               {section.content.body}
             </div>
          </div>
        )}

        {section.type === 'image' && (
          <div className={`overflow-hidden ${getRadiusClass()} bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800 aspect-[16/9] sm:aspect-[21/9] relative`}>
             <img src={section.content.url} alt="Section" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
             {section.content.caption && (
               <div className="absolute bottom-0 inset-x-0 p-5 sm:p-8 bg-gradient-to-t from-black/70 to-transparent">
                 <p className="text-white text-xs sm:text-sm font-semibold tracking-wide">{section.content.caption}</p>
               </div>
             )}
          </div>
        )}

        {section.type === 'gallery' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {section.content.urls?.map((url: string, i: number) => (
              <div key={i} className={`aspect-square bg-stone-100 dark:bg-stone-800 ${getRadiusClass()} overflow-hidden border border-stone-200/70 dark:border-stone-800`}>
                <img src={url} alt="Gallery" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
            ))}
          </div>
        )}

        {section.type === 'pricing' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {section.content.tiers?.map((tier: any, i: number) => (
              <div key={i} className={`p-6 sm:p-8 rounded-2xl border ${i === 1 ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/20 dark:bg-emerald-950/20' : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900'} text-center space-y-5`}>
                <h4 className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest">{tier.name}</h4>
                <p className="text-4xl font-bold tabular-nums" style={{ color: i === 1 ? style.accentColor : style.primaryColor }}>
                  {tier.price}
                </p>
                <div className="space-y-2.5">
                   {tier.features?.map((f: string, j: number) => (
                     <p key={j} className="text-sm text-stone-600 dark:text-stone-300 font-medium">{f}</p>
                   ))}
                </div>
                <button 
                  className={`w-full py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${i === 1 ? 'bg-stone-900 dark:bg-emerald-600 text-white shadow-md' : 'border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800'}`}
                >
                  Get {tier.name}
                </button>
              </div>
            ))}
          </div>
        )}

        {section.type === 'testimonials' && (
          <div className="grid grid-cols-1 gap-10 max-w-4xl mx-auto">
            {section.content.v?.map((v: any, i: number) => (
              <div key={i} className="text-center space-y-5">
                <p className="text-xl sm:text-2xl md:text-3xl text-stone-800 dark:text-stone-200 leading-relaxed italic font-serif">&ldquo;{v.text}&rdquo;</p>
                <div className="flex flex-col items-center">
                  <div className="w-16 h-px bg-stone-200 dark:bg-stone-800 mb-4" />
                  <div className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                    {v.author} <span className="opacity-50 px-2">·</span> {v.role}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {section.type === 'cta' && (
          <div 
            className={`p-8 sm:p-14 md:p-20 text-center text-white ${getRadiusClass()} space-y-6 overflow-hidden relative shadow-xl`}
            style={{ backgroundColor: style.primaryColor }}
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight relative z-10 text-balance">{section.content.title}</h2>
            <p className="text-base sm:text-lg text-white/80 max-w-xl mx-auto relative z-10">{section.content.ctaText}</p>
            <button 
              className="px-8 sm:px-10 py-3.5 sm:py-4 bg-white rounded-xl text-sm font-bold hover:opacity-95 transition-all shadow-lg relative z-10 whitespace-nowrap"
              style={{ color: style.primaryColor }}
            >
              {section.content.buttonLabel}
            </button>
          </div>
        )}

        {section.type === 'contact' && (
          <ContactSection content={section.content} primaryColor={style.primaryColor} />
        )}

        {section.type === 'footer' && (
          <div className="py-8 border-t border-stone-200 dark:border-stone-800 text-center space-y-4">
             <p className="text-xs text-stone-500 dark:text-stone-400 font-medium uppercase tracking-widest">© 2026 {section.content.companyName}. All Rights Reserved.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ContactSection({ content, primaryColor }: { content: any; primaryColor: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <h3 className="text-2xl sm:text-3xl font-bold" style={{ color: primaryColor }}>{content.title}</h3>
        <p className="text-stone-600 dark:text-stone-300 font-medium">{content.subtitle}</p>
      </div>
      {sent ? (
        <div className="p-6 sm:p-8 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-center space-y-3">
          <p className="text-base font-bold text-emerald-800 dark:text-emerald-300">Message received</p>
          <p className="text-sm text-emerald-700/80 dark:text-emerald-400/80">Thanks for reaching out. We&apos;ll follow up shortly.</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 underline"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm font-medium text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm font-medium text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
          <textarea required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message" className="col-span-1 sm:col-span-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm font-medium text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 h-36" />
          <button type="submit" className="col-span-1 sm:col-span-2 py-3.5 text-white text-sm font-bold rounded-xl shadow-md hover:opacity-90 transition-opacity whitespace-nowrap" style={{ backgroundColor: primaryColor }}>
            Send Message
          </button>
        </form>
      )}
    </div>
  );
}

export default function LandingPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [siteData, setSiteData] = useState<{ sections: Section[], style: SiteStyle } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const fetchSite = async () => {
      if (!user) {
        setSiteData(null);
        setLoading(false);
        return;
      }
      try {
        const sites = await api.sites.list();
        if (!active) return;
        if (sites?.length) {
          const latest = sites[0];
          setSiteData({ sections: latest.sections, style: latest.style });
        } else {
          setSiteData(null);
        }
      } catch (err) {
        console.error('Failed to fetch site data:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    setLoading(true);
    fetchSite();
    return () => { active = false; };
  }, [authLoading, user?.uid]);

  const handleGetStarted = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(user ? '/dashboard' : '/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-stone-950 flex items-center justify-center" role="status" aria-label="Loading your website">
        <Loader2 className="animate-spin text-emerald-600 dark:text-emerald-400" size={32} />
      </div>
    );
  }

  // If there's a saved site, render it!
  if (siteData && siteData.sections.length > 0) {
    return (
      <div className="min-h-screen bg-white dark:bg-stone-950">
        <nav className="fixed top-0 inset-x-0 h-16 bg-white/90 dark:bg-stone-950/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 z-50 px-4 sm:px-6 flex items-center justify-between gap-4">
           <div className="flex items-center gap-2.5 shrink-0">
             <Logo size={24} />
             <span className="font-bold tracking-tight text-sm text-stone-900 dark:text-white whitespace-nowrap">Live Preview</span>
           </div>
           <div className="flex items-center gap-3 shrink-0">
              <Link to="/blog" className="text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white whitespace-nowrap px-2 py-1">
                Blog
              </Link>
              <button 
                onClick={handleGetStarted}
                className="bg-stone-900 dark:bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
              >
                {user ? 'Dashboard' : 'Sign in'}
              </button>
           </div>
        </nav>
        <main className="pt-16">
          {siteData.sections.map((section, idx) => (
            <RenderSection key={section.id || idx} section={section} style={siteData.style} />
          ))}
        </main>
      </div>
    );
  }

  // Default Landing Page
  const capabilities = [
    {
      icon: PenTool,
      title: 'Distraction-free article editor',
      desc: 'Draft, format, tag, and publish stories with automatic saving, AI drafting tools, and live reading previews in one workspace.',
      featured: true,
    },
    {
      icon: Layout,
      title: 'Visual page & theme builder',
      desc: 'Compose multi-section landing pages, reorder blocks with drag-and-drop, customize palettes, and preview desktop or mobile layouts.',
      featured: true,
    },
    {
      icon: Cpu,
      title: 'Built-in AI drafting',
      desc: 'Summarize articles, generate metadata, and brainstorm outlines right inside the editor.',
      featured: false,
    },
    {
      icon: ImageIcon,
      title: 'Unified media library',
      desc: 'Organize images, videos, audio tracks, and documents alongside your posts.',
      featured: false,
    },
    {
      icon: ShoppingBag,
      title: 'Catalog & order tracking',
      desc: 'Manage store inventory, pricing, and fulfillment without leaving your CMS.',
      featured: false,
    },
    {
      icon: Plug,
      title: 'Modular extensions',
      desc: 'Enable analytics, newsletters, and social sharing integrations as your team grows.',
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-stone-950 selection:bg-emerald-100 dark:selection:bg-emerald-900 selection:text-emerald-900 dark:selection:text-emerald-100 overflow-x-hidden transition-colors duration-300">
      <header className="border-b border-stone-200/70 dark:border-stone-900 sticky top-0 z-40 bg-white/90 dark:bg-stone-950/90 backdrop-blur-md">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl">
            <Logo size={28} />
            <span className="text-lg sm:text-2xl font-serif font-black text-stone-900 dark:text-white whitespace-nowrap tracking-tight">Page Pilot</span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
            <Link to="/blog" className="text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white font-semibold text-sm transition-colors whitespace-nowrap px-2 py-1.5">
              Blog
            </Link>
            {!user && (
              <Link to="/signup" className="hidden sm:inline-flex text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white font-semibold text-sm transition-colors whitespace-nowrap px-2 py-1.5">
                Sign up
              </Link>
            )}
            <button 
              type="button"
              onClick={handleGetStarted}
              className="bg-stone-900 dark:bg-emerald-600 hover:bg-stone-800 dark:hover:bg-emerald-500 text-white px-4 sm:px-5 py-2.5 rounded-xl font-semibold transition-all text-sm whitespace-nowrap shrink-0 shadow-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {user ? 'Dashboard' : 'Sign in'}
            </button>
          </div>
        </nav>
      </header>

      <main>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-[0.2em] mb-4 sm:mb-6">
              Editorial Publishing · Site Builder · Commerce
            </p>
            <h1 className="text-4xl sm:text-6xl lg:text-[clamp(3.75rem,7.2vw,6.25rem)] font-serif font-bold text-stone-900 dark:text-white tracking-[-0.03em] mb-6 leading-[1.02] max-w-4xl mx-auto text-balance">
              Publish your next{' '}
              <span className="italic text-emerald-700 dark:text-emerald-400">great idea.</span>
            </h1>
            <p className="max-w-2xl mx-auto text-base sm:text-lg lg:text-xl text-stone-600 dark:text-stone-300 mb-8 sm:mb-10 font-sans leading-relaxed">
              Draft articles, design your site, and organize media in one focused workspace without switching tools.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
              <button
                type="button"
                onClick={handleGetStarted}
                className="w-full sm:w-auto bg-stone-900 dark:bg-emerald-600 text-white px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2.5 group shadow-md active:scale-[0.98] whitespace-nowrap"
              >
                {user ? 'Open Dashboard' : 'Start Building'} <ArrowRight className="group-hover:translate-x-1 transition-transform" size={17} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-900 transition-colors border border-stone-200 dark:border-stone-800 active:scale-[0.98] whitespace-nowrap"
              >
                Create account
              </button>
            </div>
          </motion.div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 border-t border-stone-200/70 dark:border-stone-900">
          <div className="max-w-2xl mb-10 sm:mb-14">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-[0.2em] mb-2">Workspace Capabilities</p>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 dark:text-white tracking-tight text-balance">
              Everything required to write, design, and ship.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map((f) => (
              <div
                key={f.title}
                className={`p-6 sm:p-7 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/70 hover:bg-white dark:hover:bg-stone-900 hover:border-stone-300 dark:hover:border-stone-700 transition-colors flex flex-col justify-between ${
                  f.featured ? 'md:col-span-1 lg:col-span-2' : 'md:col-span-1 lg:col-span-1'
                }`}
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-stone-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 mb-5 border border-stone-200/70 dark:border-stone-700 shadow-xs">
                    <f.icon size={20} strokeWidth={1.8} />
                  </div>
                  <h3 className={`${f.featured ? 'text-xl sm:text-2xl' : 'text-lg'} font-serif font-bold text-stone-900 dark:text-white mb-2.5 tracking-tight`}>
                    {f.title}
                  </h3>
                  <p className="text-stone-600 dark:text-stone-400 text-sm leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-stone-200/70 dark:border-stone-900 transition-colors" aria-labelledby="workflow-heading">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
            <div className="max-w-xl">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-[0.2em] mb-2 block">Publishing workflow</span>
              <h2 id="workflow-heading" className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 dark:text-white tracking-tight text-balance">From first draft to live site.</h2>
              <p className="mt-3 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">Keep your drafts, visual layouts, and media organized together until they are ready to publish.</p>
            </div>
            <Link to={user ? '/dashboard' : '/signup'} className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 dark:bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-stone-800 dark:hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto">
              {user ? 'Open your workspace' : 'Create your workspace'}
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { number: '01', title: 'Write', description: 'Draft and format articles with live previews and clean taxonomy.', icon: PenTool },
              { number: '02', title: 'Shape', description: 'Assemble page sections, typography, and themes visually.', icon: Cpu },
              { number: '03', title: 'Publish', description: 'Deliver stories and products directly from your unified workspace.', icon: Globe },
            ].map(({ number, title, description, icon: Icon }) => (
              <article key={number} className="p-6 sm:p-7 bg-white dark:bg-stone-900/60 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-mono font-bold tracking-widest text-stone-400 dark:text-stone-500 tabular-nums">{number}</span>
                  <Icon aria-hidden="true" size={18} className="text-emerald-700 dark:text-emerald-400" />
                </div>
                <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 dark:border-stone-900 py-8 sm:py-10 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Logo size={20} />
            <span className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-xs">Page Pilot</span>
          </div>
          <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm">© 2026 Page Pilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
