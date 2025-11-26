import { useState, useEffect, useRef } from 'react';
import { notificationsAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const audioRef = useRef(null);
  const navigate = useNavigate();
  const lastCountRef = useRef(0);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) fetchNotifications();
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
      console.error('Error:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const { data } = await notificationsAPI.getAll();
      setNotifications(data.notifications || []);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const playSound = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(e => console.log(e));
    }
  };

  const handleClick = async (notif) => {
    await notificationsAPI.markAsRead(notif.id);
    if (notif.type === 'collaboration_request') navigate('/trainer-dashboard');
    else if (notif.type.includes('collaboration_')) navigate('/company/collaboration-history');
    setIsOpen(false);
    fetchUnreadCount();
  };

  const getIcon = (type) => {
    if (type === 'collaboration_request') return '📨';
    if (type === 'collaboration_accepted') return '✅';
    if (type === 'collaboration_rejected') return '❌';
    return '🔔';
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <div className="relative">
      <audio ref={audioRef} src="/notification.mp3" preload="auto" />
      
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl z-20 max-h-96 overflow-y-auto">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-semibold text-lg">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={async () => {
                    await notificationsAPI.markAllAsRead();
                    fetchUnreadCount();
                    fetchNotifications();
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  Tout marquer comme lu
                </button>
              )}
            </div>
            
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Aucune notification
              </div>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.id}
                  onClick={() => handleClick(notif)}
                  className={`p-4 border-b hover:bg-gray-50 cursor-pointer transition-colors ${
                    !notif.read ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{getIcon(notif.type)}</div>
                    <div className="flex-1">
                      <h4 className={`text-sm ${!notif.read ? 'font-bold' : 'font-medium'}`}>
                        {notif.title}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-2">{formatTime(notif.created_at)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
