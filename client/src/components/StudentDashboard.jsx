import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Heart, Award, TrendingUp, Calendar, CheckCircle } from 'lucide-react';
import api from '../services/api';

const StudentDashboard = ({ user, setActiveTab }) => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({
    activeFormations: 0,
    certificates: 0,
    favorites: 0,
    progression: 0,
    profileCompleted: false,
    recentActivities: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/students/dashboard');
      setDashboardData(response.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Impossible de charger les données du tableau de bord');
    } finally {
      setLoading(false);
    }
  };

  const MetricCard = ({ icon: Icon, label, value, color = 'blue', onClick, trend }) => {
    const colorClasses = {
      purple: 'from-purple-50 to-purple-100 border-purple-200',
      blue: 'from-blue-50 to-blue-100 border-blue-200',
      green: 'from-green-50 to-green-100 border-green-200',
      orange: 'from-orange-50 to-orange-100 border-orange-200',
      red: 'from-red-50 to-red-100 border-red-200'
    };

    const iconColors = {
      purple: 'text-purple-600 bg-purple-100',
      blue: 'text-blue-600 bg-blue-100',
      green: 'text-green-600 bg-green-100',
      orange: 'text-orange-600 bg-orange-100',
      red: 'text-red-600 bg-red-100'
    };

    return (
      <div 
        onClick={onClick}
        className={`
          relative bg-gradient-to-br ${colorClasses[color]} 
          border rounded-xl p-6 cursor-pointer 
          transition-all duration-300 hover:shadow-lg hover:-translate-y-1
        `}
      >
        <div className="flex items-start justify-between mb-4">
          <div className={`${iconColors[color]} rounded-lg p-3`}>
            <Icon className="w-6 h-6" />
          </div>
          {trend && (
            <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              <span>{trend}</span>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 font-medium mb-1">{label}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      </div>
    );
  };

  const RecentActivity = ({ title, date, type }) => {
    const typeColors = {
      formation: 'bg-blue-100 text-blue-700',
      certificat: 'bg-green-100 text-green-700',
      favori: 'bg-purple-100 text-purple-700',
      opportunite: 'bg-orange-100 text-orange-700'
    };

    return (
      <div className="flex items-start gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors">
        <div className={`${typeColors[type] || 'bg-gray-100 text-gray-700'} rounded-lg p-2`}>
          {type === 'formation' && <BookOpen className="w-5 h-5" />}
          {type === 'certificat' && <Award className="w-5 h-5" />}
          {type === 'favori' && <Heart className="w-5 h-5" />}
          {type === 'opportunite' && <CheckCircle className="w-5 h-5" />}
        </div>
        <div className="flex-1">
          <p className="font-medium text-gray-900">{title}</p>
          <p className="text-sm text-gray-500">{date}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">👋 Bienvenue, {user?.first_name} !</h2>
            <p className="text-blue-100 text-lg">Continuez votre parcours d'apprentissage</p>
          </div>
          <Calendar className="w-16 h-16 opacity-20" />
        </div>
      </div>

      {/* Metrics Grid */}
      {loading ? (
        <div className="col-span-full flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : error ? (
        <div className="col-span-full bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchDashboardData}
            className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            Réessayer
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            icon={BookOpen}
            label="Formations En Cours"
            value={dashboardData.activeFormations}
            color="blue"
            onClick={() => setActiveTab('formations')}
          />
          <MetricCard
            icon={Award}
            label="Certificats Obtenus"
            value={dashboardData.certificates}
            color="green"
            onClick={() => setActiveTab('certificats')}
          />
          <MetricCard
            icon={Heart}
            label="Favoris"
            value={dashboardData.favorites}
            color="purple"
            onClick={() => setActiveTab('favoris')}
          />
          <MetricCard
            icon={TrendingUp}
            label="Progression"
            value={`${dashboardData.progression}%`}
            color="orange"
          />
        </div>
      )}

      {/* Info Box - Only show if profile is not completed */}
      {!loading && !dashboardData.profileCompleted && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-500 rounded-lg p-6">
          <div className="flex items-start gap-4">
            <div className="bg-blue-100 rounded-lg p-2">
              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 mb-1">💡 Astuce du jour</h3>
              <p className="text-gray-700">
                Complétez votre profil pour accéder à plus d'opportunités de carrière et recevoir des recommandations personnalisées.
              </p>
              <button
                onClick={() => setActiveTab('profile')}
                className="mt-3 text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1 group"
              >
                Compléter mon profil
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">🕒 Activité Récente</h3>
        </div>
        
        <div className="space-y-2">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : dashboardData.recentActivities.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <BookOpen className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-lg font-medium text-gray-900 mb-2">Aucune activité récente</p>
              <p className="text-gray-600 mb-4">Commencez votre parcours d'apprentissage dès maintenant</p>
              <button 
                onClick={() => navigate('/formations')}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Découvrir les formations
              </button>
            </div>
          ) : (
            dashboardData.recentActivities.map((activity, index) => (
              <RecentActivity
                key={`${activity.type}-${activity.id}-${index}`}
                title={activity.title}
                date={new Date(activity.date).toLocaleDateString('fr-FR', { 
                  day: 'numeric', 
                  month: 'long', 
                  year: 'numeric' 
                })}
                type={activity.type}
              />
            ))
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/formations')}
          className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all text-left group"
        >
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BookOpen className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">Parcourir les Formations</h3>
          <p className="text-sm text-gray-600">Découvrez notre catalogue de formations</p>
        </button>

        <button
          onClick={() => setActiveTab('certificats')}
          className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all text-left group"
        >
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Award className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">Mes Certificats</h3>
          <p className="text-sm text-gray-600">Consultez vos réussites</p>
        </button>
      </div>
    </div>
  );
};

export default StudentDashboard;
