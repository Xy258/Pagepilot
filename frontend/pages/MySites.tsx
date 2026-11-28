import React, { useState, useEffect } from 'react';
import { 
  Layout, 
  Eye, 
  Trash2, 
  Clock, 
  ExternalLink, 
  MousePointer2, 
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../lib/api';
import { QuotaErrorBox } from '../components/QuotaErrorBox';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

interface SavedSite {
  id: string;
  _id: string;
  goal: string;
  sections: any[];
  style: any;
  createdAt: any;
  updatedAt: any;
}

const renderMiniSection = (section: any, style: any, index: number) => {
  const accent = style?.accentColor || '#d97706'; // default amber-600

  switch (section.type) {
    case 'hero':
      return (
        <div key={section.id || index} className="p-2 border-b border-stone-100/50 flex flex-col items-center gap-1 bg-white shrink-0">
          <div className="h-1 bg-stone-900/15 rounded w-1/2" />
          <div className="h-0.5 bg-stone-900/5 rounded w-3/4" />
          <div className="flex gap-1 mt-0.5">
            <div className="h-1.5 w-4 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="h-1.5 w-4 rounded-sm bg-stone-200" />
          </div>
        </div>
      );
    case 'features':
    case 'services':
      return (
        <div key={section.id || index} className="p-2 border-b border-stone-100/50 grid grid-cols-3 gap-1 bg-stone-50/50 shrink-0">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white p-1 rounded border border-stone-100 flex flex-col gap-0.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
              <div className="h-0.5 bg-stone-950/10 rounded w-full" />
              <div className="h-0.5 bg-stone-950/5 rounded w-2/3" />
            </div>
          ))}
        </div>
      );
    case 'gallery':
    case 'portfolio':
    case 'team':
      return (
        <div key={section.id || index} className="p-2 border-b border-stone-100/50 grid grid-cols-2 gap-1 bg-white shrink-0">
          <div className="aspect-[4/3] bg-stone-100 rounded" />
          <div className="aspect-[4/3] bg-stone-100 rounded" />
        </div>
      );
    case 'pricing':
      return (
        <div key={section.id || index} className="p-2 border-b border-stone-100/50 grid grid-cols-3 gap-1 bg-stone-50/50 shrink-0">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white p-1 rounded border border-stone-100 flex flex-col gap-0.5 items-center">
              <div className="h-1 bg-stone-900/10 rounded w-2/3" />
              <div className="h-2 w-full mt-1 bg-stone-50 rounded" style={{ borderColor: accent }} />
            </div>
          ))}
        </div>
      );
    case 'contact':
    case 'form':
      return (
        <div key={section.id || index} className="p-2 border-b border-stone-100/50 flex flex-col gap-1 bg-white shrink-0">
          <div className="h-1 bg-stone-900/10 rounded w-1/3 mx-auto" />
          <div className="h-2 bg-stone-50 border border-stone-100 rounded w-full" />
          <div className="h-2 rounded-sm w-8 mx-auto" style={{ backgroundColor: accent }} />
        </div>
      );
    case 'footer':
      return (
        <div key={section.id || index} className="p-1.5 bg-stone-900 flex justify-between items-center text-[5px] px-2 text-stone-500 shrink-0">
          <span>© Page Pilot</span>
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-stone-700" />
            <span className="w-1.5 h-1.5 rounded-full bg-stone-700" />
          </div>
        </div>
      );
    default:
      return (
        <div key={section.id || index} className="p-1.5 border-b border-stone-50 flex items-center justify-between bg-white shrink-0">
          <div className="h-1 bg-stone-900/10 rounded w-1/3" />
          <div className="h-1 bg-stone-900/5 rounded w-1/4" />
        </div>
      );
  }
};

