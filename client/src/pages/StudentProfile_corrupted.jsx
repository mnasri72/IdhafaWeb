import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';
import TrainingModal from '../components/TrainingModal';

const StudentProfile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const [personalInfo, setPersonalInfo] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });

  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showTrainingModal, setShowTrainingModal] = useState(false);

  useEffect(() => {
    if (activeTab === 'favorites') {
      fetchFavorites();
    }
  }, [activeTab]);

  const fetchFavorites = async () => {
    setFavoritesLoading(true);
    try {
      const response = await api.get('/favorites/trainings');
      setFavorites(response.data.trainings || []);
    } catch (error) {
      console.error('Failed to fetch favorites:', error);
      toast.show('Erreur lors du chargement des favoris', 'error');
      setFavorites([]);
    } finally {
      setFavoritesLoading(false);
    }
  };

  const handlePersonalInfoChange = (field, value) => {
    setPersonalInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSavePersonalInfo = async () => {
    setLoading(true);
    try {
      // TODO: Update user info endpoint
      await api.put('/auth/profile', personalInfo);
      toast.show('Profil mis à jour avec succès', 'success');
      setEditMode(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.show('Erreur lors de la mise à jour du profil', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (trainingId) => {
    if (!confirm('Supprimer des favoris?')) return;
    try {
      await api.delete(`/favorites/trainings/${trainingId}`);
      setFavorites(prev => prev.filter(f => f.id !== trainingId));
      toast.show('Supprimé des favoris', 'success');
    } catch (error) {
      console.error('Error removing favorite:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Mon Profil</h1>
          <p className="text-gray-600">Gérez vos informations personnelles et vos favoris</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b">
          <button
            onClick={() => setActiveTab('personal')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'personal'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Informations Personnelles
          </button>
          <button
            onClick={() => setActiveTab('plan')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'plan'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Plan Actuel
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'favorites'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Formations Favorites ⭐
          </button>
        </div>

          {/* Tab Contents */}
          <div className="bg-white rounded-lg shadow-md p-8">\n            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Informations Personnelles</h2>
                {editMode ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                        <input
                          type="text"
                          value={personalInfo.firstName}
                          onChange={(e) => handlePersonalInfoChange('firstName', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                        <input
                          type="text"
                          value={personalInfo.lastName}
                          onChange={(e) => handlePersonalInfoChange('lastName', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                      <input
                        type="email"
                        value={personalInfo.email}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                      />
                      <p className="text-xs text-gray-500 mt-1">L'email ne peut pas être modifié</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                      <input
                        type="tel"
                        value={personalInfo.phone}
                        onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Prénom</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.firstName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Nom</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.lastName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Email</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.email}</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Téléphone</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.phone || 'Non fourni'}</p>
                    </div>
                  </div>
                )}
              </div>
            )}\n\n            {/* Plan Tab */}
            {activeTab === 'plan' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mon Abonnement</h2>
                <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200 rounded-lg p-8">
                  <div className="flex items-start gap-4">
                    <div className="bg-green-500 rounded-full p-3">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 3.062v6.72a3.066 3.066 0 01-1.254 2.465l-6.514 5.428a3.066 3.066 0 01-3.766 0l-6.514-5.428A3.066 3.066 0 011.455 9.237V2.517a3.066 3.066 0 012.812-3.062zm9.532 9.533a1.532 1.532 0 10-2.165 2.165 1.532 1.532 0 002.165-2.165zM9.949 7.956a.75.75 0 11-1.06-1.06.75.75 0 011.06 1.06z" clipRule="evenodd"></path>\n                      </svg>\n                    </div>\n                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Accès Premium</h3>
                      <p className="text-gray-700 mb-4">
                        Vous avez accès à toutes les formations, tous les formateurs et toutes les appels d'offres disponibles.\n                      </p>\n                      <ul className="space-y-2 mb-4">
                        <li className="flex items-center gap-2 text-gray-700">
                          <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>\n                          </svg>\n                          Voir tous les formateurs\n                        </li>
                        <li className="flex items-center gap-2 text-gray-700">
                          <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>\n                          </svg>\n                          Accès illimité aux formations\n                        </li>
                        <li className="flex items-center gap-2 text-gray-700">
                          <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>\n                          </svg>\n                          Consulter les appels d'offres\n                        </li>\n                      </ul>\n                      <p className="text-sm text-gray-600">
                        Statut: <span className="font-bold text-green-600">{user?.subscription_status === 'active' ? 'Actif' : 'Inactif'}</span>\n                      </p>\n                    </div>\n                  </div>\n                </div>\n              </div>\n            )}\n\n            {/* Favorites Tab */}
            {activeTab === 'favorites' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mes Formations Préférées</h2>
                {favoritesLoading ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">Chargement des favoris...</p>
                  </div>
                ) : favorites.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z"></path>\n                    </svg>\n                    <p className="text-gray-500 text-lg">Aucune formation favorite pour le moment</p>\n                  </div>\n                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {favorites.map(training => (
                      <div key={training.id} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all">
                        {training.image_url && (
                          <img src={training.image_url} alt={training.title} className="w-full h-48 object-cover" />\n                        )}\n                        <div className="p-4">
                          <h3 className="font-bold text-lg text-gray-900 mb-2">{training.title}</h3>\n                          <p className="text-gray-600 text-sm mb-4 line-clamp-2">{training.description}</p>\n                          <div className="flex items-center justify-between mb-4">
                            <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                              {training.level || 'Tous niveaux'}\n                            </span>\n                            <span className="text-blue-600 font-bold">{training.price} DT</span>\n                          </div>\n                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setSelectedTraining(training);
                                setShowTrainingModal(true);
                              }}
                              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all"\n                            >\n                              Voir détails\n                            </button>\n                            <button
                              onClick={() => handleRemoveFavorite(training.id)}
                              className="bg-red-100 hover:bg-red-200 text-red-600 px-3 py-2 rounded-lg text-sm font-medium transition-all"\n                            >\n                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>\n                              </svg>\n                            </button>\n                          </div>\n                        </div>\n                      </div>\n                    ))}\n                  </div>\n                )}\n              </div>\n            )}\n          </div>\n        </div>\n      </div>\n\n      {showTrainingModal && selectedTraining && (\n        <TrainingModal training={selectedTraining} onClose={() => setShowTrainingModal(false)} />\n      )}\n    </div>\n  );\n};\n\nexport default StudentProfile;
