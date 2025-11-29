import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api, { trainersAPI } from '../services/api';
import TrainingModal from '../components/TrainingModal';
import TrainerProfileModal from '../components/TrainerProfileModal';

const StudentProfile = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [favoriteTrainers, setFavoriteTrainers] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState(null);

  const [personalInfo, setPersonalInfo] = useState({
    firstName: user?.first_name || '',
    lastName: user?.last_name || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });

  const [profileImagePreview, setProfileImagePreview] = useState(null);

  useEffect(() => {
    // Initialize profile image and personal info from user data
    if (user) {
      if (user.photo_url) {
        setProfileImagePreview(user.photo_url);
      }
      setPersonalInfo({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'favorites') {
      fetchFavorites();
    }
  }, [activeTab]);

  const fetchFavorites = async () => {
    setFavoritesLoading(true);
    try {
      const [trainingsRes, trainersRes] = await Promise.all([
        api.get('/favorites/trainings'),
        api.get('/favorites/trainers')
      ]);
      setFavorites(trainingsRes.data.trainings || []);
      setFavoriteTrainers(trainersRes.data.trainers || []);
    } catch (error) {
      console.error('Failed to fetch favorites:', error);
      toast.show('Erreur lors du chargement des favoris', 'error');
    } finally {
      setFavoritesLoading(false);
    }
  };

  const handlePersonalInfoChange = (field, value) => {
    setPersonalInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleProfileImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.show('Veuillez sélectionner une image valide', 'error');
        return;
      }
      if (file.size > 5000000) {
        toast.show('L\'image doit être inférieure à 5MB', 'error');
        return;
      }
      setLoading(true);
      try {
        // Convert file to base64
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const res = await api.post('/users/upload-photo', { photo: reader.result });
            setProfileImagePreview(res.data.photo_url);
            // Refresh user data to update the photo in context
            await refreshUser();
            toast.show('Photo de profil mise à jour', 'success');
          } catch (error) {
            console.error('Failed to upload photo:', error);
            toast.show('Erreur lors de l\'upload de la photo', 'error');
            setProfileImagePreview(reader.result);
          } finally {
            setLoading(false);
          }
        };
        reader.readAsDataURL(file);
      } catch (error) {
        console.error('Error reading file:', error);
        toast.show('Erreur lors de la lecture du fichier', 'error');
        setLoading(false);
      }
    }
  };

  const handleSavePersonalInfo = async () => {
    setLoading(true);
    try {
      await api.put('/auth/profile', {
        firstName: personalInfo.firstName,
        lastName: personalInfo.lastName,
        phone: personalInfo.phone
      });

      // Refresh user data from server
      await refreshUser();

      toast.show('Profil mis à jour avec succès', 'success');
      setEditMode(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (trainingId) => {
    try {
      await api.delete(`/favorites/trainings/${trainingId}`);
      setFavorites(prev => prev.filter(t => t.id !== trainingId));
      toast.show('Formation supprimée des favoris', 'success');
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleRemoveFavoriteTrainer = async (trainerId) => {
    try {
      await api.delete(`/favorites/trainers/${trainerId}`);
      setFavoriteTrainers(prev => prev.filter(t => t.id !== trainerId));
      toast.show('Formateur supprimé des favoris', 'success');
    } catch (error) {
      console.error('Failed to remove favorite trainer:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const openTrainerProfile = async (trainerId) => {
    try {
      // Load trainer data
      const response = await trainersAPI.getById(trainerId);

      // Merge trainer data with reviews for the modal
      const trainerData = {
        ...response.data.trainer,
        reviews: response.data.reviews || []
      };

      setSelectedTrainer(trainerData);
      setShowTrainerModal(true);

      // Track view in history if company (though this is student profile, keeping logic consistent or simple)
      // For student, maybe we just want to view.
    } catch (error) {
      console.error('Failed to fetch trainer profile:', error);
      toast.show('Erreur lors du chargement du profil', 'error');
    }
  };

  const getInitials = () => {
    return `${personalInfo.firstName?.charAt(0) || 'S'}${personalInfo.lastName?.charAt(0) || 'P'}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-blue-600 to-blue-400 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-40 -mt-40"></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full -ml-32 -mb-32"></div>
        </div>

        <div className="relative container mx-auto px-4 py-16">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            {/* Profile Image */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-40 h-40 rounded-full bg-white/20 backdrop-blur-sm border-4 border-white shadow-2xl flex items-center justify-center overflow-hidden">
                  {profileImagePreview ? (
                    <img src={profileImagePreview} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-6xl font-bold text-white/80">{getInitials()}</span>
                  )}
                </div>
                {editMode && (
                  <label className="absolute bottom-0 right-0 bg-blue-400 hover:bg-blue-500 rounded-full p-3 cursor-pointer shadow-lg transition-all">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageUpload}
                      className="hidden"
                    />
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                    </svg>
                  </label>
                )}
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-4xl md:text-5xl font-bold mb-2">
                {personalInfo.firstName} {personalInfo.lastName}
              </h1>
              <p className="text-blue-100 text-lg mb-6">Étudiant • Formation Continue</p>
              <div className="flex flex-wrap gap-6 justify-center md:justify-start">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
                  </svg>
                  <span className="text-blue-100">{personalInfo.email}</span>
                </div>
                {personalInfo.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773c.423 1.157 1.03 2.268 1.82 3.278l.91-.667a1 1 0 011.222.167l3.71 3.71a1 1 0 01.167 1.222l-.667.91c1.01.79 2.12 1.397 3.278 1.82l.773-1.548a1 1 0 011.06-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2.694a13 13 0 01-13-13V3z"></path>
                    </svg>
                    <span className="text-blue-100">{personalInfo.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Edit Button */}
            <div className="mt-6 md:mt-0">
              {!editMode ? (
                <button
                  onClick={() => setEditMode(true)}
                  className="bg-white text-blue-600 px-8 py-3 rounded-full font-semibold hover:bg-blue-50 shadow-lg transition-all flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"></path>
                  </svg>
                  Modifier
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={handleSavePersonalInfo}
                    disabled={loading}
                    className="bg-white text-blue-600 px-6 py-3 rounded-full font-semibold hover:bg-blue-50 shadow-lg transition-all disabled:opacity-50"
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                  <button
                    onClick={() => setEditMode(false)}
                    className="bg-white/20 text-white px-6 py-3 rounded-full font-semibold hover:bg-white/30 border border-white transition-all"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto">
          {/* Tabs */}
          <div className="flex gap-2 mb-8 flex-wrap border-b border-gray-200">
            {[
              { id: 'personal', label: 'Informations', icon: '👤' },
              { id: 'subscription', label: 'Abonnement', icon: '💳' },
              { id: 'favorites', label: 'Favoris', icon: '⭐' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium transition-all rounded-t-lg ${activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                  : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                <span className="mr-2">{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>

          {/* Tab Contents */}
          <div className="bg-white rounded-lg shadow-md p-8">
            {/* Personal Info Tab */}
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
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed"
                      />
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
            )}

            {/* Subscription Tab */}
            {activeTab === 'subscription' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mon Abonnement</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Plan Gratuit</h3>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-center gap-2 text-gray-700">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                        </svg>
                        Voir 5 formateurs
                      </li>
                      <li className="flex items-center gap-2 text-gray-700">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                        </svg>
                        Toutes les formations visibles
                      </li>
                      <li className="flex items-center gap-2 text-gray-400">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M6.707 6.707a1 1 0 010 1.414L5.414 9.414a1 1 0 01-1.414-1.414l1.293-1.293a1 1 0 011.414 0z"></path>
                        </svg>
                        Appels d'offres limités
                      </li>
                    </ul>
                    <p className="text-sm text-gray-600">
                      Statut: <span className="font-bold text-gray-900">Gratuit</span>
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg border-2 border-blue-500">
                    <div className="inline-block bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-4">POPULAIRE</div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Plan Premium</h3>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-center gap-2 text-gray-700">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                        </svg>
                        Voir tous les formateurs
                      </li>
                      <li className="flex items-center gap-2 text-gray-700">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                        </svg>
                        Accès illimité aux formations
                      </li>
                      <li className="flex items-center gap-2 text-gray-700">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                        </svg>
                        Consulter les appels d'offres
                      </li>
                    </ul>
                    <p className="text-sm text-gray-600">
                      Statut: <span className="font-bold text-blue-600">{user?.subscription_status === 'active' ? 'Actif' : 'Inactif'}</span>
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Plan Entreprise</h3>
                    <p className="text-sm text-gray-600 mb-6">Contactez-nous pour des solutions personnalisées</p>
                    <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-2 rounded-lg font-medium transition-all">
                      Nous contacter
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Favorites Tab */}
            {activeTab === 'favorites' && (
              <div className="space-y-8">
                {/* Favorite Trainings */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Formations Favorites</h2>
                  {favoritesLoading ? (
                    <div className="text-center py-12">
                      <p className="text-gray-500">Chargement des favoris...</p>
                    </div>
                  ) : favorites.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z"></path>
                      </svg>
                      <p className="text-gray-500 text-lg">Aucune formation favorite pour le moment</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {favorites.map(training => (
                        <div key={training.id} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden border border-gray-200 hover:shadow-lg transition-all">
                          {training.image_url && (
                            <img src={training.image_url} alt={training.title} className="w-full h-40 object-cover" />
                          )}
                          <div className="p-4">
                            <h3 className="font-bold text-lg text-gray-900 mb-2">{training.title}</h3>
                            <p className="text-gray-600 text-sm mb-4 line-clamp-2">{training.description}</p>
                            <div className="flex items-center justify-between mb-4">
                              <span className="text-sm text-gray-600">
                                {training.level || 'Tous niveaux'}
                              </span>
                              <span className="text-blue-600 font-bold">{training.price} DT</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setSelectedTraining(training);
                                  setShowTrainingModal(true);
                                }}
                                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all"
                              >
                                Voir détails
                              </button>
                              <button
                                onClick={() => handleRemoveFavorite(training.id)}
                                className="bg-red-100 hover:bg-red-200 text-red-600 px-3 py-2 rounded-lg text-sm font-medium transition-all"
                              >
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>
                                </svg>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Favorite Trainers */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Formateurs Favoris</h2>
                  {favoritesLoading ? (
                    <div className="text-center py-12">
                      <p className="text-gray-500">Chargement des favoris...</p>
                    </div>
                  ) : favoriteTrainers.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"></path>
                      </svg>
                      <p className="text-gray-500 text-lg">Aucun formateur favori pour le moment</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {favoriteTrainers.map(trainer => (
                        <div key={trainer.id} className="bg-white rounded-lg shadow-md overflow-hidden relative border border-gray-200">
                          {/* Profile Image */}
                          <div className="w-full h-40 bg-gray-200 flex items-center justify-center overflow-hidden">
                            {trainer.photo_url ? (
                              <img
                                src={trainer.photo_url}
                                alt={`${trainer.first_name} ${trainer.last_name}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 text-4xl font-semibold">
                                {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                              </div>
                            )}
                          </div>

                          {/* Card Content */}
                          <div className="p-4">
                            <h3 className="text-lg font-semibold mb-2 text-gray-900">
                              {trainer.first_name} {trainer.last_name}
                            </h3>

                            <div className="flex items-center gap-2 mb-3">
                              <span className="text-yellow-400">★</span>
                              <span className="font-medium">{trainer.rating || 0}</span>
                              <span className="text-sm text-gray-500">
                                ({trainer.total_reviews || 0} avis)
                              </span>
                            </div>

                            <button
                              onClick={() => openTrainerProfile(trainer.id)}
                              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors mb-2"
                            >
                              Voir le profil
                            </button>

                            <button
                              onClick={() => handleRemoveFavoriteTrainer(trainer.id)}
                              className="w-full bg-red-100 text-red-600 py-2 px-4 rounded-md font-medium hover:bg-red-200 transition-colors"
                            >
                              Retirer des favoris
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showTrainingModal && selectedTraining && (
        <TrainingModal training={selectedTraining} onClose={() => setShowTrainingModal(false)} />
      )}

      {showTrainerModal && selectedTrainer && (
        <TrainerProfileModal
          trainer={selectedTrainer}
          reviews={selectedTrainer.reviews || []}
          onClose={() => {
            setShowTrainerModal(false);
            setSelectedTrainer(null);
          }}
        />
      )}
    </div>
  );
};

export default StudentProfile;
