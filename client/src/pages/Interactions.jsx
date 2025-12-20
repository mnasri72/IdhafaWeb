import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getInvitationsReceived, getInvitationsSent, respondInvitation, getProfileViews } from '../services/trainerService';
import { chatAPI } from '../services/api';
import { useToast } from '../components/ToastContext';
import { useSocket } from '../context/SocketContext';

const Card = ({ children }) => (
  <div className="bg-white rounded-lg shadow p-4 border border-gray-100">{children}</div>
);

const Interactions = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { socket } = useSocket(); // Import socket to listen for updates
  const [activeTab, setActiveTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [views, setViews] = useState({ totalViews: 0, monthlyViews: 0, views: [] });

  const [loading, setLoading] = useState(false);

  // Accept Modal State
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [selectedInvite, setSelectedInvite] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');

  const getStatusLabel = (status) => {
    switch (status) {
      case 'accepted': return 'Acceptée';
      case 'rejected': return 'Refusée';
      case 'viewed': return 'Vue';
      case 'sent': return 'Envoyée';
      default: return status;
    }
  };

  useEffect(() => {
    loadAll();

    if (socket) {
      const handleSeen = ({ invitationId, status }) => {
        console.log('[Interactions] 👀 Invitation seen:', invitationId);
        setSent(prev => prev.map(inv => 
          inv.id === invitationId ? { ...inv, status: 'viewed', is_seen: true } : inv
        ));
      };
      
      const handleStatusUpdate = ({ invitationId, status }) => {
        console.log('[Interactions] 🔄 Invitation status updated:', invitationId, status);
        setSent(prev => prev.map(inv => 
          inv.id === invitationId ? { ...inv, status } : inv
        ));
        setReceived(prev => prev.map(inv => 
          inv.id === invitationId ? { ...inv, status } : inv
        ));
      };

      socket.on('invitation_seen', handleSeen);
      socket.on('invitation_status_update', handleStatusUpdate);
      socket.on('invitation_responded', handleStatusUpdate);

      return () => {
        socket.off('invitation_seen', handleSeen);
        socket.off('invitation_status_update', handleStatusUpdate);
        socket.off('invitation_responded', handleStatusUpdate);
      };
    }
  }, [socket]);

  const loadAll = async () => {
    setLoading(true);
    try {
      console.log('[Interactions] 📨 Fetching invitations...');
      const [rRec, rSent, rViews] = await Promise.all([
        getInvitationsReceived(),
        getInvitationsSent(),
        getProfileViews()
      ]);

      console.log('[Interactions] ✅ Raw API Response - Received:', rRec);
      console.log('[Interactions] ✅ Raw API Response - Sent:', rSent);
      console.log('[Interactions] 📊 Received invitations count:', rRec.invitations?.length || 0);
      console.log('[Interactions] 📊 Sent invitations count:', rSent.invitations?.length || 0);

      if (rRec.invitations && rRec.invitations.length > 0) {
        console.log('[Interactions] 📧 First invitation details:', rRec.invitations[0]);
        console.log('[Interactions] 🏢 Companies:', rRec.invitations.map(inv => inv.company_name || `${inv.first_name} ${inv.last_name}`));
      } else {
        console.warn('[Interactions] ⚠️ No invitations received - check if backend is returning mock data');
      }

      setReceived(rRec.invitations || []);
      setSent(rSent.invitations || []);
      setViews(rViews || { totalViews: 0, monthlyViews: 0, views: [] });

      setViews(rViews || { totalViews: 0, monthlyViews: 0, views: [] });
      
      // Also listen for real-time status updates via window event (SocketContext -> window)
      // Note: We might need to listen directly or have SocketContext dispatch to window
    } catch (err) {
      console.error('[Interactions] ❌ Failed to load interactions', err);
      console.error('[Interactions] Error details:', err.response?.data || err.message);
      toast.show('Erreur lors du chargement des interactions', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (id, status) => {
    if (status === 'accepted') {
      const invite = received.find(i => i.id === id);
      setSelectedInvite(invite);
      setReplyMessage('');
      setShowAcceptModal(true);
      return;
    }

    try {
      await respondInvitation(id, status);
      toast.show(`Invitation refusée`, 'success');

      // Emit event to notify dashboard to refresh metrics (pending count will change)
      console.log('[Interactions] 📢 Emitting invitation:responded event');
      window.dispatchEvent(new CustomEvent('invitation:responded', { detail: { status } }));

      // refresh lists
      await loadAll();
    } catch (err) {
      console.error('Respond failed', err);
      toast.show('Erreur lors de la réponse', 'error');
    }
  };

  const confirmRespond = async () => {
    if (!selectedInvite) return;

    try {
      await respondInvitation(selectedInvite.id, 'accepted', replyMessage);
      toast.show(`Invitation acceptée`, 'success');
      setShowAcceptModal(false);

      // Emit event
      window.dispatchEvent(new CustomEvent('invitation:responded', { detail: { status: 'accepted' } }));

      // Refresh
      await loadAll();
    } catch (err) {
      console.error('Respond failed', err);
      toast.show('Erreur lors de la réponse', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="container mx-auto">
        <h1 className="text-2xl font-bold mb-4">Interactions</h1>
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('received')} className={`px-4 py-2 rounded-md ${activeTab === 'received' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Invitations reçues</button>
          <button onClick={() => setActiveTab('sent')} className={`px-4 py-2 rounded-md ${activeTab === 'sent' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Invitations envoyées</button>
          <button onClick={() => setActiveTab('views')} className={`px-4 py-2 rounded-md ${activeTab === 'views' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Entreprises qui ont consulté mon profil</button>
        </div>

        {loading && <div className="text-gray-500">Chargement...</div>}

        {activeTab === 'received' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Debug Info (remove in production) */}
            {process.env.NODE_ENV === 'development' && (
              <div className="col-span-full bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
                <strong>🔍 Debug Info:</strong> Invitations loaded: {received.length} |
                Check browser console for detailed logs
              </div>
            )}
            {received.length === 0 && <Card>Aucune invitation reçue.</Card>}
            {received.map(inv => (
              <Card key={inv.id}>
                <div className="space-y-3">
                  {/* Company/Sender Info */}
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
                      {inv.company_name ? inv.company_name[0] : (inv.first_name?.[0] || '?')}
                    </div>
                    <div>
                      <div className="font-bold text-lg text-gray-900">
                        {inv.company_name || `${inv.first_name || ''} ${inv.last_name || ''}`}
                      </div>
                      <div className="text-xs text-gray-500">{inv.email}</div>
                    </div>
                  </div>

                  {/* Message */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div className="text-sm font-medium text-gray-700 mb-1">Message:</div>
                    <div className="text-gray-900">{inv.message || 'Invitation à collaborer'}</div>
                  </div>

                  {/* Date and Actions */}
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-400">
                      {new Date(inv.created_at).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    <div className="flex gap-2">
                      {(inv.status === 'sent' || inv.status === 'viewed') && (
                        <>
                          <button
                            onClick={() => handleRespond(inv.id, 'accepted')}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                          >
                            ✓ Accepter
                          </button>
                          <button
                            onClick={() => handleRespond(inv.id, 'rejected')}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                          >
                            ✗ Refuser
                          </button>
                        </>
                      )}
                      {inv.status === 'accepted' && (
                        <div className="flex gap-2 items-center">
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                            ✓ Acceptée
                          </span>
                          <button
                            onClick={async () => {
                              try {
                                // Use company_id from invitation if available (new format)
                                // Otherwise fallback to sender_id (user_id) which backend will resolve
                                const payload = {
                                  company_id: inv.company_id || inv.sender_id
                                };

                                console.log('[Interactions] Init Payload:', payload);
                                console.log('[Interactions] Using company_id:', inv.company_id, 'or sender_id:', inv.sender_id);

                                // Safety check
                                if (!payload.company_id) {
                                  console.error('[Interactions] Missing company ID:', payload);
                                  toast.show("Erreur: Impossible d'identifier l'entreprise", "error");
                                  return;
                                }

                                const response = await chatAPI.initConversation(payload);
                                console.log('[Interactions] Init success:', response.data);

                                const finalCompanyId = response.data.conversation?.company_id;

                                if (finalCompanyId) {
                                  navigate('/chat', { state: { companyId: finalCompanyId } });
                                } else {
                                  throw new Error("No company_id returned in conversation");
                                }

                              } catch (e) {
                                console.error("[Interactions] Chat initialization failed", e);
                                const errorMsg = e.response?.data?.error || "Impossible d'ouvrir le chat";
                                toast.show(errorMsg, "error");
                              }
                            }}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                            </svg>
                            Répondre
                          </button>
                        </div>
                      )}
                      {inv.status === 'rejected' && (
                        <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-700">
                          ✗ Refusée
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'sent' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sent.length === 0 && <Card>Aucune invitation envoyée.</Card>}
            {sent.map(inv => (
              <Card key={inv.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm text-gray-600">{inv.company_name || `${inv.first_name} ${inv.last_name}`}</div>
                    <div className="font-semibold">{inv.message || 'Invitation'}</div>
                    <div className="text-xs text-gray-400 mt-2">{new Date(inv.created_at).toLocaleString()}</div>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <span className="text-sm text-gray-600">
                         {getStatusLabel(inv.status)}
                    </span>
                    {(inv.status === 'sent' || inv.status === 'viewed') && (
                        <div title={inv.status === 'viewed' || inv.is_seen ? "Vu" : "Envoyé"}>
                          {inv.status === 'viewed' || inv.is_seen ? (
                            // Double Check (Sky Blue) for SEEN
                            <div className="flex">
                              <svg className="w-5 h-5 text-sky-500" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                              <svg className="w-5 h-5 text-sky-500 -ml-2" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                            </div>
                          ) : (
                            // Single Check (Gray) for SENT
                            <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                          )}
                        </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'views' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <div className="text-sm text-gray-600">Vues totales</div>
                <div className="text-2xl font-semibold">{views.totalViews}</div>
              </Card>
              <Card>
                <div className="text-sm text-gray-600">Vues ce mois</div>
                <div className="text-2xl font-semibold">{views.monthlyViews}</div>
              </Card>
              <Card>
                <div className="text-sm text-gray-600">Visites récentes</div>
                <div className="text-lg font-semibold">{views.views?.length || 0}</div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {views.views && views.views.length === 0 && <Card>Aucune consultation récente.</Card>}
              {views.views && views.views.map(v => (
                <Card key={v.id}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">
                        {v.viewerType === 'company' && v.companyId ? (
                          <Link
                            to={`/company/${v.companyId}`}
                            className="text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                          >
                            {v.viewerName}
                          </Link>
                        ) : (
                          v.viewerName
                        )}
                      </div>
                      <div className="text-xs text-gray-500">Type: {v.viewerType}</div>
                    </div>
                    <div className="text-xs text-gray-400">{new Date(v.date).toLocaleString()}</div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Accept Invitation Modal */}
      {showAcceptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Accepter l'invitation</h3>
            <p className="text-gray-600 mb-4">
              Vous allez accepter l'invitation de <strong>{selectedInvite?.company_name || 'cette entreprise'}</strong>.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Envoyer un message de réponse (recommandé)
              </label>
              <textarea
                className="w-full border rounded-md p-2 h-24 focus:ring-purple-500 focus:border-purple-500"
                placeholder="Bonjour, merci pour votre invitation..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowAcceptModal(false)}
                className="px-4 py-2 border rounded-md text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmRespond}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Confirmer l'acceptation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Interactions;
