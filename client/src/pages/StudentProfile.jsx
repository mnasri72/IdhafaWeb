import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';
import TrainingModal from '../components/TrainingModal';
import StudentSidebar from '../components/StudentSidebar';
import StudentLayout from '../components/StudentLayout';
import StudentDashboard from '../components/StudentDashboard';
import StudentFormations from '../components/StudentFormations';

const StudentProfile = () => {
  const { user, refreshUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [certificatesLoading, setCertificatesLoading] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState(null);
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    birth_date: '',
    country: '',
    city: '',
    education_level: '',
    study_field: '',
    training_type: '',
    goal: '',
    cin: ''
  });

  const [profileImagePreview, setProfileImagePreview] = useState(null);

  const fetchCertificates = async () => {
    setCertificatesLoading(true);
    try {
      const response = await api.get('/certificates');
      setCertificates(response.data.certificates || []);
    } catch (error) {
      console.error('Failed to fetch certificates:', error);
      toast.show('Erreur lors du chargement des certificats', 'error');
    } finally {
      setCertificatesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'profile' && user) {
      fetchStudentProfile();
    } else if (activeTab === 'favoris') {
      fetchFavorites();
    } else if (activeTab === 'certificats') {
      fetchCertificates();
    }
  }, [activeTab, user]);

  const fetchStudentProfile = async () => {
    try {
      const response = await api.get('/students/profile');
      const data = response.data;
      
      // Format date for date input (YYYY-MM-DD)
      if (data.birth_date) {
        data.birth_date = new Date(data.birth_date).toISOString().split('T')[0];
      }

      setProfileData({
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        phone: data.phone || '',
        birth_date: data.birth_date || '',
        country: data.country || '',
        city: data.city || '',
        education_level: data.education_level || '',
        study_field: data.study_field || '',
        training_type: data.training_type || '',
        goal: data.goal || '',
        cin: data.cin || ''
      });
      
      if (data.photo_url) {
        setProfileImagePreview(data.photo_url);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      // Fallback to user context if API fails or first load
      if (user) {
        setProfileData(prev => ({
          ...prev,
          first_name: user?.first_name || '',
          last_name: user?.last_name || '',
          email: user?.email || '',
          phone: user?.phone || ''
        }));
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'favoris') {
      fetchFavorites();
    }
  }, [activeTab]);

  const fetchFavorites = async () => {
    setFavoritesLoading(true);
    try {
      const trainingsRes = await api.get('/favorites/trainings');
      setFavorites(trainingsRes.data.trainings || []);
    } catch (error) {
      console.error('Failed to fetch favorites:', error);
      toast.show('Erreur lors du chargement des favoris', 'error');
    } finally {
      setFavoritesLoading(false);
    }
  };

  const handleProfileChange = (field, value) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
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
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const res = await api.post('/users/upload-photo', { photo: reader.result });
            setProfileImagePreview(res.data.photo_url);
            await refreshUser();
            toast.show('Photo de profil mise à jour', 'success');
          } catch (error) {
            console.error('Failed to upload photo:', error);
            const errorMessage = error.response?.data?.error || error.response?.data?.details || 'Erreur lors de l\'upload de la photo';
            toast.show(errorMessage, 'error');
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

  const handleSaveProfile = async () => {
    if (!profileData.first_name || !profileData.last_name) {
      toast.show('Le prénom et le nom sont requis', 'error');
      return;
    }

    // Validate CIN if provided
    if (profileData.cin) {
      const cinRegex = /^[0-9]{8}$/;
      if (!cinRegex.test(profileData.cin)) {
        toast.show('Le CIN doit contenir exactement 8 chiffres', 'error');
        return;
      }
    }

    setLoading(true);
    try {
      await api.put('/students/profile', profileData);
      await refreshUser();
      toast.show('Profil mis à jour avec succès', 'success');
      setEditMode(false);
      // Refresh dashboard to reflect profile completion status
      setDashboardRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('Failed to update profile:', error);
      const errorMessage = error.response?.data?.error || 'Erreur lors de la mise à jour';
      toast.show(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (trainingId) => {
    try {
      await api.delete(`/favorites/trainings/${trainingId}`);
      setFavorites(prev => prev.filter(t => t.id !== trainingId));
      toast.show('Formation supprimée des favoris', 'success');
      // Refresh dashboard data
      setDashboardRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.show('Les mots de passe ne correspondent pas', 'error');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      toast.show('Le mot de passe doit contenir au moins 6 caractères', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      toast.show('Mot de passe modifié avec succès', 'success');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Failed to change password:', error);
      toast.show(error.response?.data?.error || 'Erreur lors du changement de mot de passe', 'error');
    } finally {
      setLoading(false);
    }
  };



  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getInitials = () => {
    return `${profileData.first_name?.charAt(0) || 'S'}${profileData.last_name?.charAt(0) || 'P'}`.toUpperCase();
  };

  const getPageTitle = () => {
    const titles = {
      dashboard: 'Tableau de Bord',
      profile: 'Mon Profil',
      formations: 'Mes Formations',
      favoris: 'Mes Favoris',
      certificats: 'Certificats',
      parametres: 'Paramètres'
    };
    return titles[activeTab] || 'Dashboard';
  };

  const getPageSubtitle = () => {
    const subtitles = {
      dashboard: 'Vue d\'ensemble de votre progression',
      profile: 'Gérez vos informations personnelles',
      formations: 'Suivez vos formations en cours',
      favoris: 'Vos formations et formateurs préférés',
      certificats: 'Vos certificats et diplômes',
      parametres: 'Configurez votre compte'
    };
    return subtitles[activeTab] || '';
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <StudentSidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />

      {/* Main Content */}
      <StudentLayout title={getPageTitle()} subtitle={getPageSubtitle()}>
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <StudentDashboard key={dashboardRefreshKey} user={user} setActiveTab={setActiveTab} />
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
              {/* Profile Header */}
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6 mb-8 border-b border-gray-100 pb-8">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
                    {profileImagePreview ? (
                      <img src={profileImagePreview} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-4xl font-bold text-blue-600">{getInitials()}</span>
                    )}
                  </div>
                  {editMode && (
                    <label className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-2.5 cursor-pointer shadow-lg transition-all transform group-hover:scale-110">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfileImageUpload}
                        className="hidden"
                      />
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </label>
                  )}
                </div>
                
                <div className="flex-1 text-center md:text-left pt-2">
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">{profileData.first_name} {profileData.last_name}</h2>
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-gray-600 mb-4">
                    <span className="flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      </svg>
                      {profileData.education_level || 'Étudiant'}
                    </span>
                    {profileData.city && (
                      <span className="flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {profileData.city}, {profileData.country}
                      </span>
                    )}
                  </div>
                </div>

                {!editMode ? (
                  <button
                    onClick={() => setEditMode(true)}
                    className="flex-shrink-0 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Modifier mon profil
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 min-w-[140px]">
                    <button
                      onClick={handleSaveProfile}
                      disabled={loading}
                      className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                          Enregistrer
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setEditMode(false);
                        fetchStudentProfile(); // Reset changes
                      }}
                      className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>

              {/* Edit Mode Form */}
              {editMode ? (
                <div className="space-y-8 animate-fadeIn">
                  {/* Section 1: Informations Personnelles */}
                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </span>
                      Informations Personnelles
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-xl border border-gray-100">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Prénom <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={profileData.first_name}
                          onChange={(e) => handleProfileChange('first_name', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="Votre prénom"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={profileData.last_name}
                          onChange={(e) => handleProfileChange('last_name', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="Votre nom"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                        <input
                          type="email"
                          value={profileData.email}
                          disabled
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                        <p className="mt-1 text-xs text-gray-500">L'adresse email ne peut pas être modifiée</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Téléphone</label>
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => handleProfileChange('phone', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="+216 00 000 000"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          CIN <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={profileData.cin}
                          onChange={(e) => {
                            // Only allow numbers and limit to 8 digits
                            const value = e.target.value.replace(/\D/g, '').slice(0, 8);
                            handleProfileChange('cin', value);
                          }}
                          maxLength="8"
                          className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white ${
                            profileData.cin && profileData.cin.length !== 8
                              ? 'border-red-300 focus:ring-red-500'
                              : 'border-gray-300'
                          }`}
                          placeholder="12345678"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Le CIN doit contenir exactement 8 chiffres
                        </p>
                        {profileData.cin && profileData.cin.length > 0 && profileData.cin.length !== 8 && (
                          <p className="mt-1 text-xs text-red-600">
                            ⚠️ Le CIN doit contenir exactement 8 chiffres ({profileData.cin.length}/8)
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Date de naissance</label>
                        <input
                          type="date"
                          value={profileData.birth_date}
                          onChange={(e) => handleProfileChange('birth_date', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Parcours & Formation */}
                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M12 14l9-5-9-5-9 5 9 5z" />
                          <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                      </span>
                      Parcours & Formation
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-xl border border-gray-100">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Niveau d'études</label>
                        <select
                          value={profileData.education_level}
                          onChange={(e) => handleProfileChange('education_level', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                        >
                          <option value="">Sélectionner un niveau</option>
                          <option value="Bac">Bac</option>
                          <option value="Bac +1">Bac +1</option>
                          <option value="Bac +2">Bac +2 (BTS/DUT/Prepa)</option>
                          <option value="Bac +3">Bac +3 (Licence/Bachelor)</option>
                          <option value="Bac +4">Bac +4 (Master 1)</option>
                          <option value="Bac +5">Bac +5 (Master 2/Ingénieur)</option>
                          <option value="Doctorat">Doctorat</option>
                          <option value="Autre">Autre</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Domaine d'étude / Spécialité</label>
                        <input
                          type="text"
                          value={profileData.study_field}
                          onChange={(e) => handleProfileChange('study_field', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="Ex: Informatique, Marketing..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Type de formation souhaitée</label>
                        <select
                          value={profileData.training_type}
                          onChange={(e) => handleProfileChange('training_type', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                        >
                          <option value="">Sélectionner le type</option>
                          <option value="Formation continue">Formation continue</option>
                          <option value="Formation à la carte">Formation à la carte</option>
                          <option value="Cursus complet">Cursus complet</option>
                          <option value="Autre">Autre</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Objectif principal</label>
                        <textarea
                          value={profileData.goal}
                          onChange={(e) => handleProfileChange('goal', e.target.value)}
                          rows="2"
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white resize-none"
                          placeholder="Quels sont vos objectifs professionnels ou d'apprentissage ?"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Localisation */}
                  <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-green-100 text-green-600 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      </span>
                      Localisation
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-xl border border-gray-100">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Pays</label>
                        <input
                          type="text"
                          value={profileData.country}
                          onChange={(e) => handleProfileChange('country', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="Ex: Tunisie"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Ville</label>
                        <input
                          type="text"
                          value={profileData.city}
                          onChange={(e) => handleProfileChange('city', e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                          placeholder="Ex: Tunis"
                        />
                      </div>
                    </div>
                  </section>
                </div>
              ) : (
                <div className="space-y-8 animate-fadeIn">
                  {/* View Mode - Section 1 */}
                  <section>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Informations Personnelles</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Prénom et Nom</p>
                        <p className="text-base font-medium text-gray-900">{profileData.first_name} {profileData.last_name}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Email</p>
                        <p className="text-base font-medium text-gray-900">{profileData.email}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Téléphone</p>
                        <p className="text-base font-medium text-gray-900">{profileData.phone || 'Non renseigné'}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">CIN</p>
                        <p className="text-base font-medium text-gray-900">{profileData.cin || 'Non renseigné'}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Date de naissance</p>
                        <p className="text-base font-medium text-gray-900">
                          {profileData.birth_date ? new Date(profileData.birth_date).toLocaleDateString() : 'Non renseignée'}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* View Mode - Section 2 */}
                  <section>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Parcours & Formation</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Niveau d'études</p>
                        <p className="text-base font-medium text-gray-900">{profileData.education_level || 'Non renseigné'}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Domaine d'étude</p>
                        <p className="text-base font-medium text-gray-900">{profileData.study_field || 'Non renseigné'}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Type de formation</p>
                        <p className="text-base font-medium text-gray-900">{profileData.training_type || 'Non renseigné'}</p>
                      </div>
                      <div className="group md:col-span-2">
                        <p className="text-sm text-gray-500 mb-1">Objectif principal</p>
                        <p className="text-base font-medium text-gray-900">{profileData.goal || 'Non renseigné'}</p>
                      </div>
                    </div>
                  </section>

                   {/* View Mode - Section 3 */}
                   <section>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Localisation</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Pays</p>
                        <p className="text-base font-medium text-gray-900">{profileData.country || 'Non renseigné'}</p>
                      </div>
                      <div className="group">
                        <p className="text-sm text-gray-500 mb-1">Ville</p>
                        <p className="text-base font-medium text-gray-900">{profileData.city || 'Non renseigné'}</p>
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Favorites Tab */}
        {activeTab === 'favoris' && (
          <div className="space-y-8">
            {/* Favorite Trainings */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Formations Favorites</h2>
              {favoritesLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-500 mt-4">Chargement...</p>
                </div>
              ) : favorites.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                  </svg>
                  <p className="text-gray-500 text-lg">Aucune formation favorite</p>
                  <button
                    onClick={() => navigate('/formations')}
                    className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Découvrir les formations
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {favorites.map(training => (
                    <div key={training.id} className="bg-white rounded-lg overflow-hidden border border-gray-200 hover:shadow-lg transition-all">
                      {training.image_url && (
                        <img src={training.image_url} alt={training.title} className="w-full h-40 object-cover" />
                      )}
                      <div className="p-4">
                        <h3 className="font-bold text-lg text-gray-900 mb-2">{training.title}</h3>
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{training.description}</p>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-sm text-gray-600">{training.level || 'Tous niveaux'}</span>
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
                            className="bg-red-100 hover:bg-red-200 text-red-600 px-3 py-2 rounded-lg transition-all"
                          >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Formations Tab */}
        {activeTab === 'formations' && (
          <StudentFormations />
        )}

        {activeTab === 'certificats' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Mes Certificats</h2>
              <p className="text-gray-500 mt-1">Retrouvez ici vos attestations et certificats de formation</p>
            </div>
            
            {certificatesLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-500 mt-4">Chargement...</p>
              </div>
            ) : certificates.length === 0 ? (
              <div className="text-center py-16 px-6">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">Aucun certificat disponible</h3>
                <p className="text-gray-500 max-w-sm mx-auto">
                  Vos certificats apparaîtront ici une fois que vous aurez complété vos formations et qu'ils seront validés.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {certificates.map((cert) => (
                  <div key={cert.id} className="p-6 flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{cert.training_title}</h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-1">
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                            {cert.unique_id}
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                            {cert.trainer_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                            Session: {cert.formation_start_date} - {cert.formation_end_date}
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                            Délivré le {new Date(cert.issue_date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                      {cert.status === 'pending' ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                          En attente
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                          Disponible
                        </span>
                      )}

                      <button
                        disabled={cert.status !== 'approved'}
                        onClick={() => window.open(cert.certificate_url, '_blank')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                          cert.status === 'approved'
                            ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Télécharger</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'parametres' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Security Section (Change Password) */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Sécurité
                </h2>
                <p className="text-gray-500 mt-1 ml-8">Mettez à jour votre mot de passe pour sécuriser votre compte</p>
              </div>
              <div className="p-6">
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe actuel</label>
                    <input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                      required
                      minLength={6}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer le nouveau mot de passe</label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Modification...
                        </>
                      ) : (
                        'Modifier le mot de passe'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Notifications Section (Placeholder or simple toggles) */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  Notifications
                </h2>
                <p className="text-gray-500 mt-1 ml-8">Gérez vos préférences de notifications</p>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">Notifications par Email</h3>
                    <p className="text-sm text-gray-500">Recevoir des emails pour les nouvelles formations et mises à jour importantes</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <div className="border-t border-gray-100 my-4"></div>
                 <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">Offres promotionnelles</h3>
                    <p className="text-sm text-gray-500">Recevoir des offres spéciales et réductions de nos partenaires</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </StudentLayout>

      {showTrainingModal && selectedTraining && (
        <TrainingModal training={selectedTraining} onClose={() => setShowTrainingModal(false)} />
      )}


    </div>
  );
};

export default StudentProfile;
