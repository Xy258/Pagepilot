import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, Check, Trash2, Info, Sparkles, ShoppingBag, Gift } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';
import { NotificationType } from '../services/notificationService';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

const safeFormatDistanceToNow = (date: any) => {
  if (!date) return 'just now';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'just now';
    return formatDistanceToNow(d, { addSuffix: true });
  } catch (e) {
    return 'just now';
  }
};

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, deleteNotification } = useNotifications();

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case 'welcome': return <Gift size={16} className="text-pink-500" />;
      case 'publication': return <Sparkles size={16} className="text-emerald-500" />;
      case 'order': return <ShoppingBag size={16} className="text-blue-500" />;
      case 'success': return <Check size={16} className="text-emerald-500" />;
      case 'warning': return <Info size={16} className="text-amber-500" />;
      case 'error': return <X size={16} className="text-rose-500" />;
      case 'info': return <Info size={16} className="text-blue-500" />;
      default: return <Info size={16} className="text-stone-400" />;
    }
  };

  const handleMarkAsRead = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    await markAsRead(id);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    await deleteNotification(id);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleClearAll = async () => {
    await clearAll();
  };

  return (
    <div className="relative">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="notifications-panel"
        className={`min-w-[40px] min-h-[40px] flex items-center justify-center transition-all relative rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isOpen ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'text-stone-500 dark:text-stone-300 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
      >
        <Bell size={19} />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 bg-emerald-600 text-[10px] text-white font-bold rounded-full border-2 border-white dark:border-stone-900 shadow-sm flex items-center justify-center tabular-nums"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-stone-950/20 backdrop-blur-[1px]" 
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              id="notifications-panel"
              role="dialog"
              aria-label="Notifications"
              className="fixed inset-x-4 top-[4.5rem] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-3 w-auto sm:w-[25rem] max-h-[calc(100dvh-6rem)] bg-stone-900/95 backdrop-blur-2xl rounded-2xl sm:rounded-3xl shadow-2xl border border-white/10 z-50 overflow-hidden"
            >
              <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                   <h3 className="text-xs font-bold text-white uppercase tracking-wider">Notifications</h3>
                   {unreadCount > 0 && (
                     <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                       ({unreadCount} unread)
                     </span>
                   )}
                </div>
                {notifications.length > 0 && (
                  <div className="flex gap-3">
                    <button 
                      type="button"
                      onClick={handleMarkAllAsRead}
                      className="text-xs font-medium text-stone-300 hover:text-white transition-colors whitespace-nowrap"
                    >
                      Mark all read
                    </button>
                    <button 
                      type="button"
                      onClick={handleClearAll}
                      className="text-xs font-medium text-stone-400 hover:text-rose-300 transition-colors whitespace-nowrap"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-[min(420px,calc(100dvh_-_15rem))] overflow-y-auto no-scrollbar">
                {notifications.length > 0 ? (
                  <div className="divide-y divide-white/5">
                    {notifications.map((n) => (
                      <div 
                        key={n._id || n.id}
                        className={`p-4 sm:p-5 group transition-colors relative ${!n.read ? 'bg-white/[0.04]' : 'hover:bg-white/[0.03]'}`}
                      >
                         <div className="flex gap-3.5">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${!n.read ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-stone-800/60 border-white/5'}`}>
                              {getIcon(n.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                               <div className="flex items-start justify-between gap-2 mb-1 pr-20 sm:pr-0">
                                  <h4 className={`text-sm leading-tight truncate ${!n.read ? 'font-bold text-white' : 'font-semibold text-stone-200'}`}>
                                    {n.title}
                                  </h4>
                                  <span className="text-[11px] font-medium text-stone-400 whitespace-nowrap mt-0.5 tabular-nums">
                                    {safeFormatDistanceToNow(n.createdAt)}
                                  </span>
                               </div>
                               <p className={`text-xs leading-relaxed line-clamp-2 transition-colors ${!n.read ? 'text-stone-300' : 'text-stone-400'}`}>
                                 {n.message}
                               </p>
                            </div>
                         </div>
                         
                         <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity flex gap-1.5">
                            {!n.read && (
                              <button 
                                onClick={(e) => handleMarkAsRead(e, n._id || n.id || '')}
                                className="min-w-[34px] min-h-[34px] flex items-center justify-center bg-stone-800 border border-white/10 rounded-xl text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all shadow-xl active:scale-90"
                                type="button"
                                aria-label={`Mark ${n.title} as read`}
                                title="Mark as read"
                              >
                                <Check size={14} />
                              </button>
                            )}
                            <button 
                              onClick={(e) => handleDelete(e, n._id || n.id || '')}
                              className="min-w-[34px] min-h-[34px] flex items-center justify-center bg-stone-800 border border-white/10 rounded-xl text-stone-300 hover:bg-rose-500 hover:text-white transition-all shadow-xl active:scale-90"
                              type="button"
                              aria-label={`Delete ${n.title}`}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                         </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 sm:p-16 text-center space-y-3">
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-14 h-14 bg-stone-800/60 rounded-2xl flex items-center justify-center mx-auto mb-4 text-stone-400 border border-white/5"
                    >
                      <Bell size={28} strokeWidth={1.5} />
                    </motion.div>
                    <h3 className="text-sm font-bold text-white">You&apos;re all caught up</h3>
                    <p className="text-xs text-stone-400 font-medium leading-relaxed max-w-[15rem] mx-auto">New activity will appear here.</p>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-white/5 border-t border-white/10 text-center">
                <Link to="/settings" onClick={() => setIsOpen(false)} className="text-xs font-semibold text-stone-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded px-2 py-1 inline-block">
                  Notification settings
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
