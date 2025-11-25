import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleUpdateProfile = () => {
    if (user?.role === 'trainer') {
      navigate('/profile/trainer');
    } else if (user?.role === 'company') {
      navigate('/profile/company');
    } else {
      navigate('/profile');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Tableau de Bord</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Profil</h3>
          <p className="text-gray-600">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-sm text-gray-500">{user?.email}</p>
          <p className="text-sm text-primary-600 mt-2 capitalize">{user?.role}</p>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Abonnement</h3>
          <p className="text-gray-600 capitalize">{user?.subscription_status}</p>
          <p className="text-sm text-gray-500 mt-2">
            Consultations gratuites: {10 - (user?.free_consultations_used || 0)}/10
          </p>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Actions Rapides</h3>
          <button 
            onClick={handleUpdateProfile}
            className="btn-primary w-full"
          >
            Mettre à jour le profil
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="text-2xl font-bold mb-4">Fonctionnalités à venir</h2>
        <ul className="list-disc list-inside space-y-2 text-gray-700">
          <li>Historique des formations consultées</li>
          <li>Invitations envoyées/reçues</li>
          <li>Gestion des favoris</li>
          <li>Notifications</li>
          <li>Gestion des documents (CV, certificats)</li>
        </ul>
      </div>
    </div>
  );
};

export default Dashboard;