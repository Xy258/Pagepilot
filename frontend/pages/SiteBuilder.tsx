/**
 * Site Builder Page
 * A highly interactive, drag-and-drop landing page editor.
 */

import React, { useState, useEffect } from 'react';
import { 
  Wand2, 
  Layout, 
  Palette, 
  Save, 
  Plus, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Sparkles,
  Eye,
  Type,
  ImageIcon,
  MousePointer2,
  Share2,
  GripVertical,
  X,
  RotateCcw,
  Baseline,
  Settings2,
  Check,
  Edit3,
  Loader2,
  ShoppingBag,
  Rocket,
  Mail,
  Tablet,
  Smartphone,
  Monitor,
  Globe,
  MoreVertical,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import {
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { geminiService } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { notificationService } from '../services/notificationService';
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

function SortableItem({ 
  section, 
  isPreviewMode, 
  removeSection, 
  moveSection, 
  idx, 
  style,
  isSelected,
  onSelect,
  isFirst,
  isLast,
  onRefine,
  isRefining
}: { 
  section: Section, 
  isPreviewMode: boolean, 
  removeSection: (id: string) => void, 
  moveSection: (index: number, direction: 'up' | 'down') => void,
  idx: number,
  style: SiteStyle,
  isSelected: boolean,
  onSelect: () => void,
  isFirst: boolean,
  isLast: boolean,
  onRefine: (id: string, prompt: string) => void,
  isRefining: boolean
}) {
  const [localPrompt, setLocalPrompt] = useState('');
  const [showAIInput, setShowAIInput] = useState(false);

  const sortableId = isPreviewMode ? `${section.id}-preview` : section.id;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: sortableId });

  const dndStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
  };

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
    <div
      ref={setNodeRef}
      style={dndStyle}
      onClick={onSelect}
      className={`group relative bg-white dark:bg-stone-900 transition-all overflow-hidden
        ${!isPreviewMode ? `${getRadiusClass()} border mb-4 cursor-pointer p-5 sm:p-8` : 'p-0 mb-0'}
        ${isSelected && !isPreviewMode ? 'border-emerald-500 ring-2 ring-emerald-500/15 shadow-lg' : !isPreviewMode ? 'border-stone-200 dark:border-stone-800 shadow-sm' : ''}
        ${!isPreviewMode ? 'hover:shadow-md' : ''}
        ${isDragging ? 'opacity-60 scale-[0.98] ring-2 ring-stone-900/10 dark:ring-stone-100/10' : ''}
        ${isRefining ? 'pointer-events-none' : ''}`}
    >
      <AnimatePresence>
        {isRefining && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-white/80 dark:bg-stone-950/80 backdrop-blur-xs flex flex-col items-center justify-center space-y-3"
          >
            <Loader2 size={28} className="text-emerald-600 dark:text-emerald-400 animate-spin" />
            <p className="text-xs font-semibold text-stone-700 dark:text-stone-200 tracking-wide">Refining section...</p>
          </motion.div>
        )}
      </AnimatePresence>
      {!isPreviewMode && (
        <div className={`absolute top-3.5 left-3.5 flex items-center gap-1.5 transition-all duration-200 z-20
          ${isSelected ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'}`}>
          <div {...attributes} {...listeners} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg text-stone-500 dark:text-stone-400 cursor-grab active:cursor-grabbing transition-colors min-w-[34px] min-h-[34px] flex items-center justify-center">
            <GripVertical size={15} />
          </div>
          <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{section.type}</span>
        </div>
      )}

      {!isPreviewMode && (
        <div className={`absolute top-3.5 right-3.5 flex items-center gap-1 transition-all duration-200 z-20 bg-white/90 dark:bg-stone-900/90 backdrop-blur-xs rounded-lg p-0.5 border border-stone-200/80 dark:border-stone-800
          ${isSelected ? 'opacity-100' : 'opacity-90 sm:opacity-0 sm:group-hover:opacity-100'}`}>
          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); onRefine(section.id, "Improve this content to be more engaging, professional and aligned with a clear editorial aesthetic while keeping the same structure."); }} 
            className="p-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-md text-emerald-600 dark:text-emerald-400 transition-colors min-w-[32px] min-h-[32px] flex items-center justify-center"
            title="Auto-Polish with AI"
            aria-label="Auto-Polish section with AI"
          >
            <Sparkles size={14}/>
          </button>
          <div className="w-px h-4 bg-stone-200 dark:bg-stone-800 mx-0.5 self-center" />
          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); moveSection(idx, 'up'); }} 
            disabled={isFirst}
            className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition-colors min-w-[32px] min-h-[32px] flex items-center justify-center"
            aria-label="Move section up"
          >
            <ChevronUp size={14}/>
          </button>
          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); moveSection(idx, 'down'); }} 
            disabled={isLast}
            className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition-colors min-w-[32px] min-h-[32px] flex items-center justify-center"
            aria-label="Move section down"
          >
            <ChevronDown size={14}/>
          </button>
          <div className="w-px h-4 bg-stone-200 dark:bg-stone-800 mx-0.5 self-center" />
          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); removeSection(section.id); }} 
            className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md text-stone-500 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors min-w-[32px] min-h-[32px] flex items-center justify-center"
            aria-label="Remove section"
          >
            <Trash2 size={14}/>
          </button>
        </div>
      )}

      <div className={`space-y-6 ${!isPreviewMode ? 'pt-6' : ''} ${getFontClass()}`}>
        {section.type === 'hero' && (
          <div className="text-center py-8 sm:py-12 space-y-5">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight px-2 sm:px-4 text-balance text-stone-900 dark:text-white" style={{ color: style.primaryColor }}>
              {section.content.title}
            </h1>
            <p className="text-stone-600 dark:text-stone-300 max-w-md mx-auto text-sm leading-relaxed font-medium">
              {section.content.subtitle}
            </p>
            <button 
              type="button"
              className={`px-7 py-3 text-white ${getRadiusClass()} text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-md`}
              style={{ backgroundColor: style.accentColor }}
            >
              {section.content.buttonText}
            </button>
          </div>
        )}

        {section.type === 'features' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 p-2 sm:p-4">
            {section.content.items?.map((item: any, i: number) => (
              <div key={i} className="flex gap-4 items-start p-5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200/70 dark:border-stone-700/70">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-700 shadow-xs flex items-center justify-center shrink-0" style={{ color: style.accentColor }}>
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-stone-900 dark:text-white mb-1">{item.title}</h4>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {section.type === 'text' && (
          <div className="py-6 px-3 sm:px-6 space-y-3">
             <h3 className="text-xl font-bold text-stone-900 dark:text-white" style={{ color: style.primaryColor }}>{section.content.title}</h3>
             <div className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed whitespace-pre-wrap">
               {section.content.body}
             </div>
          </div>
        )}

        {section.type === 'image' && (
          <div className={`overflow-hidden ${getRadiusClass()} bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 aspect-[16/9] relative group/img flex items-center justify-center`}>
             {section.content.url ? (
               <img src={section.content.url} alt={section.content.caption || 'Section visual'} referrerPolicy="no-referrer" crossOrigin="anonymous" className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105" />
             ) : (
               <div className="flex flex-col items-center gap-2 text-stone-400 dark:text-stone-500">
                 <ImageIcon size={32} strokeWidth={1.5} />
                 <span className="text-xs font-medium">Set an image URL in Properties</span>
               </div>
             )}
             {section.content.caption && (
               <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-5 sm:p-8 pointer-events-none">
                 <p className="text-white text-xs font-bold uppercase tracking-wider">{section.content.caption}</p>
               </div>
             )}
          </div>
        )}

        {section.type === 'gallery' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-2">
            {[0, 1, 2].map((i) => {
              const url = section.content.urls?.[i];
              return (
                <div key={i} className={`aspect-square bg-stone-100 dark:bg-stone-800 ${getRadiusClass()} overflow-hidden border border-stone-200 dark:border-stone-700 flex items-center justify-center`}>
                  {url ? (
                    <img src={url} alt={`Gallery item ${i + 1}`} referrerPolicy="no-referrer" crossOrigin="anonymous" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-stone-400 dark:text-stone-500 p-4 text-center">
                      <ImageIcon size={24} strokeWidth={1.5} />
                      <span className="text-[11px] font-medium">Image {i + 1}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {section.type === 'pricing' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6">
            {section.content.tiers?.map((tier: any, i: number) => (
              <div key={i} className={`p-5 sm:p-6 rounded-2xl border ${i === 1 ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40'} text-center space-y-4`}>
                <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{tier.name}</h4>
                <p className="text-2xl font-bold tabular-nums text-stone-900 dark:text-white" style={{ color: i === 1 ? style.accentColor : style.primaryColor }}>
                  {tier.price}
                </p>
                <div className="space-y-2">
                   {tier.features?.map((f: string, j: number) => (
                     <p key={j} className="text-xs text-stone-600 dark:text-stone-300 font-medium">{f}</p>
                   ))}
                </div>
                <button 
                  type="button"
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${i === 1 ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900' : 'border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                >
                  Choose {tier.name}
                </button>
              </div>
            ))}
          </div>
        )}

        {section.type === 'testimonials' && (
          <div className="space-y-6 py-6">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider text-center">Customer Reviews</div>
            <div className="grid grid-cols-1 gap-8 px-4 sm:px-8">
              {section.content.v?.map((v: any, i: number) => (
                <div key={i} className="text-center space-y-3">
                  <p className="text-base sm:text-lg text-stone-800 dark:text-stone-100 leading-relaxed italic px-2 sm:px-4">"{v.text}"</p>
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-px bg-stone-200 dark:bg-stone-700 mb-3" />
                    <div className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                      {v.author} <span className="opacity-50 px-2">·</span> {v.role}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section.type === 'cta' && (
          <div 
            className={`p-8 sm:p-10 text-center text-white ${getRadiusClass()} space-y-6 overflow-hidden relative shadow-lg`}
            style={{ backgroundColor: style.primaryColor }}
          >
            <div className="relative z-10 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">{section.content.title || 'Start Your Journey'}</h2>
              <div className="flex flex-col items-center gap-5">
                <p className="text-white/80 text-sm max-w-md">{section.content.ctaText || 'Connect with our team today.'}</p>
                <button 
                  type="button"
                  className="px-8 py-3.5 bg-white rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-95 transition-all shadow-md"
                  style={{ color: style.primaryColor }}
                >
                  {section.content.buttonLabel || 'Get Started'}
                </button>
              </div>
            </div>
          </div>
        )}

        {section.type === 'contact' && (
          <div className="py-6 px-3 sm:px-6 space-y-5">
             <div className="text-center space-y-1.5">
                <h3 className="text-xl font-bold text-stone-900 dark:text-white">{section.content.title || 'Get in Touch'}</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">{section.content.subtitle || 'We typically reply within 24 hours'}</p>
             </div>
             <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                   <input placeholder="Name" className="bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all" />
                   <input placeholder="Email" className="bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all" />
                </div>
                <textarea placeholder="Your Message" className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all h-24 resize-none" />
                <button type="button" className={`w-full py-3 text-white font-bold uppercase tracking-wider text-xs ${getRadiusClass()} transition-all shadow-sm`} style={{ backgroundColor: style.primaryColor }}>
                   Send Inquiry
                </button>
             </div>
          </div>
        )}

        {section.type === 'footer' && (
          <div className="pt-8 pb-4 border-t border-stone-200 dark:border-stone-800 text-center space-y-4">
             <div className="flex flex-wrap justify-center gap-6 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                <span className="hover:text-stone-900 dark:hover:text-white cursor-pointer transition-colors">About</span>
                <span className="hover:text-stone-900 dark:hover:text-white cursor-pointer transition-colors">Privacy</span>
                <span className="hover:text-stone-900 dark:hover:text-white cursor-pointer transition-colors">Terms</span>
                <span className="hover:text-stone-900 dark:hover:text-white cursor-pointer transition-colors">Contact</span>
             </div>
             <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">© 2026 {section.content.companyName || 'Page Pilot'}. All rights reserved.</p>
          </div>
        )}
      </div>


      <AnimatePresence>
        {isSelected && !isPreviewMode && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-4 pt-3 border-t border-stone-200/80 dark:border-stone-800 z-30"
          >
            {!showAIInput ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button 
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onRefine(section.id, "Rewrite this section with clearer, more engaging copy based on the site goal."); }}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold text-xs hover:bg-emerald-700 transition-all shadow-sm active:scale-95 whitespace-nowrap"
                >
                  <Wand2 size={14} />
                  Rewrite Section
                </button>
                <button 
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setShowAIInput(true); }}
                  className="flex items-center gap-2 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl font-semibold text-xs hover:bg-stone-800 dark:hover:bg-white transition-all shadow-sm active:scale-95 whitespace-nowrap"
                >
                  <Sparkles size={14} className="text-emerald-400 dark:text-emerald-600" />
                  Custom Prompt
                </button>
              </div>
            ) : (
              <motion.div 
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                className="max-w-md mx-auto bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-2xl p-2 flex items-center gap-2 shadow-lg"
                onClick={(e) => e.stopPropagation()}
              >
                <textarea
                  autoFocus
                  placeholder="Ex: Make it more concise, highlight key benefits..."
                  value={localPrompt}
                  onChange={(e) => setLocalPrompt(e.target.value)}
                  className="flex-1 bg-transparent border-none text-xs font-medium text-stone-900 dark:text-white placeholder:text-stone-400 p-2.5 focus:outline-none resize-none h-10"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onRefine(section.id, localPrompt);
                      setLocalPrompt('');
                      setShowAIInput(false);
                    }
                  }}
                />
                <div className="flex items-center gap-1 shrink-0 p-1">
                  <button 
                    type="button"
                    onClick={() => setShowAIInput(false)}
                    className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors"
                    aria-label="Cancel prompt"
                  >
                    <X size={16} />
                  </button>
                  <button 
                    type="button"
                    disabled={!localPrompt || isRefining}
                    onClick={() => {
                      onRefine(section.id, localPrompt);
                      setLocalPrompt('');
                      setShowAIInput(false);
                    }}
                    className="aspect-square p-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl hover:bg-stone-800 dark:hover:bg-white transition-all disabled:opacity-30 flex items-center justify-center"
                    aria-label="Apply custom prompt"
                  >
                    {isRefining ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Wand2 size={16} />
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SiteTheme {
  _id?: string;
  id?: string;
  name: string;
  primary: string;
  accent: string;
  font: SiteStyle['fontFamily'];
  radius: SiteStyle['borderRadius'];
}

const SITE_THEMES: SiteTheme[] = [
  { id: 'minimal', name: 'Minimalist', primary: '#1c1917', accent: '#10b981', font: 'serif', radius: 'medium' },
  { id: 'emerald', name: 'Deep Emerald', primary: '#064e3b', accent: '#34d399', font: 'serif', radius: 'large' },
  { id: 'monochrome', name: 'Monochrome', primary: '#000000', accent: '#ffffff', font: 'display', radius: 'none' },
  { id: 'midnight', name: 'Midnight', primary: '#0f172a', accent: '#38bdf8', font: 'mono', radius: 'none' },
  { id: 'modern', name: 'Modern', primary: '#1e293b', accent: '#6366f1', font: 'sans', radius: 'small' },
];

const getDefaultContentForType = (type: string) => {
  switch (type) {
    case 'hero': return { title: 'Clear Headline for Your Brand', subtitle: 'Explain what you build and why it matters to your visitors.', buttonText: 'Get Started' };
    case 'features': return { items: [{ title: 'Reliable Performance', description: 'Built for consistent speed and clean execution.' }, { title: 'Thoughtful Design', description: 'Clear typography and structured spacing.' }] };
    case 'text': return { title: 'Our Story', body: 'Share your background, mission, and key details with readers.' };
    case 'image': return { url: '', caption: 'Featured visual' };
    case 'gallery': return { urls: ['', '', ''] };
    case 'pricing': return { tiers: [{ name: 'Essential', price: '₹999', features: ['Core access', 'Standard support'] }, { name: 'Pro', price: '₹2,499', features: ['Full access', 'Priority support', 'Custom domains'] }] };
    case 'testimonials': return { v: [{ author: 'Alex Rivers', text: 'A clean, dependable platform for managing our site.', role: 'Creative Director' }] };
    case 'cta': return { title: 'Ready to Get Started?', ctaText: 'Launch your workspace in minutes.', buttonLabel: 'Start Now' };
    case 'contact': return { title: 'Get in Touch', subtitle: 'Send us a note and our team will reply soon.' };
    case 'footer': return { companyName: 'Page Pilot' };
    default: return {};
  }
};

export default function SiteBuilder() {
  const { user } = useAuth();
  const { toast } = useNotifications();
  const [siteGoal, setSiteGoal] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [history, setHistory] = useState<Section[][]>([]);
  const [redoStack, setRedoStack] = useState<Section[][]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedStyle, setSelectedStyle] = useState<'minimal' | 'bold' | 'glass' | 'brutalist'>('minimal');
  const [showProperties, setShowProperties] = useState(false);
  
  const selectedSection = sections.find(s => s.id === selectedSectionId);
  const [siteStyle, setSiteStyle] = useState<SiteStyle>({
    primaryColor: SITE_THEMES[0].primary,
    accentColor: SITE_THEMES[0].accent,
    fontFamily: SITE_THEMES[0].font,
    borderRadius: SITE_THEMES[0].radius
  });

  const [activeThemeId, setActiveThemeId] = useState<string>(SITE_THEMES[0].id || '');
  const [customThemes, setCustomThemes] = useState<SiteTheme[]>([]);
  const [showThemeManager, setShowThemeManager] = useState(false);
  const [editingTheme, setEditingTheme] = useState<Partial<SiteTheme> | null>(null);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'controls' | 'preview'>('controls');
  const [showDeleteThemeModal, setShowDeleteThemeModal] = useState(false);
  const [themeToDelete, setThemeToDelete] = useState<SiteTheme | null>(null);
  const [isDeletingTheme, setIsDeletingTheme] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [isSavingSite, setIsSavingSite] = useState(false);

  const fetchThemes = async () => {
    try {
      const themes = await api.themes.list();
      setCustomThemes(themes);
    } catch (err) {
      console.error('Failed to fetch themes:', err);
    }
  };

  useEffect(() => {
    fetchThemes();
  }, []);

  const location = useLocation();

  useEffect(() => {
    if (location.state?.site) {
      const site = location.state.site;
      setSiteGoal(site.goal || '');
      setSections(site.sections || []);
      if (site.style) {
        setSiteStyle(site.style);
      }
      // Clear state so it doesn't reload on every mount
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const allThemes = [...SITE_THEMES, ...customThemes];

  const applyTheme = (theme: SiteTheme) => {
    setActiveThemeId((theme._id || theme.id) || '');
    setSiteStyle({
      primaryColor: theme.primary,
      accentColor: theme.accent,
      fontFamily: theme.font,
      borderRadius: theme.radius
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleSaveSite = () => {
    if (sections.length === 0) return;
    setShowSaveModal(true);
  };

  const confirmSaveSite = async () => {
    if (sections.length === 0 || isSavingSite) return;
    setIsSavingSite(true);
    try {
      await api.sites.create({
        goal: siteGoal,
        sections,
        style: siteStyle,
      });

      if (user) {
        notificationService.createNotification({
          userId: user.uid,
          title: 'Design Vaulted',
          message: 'Your site blueprint has been successfully committed to the secure vault.',
          type: 'success'
        });

        // Notify admins
        notificationService.notifyAdmins({
          title: 'New Site Blueprint',
          message: `${user.displayName || user.email} has committed a new site design for: ${siteGoal.substring(0, 30)}...`,
          type: 'info'
        });
      }

      setShowSaveModal(false);
    } catch (error) {
      console.error('Save failed:', error);
      toast('Save Failed', 'Could not save the design.', 'error');
    } finally {
      setIsSavingSite(false);
    }
  };

  const pushToHistory = (newSections: Section[]) => {
    setHistory(prev => [...prev, sections]);
    setRedoStack([]);
    setSections(newSections);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setRedoStack(prev => [...prev, sections]);
    setHistory(prev => prev.slice(0, -1));
    setSections(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(prev => [...prev, sections]);
    setRedoStack(prev => prev.slice(0, -1));
    setSections(next);
  };

  const clearAll = () => {
    setShowClearModal(true);
  };

  const confirmClearAll = () => {
    pushToHistory([]);
    setShowClearModal(false);
  };

  const extractJSON = (text: string) => {
    // Remove markdown code blocks
    let cleaned = text.replace(/```json\n?|```/g, '').trim();
    // Try direct parse first
    try { return JSON.parse(cleaned); } catch {}
    // Try extracting first [...] array
    const arrMatch = cleaned.match(/(\[.*\])/s);
    if (arrMatch) { try { return JSON.parse(arrMatch[1]); } catch {} }
    // Try extracting first {...} object
    const objMatch = cleaned.match(/({.*})/s);
    if (objMatch) { try { return JSON.parse(objMatch[1]); } catch {} }
    throw new Error('Could not parse AI response as JSON');
  };

  const handleGenerateFullSite = async () => {
    if (!siteGoal) {
      setSiteGoal('AI-powered CMS for effortless site creation and management');
    }
    
    setIsGenerating(true);
    setGenerationError(null);
    try {
      const responseText = await geminiService.generateContent(
        `Site Goal: "${siteGoal || 'AI-powered CMS for effortless site creation and management'}". Style: ${selectedStyle}. 
        Return a JSON ARRAY of sections. Each section must have "type" (one of: hero, features, text, image, gallery, pricing, cta, testimonials, contact, footer) and "content" matching its schema:
        - hero: { "title": string, "subtitle": string, "buttonText": string }
        - features: { "items": [{ "title": string, "description": string }] }
        - testimonials: { "v": [{ "author": string, "text": string, "role": string }] }
        - cta: { "title": string, "ctaText": string, "buttonLabel": string }
        - pricing: { "tiers": [{ "name": string, "price": string, "features": [string] }] } (CRITICAL: Use ₹ Indian Rupee symbol for all prices)
        
        Generate exactly these 4 sections in order: hero, features, testimonials, cta.
        Return ONLY the JSON array. No explanation. No markdown.`,
        `You are a professional web strategist. Generate a complete, high-converting landing page structure in JSON format as an array of objects. Always use ₹ symbol for any monetary values. Return ONLY valid JSON.`
      );

      let generatedSections: any[];
      try {
        generatedSections = extractJSON(responseText);
        if (!Array.isArray(generatedSections)) {
          throw new Error('AI response was not an array of sections');
        }
      } catch (parseErr: any) {
        console.error('JSON parse error:', parseErr, 'Raw response:', responseText);
        // Fallback: build a default site structure if AI response is unparseable
        generatedSections = [
          { type: 'hero', content: { title: siteGoal || 'Welcome', subtitle: 'Built with Page Pilot AI', buttonText: 'Get Started' } },
          { type: 'features', content: { items: [{ title: 'AI Powered', description: 'Intelligent content generation.' }, { title: 'Fast & Modern', description: 'Built for speed and quality.' }] } },
          { type: 'cta', content: { title: 'Ready to Start?', ctaText: 'Join thousands of creators.', buttonLabel: 'Begin Now' } },
        ];
      }
      
      const newSections = generatedSections.map((s: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        type: s.type,
        content: s.content,
        style: selectedStyle
      }));
      
      setHistory(prev => [...prev, sections]);
      setRedoStack([]);
      setSections(newSections);
      
      if (user) {
        notificationService.createNotification({
          userId: user.uid,
          title: 'Architect: Masterpiece Envisioned',
          message: 'AI has constructed a complete multi-layered landing page from your goal.',
          type: 'success'
        });
      }
    } catch (error: any) {
      console.error('Full generation failed:', error);
      const msg = error?.message || 'Unknown error';
      if (msg.includes('API_KEY') || msg.includes('401') || msg.includes('403')) {
        setGenerationError('API key issue. Please check your Gemini API key in the settings.');
      } else if (msg.includes('quota') || msg.includes('429')) {
        setGenerationError('API quota exceeded. The AI will try again shortly.');
      } else if (msg.includes('network') || msg.includes('fetch') || msg.includes('Failed to fetch')) {
        setGenerationError('Network error. Please check your internet connection and try again.');
      } else {
        setGenerationError(`Generation failed: ${msg}. Try again or simplify your goal.`);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setHistory(prev => [...prev, sections]);
      setRedoStack([]);
      setSections((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleGenerateSection = async (type: Section['type'], promptOverride?: string, isManual: boolean = false) => {
    let currentGoal = siteGoal;
    if (!currentGoal) {
      currentGoal = 'High-end professional landing page with focus on conversion and aesthetics';
      setSiteGoal(currentGoal);
    }

    if (isManual) {
       const content = getDefaultContentForType(type);
       const newSection: Section = {
         id: Math.random().toString(36).substr(2, 9),
         type,
         content,
         style: selectedStyle
       };
       pushToHistory([...sections, newSection]);
       setSelectedSectionId(newSection.id);
       return;
    }
    
    setIsGenerating(true);
    try {
      const basePrompt = promptOverride 
        ? `Site Goal: "${currentGoal}". Section Request: "${promptOverride}". Style: ${selectedStyle}.`
        : `Site Goal: "${currentGoal}". Style: ${selectedStyle}.`;

      const responseText = await geminiService.generateContent(
        `${basePrompt} 
        Return JSON with fields matching the section type:
        - hero: { "title": string, "subtitle": string, "buttonText": string }
        - features: { "items": [{ "title": string, "description": string }] }
        - text: { "title": string, "body": string }
        - image: { "url": string (placeholder if needed), "caption": string }
        - gallery: { "urls": [string, string, string] }
        - pricing: { "tiers": [{ "name": string, "price": string, "features": [string] }] } (CRITICAL: Use ₹ Indian Rupee symbol)
        - cta: { "title": string, "ctaText": string, "buttonLabel": string }
        - testimonials: { "v": [{ "author": string, "text": string, "role": string }] }
        - contact: { "title": string, "subtitle": string }
        - footer: { "companyName": string }
        Return ONLY the JSON object. No explanation. No markdown.`,
        `You are a professional web designer. Generate structured content for a ${type} section in JSON format. Always use ₹ symbol for any monetary values. Return ONLY valid JSON.`
      );

      let content: any;
      try {
        content = extractJSON(responseText);
      } catch {
        // Fallback to default content if AI response is unparseable
        content = getDefaultContentForType(type);
      }
      
      const newSection: Section = {
        id: Math.random().toString(36).substr(2, 9),
        type,
        content,
        style: selectedStyle
      };
      
      pushToHistory([...sections, newSection]);
    } catch (error: any) {
      console.error('Generation failed:', error);
      const msg = error?.message || '';
      if (msg.includes('quota') || msg.includes('429')) {
        setGenerationError('API quota exceeded. Try again in a moment.');
      } else {
        // Still add a default section so user isn't blocked
        const newSection: Section = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          content: getDefaultContentForType(type),
          style: selectedStyle
        };
        pushToHistory([...sections, newSection]);
        setGenerationError('AI generation hit an issue — added a template section instead. Edit it freely.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefineContent = async (id: string, prompt: string) => {
    const sectionIndex = sections.findIndex(s => s.id === id);
    if (sectionIndex === -1) return;

    setIsRefining(true);
    try {
      const section = sections[sectionIndex];
      const responseText = await geminiService.refineContent(
        section.content,
        prompt,
        section.type
      );

      const newContent = JSON.parse(responseText || '{}');
      const updatedSections = [...sections];
      updatedSections[sectionIndex] = {
        ...section,
        content: newContent
      };
      
      pushToHistory(updatedSections);
    } catch (error) {
      console.error('Refinement failed:', error);
      toast('Refinement Failed', 'Could not apply AI refinement. Try a shorter prompt.', 'error');
    } finally {
      setIsRefining(false);
    }
  };

  const removeSection = (id: string) => {
    pushToHistory(sections.filter(s => s.id !== id));
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newSections = [...sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    [newSections[index], newSections[targetIndex]] = [newSections[targetIndex], newSections[index]];
    pushToHistory(newSections);
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTheme?.name) return;

    try {
      const themeData = {
        name: editingTheme.name,
        primary: editingTheme.primary || siteStyle.primaryColor,
        accent: editingTheme.accent || siteStyle.accentColor,
        font: editingTheme.font || siteStyle.fontFamily,
        radius: editingTheme.radius || siteStyle.borderRadius,
        isCustom: true,
      };

      if (editingTheme._id || editingTheme.id) {
        await api.themes.update((editingTheme._id || editingTheme.id) as string, themeData);
      } else {
        await api.themes.create(themeData);
      }
      setEditingTheme(null);
      fetchThemes();
    } catch (error) {
      console.error('Theme save failed:', error);
    }
  };

  const initiateDeleteTheme = (theme: SiteTheme) => {
    setThemeToDelete(theme);
    setShowDeleteThemeModal(true);
  };

  const confirmDeleteTheme = async () => {
    if (!themeToDelete) return;
    const id = themeToDelete._id || themeToDelete.id;
    if (!id) {
       console.error('Theme ID missing for deletion');
       return;
    }
    
    setIsDeletingTheme(true);
    console.log('Targeting theme for deletion:', id);
    // Optimistic update
    setCustomThemes(prev => prev.filter(t => (t._id || t.id) !== id));
    
    try {
      await api.themes.delete(id);
      console.log('Deletion confirmed by server for:', id);
      if (activeThemeId === id) {
        applyTheme(SITE_THEMES[0]);
      }
      setShowDeleteThemeModal(false);
      setThemeToDelete(null);
      // Final sync
      fetchThemes();
    } catch (error) {
      console.error('Theme deletion failed:', error);
      // Revert on error
      fetchThemes();
      toast('Deletion Failed', 'Permission denied or connection lost.', 'error');
    } finally {
      setIsDeletingTheme(false);
    }
  };

  const handleUpdateSectionContent = (id: string, newContent: any) => {
    const updatedSections = sections.map(s => s.id === id ? { ...s, content: newContent } : s);
    setHistory(prev => [...prev, sections]);
    setRedoStack([]);
    setSections(updatedSections);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-[calc(100dvh_-_9rem)] lg:h-[calc(100dvh_-_8.5rem)] relative">
      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex items-center p-1 bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 sticky top-0 z-30 shadow-xs w-full">
        <button
          type="button"
          onClick={() => setActiveMobileTab('controls')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors min-h-[42px] whitespace-nowrap ${
            activeMobileTab === 'controls'
              ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          }`}
        >
          <Palette size={14} />
          Controls
        </button>
        <button
          type="button"
          onClick={() => setActiveMobileTab('preview')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors min-h-[42px] whitespace-nowrap ${
            activeMobileTab === 'preview'
              ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          }`}
        >
          <Eye size={14} />
          Canvas ({sections.length})
        </button>
      </div>

      {/* Properties Editor Sidebar */}
      <AnimatePresence>
        {selectedSection && showProperties && (
          <motion.div 
            initial={{ opacity: 0, x: 320 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 320 }}
            className="fixed top-0 right-0 bottom-0 w-full sm:w-80 bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 z-[100] shadow-2xl flex flex-col"
          >
            <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Section Properties</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wider">{selectedSection.type}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowProperties(false)}
                className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Close properties panel"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
              {selectedSection.type === 'hero' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Headline</label>
                    <textarea 
                      value={selectedSection.content.title || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, title: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all text-stone-900 dark:text-white resize-none h-24"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Subheadline</label>
                    <textarea 
                      value={selectedSection.content.subtitle || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, subtitle: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all text-stone-900 dark:text-white resize-none h-24"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Button Text</label>
                    <input 
                      value={selectedSection.content.buttonText || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, buttonText: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              {selectedSection.type === 'text' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Section Title</label>
                    <input 
                      value={selectedSection.content.title || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, title: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Body Content</label>
                    <textarea 
                      value={selectedSection.content.body || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, body: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all text-stone-900 dark:text-white resize-none h-60"
                    />
                  </div>
                </div>
              )}

              {selectedSection.type === 'features' && (
                <div className="space-y-4">
                   <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 block">Feature Items</label>
                   {selectedSection.content.items?.map((item: any, i: number) => (
                     <div key={i} className="p-3.5 bg-stone-50 dark:bg-stone-800/70 rounded-2xl border border-stone-200 dark:border-stone-700 space-y-2.5">
                        <input 
                          value={item.title || ''}
                          onChange={(e) => {
                            const newItems = [...selectedSection.content.items];
                            newItems[i] = { ...item, title: e.target.value };
                            handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, items: newItems });
                          }}
                          placeholder="Feature Title"
                          className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg px-3 py-2 text-xs font-semibold text-stone-900 dark:text-white"
                        />
                        <textarea 
                          value={item.description || ''}
                          onChange={(e) => {
                            const newItems = [...selectedSection.content.items];
                            newItems[i] = { ...item, description: e.target.value };
                            handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, items: newItems });
                          }}
                          placeholder="Description"
                          className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-xs text-stone-800 dark:text-stone-200 resize-none h-20"
                        />
                     </div>
                   ))}
                </div>
              )}

              {selectedSection.type === 'image' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Image URL</label>
                    <input 
                      value={selectedSection.content.url || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, url: e.target.value })}
                      placeholder="https://... or /uploads/..."
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Caption</label>
                    <input 
                      value={selectedSection.content.caption || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, caption: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              {selectedSection.type === 'cta' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Action Title</label>
                    <input 
                      value={selectedSection.content.title || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, title: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Supporting Text</label>
                    <input 
                      value={selectedSection.content.ctaText || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, ctaText: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Button Label</label>
                    <input 
                      value={selectedSection.content.buttonLabel || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, buttonLabel: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              {selectedSection.type === 'contact' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Heading</label>
                    <input 
                      value={selectedSection.content.title || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, title: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Subtitle</label>
                    <input 
                      value={selectedSection.content.subtitle || ''}
                      onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, subtitle: e.target.value })}
                      className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              {selectedSection.type === 'footer' && (
                <div>
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Brand / Company Name</label>
                  <input 
                    value={selectedSection.content.companyName || ''}
                    onChange={(e) => handleUpdateSectionContent(selectedSection.id, { ...selectedSection.content, companyName: e.target.value })}
                    className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              )}

              <div className="pt-4">
                <button 
                  type="button"
                  onClick={() => handleRefineContent(selectedSection.id, "Completely polish this section based on the overall site goal, making it more clear, professional and engaging.")}
                  disabled={isRefining}
                  className="w-full py-3.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 transition-all"
                >
                  {isRefining ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  Auto-Polish with AI
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Editor Controls */}
      <div className={`w-full lg:w-80 flex-col gap-4 overflow-y-auto lg:pr-1 custom-scrollbar shrink-0 min-h-0 lg:h-full ${
        activeMobileTab === 'controls' ? 'flex' : 'hidden lg:flex'
      }`}>
        <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-5 border border-stone-200 dark:border-stone-800 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-stone-900 dark:bg-stone-100 flex items-center justify-center text-white dark:text-stone-900 shrink-0">
              <MousePointer2 size={17} />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-stone-900 dark:text-white leading-tight">Site Builder</h2>
              <span className="text-xs text-stone-500 dark:text-stone-400 font-medium">Layout & Theme Controls</span>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 block">Site Goal</label>
              <div className="relative">
                <textarea 
                  value={siteGoal}
                  onChange={(e) => setSiteGoal(e.target.value)}
                  placeholder="Ex: Portfolio for an architectural furniture studio..."
                  className="w-full h-24 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all text-stone-900 dark:text-white placeholder:text-stone-400 resize-none pr-9"
                />
                {siteGoal && (
                  <button 
                    type="button"
                    onClick={() => setSiteGoal('')}
                    className="absolute top-2.5 right-2.5 p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                    aria-label="Clear goal"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {generationError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl px-3 py-2">{generationError}</p>
              )}
              <button 
                type="button"
                onClick={handleGenerateFullSite}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 py-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-white transition-all shadow-sm active:scale-95 disabled:opacity-50 min-h-[42px]"
              >
                {isGenerating ? (
                   <>
                    <Loader2 size={15} className="animate-spin text-emerald-400 dark:text-emerald-600" />
                    Generating...
                   </>
                ) : (
                  <>
                    <Sparkles size={15} className="text-emerald-400 dark:text-emerald-600" />
                    Generate Full Site
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-200">Color & Font Themes</label>
                <div className="flex items-center gap-1.5">
                  <div className="flex gap-1 items-center">
                    <input 
                      type="color" 
                      value={siteStyle.primaryColor}
                      onChange={(e) => setSiteStyle({...siteStyle, primaryColor: e.target.value})}
                      className="w-5 h-5 rounded-md overflow-hidden border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent" 
                      title="Primary Color"
                    />
                    <input 
                      type="color" 
                      value={siteStyle.accentColor}
                      onChange={(e) => setSiteStyle({...siteStyle, accentColor: e.target.value})}
                      className="w-5 h-5 rounded-md overflow-hidden border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent" 
                      title="Accent Color"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={() => setEditingTheme({ name: 'Custom Theme', primary: siteStyle.primaryColor, accent: siteStyle.accentColor })}
                    className="text-stone-500 dark:text-stone-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
                    title="Save current style as theme"
                    aria-label="Save current style as theme"
                  >
                    <Save size={14} />
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowThemeManager(true)}
                    className="text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
                    title="Manage Saved Themes"
                    aria-label="Manage Saved Themes"
                  >
                    <Settings2 size={14} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1.5 p-1.5 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200 dark:border-stone-800 max-h-48 overflow-y-auto custom-scrollbar">
                {allThemes.map((theme) => (
                  <div
                    key={theme._id || theme.id}
                    onClick={() => applyTheme(theme)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') applyTheme(theme); }}
                    className={`flex items-center gap-3 p-2 rounded-xl transition-all cursor-pointer ${
                      activeThemeId === (theme._id || theme.id) ? 'bg-white dark:bg-stone-900 shadow-xs ring-1 ring-stone-200 dark:ring-stone-700' : 'hover:bg-stone-100/70 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div 
                      className="w-9 h-9 rounded-lg shrink-0 relative flex items-center justify-center text-white border border-black/10" 
                      style={{ backgroundColor: theme.primary }}
                    >
                      {activeThemeId === (theme._id || theme.id) && <Check size={14} className="relative z-10" />}
                      <div 
                         className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-stone-900 shadow-xs"
                         style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-xs font-bold text-stone-900 dark:text-white truncate">
                        {theme.name || 'Untitled Theme'}
                      </p>
                      <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate lowercase">{theme.font} · {theme.radius}</p>
                    </div>
                    {theme.id?.includes('custom') || theme._id ? (
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); initiateDeleteTheme(theme); }}
                        className="p-1.5 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        title="Delete Theme"
                        aria-label="Delete Theme"
                      >
                        <Trash2 size={13} />
                      </button>
                    ) : null}
                  </div>
                ))}
                <button 
                  type="button"
                  onClick={() => setEditingTheme({ 
                    name: 'New Theme', 
                    primary: siteStyle.primaryColor, 
                    accent: siteStyle.accentColor, 
                    font: siteStyle.fontFamily, 
                    radius: siteStyle.borderRadius 
                  })}
                  className="p-2.5 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-900 dark:hover:border-stone-400 hover:text-stone-900 dark:hover:text-white flex items-center justify-center gap-2 transition-all group"
                >
                  <Plus size={14} />
                  <span className="text-xs font-semibold">Save Current Theme</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-200">Style Overrides</label>
                <button 
                  type="button"
                  onClick={() => applyTheme(SITE_THEMES[0])}
                  className="text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
                  title="Reset styles to default"
                  aria-label="Reset styles to default"
                >
                  <RotateCcw size={13} />
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Typography</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['serif', 'sans', 'mono', 'display'] as const).map((f) => (
                    <button
                      type="button"
                      key={f}
                      onClick={() => setSiteStyle({...siteStyle, fontFamily: f})}
                      className={`p-2 rounded-lg border text-xs font-semibold transition-all flex justify-center min-h-[36px] items-center ${
                        siteStyle.fontFamily === f ? 'bg-stone-900 dark:bg-stone-100 border-stone-900 dark:border-stone-100 text-white dark:text-stone-900' : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-600'
                      }`}
                      title={f}
                      aria-label={`Font ${f}`}
                    >
                      {f === 'serif' && <Baseline size={14}/>}
                      {f === 'sans' && <Type size={14}/>}
                      {f === 'mono' && <Type size={14} className="italic"/>}
                      {f === 'display' && <Sparkles size={14}/>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">Corner Radius</span>
                <div className="flex gap-1 justify-between bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
                  {(['none', 'small', 'medium', 'large', 'full'] as const).map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => setSiteStyle({...siteStyle, borderRadius: r})}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                        siteStyle.borderRadius === r ? 'bg-white dark:bg-stone-900 shadow-xs text-stone-900 dark:text-white' : 'hover:bg-stone-200/70 dark:hover:bg-stone-700'
                      }`}
                      title={`${r} radius`}
                      aria-label={`${r} corner radius`}
                    >
                      <div className={`w-3 h-3 bg-stone-500 dark:bg-stone-400 ${
                        r === 'none' ? 'rounded-none' : 
                        r === 'small' ? 'rounded-sm' : 
                        r === 'medium' ? 'rounded-md' : 
                        r === 'large' ? 'rounded-lg' : 'rounded-full'
                      }`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-semibold text-stone-700 dark:text-stone-200">Add Sections</label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'hero', label: 'Hero', icon: Layout, color: 'text-amber-600 dark:text-amber-400' },
                    { key: 'features', label: 'Features', icon: Palette, color: 'text-emerald-600 dark:text-emerald-400' },
                    { key: 'text', label: 'Text Block', icon: Type, color: 'text-blue-600 dark:text-blue-400' },
                    { key: 'image', label: 'Image', icon: ImageIcon, color: 'text-purple-600 dark:text-purple-400' },
                    { key: 'gallery', label: 'Gallery', icon: Layout, color: 'text-pink-600 dark:text-pink-400' },
                    { key: 'pricing', label: 'Pricing', icon: ShoppingBag, color: 'text-orange-600 dark:text-orange-400' },
                    { key: 'testimonials', label: 'Reviews', icon: Sparkles, color: 'text-yellow-600 dark:text-yellow-400' },
                    { key: 'cta', label: 'CTA Banner', icon: Rocket, color: 'text-rose-600 dark:text-rose-400' },
                    { key: 'contact', label: 'Contact', icon: Mail, color: 'text-indigo-600 dark:text-indigo-400' },
                    { key: 'footer', label: 'Footer', icon: Share2, color: 'text-stone-600 dark:text-stone-400' },
                  ].map((btn) => (
                    <button
                      type="button"
                      key={btn.key}
                      onClick={() => {
                        handleGenerateSection(btn.key as any, undefined, true);
                        setActiveMobileTab('preview');
                      }}
                      disabled={isGenerating}
                      className="w-full px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-900 hover:text-white dark:hover:bg-stone-100 dark:hover:text-stone-900 hover:border-stone-900 dark:hover:border-stone-100 transition-all flex items-center gap-2 group disabled:opacity-50 active:scale-95 min-h-[42px]"
                      title={`Add ${btn.label} Section`}
                    >
                      <div className={`p-1 bg-white dark:bg-stone-900 rounded-md group-hover:bg-stone-800 dark:group-hover:bg-stone-200 transition-colors shadow-xs shrink-0 ${btn.color}`}>
                        <Plus size={12} />
                      </div>
                      <span className="text-xs font-semibold truncate">{btn.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className={`flex-1 bg-stone-100/70 dark:bg-stone-950/70 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 relative overflow-hidden flex-col min-h-[520px] lg:min-h-0 lg:h-full ${
        activeMobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
      }`}>
        <div className="p-3 sm:p-4 border-b border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-stone-900/90 backdrop-blur-md flex items-center justify-between gap-3 relative z-30">
           <div className="flex items-center gap-3 min-w-0">
              <div className="flex gap-1 p-1 items-center bg-stone-100 dark:bg-stone-800 rounded-xl shrink-0">
                <button 
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg transition-all min-w-[34px] min-h-[34px] flex items-center justify-center ${previewDevice === 'desktop' ? 'bg-white dark:bg-stone-900 shadow-xs text-stone-900 dark:text-white' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'}`}
                  title="Desktop View"
                  aria-label="Desktop View"
                >
                  <Monitor size={15} />
                </button>
                <button 
                  type="button"
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1.5 rounded-lg transition-all min-w-[34px] min-h-[34px] flex items-center justify-center ${previewDevice === 'tablet' ? 'bg-white dark:bg-stone-900 shadow-xs text-stone-900 dark:text-white' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'}`}
                  title="Tablet View"
                  aria-label="Tablet View"
                >
                  <Tablet size={15} /> 
                </button>
                <button 
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg transition-all min-w-[34px] min-h-[34px] flex items-center justify-center ${previewDevice === 'mobile' ? 'bg-white dark:bg-stone-900 shadow-xs text-stone-900 dark:text-white' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'}`}
                  title="Mobile View"
                  aria-label="Mobile View"
                >
                  <Smartphone size={15} />
                </button>
              </div>
              <span className="hidden sm:inline text-xs font-medium text-stone-500 dark:text-stone-400 truncate">
                {isPreviewMode ? 'Preview Mode' : 'Live Canvas'}
              </span>
           </div>
           
           <div className="flex items-center gap-2 shrink-0">
              <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
                 <button 
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="p-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition-all min-w-[34px] min-h-[34px] flex items-center justify-center"
                  title="Undo"
                  aria-label="Undo"
                >
                  <RotateCcw size={14} className="-scale-x-100" />
                </button>
                <div className="w-px h-4 bg-stone-200 dark:bg-stone-700 self-center mx-0.5" />
                <button 
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  className="p-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition-all min-w-[34px] min-h-[34px] flex items-center justify-center"
                  title="Redo"
                  aria-label="Redo"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveSite}
                disabled={sections.length === 0}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-40 whitespace-nowrap min-h-[38px]"
              >
                <Save size={14} />
                Save
              </button>

              <div className="relative">
                <button 
                  type="button"
                  onClick={() => setShowActionsMenu(!showActionsMenu)}
                  className={`p-2 rounded-xl transition-all min-w-[38px] min-h-[38px] flex items-center justify-center ${showActionsMenu ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-sm' : 'text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700'}`}
                  aria-label="Canvas actions"
                >
                  <MoreVertical size={18} />
                </button>

                <AnimatePresence>
                  {showActionsMenu && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowActionsMenu(false)} />
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl overflow-hidden z-50 p-1.5"
                      >
                         <button 
                          type="button"
                          onClick={() => { setIsPreviewMode(!isPreviewMode); setShowActionsMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-colors"
                        >
                          <Eye size={16} className={isPreviewMode ? 'text-emerald-500' : ''} />
                          {isPreviewMode ? 'Exit Preview' : 'Preview Mode'}
                        </button>
                        
                        <button 
                          type="button"
                          onClick={() => { handleSaveSite(); setShowActionsMenu(false); }}
                          disabled={sections.length === 0}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-stone-900 dark:text-white hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-colors disabled:opacity-40"
                        >
                          <Save size={16} />
                          Save Design
                        </button>

                        <div className="h-px bg-stone-100 dark:bg-stone-800 my-1 mx-2" />

                        <button 
                          type="button"
                          onClick={() => { clearAll(); setShowActionsMenu(false); }}
                          disabled={sections.length === 0}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors disabled:opacity-40"
                        >
                          <Trash2 size={16} />
                          Clear Canvas
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-auto p-4 sm:p-6 md:p-8 custom-scrollbar relative z-0 flex justify-center">
          <div 
            style={{ 
              width: previewDevice === 'mobile' ? '375px' : previewDevice === 'tablet' ? '768px' : '100%',
              maxWidth: previewDevice === 'desktop' ? '1000px' : 'none'
            }}
            className={`space-y-4 h-fit min-h-full shrink-0 mx-auto transition-all duration-300 ${previewDevice !== 'desktop' ? 'border-x border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-lg p-3' : 'max-w-4xl w-full'}`}
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sections.map(s => s.id)}
                strategy={verticalListSortingStrategy}
              >
                {sections.map((section, idx) => (
                  <SortableItem 
                    key={section.id} 
                    idx={idx}
                    section={section} 
                    isPreviewMode={isPreviewMode}
                    removeSection={removeSection}
                    moveSection={moveSection}
                    style={siteStyle}
                    isSelected={selectedSectionId === section.id}
                    onSelect={() => {
                        setSelectedSectionId(section.id);
                        setShowProperties(true);
                    }}
                    isFirst={idx === 0}
                    isLast={idx === sections.length - 1}
                    onRefine={handleRefineContent}
                    isRefining={isRefining}
                  />
                ))}
              </SortableContext>
            </DndContext>
            
            {sections.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 sm:py-32 text-center px-6 text-stone-500 dark:text-stone-400">
                <MousePointer2 size={36} className="mb-3 opacity-60" />
                <p className="text-base font-serif font-medium text-stone-700 dark:text-stone-200">Canvas is empty</p>
                <p className="text-xs mt-1 max-w-xs">Add sections or enter a site goal in the controls panel to generate a layout.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Theme Manager Modal */}
      <AnimatePresence>
        {showThemeManager && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowThemeManager(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            >
              <div className="p-5 sm:p-6 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/70 dark:bg-stone-950/40">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
                    <Palette size={18} />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-stone-900 dark:text-white">Saved Themes</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">Custom color & font profiles</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowThemeManager(false)}
                  className="p-2 hover:bg-stone-200/70 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
                  aria-label="Close themes modal"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customThemes.map((theme) => (
                    <div key={theme._id || theme.id} className="bg-stone-50/70 dark:bg-stone-800/50 p-4 rounded-2xl border border-stone-200 dark:border-stone-700 group relative">
                      <div className="flex justify-between items-start mb-3 gap-2">
                        <h4 className="font-bold text-stone-900 dark:text-white truncate">{theme.name}</h4>
                        <div className="flex gap-1.5 shrink-0">
                           <button 
                             type="button"
                             onClick={() => {
                               setSiteStyle({
                                 primaryColor: theme.primary,
                                 accentColor: theme.accent,
                                 fontFamily: theme.font as 'serif' | 'sans' | 'mono' | 'display',
                                 borderRadius: theme.radius as 'none' | 'small' | 'medium' | 'large' | 'full'
                               });
                               setActiveThemeId(theme.id || theme._id || '');
                               setShowThemeManager(false);
                               toast('Theme Applied', `Switched to ${theme.name}`, 'success');
                             }}
                             className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-lg transition-colors"
                             title="Apply Theme"
                             aria-label="Apply Theme"
                           >
                             <Check size={14} />
                           </button>
                           {user && (
                             <button 
                               type="button"
                               onClick={() => initiateDeleteTheme(theme)}
                               className="p-2 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900 rounded-lg transition-colors"
                               title="Delete Theme"
                               aria-label="Delete Theme"
                             >
                               <Trash2 size={14} />
                             </button>
                           )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                         <div className="flex gap-1.5">
                           <div className="w-6 h-6 rounded-full border border-stone-300 dark:border-stone-600" style={{ backgroundColor: theme.primary }} title="Primary" />
                           <div className="w-6 h-6 rounded-full border border-stone-300 dark:border-stone-600" style={{ backgroundColor: theme.accent }} title="Accent" />
                         </div>
                         <span aria-hidden="true">·</span>
                         <span className="font-medium capitalize">{theme.font}</span>
                         <span aria-hidden="true">·</span>
                         <span className="font-medium capitalize">{theme.radius} radius</span>
                      </div>
                    </div>
                  ))}
                  {customThemes.length === 0 && (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center text-stone-500 dark:text-stone-400">
                       <Palette size={32} className="mb-3 opacity-60" />
                       <p className="text-sm font-medium">No custom themes saved yet.</p>
                       <p className="text-xs mt-1">Save your current colors and typography to reuse them later.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Capture / Save Theme Modal */}
      <AnimatePresence>
        {editingTheme && (
           <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setEditingTheme(null)}
               className="absolute inset-0 bg-stone-950/70 backdrop-blur-sm"
             />
             <motion.div 
               initial={{ scale: 0.96, opacity: 0, y: 12 }}
               animate={{ scale: 1, opacity: 1, y: 0 }}
               exit={{ scale: 0.96, opacity: 0, y: 12 }}
               className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 w-full max-w-sm rounded-3xl shadow-2xl relative p-6 sm:p-8"
             >
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">Save Theme</h3>
                  <button
                    type="button"
                    onClick={() => setEditingTheme(null)}
                    className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-xl"
                    aria-label="Close modal"
                  >
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleSaveTheme} className="space-y-5">
                   <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">Theme Name</label>
                      <input 
                        required
                        autoFocus
                        value={editingTheme.name || ''}
                        onChange={(e) => setEditingTheme({...editingTheme, name: e.target.value})}
                        className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        placeholder="Ex: Studio Minimal"
                      />
                   </div>
                   <div className="flex gap-3">
                       <div className="flex-1 p-3.5 bg-stone-50 dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700 flex flex-col items-center gap-2">
                          <label className="text-xs font-medium text-stone-500 dark:text-stone-400">Primary</label>
                          <input 
                            type="color"
                            value={editingTheme.primary || siteStyle.primaryColor}
                            onChange={(e) => setEditingTheme({...editingTheme, primary: e.target.value})}
                            className="w-10 h-10 cursor-pointer rounded-lg border border-stone-300 dark:border-stone-600"
                          />
                          <span className="text-xs font-mono font-semibold text-stone-600 dark:text-stone-300 uppercase">{editingTheme.primary || siteStyle.primaryColor}</span>
                       </div>
                       <div className="flex-1 p-3.5 bg-stone-50 dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700 flex flex-col items-center gap-2">
                          <label className="text-xs font-medium text-stone-500 dark:text-stone-400">Accent</label>
                          <input 
                            type="color"
                            value={editingTheme.accent || siteStyle.accentColor}
                            onChange={(e) => setEditingTheme({...editingTheme, accent: e.target.value})}
                            className="w-10 h-10 cursor-pointer rounded-lg border border-stone-300 dark:border-stone-600"
                          />
                          <span className="text-xs font-mono font-semibold text-stone-600 dark:text-stone-300 uppercase">{editingTheme.accent || siteStyle.accentColor}</span>
                       </div>
                    </div>
                    <button 
                      type="submit"
                      className="w-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-white transition-all shadow-sm active:scale-95"
                    >
                      Save Theme
                    </button>
                </form>
             </motion.div>
           </div>
        )}
      </AnimatePresence>

      {/* Delete Theme Modal */}
      <AnimatePresence>
        {showDeleteThemeModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteThemeModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8 z-10"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">Delete Theme</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Permanent removal</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Are you sure you want to delete <span className="font-bold text-stone-900 dark:text-white">{themeToDelete?.name || 'this theme'}</span>? This action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmDeleteTheme}
                  disabled={isDeletingTheme}
                  className="flex-1 bg-rose-600 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-rose-700 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                >
                  {isDeletingTheme ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Delete Theme'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteThemeModal(false)}
                  className="px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-200 dark:hover:bg-stone-700 transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Save Modal */}
      <AnimatePresence>
        {showSaveModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSaveModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Save size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">Save Design</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Save layout to My Sites</p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Save this page layout and theme settings so you can view, reuse, or edit it anytime from My Sites.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmSaveSite}
                  disabled={isSavingSite}
                  className="flex-1 bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                >
                  {isSavingSite ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Save Design'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-200 dark:hover:bg-stone-700 transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clear All Modal */}
      <AnimatePresence>
        {showClearModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowClearModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">Clear Canvas</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Remove all sections</p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Are you sure you want to remove all sections from the canvas? You can still undo immediately afterward.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmClearAll}
                  className="flex-1 bg-rose-600 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-rose-700 transition-all shadow-sm active:scale-95"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearModal(false)}
                  className="px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-200 dark:hover:bg-stone-700 transition-all"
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
