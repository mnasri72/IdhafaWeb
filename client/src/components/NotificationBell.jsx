import { useState, useEffect, useRef } from 'react';
import { notificationsAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NotificationBell = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef(null);
  const navigate = useNavigate();
  const lastCountRef = useRef(0);
  const dropdownRef = useRef(null);

  // Don't render if user is not logged in
  if (!user) return null;

  useEffect(() => {
    fetchUnreadCount();
    // Check profile completeness once per session
    const profileChecked = sessionStorage.getItem('profile_checked');
    if (!profileChecked && user?.role !== 'admin' && user?.role !== 'moderator') {
      notificationsAPI.checkProfile().catch(() => {});
      sessionStorage.setItem('profile_checked', '1');
    }
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) fetchNotifications();
  }, [isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const fetchUnreadCount = async () => {
    try {
      const { data } = await notificationsAPI.getUnreadCount();
      if (data.count > lastCountRef.current && lastCountRef.current > 0) {
        playSound();
      }
      lastCountRef.current = data.count;
      setUnreadCount(data.count);
    } catch (error) {
      // Silently fail — user might not have notifications table yet
    }
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.getAll();
      setNotifications(data.notifications || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const playSound = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  };

  const handleClick = async (notif) => {
    // Mark as read first
    try {
      await notificationsAPI.markAsRead(notif.id);
    } catch (e) {}

    // Navigate based on type
    const type = notif.type;
    if (type === 'profile_incomplete') {
      // Navigate to the user's profile page
      if (user?.role === 'trainer') navigate('/profile/trainer');
      else if (user?.role === 'company') navigate('/profile/company');
      else if (user?.role === 'organisme') navigate('/profile/organisme');
      else if (user?.role === 'student') navigate('/profile');
    } else if (type === 'collaboration_request' || type === 'training_collaboration_request') {
      navigate('/profile/interactions');
    } else if (type === 'collaboration_accepted' || type === 'collaboration_rejected') {
      navigate('/profile/interactions');
    } else if (type === 'training_collaboration_status') {
      navigate('/profile/organisme');
    } else if (type === 'plan_activated') {
      if (user?.role === 'trainer') navigate('/profile/trainer');
      else navigate('/profile/company');
    } else if (type === 'credits_added') {
      if (user?.role === 'trainer') navigate('/profile/trainer');
      else navigate('/profile/company');
    } else if (type === 'new_message') {
      navigate('/chat');
    } else if (type === 'order_activated') {
      if (user?.role === 'trainer') navigate('/profile/trainer');
      else navigate('/profile/company');
    } else if (type === 'new_missions') {
      navigate('/missions');
    } else if (type === 'new_formations') {
      navigate('/formations');
    } else if (type === 'new_trainers') {
      navigate('/formateurs');
    }

    setIsOpen(false);
    fetchUnreadCount();
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      fetchUnreadCount();
      fetchNotifications();
    } catch (e) {
      console.error('Failed to mark all read:', e);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      fetchUnreadCount();
    } catch (e) {
      console.error('Failed to delete notification:', e);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'profile_incomplete': return '⚠️';
      case 'collaboration_request': return '📨';
      case 'training_collaboration_request': return '🤝';
      case 'collaboration_accepted': return '✅';
      case 'training_collaboration_status': return '📋';
      case 'collaboration_rejected': return '❌';
      case 'plan_activated': return '👑';
      case 'credits_added': return '🪙';
      case 'order_activated': return '🧾';
      case 'new_message': return '💬';
      case 'welcome': return '🎉';
      default: return '🔔';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'profile_incomplete': return 'border-l-amber-500 bg-amber-50/50';
      case 'collaboration_request': return 'border-l-blue-500 bg-blue-50/50';
      case 'training_collaboration_request': return 'border-l-indigo-500 bg-indigo-50/50';
      case 'collaboration_accepted': return 'border-l-green-500 bg-green-50/50';
      case 'collaboration_rejected': return 'border-l-red-500 bg-red-50/50';
      case 'plan_activated': return 'border-l-violet-500 bg-violet-50/50';
      case 'credits_added': return 'border-l-amber-500 bg-amber-50/50';
      default: return 'border-l-gray-400 bg-gray-50/50';
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <audio ref={audioRef} src="/notification.mp3" preload="auto" />

      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-500 hover:text-gray-800 transition-all rounded-lg hover:bg-gray-100"
        aria-label="Notifications"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold leading-none text-white bg-red-500 rounded-full animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[380px] bg-white rounded-xl shadow-2xl z-50 border border-gray-100 overflow-hidden" style={{ maxHeight: '480px' }}>
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-white text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <p className="text-indigo-200 text-xs">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-indigo-200 hover:text-white transition-colors font-medium"
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="overflow-y-auto" style={{ maxHeight: '400px' }}>
            {loading ? (
              <div className="p-6 text-center text-gray-400 text-sm">
                <div className="animate-spin w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                Chargement...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-4xl mb-2">🔔</div>
                <p className="text-gray-400 text-sm">Aucune notification</p>
                <p className="text-gray-300 text-xs mt-1">Vous serez notifié des activités importantes</p>
              </div>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.id}
                  onClick={() => handleClick(notif)}
                  className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-all group ${
                    !notif.read ? `border-l-4 ${getTypeColor(notif.type)}` : 'border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-xl flex-shrink-0 mt-0.5">{getIcon(notif.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`text-sm leading-tight ${!notif.read ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                          {notif.title}
                        </h4>
                        <button
                          onClick={(e) => handleDelete(e, notif.id)}
                          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all flex-shrink-0 p-0.5"
                          title="Supprimer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.message}</p>
                      <p className="text-[10px] text-gray-300 mt-1 font-medium">{formatTime(notif.created_at)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
