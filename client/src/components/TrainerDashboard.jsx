import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './ToastContext';
import api from '../services/api';
import { getInvitationsReceived, getProfileViewCompanies, getCVDownloads } from '../services/trainerService';

const TrainerDashboard = ({ setActiveTab, onShowPreview, trainerData }) => {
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

  const [cvStats, setCvStats] = useState({
    total: 0,
    downloads: [],
    loading: false,
    error: false
  });

  useEffect(() => {
    console.log('[TrainerDashboard] trainerData prop changed:', trainerData);
    loadMetrics();
    
    if (trainerData?.id) {
       console.log('[TrainerDashboard] Has trainer ID, fetching CV stats...');
       fetchCVStats(trainerData.id);
    } else {
       console.log('[TrainerDashboard] No trainer ID yet.');
    }

    // Listen for updates
    const handleRefreshMetrics = () => {
      console.log('[TrainerDashboard] interactions:updated event received');
      loadMetrics();
      if (trainerData?.id) fetchCVStats(trainerData.id);
    };
    
    window.addEventListener('interactions:updated', handleRefreshMetrics);
    
    return () => {
      window.removeEventListener('interactions:updated', handleRefreshMetrics);
    };
  }, [trainerData]);

  const fetchCVStats = async (id) => {
    setCvStats(prev => ({ ...prev, loading: true, error: false }));
    try {
      console.log('[TrainerDashboard] fetchCVStats called for:', id);
      const data = await getCVDownloads(id);
      console.log('[TrainerDashboard] CV Stats received:', data);
      setCvStats({
        total: data.total,
        downloads: data.downloads || [],
        loading: false,
        error: false
      });
    } catch (err) {
      console.error("[TrainerDashboard] Error loading CV stats:", err);
      setCvStats(prev => ({ ...prev, loading: false, error: true }));
    }
  };

  const loadMetrics = async () => {
    try {
      setLoading(true);
      // Fetch general metrics
      const response = await api.get('/trainers-profile/dashboard/metrics');
      if (response.data.success) {
        setMetrics(prev => ({
          ...prev,
          profileViews: response.data.metrics.profileViews || 0,
          pendingInvitations: response.data.metrics.pendingInvitations || 0,
          companiesVisited: response.data.metrics.companiesVisited || 0
        }));
      }
    } catch (error) {
      console.error('Error loading metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadMetrics();
      if (trainerData?.id) await fetchCVStats(trainerData.id);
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
        toast.show('Erreur lors du chargement des entreprises', 'error');
        setDetailsModal({ isOpen: false, type: null, data: [], loading: false });
      }
    } else if (type === 'downloads') {
        // Use pre-fetched data
        setDetailsModal({ 
            isOpen: true, 
            type: 'downloads', 
            data: cvStats.downloads, 
            loading: false 
        });
    }
  };

  const closeDetailsModal = () => {
    setDetailsModal({ isOpen: false, type: null, data: [], loading: false });
  };

  const MetricCard = ({ icon, label, value, description, color = 'purple', onClick, clickable = false, loading = false, action = null }) => {
    const colorClasses = {
      purple: 'from-purple-50 to-purple-100 border-purple-200',
      blue: 'from-blue-50 to-blue-100 border-blue-200',
      green: 'from-green-50 to-green-100 border-green-200',
      orange: 'from-orange-50 to-orange-100 border-orange-200',
      red: 'from-red-50 to-red-100 border-red-200'
    };

    const iconBgClasses = {
      purple: 'bg-purple-200 text-purple-700',
      blue: 'bg-blue-200 text-blue-700',
      green: 'bg-green-200 text-green-700',
      orange: 'bg-orange-200 text-orange-700',
      red: 'bg-red-200 text-red-700'
    };

    const numberClasses = {
      purple: 'text-purple-700',
      blue: 'text-blue-700',
      green: 'text-green-700',
      orange: 'text-orange-700',
      red: 'text-red-700'
    };

    return (
      <div 
        onClick={clickable ? onClick : undefined}
        className={`relative bg-gradient-to-br ${colorClasses[color]} border rounded-lg p-6 flex flex-col gap-4 transition-all hover:shadow-lg ${clickable ? 'cursor-pointer transform hover:-translate-y-1' : ''}`}
      >
        <div className="flex items-center gap-4">
            <div className={`${iconBgClasses[color]} rounded-lg p-4 text-3xl flex items-center justify-center min-w-fit`}>
            {loading ? <div className="animate-spin h-6 w-6 border-2 border-current border-t-transparent rounded-full"/> : icon}
            </div>
            <div className="flex-1">
            <p className="text-sm text-gray-600 font-medium">{label}</p>
            <p className={`${numberClasses[color]} text-3xl font-bold`}>{value}</p>
            <p className="text-xs text-gray-500 mt-1">{description}</p>
            </div>
        </div>
        {action && (
            <div className="mt-auto pt-2 border-t border-black/5 flex justify-end">
                {action}
            </div>
        )}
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
        icon="👁️"
        label="Vues du Profil"
        value={metrics.profileViews}
        description="Nombre de consultations de votre profil"
        color="blue"
        loading={loading}
        />
        
        <MetricCard
        icon={cvStats.error ? "⚠️" : "📥"}
        label="Téléchargements CV"
        value={cvStats.error ? 0 : cvStats.total}
        description={cvStats.error ? "Erreur de chargement" : "Nombre de téléchargements"}
        color={cvStats.error ? "red" : "green"}
        loading={cvStats.loading}
        action={
            cvStats.error ? (
                <button 
                    onClick={(e) => { e.stopPropagation(); fetchCVStats(trainerData?.id); }}
                    className="text-xs font-bold text-red-600 hover:text-red-800 flex items-center gap-1"
                >
                    ↻ Actualiser
                </button>
            ) : (
                <button 
                    onClick={(e) => { e.stopPropagation(); handleCardClick('downloads'); }}
                    className="text-xs font-bold text-green-700 hover:text-green-900 flex items-center gap-1"
                >
                    👁️ Voir
                </button>
            )
        }
        />

        <MetricCard
        icon="✉️"
        label="Invitations en Attente"
        value={metrics.pendingInvitations}
        description="Demandes de formation en attente"
        color="orange"
        clickable={true}
        onClick={() => handleCardClick('invitations')}
        loading={loading}
        />
        <MetricCard
        icon="🏢"
        label="Entreprises Consultées"
        value={metrics.companiesVisited}
        description="Entreprises qui ont consulté votre profil"
        color="purple"
        clickable={true}
        onClick={() => handleCardClick('companies')}
        loading={loading}
        />
      </div>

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
            <span className="font-bold text-purple-600">{metrics.profileViews + cvStats.total + metrics.pendingInvitations + metrics.companiesVisited}</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-700 flex items-center gap-1">
              Taux de conversion
              <div className="group relative cursor-help">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-gray-900 text-white text-[10px] leading-tight font-medium rounded shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 text-center">
                  Pourcentage des consultations ayant généré une action (invitation, message ou demande de formation).
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            </span>
            <span className="font-bold text-purple-600">{metrics.profileViews > 0 ? Math.round((cvStats.total / metrics.profileViews) * 100) : 0}%</span>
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
                {detailsModal.type === 'invitations' ? '📬 Invitations Reçues' : 
                 detailsModal.type === 'downloads' ? '📥 Historique des téléchargements CV' :
                 '🏢 Entreprises qui ont consulté votre profil'}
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
                              (invitation.status === 'sent' || invitation.status === 'viewed') ? 'bg-orange-100 text-orange-800' :
                              invitation.status === 'accepted' ? 'bg-green-100 text-green-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {(invitation.status === 'sent' || invitation.status === 'viewed') ? 'En Attente' :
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
                  ) : detailsModal.type === 'downloads' ? (
                    detailsModal.data.map((download, index) => (
                       <div 
                        key={index} 
                        className="flex items-center justify-between border-b pb-4 last:border-0 hover:bg-green-50 p-2 rounded transition-colors group"
                      >
                         <div className="flex items-center gap-4">
                           <div className="bg-green-100 text-green-700 h-10 w-10 rounded-full flex items-center justify-center font-bold text-xl">
                             {(download.company_name || (download.first_name ? `${download.first_name} ${download.last_name}` : null) || '👤').substring(0, 1).toUpperCase()}
                           </div>
                           <div>
                             <h4 className="font-bold text-gray-900">
                               {download.company_name || (download.first_name ? `${download.first_name} ${download.last_name}` : null) || 'Utilisateur Anonyme'}
                             </h4>
                             <p className="text-sm text-gray-500">
                               Téléchargé le : {new Date(download.downloaded_at).toLocaleDateString()} à {new Date(download.downloaded_at).toLocaleTimeString()}
                               {download.cv_type && (
                                 <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${download.cv_type === 'cv_malek' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                                   {download.cv_type === 'cv_malek' ? 'CV Malek' : 'CV Standard'}
                                 </span>
                               )}
                             </p>
                           </div>
                         </div>
                         {download.company_id && (
                             <button
                               onClick={() => {
                                 closeDetailsModal();
                                 navigate(`/company/${download.company_id}`);
                               }}
                               className="px-3 py-1 bg-white border border-green-200 text-green-700 rounded-full text-xs font-semibold hover:bg-green-600 hover:text-white transition-colors"
                             >
                               Voir Profil
                             </button>
                         )}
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
