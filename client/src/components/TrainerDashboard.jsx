import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import api from '../services/api';

const TrainerDashboard = ({ setActiveTab, onShowPreview }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    profileViews: 0,
    cvDownloads: 0,
    pendingInvitations: 0,
    companiesVisited: 0
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMetrics();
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

  const MetricCard = ({ icon, label, value, description, color = 'purple' }) => {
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
      <div className={`bg-gradient-to-br ${colorClasses[color]} border rounded-lg p-6 flex items-center gap-4 transition-all hover:shadow-lg`}>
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
          />
          <MetricCard
            icon="🏢"
            label="Entreprises Consultées"
            value={metrics.companiesVisited}
            description="Entreprises avec lesquelles vous avez interagi"
            color="purple"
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
    </div>
  );
};

export default TrainerDashboard;
