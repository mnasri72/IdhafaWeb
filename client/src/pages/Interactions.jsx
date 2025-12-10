import { useEffect, useState } from 'react';
import { getInvitationsReceived, getInvitationsSent, respondInvitation, getProfileViews } from '../services/trainerService';
import { useToast } from '../components/ToastContext';

const Card = ({ children }) => (
  <div className="bg-white rounded-lg shadow p-4 border border-gray-100">{children}</div>
);

const Interactions = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [views, setViews] = useState({ totalViews: 0, monthlyViews: 0, views: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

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
      
      // Emit event to notify dashboard to refresh metrics
      console.log('[Interactions] 📢 Emitting interactions:updated event');
      window.dispatchEvent(new CustomEvent('interactions:updated'));
    } catch (err) {
      console.error('[Interactions] ❌ Failed to load interactions', err);
      console.error('[Interactions] Error details:', err.response?.data || err.message);
      toast.show('Erreur lors du chargement des interactions', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (id, status) => {
    try {
      await respondInvitation(id, status);
      toast.show(`Invitation ${status === 'accepted' ? 'acceptée' : 'refusée'}`, 'success');
      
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

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="container mx-auto">
        <h1 className="text-2xl font-bold mb-4">Interactions</h1>
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('received')} className={`px-4 py-2 rounded-md ${activeTab==='received' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Invitations reçues</button>
          <button onClick={() => setActiveTab('sent')} className={`px-4 py-2 rounded-md ${activeTab==='sent' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Invitations envoyées</button>
          <button onClick={() => setActiveTab('views')} className={`px-4 py-2 rounded-md ${activeTab==='views' ? 'bg-purple-600 text-white' : 'bg-white border'}`}>Entreprises qui ont consulté mon profil</button>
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
                      {inv.status === 'pending' && (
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
                      {inv.status !== 'pending' && (
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          inv.status === 'accepted' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {inv.status === 'accepted' ? '✓ Acceptée' : '✗ Refusée'}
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
                  <div className="flex flex-col gap-2">
                    <span className="text-sm text-gray-600">Statut: {inv.status}</span>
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
                      <div className="font-semibold">{v.viewerName}</div>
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
    </div>
  );
};

export default Interactions;