export default function MySites() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sites, setSites] = useState<SavedSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [siteToDelete, setSiteToDelete] = useState<SavedSite | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchSites = async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await api.sites.list();
      setSites(data || []);
    } catch (err) {
      console.error('Failed to fetch sites:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSites();
  }, [user]);

  const initiateDelete = (site: SavedSite, e: React.MouseEvent) => {
    e.stopPropagation();
    setSiteToDelete(site);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!siteToDelete) return;
    const id = siteToDelete._id || siteToDelete.id;
    
    setIsDeleting(true);
    try {
      await api.sites.delete(id);
      setShowDeleteModal(false);
      setSiteToDelete(null);
      fetchSites();
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredSites = sites.filter(s => 
    (s.goal || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.id || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPreviewImage = (site: SavedSite) => {
    // Try to find an image in any section
    const imageSection = site.sections?.find(s => 
      (s.type === 'image' && s.content?.url) || 
      (s.type === 'gallery' && s.content?.urls?.[0])
    );
    
    if (imageSection) {
      if (imageSection.type === 'image') return imageSection.content?.url;
      if (imageSection.type === 'gallery') return imageSection.content?.urls?.[0];
    }
    
    return null;
  };

  return (
    <div className="space-y-8 pb-20">
      {error && <QuotaErrorBox error={error.message || String(error)} />}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-stone-900 dark:text-white tracking-tight">My Sites</h2>
          <p className="text-stone-500 dark:text-stone-400 font-medium text-sm">Manage your saved landing page designs.</p>
        </div>
        <Link 
          to="/builder"
          className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 dark:bg-emerald-600 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors shadow-lg shadow-stone-900/10 self-start md:self-auto"
        >
          <Layout size={16} />
          New Design
        </Link>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-stone-400 dark:text-stone-500">
          <Search size={18} />
        </div>
        <input 
          type="text"
          placeholder="Search your designs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm font-medium text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-sm"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Loading saved designs">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-64 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl flex items-center justify-center">
              <Loader2 size={24} className="text-emerald-600 animate-spin" />
            </div>
          ))}
        </div>
      ) : filteredSites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSites.map((site, i) => (
            <motion.div
              key={site._id || site.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.2 }}
              className={`group bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm hover:shadow-xl dark:hover:shadow-black/30 transition-all flex flex-col h-full ${
                activeMenuId === (site._id || site.id) ? 'z-30 relative' : 'z-0'
              }`}
            >
              <div className="aspect-[16/10] bg-stone-50 dark:bg-stone-950 relative overflow-hidden rounded-t-3xl flex items-center justify-center border-b border-stone-100 dark:border-stone-800">
                {getPreviewImage(site) ? (
                  <img 
                    src={getPreviewImage(site)} 
                    alt={site.goal} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col justify-start p-3 bg-stone-50/50 dark:bg-stone-950/60 select-none overflow-hidden transition-transform duration-500 group-hover:scale-105">
                    {/* Mini Browser Bar */}
                    <div className="h-3 bg-white dark:bg-stone-900 border border-stone-100 dark:border-stone-800 rounded-t-lg flex items-center justify-between px-2 shrink-0 shadow-sm">
                      <div className="flex gap-0.5">
                        <span className="w-1 h-1 rounded-full bg-stone-200 dark:bg-stone-700" />
                        <span className="w-1 h-1 rounded-full bg-stone-200 dark:bg-stone-700" />
                        <span className="w-1 h-1 rounded-full bg-stone-200 dark:bg-stone-700" />
                      </div>
                      <div className="w-1/3 h-1 bg-stone-100 dark:bg-stone-800 rounded" />
                      <div className="w-3 h-1.5 rounded" style={{ backgroundColor: site.style?.accentColor || '#10b981' }} />
                    </div>
                    
                    {/* Mini Sections */}
                    <div className="flex-1 bg-white border-x border-b border-stone-100 dark:border-stone-800 rounded-b-lg overflow-hidden shadow-inner flex flex-col">
                      {site.sections && site.sections.length > 0 ? (
                        site.sections.slice(0, 4).map((sec, idx) => renderMiniSection(sec, site.style, idx))
                      ) : (
                        <div className="flex-1 flex items-center justify-center p-4">
                          <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider">Empty Canvas</span>
                        </div>
                      )}
                      {site.sections && site.sections.length > 4 && (
                        <div className="h-1.5 bg-gradient-to-t from-stone-50 to-transparent shrink-0" />
                      )}
                    </div>
                  </div>
                )}
                
                <div className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                   <button
                    type="button"
                    onClick={() => navigate('/builder', { state: { site } })}
                    className="p-3 bg-white text-stone-900 rounded-full hover:scale-105 transition-transform shadow-xl"
                    aria-label="Edit Design"
                    title="Edit Design"
                   >
                     <Edit2 size={18} />
                   </button>
                   <button
                    type="button"
                    onClick={(e) => initiateDelete(site, e)}
                    className="p-3 bg-rose-600 text-white rounded-full hover:scale-105 transition-transform shadow-xl"
                    aria-label="Delete Design"
                    title="Delete Design"
                   >
                     <Trash2 size={18} />
                   </button>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-stone-900 dark:text-white truncate leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {site.goal || 'Untitled Site'}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 font-medium mt-1 tabular-nums">
                      {site.sections?.length || 0} sections • {site.style?.fontFamily || 'serif'}
                    </p>
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const id = site._id || site.id;
                        setActiveMenuId(activeMenuId === id ? null : id);
                      }}
                      aria-label="Design actions"
                      className="p-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-white transition-colors rounded-lg"
                    >
                      <MoreVertical size={18} />
                    </button>
                    <AnimatePresence>
                      {activeMenuId === (site._id || site.id) && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setActiveMenuId(null)} />
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                            className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden z-50 p-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => navigate('/builder', { state: { site } })}
                              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 rounded-xl transition-colors"
                            >
                              <Edit2 size={14} />
                              Edit Design
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                setActiveMenuId(null);
                                initiateDelete(site, e);
                              }}
                              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                            >
                              <Trash2 size={14} />
                              Delete Design
                            </button>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                    {site.sections?.length || 0} {site.sections?.length === 1 ? 'section' : 'sections'}
                  </span>
                  <div className="flex items-center gap-1.5 text-stone-400 dark:text-stone-500">
                    <Clock size={12} />
                    <span className="text-xs font-medium tabular-nums">
                      {site.updatedAt ? new Date(site.updatedAt).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="py-24 flex flex-col items-center justify-center text-center space-y-5">
           <div className="w-20 h-20 rounded-3xl bg-stone-100 dark:bg-stone-900 flex items-center justify-center text-stone-400 dark:text-stone-500 border border-stone-200 dark:border-stone-800">
              <MousePointer2 size={34} />
           </div>
           <div className="space-y-1.5">
             <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">No saved sites yet</h3>
             <p className="text-stone-500 dark:text-stone-400 max-w-xs mx-auto text-sm">Create your first landing page layout in the Page Builder.</p>
           </div>
           <Link 
            to="/builder"
            className="px-7 py-3 bg-stone-900 dark:bg-emerald-600 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors shadow-lg"
           >
             Create First Site
           </Link>
        </div>
      )}

      {/* Delete Design Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden p-7 z-10"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete Design</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                Are you sure you want to permanently delete <span className="font-bold text-stone-900 dark:text-white">{siteToDelete?.goal || 'Untitled Site'}</span> and all of its sections?
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-rose-700 transition-colors disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Delete Design'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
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
