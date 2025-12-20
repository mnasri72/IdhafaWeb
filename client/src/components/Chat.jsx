import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api, { BASE_URL } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

/* Message Renderer Components */
const ImagePreview = ({ src }) => (
  <div className="mt-2 mb-1">
    <img 
      src={src} 
      alt="attachment" 
      onClick={() => window.open(src, '_blank')}
      className="rounded-xl max-w-full md:max-w-xs h-auto cursor-pointer border border-gray-200 hover:opacity-95 transition-opacity bg-white" 
    />
  </div>
);

const FileCard = ({ url }) => {
  const rawName = decodeURIComponent(url.split('/').pop());
  const parts = rawName.split('-');
  const fileName = parts.length > 2 ? parts.slice(2).join('-') : rawName;
  
  return (
    <div 
      onClick={() => window.open(url, '_blank')}
      className="flex items-center gap-3 p-3 bg-white rounded-xl cursor-pointer hover:shadow-md transition-shadow mt-2 mb-1 min-w-[200px] max-w-[280px] border border-gray-100"
    >
      <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
      </div>
      <div className="flex-1 min-w-0 text-left">
        <p className="text-sm font-semibold text-gray-900 truncate">{fileName}</p>
        <p className="text-xs text-gray-500">Document</p>
      </div>
      <div className="text-indigo-600 hover:text-indigo-700 bg-indigo-50 p-1.5 rounded-full">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
      </div>
    </div>
  );
};

const renderMessageContent = (content) => {
  if (!content) return null;
  const regex = /(\[(?:IMAGE|FILE)\]\s*http[^\s]+)/g;
  const parts = content.split(regex);
  
  return parts.map((part, index) => {
    const trimmed = part.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('[IMAGE]')) {
       const url = trimmed.replace('[IMAGE]', '').trim();
       return <ImagePreview key={index} src={url} />;
    } 
    if (trimmed.startsWith('[FILE]')) {
       const url = trimmed.replace('[FILE]', '').trim();
       return <FileCard key={index} url={url} />;
    }
    
    return <p key={index} className="whitespace-pre-wrap break-words">{trimmed}</p>;
  });
};

