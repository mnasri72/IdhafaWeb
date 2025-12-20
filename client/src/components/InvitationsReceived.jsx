import React, { useEffect, useState } from 'react';
import { getInvitationsReceived, respondInvitation } from '../services/trainerService';
import ChatModal from './ChatModal';

export default function InvitationsReceived() {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getInvitationsReceived();
      setInvitations(data.invitations || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleResponse = async (id, status) => {
    try {
      await respondInvitation(id, status);
      setInvitations(prev => prev.map(inv => inv.id === id ? { ...inv, status } : inv));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReply = (invitation) => {
    setSelectedInvitation(invitation);
    setChatModalOpen(true);
  };

  return (
    <div className="p-4 bg-white rounded-md shadow-sm">
      <h3 className="text-lg font-semibold mb-3">Invitations reçues</h3>
      {loading ? (
        <div className="text-sm text-gray-500">Chargement...</div>
      ) : (
        <div className="space-y-3">
          {invitations.length === 0 && <div className="text-sm text-gray-600">Aucune invitation pour le moment.</div>}
          {invitations.map(inv => (
            <div key={inv.id} className="border rounded p-3 bg-gray-50 flex items-start justify-between">
              <div>
                <div className="font-medium text-sm">{inv.company_name || `${inv.first_name || ''} ${inv.last_name || ''}`}</div>
                <div className="text-sm text-gray-700 mt-1">{inv.message}</div>
                <div className="text-xs text-gray-400 mt-2">Envoyé: {new Date(inv.created_at).toLocaleString()}</div>
              </div>
              <div className="flex flex-col gap-2 ml-4">
                {(inv.status === 'sent' || inv.status === 'viewed') ? (
                  <>
                    <button onClick={() => handleResponse(inv.id, 'accepted')} className="bg-green-600 text-white px-3 py-1 rounded">Accepter</button>
                    <button onClick={() => handleResponse(inv.id, 'rejected')} className="bg-red-500 text-white px-3 py-1 rounded">Refuser</button>
                    <button onClick={() => handleReply(inv)} className="bg-blue-600 text-white px-3 py-1 rounded">Répondre</button>
                  </>
                ) : (
                  <div className={`text-sm font-semibold px-2 py-1 rounded ${
                    inv.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {inv.status === 'accepted' ? 'Acceptée' : 'Refusée'}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {chatModalOpen && selectedInvitation && (
        <ChatModal
          invitation={selectedInvitation}
          onClose={() => {
            setChatModalOpen(false);
            setSelectedInvitation(null);
          }}
        />
      )}
    </div>
  );
}
