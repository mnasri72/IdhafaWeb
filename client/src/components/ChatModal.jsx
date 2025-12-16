import React, { useState, useEffect } from 'react';
import Chat from './Chat';
import { chatAPI } from '../services/api';

const ChatModal = ({ invitation, onClose }) => {
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initConversation = async () => {
      try {
        setLoading(true);
        // Use invitation data to create/fetch conversation
        // invitation.receiver_id is trainer user_id, invitation.sender_id is company user_id
        // We need to resolve company profile id from sender_id
        const response = await chatAPI.initConversation({
          trainerId: invitation.receiver_id, // trainer user_id
          companyId: invitation.sender_id // company user_id - API will resolve to company profile id
        });

        setConversationId(response.conversation.id);
      } catch (error) {
        console.error('Failed to initialize conversation:', error);
      } finally {
        setLoading(false);
      }
    };

    if (invitation) {
      initConversation();
    }
  }, [invitation]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p>Initialisation de la conversation...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-semibold">
            Conversation avec {invitation.company_name || `${invitation.first_name || ''} ${invitation.last_name || ''}`}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>
        <div className="h-[600px]">
          <Chat
            isEmbedded={true}
            initialConversationId={conversationId}
          />
        </div>
      </div>
    </div>
  );
};

export default ChatModal;