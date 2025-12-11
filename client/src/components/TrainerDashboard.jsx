import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './ToastContext';
import api from '../services/api';
import { getInvitationsReceived, getProfileViewCompanies } from '../services/trainerService';

const TrainerDashboard = ({ setActiveTab, onShowPreview }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    profileViews: 0,
    cvDownloads: 0,
    pendingInvitations: 0,
    companiesVisited: 0
  });
  const [refreshing, setRefreshing] = useState(false);
  const [detailsModal, setDetailsModal] = useState({
    isOpen: false,
    type: null, // 'invitations' or 'companies'
    data: [],
    loading: false
  });

  useEffect(() => {
    loadMetrics();
    
    // Listen for updates from invitations/interactions
    const handleRefreshMetrics = () => {
      console.log('📊 [Dashboard] Refreshing metrics due to interaction update');
      loadMetrics();
    };
    
    window.addEventListener('interactions:updated', handleRefreshMetrics);
    window.addEventListener('invitation:responded', handleRefreshMetrics);
    
    return () => {
      window.removeEventListener('interactions:updated', handleRefreshMetrics);
      window.removeEventListener('invitation:responded', handleRefreshMetrics);
    };
  }, []);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      console.log('📊 Loading trainer dashboard metrics...');

      // Fetch all metrics from the dashboard endpoint
      const response = await api.get('/trainers-profile/dashboard/metrics');

      if (response.data.success) {
        setMetrics({
          profileViews: response.data.metrics.profileViews || 0,
          cvDownloads: response.data.metrics.cvDownloads || 0,
          pendingInvitations: response.data.metrics.pendingInvitations || 0,
          companiesVisited: response.data.metrics.companiesVisited || 0
        });

        console.log('✅ Metrics loaded:', response.data.metrics);
      }
    } catch (error) {
      console.error('❌ Error loading metrics:', error);
      // Don't show error toast, metrics will default to 0
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadMetrics();
      toast.show('✅ Métriques mises à jour', 'success');
    } catch (error) {
      toast.show('❌ Erreur lors de la mise à jour', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCardClick = async (type) => {
    if (type === 'invitations') {
      try {
        setDetailsModal({ isOpen: true, type: 'invitations', data: [], loading: true });
        const data = await getInvitationsReceived();
        // Filter for pending only if we want to match the "En Attente" card, 
        // but the user said "show a detailed list of all invitations received". 
        // The card says "Invitations en Attente".
        // Let's filter pending for the modal list initially or show all?
        // User said: "detailed list of all invitations received". So I'll show all but highlight pending.
        setDetailsModal({ isOpen: true, type: 'invitations', data: data.invitations || [], loading: false });
      } catch (error) {
        toast.show('Erreur lors du chargement des invitations', 'error');
        setDetailsModal({ isOpen: false, type: null, data: [], loading: false });
      }
    } else if (type === 'companies') {
      try {
        setDetailsModal({ isOpen: true, type: 'companies', data: [], loading: true });
        const data = await getProfileViewCompanies();
        setDetailsModal({ isOpen: true, type: 'companies', data: data.companies || [], loading: false });
      } catch (error) {
        console.error('Error fetching companies:', error);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Response status:', error.response.status);
        }
        toast.show('Erreur lors du chargement des entreprises', 'error');
        setDetailsModal({ isOpen: false, type: null, data: [], loading: false });
      }
    }
  };

  const closeDetailsModal = () => {
    setDetailsModal({ isOpen: false, type: null, data: [], loading: false });
  };

  const MetricCard = ({ icon, label, value, description, color = 'purple', onClick, clickable = false }) => {
    const colorClasses = {
      purple: 'from-purple-50 to-purple-100 border-purple-200',
      blue: 'from-blue-50 to-blue-100 border-blue-200',
      green: 'from-green-50 to-green-100 border-green-200',
      orange: 'from-orange-50 to-orange-100 border-orange-200'
    };

    const iconBgClasses = {
      purple: 'bg-purple-200 text-purple-700',
      blue: 'bg-blue-200 text-blue-700',
      green: 'bg-green-200 text-green-700',
      orange: 'bg-orange-200 text-orange-700'
    };

    const numberClasses = {
      purple: 'text-purple-700',
      blue: 'text-blue-700',
      green: 'text-green-700',
      orange: 'text-orange-700'
    };

    return (
      <div 
        onClick={onClick}
        className={`bg-gradient-to-br ${colorClasses[color]} border rounded-lg p-6 flex items-center gap-4 transition-all hover:shadow-lg ${clickable ? 'cursor-pointer transform hover:-translate-y-1' : ''}`}
      >
        <div className={`${iconBgClasses[color]} rounded-lg p-4 text-3xl flex items-center justify-center min-w-fit`}>
          {icon}
        </div>
        <div className="flex-1">
          <p className="text-sm text-gray-600 font-medium">{label}</p>
          <p className={`${numberClasses[color]} text-3xl font-bold`}>{value}</p>
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">📊 Tableau de Bord</h2>
          <p className="text-gray-600">Suivez vos statistiques et vos interactions</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-semibold transition-all flex items-center gap-2"
        >
          {refreshing ? '⏳ Actualisation...' : '🔄 Actualiser'}
        </button>
      </div>

      {/* Metrics Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-600">Chargement des métriques...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            icon="👁️"
            label="Vues du Profil"
            value={metrics.profileViews}
            description="Nombre de consultations de votre profil"
            color="blue"
          />
          <MetricCard
            icon="📥"
            label="Téléchargements CV"
            value={metrics.cvDownloads}
            description="Nombre de téléchargements de votre CV"
            color="green"
          />
          <MetricCard
            icon="✉️"
            label="Invitations en Attente"
            value={metrics.pendingInvitations}
            description="Demandes de formation en attente"
            color="orange"
            clickable={true}
            onClick={() => handleCardClick('invitations')}
          />
          <MetricCard
            icon="🏢"
            label="Entreprises Consultées"
            value={metrics.companiesVisited}
            description="Entreprises qui ont consulté votre profil"
            color="purple"
            clickable={true}
            onClick={() => handleCardClick('companies')}
          />
        </div>
      )}

      {/* Info Box */}
      <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          <strong>💡 Conseil:</strong> Consultez régulièrement votre tableau de bord pour suivre l'intérêt suscité par votre profil. Plus vos statistiques sont élevées, plus vous avez de chances de recevoir des demandes de formation.
        </p>
      </div>

      {/* Stats Summary */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-purple-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">📈 Résumé d'Activité</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">Total des interactions</span>
            <span className="font-bold text-purple-600">{metrics.profileViews + metrics.cvDownloads + metrics.pendingInvitations + metrics.companiesVisited}</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">Taux de conversion</span>
            <span className="font-bold text-purple-600">{metrics.profileViews > 0 ? Math.round((metrics.cvDownloads / metrics.profileViews) * 100) : 0}%</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700">Statut du profil</span>
            <span className="font-bold text-green-600">✅ Actif</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={onShowPreview}
          className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
        >
          👁️ Voir Mon Profil Public
        </button>
        <button
          onClick={() => setActiveTab('interactions')}
          className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
        >
          📧 Gérer les Invitations
        </button>
        <button
          onClick={() => setActiveTab('personal')}
          className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
        >
          ⚙️ Améliorer Mon Profil
        </button>
      </div>

      {/* Details Modal */}
      {detailsModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-xl font-bold text-gray-900">
                {detailsModal.type === 'invitations' ? '📬 Invitations Reçues' : '🏢 Entreprises qui ont consulté votre profil'}
              </h3>
              <button 
                onClick={closeDetailsModal}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                &times;
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {detailsModal.loading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                  <p className="mt-4 text-gray-500">Chargement des données...</p>
                </div>
              ) : detailsModal.data.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg">Aucune donnée disponible</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {detailsModal.type === 'invitations' ? (
                    detailsModal.data.map((invitation) => (
                      <div key={invitation.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className={`inline-block px-2 py-1 rounded text-xs font-semibold mb-2 ${
                              invitation.status === 'pending' ? 'bg-orange-100 text-orange-800' :
                              invitation.status === 'accepted' ? 'bg-green-100 text-green-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {invitation.status === 'pending' ? 'En Attente' :
                               invitation.status === 'accepted' ? 'Acceptée' : 'Rejetée'}
                            </span>
                            <h4 className="font-bold text-gray-900">{invitation.company_name || 'Entreprise Inconnue'}</h4>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(invitation.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm bg-gray-50 p-3 rounded italic border-l-4 border-gray-300">
                          {invitation.message || "Aucun message"}
                        </p>
                        <div className="mt-3 flex justify-end">
                           <button 
                             onClick={() => {
                               setActiveTab('interactions');
                               closeDetailsModal();
                             }}
                             className="text-sm text-purple-600 font-semibold hover:underline"
                           >
                             Gérer cette invitation →
                           </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    detailsModal.data.map((company) => (
                      <div 
                        key={company.company_id} 
                        onClick={() => {
                          closeDetailsModal();
                          navigate(`/company/${company.company_id}`);
                        }}
                        className="flex items-center justify-between border-b pb-4 last:border-0 hover:bg-purple-50 p-2 rounded transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="bg-purple-100 text-purple-700 h-10 w-10 rounded-full flex items-center justify-center font-bold">
                            {company.company_name ? company.company_name.substring(0, 1).toUpperCase() : '?'}
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900">{company.company_name}</h4>
                            <p className="text-sm text-gray-500">
                              Dernière visite : {new Date(company.last_viewed).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="block text-2xl font-bold text-gray-900">{company.view_count}</span>
                          <span className="text-xs text-gray-500 uppercase font-semibold">Vues</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            
            <div className="border-t p-4 bg-gray-50 rounded-b-xl flex justify-end">
              <button 
                onClick={closeDetailsModal}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-semibold transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerDashboard;
