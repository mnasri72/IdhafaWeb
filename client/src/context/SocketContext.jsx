import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { BASE_URL } from '../services/api';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState({}); // { conversationId: count }
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user && localStorage.getItem('token')) {
      const newSocket = io(BASE_URL, {
        auth: {
          token: localStorage.getItem('token')
        },
        withCredentials: true
      });

      newSocket.on('connect', () => {
        console.log('[Socket] Connected to server', newSocket.id);
      });

      newSocket.on('connect_error', (err) => {
        console.error('[Socket] Connection error:', err.message);
        // If auth error, maybe redirect to login?
        if (err.message.includes('Authentication error')) {
            console.warn('[Socket] Auth failed, check token');
        }
      });

      newSocket.on('message_notification', ({ conversationId, message }) => {
        console.log('[Socket] New message notification:', message);
        setUnreadMessages(prev => ({
          ...prev,
          [conversationId]: (prev[conversationId] || 0) + 1
        }));
        
        // Show a browser notification or internal toast
        if (Notification.permission === 'granted') {
          new Notification('Nouveau message', {
            body: message.content,
            icon: '/favicon.ico'
          });
        }
      });

      newSocket.on('new_invitation', (data) => {
        console.log('[Socket] New invitation received:', data);
        setNotifications(prev => [data, ...prev]);
      });

      setSocket(newSocket);

      return () => newSocket.close();
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [user]);

  const joinConversation = useCallback((conversationId) => {
    if (socket) {
      socket.emit('join_conversation', conversationId);
      // Clear unread count when joining
      setUnreadMessages(prev => {
        const next = { ...prev };
        delete next[conversationId];
        return next;
      });
    }
  }, [socket]);

  const leaveConversation = useCallback((conversationId) => {
    if (socket) {
      socket.emit('leave_conversation', conversationId);
    }
  }, [socket]);

  const value = {
    socket,
    unreadMessages,
    notifications,
    joinConversation,
    leaveConversation
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
