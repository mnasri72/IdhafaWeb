import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api, { BASE_URL } from '../services/api';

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
  // Try to extract a clean filename (remove timestamp prefix if present in ID-TIMESTAMP-NAME format)
  // Logic: split by dash, if first part is ID (numeric) and second is huge number (timestamp), slice.
  // Simple regex fallback: remove anything before the first dash if it looks like an ID, or just show full name.
  // Actually, filename is usually `USERID-TIMESTAMP-NAME`.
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
  
  // Regex to match [TAG] URL
  // It handles: [IMAGE] url   OR   [FILE] url
  // And ensures we can interleave text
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

const Chat = ({ isEmbedded = false, initialConversationId = null }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const location = useLocation();

  // Search State & Logic
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // File Upload State
  const [attachment, setAttachment] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm.trim()) {
        const lowerTerm = searchTerm.toLowerCase();
        const results = conversations.filter(conv => {
          const fullName = `${conv.first_name || ''} ${conv.last_name || ''}`.toLowerCase();
          const lastMsg = (conv.last_message || '').toLowerCase();
          return fullName.includes(lowerTerm) || lastMsg.includes(lowerTerm);
        });
        setSearchResults(results);
        setShowSuggestions(true);
      } else {
        setSearchResults([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, conversations]);

  const handleSelectSuggestion = (conv) => {
    setSelectedConversation(conv);
    setSearchTerm('');
    setShowSuggestions(false);
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // Effect to select initial conversation when provided
  useEffect(() => {
    if (initialConversationId && conversations.length > 0) {
      const targetConv = conversations.find(c => c.id === initialConversationId);
      if (targetConv && (!selectedConversation || selectedConversation.id !== initialConversationId)) {
        setSelectedConversation(targetConv);
      }
    }
  }, [conversations, initialConversationId, selectedConversation]);

  // Effect to select conversation from navigation state
  useEffect(() => {
    if (location.state?.companyId && conversations.length > 0) {
      const targetConv = conversations.find(c => c.company_profile_id === location.state.companyId);
      if (targetConv) {
        setSelectedConversation(targetConv);
      }
    }
  }, [conversations, location.state]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/chat/conversations');
      setConversations(response.data.conversations);
      
      // If we don't have a specific target, auto-select first
      if (response.data.conversations.length > 0 && !selectedConversation && !location.state?.companyId) {
        setSelectedConversation(response.data.conversations[0]);
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      // Set up auto-refresh every 5 seconds
      const interval = setInterval(() => {
        fetchMessages(selectedConversation.id);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await api.get(`/chat/conversations/${conversationId}/messages`);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleFileIconClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAttachment(file);
      
      if (file.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null);
      }
      setShowPlusMenu(false);
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if ((!newMessage.trim() && !attachment) || !selectedConversation) return;

    try {
      setSending(true);
      let messageContent = newMessage;

      // Upload file if exists
      if (attachment) {
        const formData = new FormData();
        formData.append('file', attachment);
        
        const uploadRes = await api.post('/chat/upload', formData, {
           headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const fileUrl = uploadRes.data.url;
        const fileType = uploadRes.data.type;
        const fullUrl = `${BASE_URL}${fileUrl}`;

        // Append to message content
        if (fileType.startsWith('image/')) {
           messageContent = messageContent ? `${messageContent}\n\n[IMAGE] ${fullUrl}` : `[IMAGE] ${fullUrl}`;
        } else {
           messageContent = messageContent ? `${messageContent}\n\n[FILE] ${fullUrl}` : `[FILE] ${fullUrl}`;
        }
      }

      const response = await api.post(
        `/chat/conversations/${selectedConversation.id}/messages`,
        { content: messageContent }
      );
      
      setMessages([...messages, response.data.message]);
      setNewMessage('');
      removeAttachment();
      scrollToBottom();
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
  };

  const getUserId = () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId;
    } catch (e) {
      return null;
    }
  };

  const currentUserId = getUserId();

  // Determine height class based on context
  const heightClass = isEmbedded ? 'h-full' : 'h-[calc(100vh-4rem)]';

  if (loading) {
    return (
      <div className={`flex items-center justify-center ${heightClass} bg-white`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className={`flex ${heightClass} bg-white overflow-hidden font-sans`}>
      {/* Sidebar - Always visible on desktop, could be hidden on mobile if we added responsive logic */}
      <div className="w-80 md:w-96 flex flex-col border-r border-gray-100 bg-white shrink-0">
        
        {/* Sidebar Header */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Discussions</h2>
            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors">
              <span className="text-lg">✏️</span>
            </div>
          </div>
          
          {/* Smart Search Bar with Autocomplete */}
          <div className="relative z-50">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => searchTerm.trim() && setShowSuggestions(true)}
                placeholder="Rechercher une discussion..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                autoComplete="off"
              />
              <svg 
                className="w-5 h-5 text-gray-400 absolute left-3 top-2.5 pointer-events-none"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              
              {/* Clear button */}
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Autocomplete Dropdown */}
            {showSuggestions && searchTerm.trim() && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 max-h-72 overflow-y-auto overflow-x-hidden z-[60]">
                {searchResults.length > 0 ? (
                  <ul className="py-2">
                    {searchResults.map((result) => (
                      <li 
                        key={result.id}
                        onClick={() => handleSelectSuggestion(result)}
                        className="px-4 py-3 hover:bg-indigo-50 cursor-pointer flex items-center space-x-3 transition-colors border-b border-gray-50 last:border-0"
                      >
                         <div className="relative flex-shrink-0">
                          {result.photo_url ? (
                            <img src={result.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm">
                              {result.first_name?.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {result.first_name} {result.last_name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {result.last_message || 'Nouvelle conversation'}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                   <div className="p-4 text-center text-gray-500 text-sm">
                     Aucun résultat trouvé pour "{searchTerm}"
                   </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {conversations.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 text-sm">Aucune conversation</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className={`group p-3 rounded-xl cursor-pointer transition-all duration-200 flex items-center space-x-3 ${
                  selectedConversation?.id === conv.id 
                    ? 'bg-indigo-50 shadow-sm' 
                    : 'hover:bg-gray-100'
                }`}
              >
                <div className="relative flex-shrink-0">
                  {conv.photo_url ? (
                    <img
                      src={conv.photo_url}
                      alt=""
                      className="w-12 h-12 rounded-full object-cover border border-gray-100"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-sm">
                      {conv.first_name?.charAt(0) || '?'}
                    </div>
                  )}
                  {/* Online Status Indicator (Mock) */}
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={`text-[15px] truncate ${selectedConversation?.id === conv.id ? 'font-bold text-indigo-900' : 'font-semibold text-gray-900'}`}>
                      {conv.first_name} {conv.last_name}
                    </h3>
                    {conv.last_message_at && (
                      <span className={`text-xs ${selectedConversation?.id === conv.id ? 'text-indigo-600 font-medium' : 'text-gray-500'}`}>
                        {new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  <p className={`text-sm truncate ${selectedConversation?.id === conv.id ? 'text-indigo-700 font-medium' : 'text-gray-500'}`}>
                    {conv.last_message ? (
                      conv.last_message
                    ) : (
                      <span className="italic opacity-80">Nouvelle conversation</span>
                    )}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white relative">
        {selectedConversation ? (
          <>
            {/* Header */}
            <div className="h-20 border-b border-gray-100 flex items-center px-6 justify-between shrink-0 bg-white/90 backdrop-blur-sm z-10">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  {selectedConversation.photo_url ? (
                    <img
                      src={selectedConversation.photo_url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-50"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-bold ring-2 ring-indigo-50">
                      {selectedConversation.first_name?.charAt(0) || '?'}
                    </div>
                  )}
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {selectedConversation.first_name} {selectedConversation.last_name}
                  </h3>
                  <p className="text-xs text-green-600 font-medium">En ligne</p>
                </div>
              </div>
              <div className="flex space-x-3 text-indigo-600">
                <button className="p-2 rounded-full hover:bg-indigo-50 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </button>
                <button className="p-2 rounded-full hover:bg-indigo-50 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Messages List - Messenger Style Bubbles */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-60">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                     <span className="text-4xl">👋</span>
                  </div>
                  <p>Dites bonjour à {selectedConversation.first_name} !</p>
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isOwnMessage = msg.sender_id === currentUserId;
                  const showAvatar = !isOwnMessage && (index === 0 || messages[index - 1].sender_id !== msg.sender_id);
                  const isSequential = index > 0 && messages[index - 1].sender_id === msg.sender_id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start items-end'} ${isSequential ? 'mt-1' : 'mt-4'}`}
                    >
                      {/* Avatar for valid other-person messages */}
                      {!isOwnMessage && (
                        <div className={`w-8 flex-shrink-0 mr-2 ${showAvatar ? 'block' : 'invisible'}`}>
                          {selectedConversation.photo_url ? (
                             <img src={selectedConversation.photo_url} className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                             <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                                {selectedConversation.first_name?.charAt(0)}
                             </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`max-w-[70%] px-4 py-2.5 shadow-sm text-[15px] leading-relaxed relative group ${
                          isOwnMessage
                            ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-sm'
                            : 'bg-gray-100 text-gray-900 rounded-2xl rounded-tl-sm'
                        }`}
                      >
                        {renderMessageContent(msg.content)}
                        
                        {/* Timestamp on hover */}
                        <div className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs text-gray-400 whitespace-nowrap ${isOwnMessage ? '-left-16' : '-right-16'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area - Messenger Style */}
            <div className="p-4 bg-white shrink-0 relative">
               {/* Preview Area */}
               {attachment && (
                 <div className="absolute bottom-full left-4 mb-2 p-2 bg-white rounded-xl shadow-lg border border-gray-100 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
                    {previewUrl ? (
                      <img src={previewUrl} alt="Preview" className="h-20 w-auto rounded-lg object-cover" />
                    ) : (
                      <div className="h-16 w-16 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500">
                        📄
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-700 max-w-[150px] truncate">{attachment.name}</span>
                      <span className="text-xs text-gray-500">{(attachment.size / 1024).toFixed(1)} KB</span>
                    </div>
                    <button 
                      onClick={removeAttachment}
                      className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                 </div>
               )}

               {/* Hidden File Input */}
               <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleFileChange} 
                 className="hidden" 
                 accept="image/*,.pdf,.doc,.docx"
               />

               {/* Plus Menu */}
               {showPlusMenu && (
                 <div className="absolute bottom-20 left-4 w-48 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-20 animate-in fade-in zoom-in duration-200">
                   <div className="py-1">
                     <button onClick={() => { if(fileInputRef.current) { fileInputRef.current.accept='image/*'; handleFileIconClick(); } }} className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 text-sm font-medium text-gray-700">
                       <span className="text-indigo-500">🖼️</span> Photo
                     </button>
                     <button onClick={() => { if(fileInputRef.current) { fileInputRef.current.accept='.pdf,.doc,.docx'; handleFileIconClick(); } }} className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 text-sm font-medium text-gray-700">
                       <span className="text-blue-500">📄</span> Document
                     </button>
                   </div>
                 </div>
               )}

               <form 
                  onSubmit={handleSendMessage} 
                  className="flex items-center space-x-3 bg-white"
               >
                 <div className="flex space-x-2 text-indigo-600">
                    <button 
                      type="button" 
                      onClick={() => setShowPlusMenu(!showPlusMenu)}
                      className={`p-2 rounded-full transition-colors ${showPlusMenu ? 'bg-indigo-50 text-indigo-700 rotate-45' : 'hover:bg-gray-100'}`}
                    >
                       <svg className="w-6 h-6 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <button 
                      type="button" 
                      onClick={() => { if(fileInputRef.current) { fileInputRef.current.accept='image/*'; handleFileIconClick(); } }}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </button>
                 </div>

                 <div className="flex-1 relative">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={attachment ? "Ajouter un message..." : "Aa"}
                      className="w-full pl-5 pr-12 py-2.5 bg-gray-100 text-gray-900 placeholder-gray-500 rounded-full border-none focus:ring-0 outline-none transition-all"
                      disabled={sending}
                    />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-yellow-500 transition-colors">
                       ☺
                    </button>
                 </div>

                 <button
                    type="submit"
                    disabled={sending || (!newMessage.trim() && !attachment)}
                    className="p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-transform transform active:scale-95 shadow-md"
                 >
                    {sending ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <svg className="w-5 h-5 translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    )}
                 </button>
               </form>
            </div>
          </>
        ) : (
          /* Empty Chat Area State */
          <div className="flex flex-col items-center justify-center h-full bg-white text-center p-8">
            <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
              <svg className="w-12 h-12 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Vos messages</h2>
            <p className="text-gray-500 max-w-sm">
              Sélectionnez une conversation dans la liste pour commencer à discuter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