const Chat = ({ isEmbedded = false, initialConversationId = null, viewMode: propViewMode }) => {
  const { user } = useAuth();
  const viewMode = propViewMode || (user?.role === 'company' ? 'interactions' : 'conversations');
  const { socket, joinConversation, leaveConversation } = useSocket() || {};
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);

  const location = useLocation();
  const messagesEndRef = useRef(null);

  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // File Upload State
  const [attachment, setAttachment] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchConversations();
  }, [viewMode]);

  // Handle Socket Events
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      // Skip messages sent by current user (already added from API response)
      if (msg.sender_id === user.id) {
        console.log('[Chat] Skipping own message from socket (already added from API)');
        return;
      }
      
      if (selectedConversation && msg.conversation_id === selectedConversation.id) {
        setMessages(prev => [...prev, msg]);
        // Mark as seen immediately if viewing (New Endpoint)
        if (selectedConversation && msg.conversation_id === selectedConversation.id) {
            api.post('/chat/messages/mark-as-seen', { conversationId: selectedConversation.id }).catch(console.error);
        }
      } else {
        // Update unread count in lists
        setConversations(prev => prev.map(conv => {
          if (conv.id === msg.conversation_id || conv.conversation_id === msg.conversation_id) {
            return {
              ...conv,
              last_message: msg.content,
              last_message_at: msg.created_at,
              unread_count: (parseInt(conv.unread_count) || 0) + 1
            };
          }
          return conv;
        }));
      }
    };

    const handleMessagesSeen = ({ conversationId, seenBy }) => {
      if (selectedConversation && conversationId === selectedConversation.id && seenBy !== user.userId) {
        setMessages(prev => prev.map(m => ({ ...m, is_read: true })));
      }
    };


    const handleTyping = ({ userId, isTyping }) => {
      if (userId !== user.userId) {
        setOtherUserTyping(isTyping);
      }
    };

    const handleInvitationUpdate = ({ invitationId, status }) => {
      setConversations(prev => prev.map(conv => {
        if (conv.invitation_id === invitationId) {
          return { ...conv, invitation_status: status };
        }
        return conv;
      }));
      if (selectedConversation && selectedConversation.invitation_id === invitationId) {
        setSelectedConversation(prev => ({ ...prev, invitation_status: status }));
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('messages_seen', handleMessagesSeen);
    socket.on('user_typing', handleTyping);
    socket.on('invitation_seen', handleInvitationUpdate);
    socket.on('invitation_status_update', handleInvitationUpdate);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('messages_seen', handleMessagesSeen);
      socket.off('user_typing', handleTyping);
      socket.off('invitation_seen', handleInvitationUpdate);
      socket.off('invitation_status_update', handleInvitationUpdate);
    };
  }, [socket, selectedConversation, user]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const url = viewMode === 'interactions' ? '/chat/interactions' : '/chat/conversations';
      const response = await api.get(url);
      const data = viewMode === 'interactions' ? response.data.interactions : response.data.conversations;
      setConversations(data);
      
      // If navigating from Interactions page with companyId, auto-select that conversation
      if (location.state?.companyId && data.length > 0) {
        const matchingConv = data.find(c => c.company_id === location.state.companyId);
        if (matchingConv) {
          console.log('[Chat] Auto-selecting conversation for company:', location.state.companyId);
          handleSelectConversation(matchingConv);
        }
      } else if (data.length > 0 && !selectedConversation) {
        // Only auto-select if we have a conversation ID linked
        const firstWithConv = data.find(c => c.id || c.conversation_id);
        if (firstWithConv) {
          handleSelectConversation(firstWithConv);
        }
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConversation = async (conv) => {
    if (selectedConversation) {
      leaveConversation?.(selectedConversation.id || selectedConversation.conversation_id);
    }
    
    const id = conv.id || conv.conversation_id;
    if (id) {
      setSelectedConversation({ ...conv, id });
      joinConversation?.(id);
      fetchMessages(id);
      // Mark as seen (New Endpoint)
      api.post('/chat/messages/mark-as-seen', { conversationId: id }).catch(console.error);
      // Clear local unread count
      setConversations(prev => prev.map(c => (c.id === id || c.conversation_id === id) ? { ...c, unread_count: 0 } : c));
    } else {
      // It's an interaction without a conversation yet
      setSelectedConversation(conv);
      setMessages([]);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await api.get(`/chat/conversations/${conversationId}/messages`);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !attachment) || !selectedConversation) return;

    try {
      setSending(true);
      let messageContent = newMessage;

      if (attachment) {
        const formData = new FormData();
        formData.append('file', attachment);
        const uploadRes = await api.post('/chat/upload', formData, {
           headers: { 'Content-Type': 'multipart/form-data' }
        });
        const fullUrl = `${BASE_URL}${uploadRes.data.url}`;
        const tag = uploadRes.data.type.startsWith('image/') ? '[IMAGE]' : '[FILE]';
        messageContent = messageContent ? `${messageContent}\n\n${tag} ${fullUrl}` : `${tag} ${fullUrl}`;
      }

      let convId = selectedConversation.id || selectedConversation.conversation_id;

      // If no conversation exists (Enterprise initiating from interaction), create it
      if (!convId && viewMode === 'interactions') {
        const res = await api.post('/chat/conversations', {
          trainerId: selectedConversation.trainer_profile_id
        });
        convId = res.data.conversation.id;
        setSelectedConversation(prev => ({ ...prev, id: convId }));
        joinConversation?.(convId);
      }

      const response = await api.post(`/chat/conversations/${convId}/messages`, { content: messageContent });
      setMessages(prev => [...prev, response.data.message]);
      setNewMessage('');
      removeAttachment();
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
  };

  const handleTypingStart = () => {
    if (!isTyping && socket && selectedConversation?.id) {
      setIsTyping(true);
      socket.emit('typing', { conversationId: selectedConversation.id, isTyping: true });
    }
  };

  const handleTypingEnd = () => {
    if (isTyping && socket && selectedConversation?.id) {
      setIsTyping(false);
      socket.emit('typing', { conversationId: selectedConversation.id, isTyping: false });
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const heightClass = isEmbedded ? 'h-full' : 'h-[calc(100vh-4rem)]';

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      case 'viewed': return 'bg-blue-100 text-blue-700';
      case 'sent': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'accepted': return 'Acceptée';
      case 'rejected': return 'Refusée';
      case 'viewed': return 'Vue';
      case 'sent': return 'Envoyée';
      default: return status;
    }
  };

  const renderConversationCard = (conv) => {
    const convId = conv.id || conv.conversation_id;
    const isSelected = selectedConversation && ( 
      (selectedConversation.id && selectedConversation.id === convId) ||
      (selectedConversation.invitation_id && selectedConversation.invitation_id === conv.invitation_id)
    );

    return (
      <div
        key={conv.invitation_id || conv.id}
        onClick={() => handleSelectConversation(conv)}
        className={`group p-3 rounded-xl cursor-pointer transition-all duration-200 flex items-center space-x-3 ${
          isSelected ? 'bg-indigo-50 shadow-sm' : 'hover:bg-gray-50'
        }`}
      >
        <div className="relative flex-shrink-0">
          {conv.photo_url ? (
            <img src={conv.photo_url} className="w-12 h-12 rounded-full object-cover border border-gray-100" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-lg font-bold">
              {conv.first_name?.charAt(0)}
            </div>
          )}
          {conv.unread_count > 0 && (
            <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
              {conv.unread_count}
            </span>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-baseline">
            <h3 className={`text-[15px] truncate ${isSelected ? 'font-bold text-indigo-900' : 'font-semibold text-gray-900'}`}>
              {conv.first_name} {conv.last_name}
            </h3>
            {conv.last_message_at && (
              <span className="text-[10px] text-gray-400">
                {new Date(conv.last_message_at).toLocaleDateString()}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <div className="flex-1 min-w-0">
              <p className={`text-sm truncate ${isSelected ? 'text-indigo-700' : 'text-gray-500'}`}>
                {conv.last_message || 'Nouvelle interaction'}
              </p>
            </div>
            {viewMode === 'interactions' && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ml-2 shrink-0 ${
                getStatusColor(conv.invitation_status)
              }`}>
                {getStatusLabel(conv.invitation_status)}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center ${heightClass} bg-white`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className={`flex ${heightClass} bg-white overflow-hidden font-sans border border-gray-100 shadow-sm`}>
      {/* Sidebar */}
      <div className="w-80 md:w-96 flex flex-col border-r border-gray-100 bg-white shrink-0">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            {viewMode === 'interactions' ? 'Interactions' : 'Discussions'}
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {conversations.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 text-sm">Aucune interaction pour le moment</p>
            </div>
          ) : (
            <>
              {viewMode === 'interactions' ? (
                <>
                  {conversations.some(c => c.invitation_status === 'accepted') && (
                    <div className="space-y-1">
                      <h3 className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Discussions actives</h3>
                      {conversations.filter(c => c.invitation_status === 'accepted').map(conv => renderConversationCard(conv))}
                    </div>
                  )}

                  {conversations.some(c => c.invitation_status !== 'accepted') && (
                    <div className="space-y-1 pt-2">
                      <h3 className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Invitations envoyées</h3>
                      {conversations.filter(c => c.invitation_status !== 'accepted').map(conv => renderConversationCard(conv))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-1">
                   {conversations.map(conv => renderConversationCard(conv))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedConversation ? (
          <>
            <div className="h-16 border-b border-gray-100 flex items-center px-6 justify-between shrink-0">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  {selectedConversation.photo_url ? (
                    <img src={selectedConversation.photo_url} className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                      {selectedConversation.first_name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{selectedConversation.first_name} {selectedConversation.last_name}</h3>
                  {otherUserTyping && <p className="text-xs text-indigo-600 font-medium animate-pulse">En train d'écrire...</p>}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4 bg-gray-50/30">
              {/* Invitation Details / First Message (Hide if already in chat as message) */}
              {selectedConversation.invitation_message && (!messages.some(m => m.type === 'invitation' || m.content === selectedConversation.invitation_message)) && (
                <div className="flex justify-center my-4">
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 max-w-[85%] shadow-sm">
                    <p className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">Détails de l'invitation</p>
                    <p className="text-[14px] text-amber-900 italic">"{selectedConversation.invitation_message}"</p>
                    <p className="text-[10px] text-amber-600 mt-2">
                       Envoyée le {new Date(selectedConversation.invitation_created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}

              {messages.length === 0 && !selectedConversation.invitation_message ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <span className="text-4xl mb-4">💬</span>
                  <p>Aucun message encore. Envoyez-en un pour commencer !</p>
                </div>
              ) : (
                messages.map((msg, index) => {
                  // Debug IDs
                  if (index === 0) console.log('DEBUG: msg.sender_id', msg.sender_id, 'user.id', user?.id, 'user.userId', user?.userId);
                  const isOwn = msg.sender_id == (user.id || user.userId);
                  return (
                    <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-[15px] shadow-sm ${
                        isOwn ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                      }`}>
                        {renderMessageContent(msg.content)}
                        <div className={`text-[10px] mt-1 flex items-center justify-end ${isOwn ? 'text-indigo-100' : 'text-gray-400'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isOwn && (
                            <span className="ml-1 flex items-center gap-0.5" title={msg.is_read ? "Vu" : "Envoyé"}>
                              {msg.is_read ? (
                                // Double Check (Sky Blue) for SEEN - High Contrast on Indigo-600
                                <>
                                  <svg className="w-3.5 h-3.5 text-sky-300" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                                  <svg className="w-3.5 h-3.5 text-sky-300 -ml-2" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                                </>
                              ) : (
                                // Single Check (Light Indigo) for SENT - High Contrast on Indigo-600
                                <svg className="w-3.5 h-3.5 text-indigo-200" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-gray-100 bg-white">
              {attachment && (
                <div className="mb-3 flex items-center gap-2 p-2 bg-gray-50 rounded-lg max-w-fit">
                  <span className="text-xs font-medium truncate max-w-[200px]">{attachment.name}</span>
                  <button onClick={removeAttachment} className="text-red-500 hover:text-red-700">✕</button>
                </div>
              )}
              <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-400 hover:text-indigo-600 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                </button>
                <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => setAttachment(e.target.files[0])} />
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onFocus={handleTypingStart}
                  onBlur={handleTypingEnd}
                  placeholder={selectedConversation.invitation_status === 'accepted' || viewMode !== 'interactions' ? "Écrivez votre message..." : "Chat désactivé (Invitation non acceptée)"}
                  disabled={viewMode === 'interactions' && selectedConversation.invitation_status !== 'accepted'}
                  className={`flex-1 bg-gray-100 border-none rounded-full px-5 py-2.5 text-sm outline-none transition-all ${
                    viewMode === 'interactions' && selectedConversation.invitation_status !== 'accepted' 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'focus:ring-2 focus:ring-indigo-500/20'
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending || (!newMessage.trim() && !attachment) || (viewMode === 'interactions' && selectedConversation.invitation_status !== 'accepted')}
                  className="p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 shadow-md transition-transform active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50/30 text-center p-8">
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
              <svg className="w-10 h-10 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Vos Interactions</h2>
            <p className="text-gray-500 max-w-xs">Sélectionnez un formateur pour voir l'historique ou démarrer une discussion.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
