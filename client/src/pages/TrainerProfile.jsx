import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api, { trainersAPI } from '../services/api';
import TrainingModal from '../components/TrainingModal';
import TrainerProfileModal from '../components/TrainerProfileModal';

const TrainerProfile = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Favorites State
  const [favorites, setFavorites] = useState([]);
  const [favoriteTrainers, setFavoriteTrainers] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState(null);

  // Profile Image
  const [profileImagePreview, setProfileImagePreview] = useState(null);

  // Personal Info
  const [personalInfo, setPersonalInfo] = useState({
    firstName: user?.first_name || '',
    lastName: user?.last_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    hourlyRate: user?.hourlyRate || '',
    availability: 'available',
    availabilityDates: [],
    socialMedia: {
      linkedin: '',
      facebook: '',
      instagram: '',
      website: '',
      show_social: true
    }
  });

  // Specialties
  const specialtyOptions = [
    'React', 'Python', 'Node.js', 'JavaScript', 'TypeScript', 'Vue.js',
    'Angular', 'Java', 'C++', 'C#', '.NET', 'PHP',
    'Laravel', 'Django', 'Flask', 'SQL', 'MongoDB', 'PostgreSQL',
    'DevOps', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Git'
  ];
  const [specialties, setSpecialties] = useState([]);

  // Documents
  const [documents, setDocuments] = useState([]);

  // MALEK
  const [malekData, setMalekData] = useState({
    cv: null,
    badge: null,
    proof: ''
  });
  const [malekStatus, setMalekStatus] = useState('pending');

  // Domains
  const [domainSuggestion, setDomainSuggestion] = useState('');
  const [submittedDomains, setSubmittedDomains] = useState([]);

  useEffect(() => {
    // Initialize profile image and personal info from user data
    if (user) {
      if (user.photo_url) {
        setProfileImagePreview(user.photo_url);
      }
      setPersonalInfo(prev => ({
        ...prev,
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        email: user.email || '',
        phone: user.phone || ''
      }));
    }
    loadTrainerData();
  }, [user]);

  useEffect(() => {
    if (activeTab === 'favorites') {
      fetchFavorites();
    }
  }, [activeTab]);

  const loadTrainerData = async () => {
    try {
      const response = await api.get('/trainers/profile');
      if (response.data.trainer) {
        const trainer = response.data.trainer;
        setPersonalInfo(prev => ({
          ...prev,
          hourlyRate: trainer.hourly_rate || '',
          availability: trainer.availability || 'available'
        }));

        if (trainer.specialties) {
          setSpecialties(trainer.specialties);
        }
        if (trainer.availability_dates) {
          setPersonalInfo(prev => ({ ...prev, availabilityDates: trainer.availability_dates }));
        }
        if (trainer.social_media) {
          setPersonalInfo(prev => ({ ...prev, socialMedia: { ...prev.socialMedia, ...trainer.social_media } }));
        }
        if (trainer.documents) {
          setDocuments(trainer.documents);
        }
      }
    } catch (error) {
      console.error('Failed to load trainer data:', error);
    }
  };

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
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setPersonalInfo(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setPersonalInfo(prev => ({ ...prev, [field]: value }));
    }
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

  const handleSpecialtyToggle = (specialty) => {
    setSpecialties(prev =>
      prev.includes(specialty)
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  const handleDocumentUpload = async (e) => {
    const files = Array.from(e.target.files);

    for (const file of files) {
      if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
        toast.show(`Format non supporté: ${file.name}`, 'error');
        continue;
      }
      if (file.size > 5000000) {
        toast.show(`Fichier trop volumineux: ${file.name}`, 'error');
        continue;
      }

      // Upload file
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const res = await api.post('/trainers/upload-doc', {
            file: reader.result,
            fileName: file.name
          });

          setDocuments(prev => [...prev, { name: file.name, url: res.data.url, date: new Date().toLocaleDateString() }]);
          toast.show(`Document ajouté: ${file.name}`, 'success');
        } catch (error) {
          console.error('Upload error:', error);
          toast.show(`Erreur upload: ${file.name}`, 'error');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeDocument = (index) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const handleMalekUpload = (field, e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5000000) {
        toast.show('Le fichier doit être inférieur à 5MB', 'error');
        return;
      }
      setMalekData(prev => ({ ...prev, [field]: file }));
    }
  };

  const handleSavePersonalInfo = async () => {
    setLoading(true);
    try {
      await api.put('/trainers/profile', {
        firstName: personalInfo.firstName,
        lastName: personalInfo.lastName,
        phone: personalInfo.phone,
        hourlyRate: personalInfo.hourlyRate ? parseInt(personalInfo.hourlyRate) : null,
        availability: personalInfo.availability,
        availabilityDates: personalInfo.availabilityDates,
        socialMedia: personalInfo.socialMedia,
        documents: documents,
        specialties: specialties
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

  const handleSubmitDomain = async () => {
    if (!domainSuggestion.trim()) {
      toast.show('Veuillez entrer un domaine', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.post('/trainers/domain-suggestions', {
        suggestion: domainSuggestion
      });
      toast.show('Domaine suggéré avec succès', 'success');
      setDomainSuggestion('');
      setSubmittedDomains(prev => [...prev, { suggestion: domainSuggestion, status: 'pending', date: new Date().toLocaleDateString() }]);
    } catch (error) {
      console.error('Failed to submit domain:', error);
      toast.show('Erreur lors de la soumission', 'error');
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
    } catch (error) {
      console.error('Failed to fetch trainer profile:', error);
      toast.show('Erreur lors du chargement du profil', 'error');
    }
  };

  const getInitials = () => {
    return `${personalInfo.firstName?.charAt(0) || 'F'}${personalInfo.lastName?.charAt(0) || 'T'}`.toUpperCase();
  };

  // Calendar Component
  const AvailabilityCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const getDaysInMonth = (date) => {
      return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date) => {
      return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    const toggleDate = (day) => {
      if (!editMode) return;
      const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];

      setPersonalInfo(prev => {
        const dates = prev.availabilityDates || [];
        if (dates.includes(dateStr)) {
          return { ...prev, availabilityDates: dates.filter(d => d !== dateStr) };
        } else {
          return { ...prev, availabilityDates: [...dates, dateStr] };
        }
      });
    };

    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}>&lt;</button>
          <span className="font-semibold capitalize">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}>&gt;</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map(d => <div key={d} className="font-medium text-gray-500">{d}</div>)}
          {days.map((day, idx) => {
            if (!day) return <div key={idx}></div>;
            const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
            const isSelected = (personalInfo.availabilityDates || []).includes(dateStr);
            return (
              <div
                key={idx}
                onClick={() => toggleDate(day)}
                className={`p-2 rounded-full cursor-pointer transition-colors ${isSelected ? 'bg-green-500 text-white' : 'hover:bg-gray-100'
                  } ${!editMode ? 'cursor-default' : ''}`}
              >
                {day}
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span>Disponible</span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-400 text-white overflow-hidden">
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
                  <label className="absolute bottom-0 right-0 bg-purple-400 hover:bg-purple-500 rounded-full p-3 cursor-pointer shadow-lg transition-all">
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
              <div className="text-center">
                <div className="flex justify-center gap-1 mb-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <svg key={i} className="w-4 h-4 text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-sm text-purple-100">Formateur</p>
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-4xl md:text-5xl font-bold mb-2">
                {personalInfo.firstName} {personalInfo.lastName}
              </h1>
              <p className="text-purple-100 text-lg mb-6">Expert en Développement &amp; Formation</p>
              <div className="flex flex-wrap gap-6 justify-center md:justify-start">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
                  </svg>
                  <span className="text-purple-100">{personalInfo.email}</span>
                </div>
                {personalInfo.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773c.423 1.157 1.03 2.268 1.82 3.278l.91-.667a1 1 0 011.222.167l3.71 3.71a1 1 0 01.167 1.222l-.667.91c1.01.79 2.12 1.397 3.278 1.82l.773-1.548a1 1 0 011.06-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2.694a13 13 0 01-13-13V3z"></path>
                    </svg>
                    <span className="text-purple-100">{personalInfo.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Edit Button */}
            <div className="mt-6 md:mt-0">
              {!editMode ? (
                <button
                  onClick={() => setEditMode(true)}
                  className="bg-white text-purple-600 px-8 py-3 rounded-full font-semibold hover:bg-purple-50 shadow-lg transition-all flex items-center gap-2"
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
                    className="bg-white text-purple-600 px-6 py-3 rounded-full font-semibold hover:bg-purple-50 shadow-lg transition-all disabled:opacity-50"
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
              { id: 'specialties', label: 'Spécialités', icon: '⭐' },
              { id: 'documents', label: 'Documents', icon: '📄' },
              { id: 'malek', label: 'MALEK', icon: '🏆' },
              { id: 'domains', label: 'Domaines', icon: '🎯' },
              { id: 'favorites', label: 'Favoris', icon: '❤️' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium transition-all rounded-t-lg ${activeTab === tab.id
                  ? 'text-purple-600 border-b-2 border-purple-600 bg-white'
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
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                        <input
                          type="text"
                          value={personalInfo.lastName}
                          onChange={(e) => handlePersonalInfoChange('lastName', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tarif horaire (DT)</label>
                      <input
                        type="number"
                        value={personalInfo.hourlyRate}
                        onChange={(e) => handlePersonalInfoChange('hourlyRate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>

                    {/* Social Media Section */}
                    <div className="border-t pt-4 mt-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-semibold text-gray-900">Réseaux Sociaux</h3>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={personalInfo.socialMedia?.show_social}
                            onChange={(e) => handlePersonalInfoChange('socialMedia.show_social', e.target.checked)}
                            className="rounded text-purple-600 focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-600">Afficher sur le profil public</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn</label>
                          <input
                            type="text"
                            value={personalInfo.socialMedia?.linkedin || ''}
                            onChange={(e) => handlePersonalInfoChange('socialMedia.linkedin', e.target.value)}
                            placeholder="URL LinkedIn"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Facebook</label>
                          <input
                            type="text"
                            value={personalInfo.socialMedia?.facebook || ''}
                            onChange={(e) => handlePersonalInfoChange('socialMedia.facebook', e.target.value)}
                            placeholder="URL Facebook"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Instagram</label>
                          <input
                            type="text"
                            value={personalInfo.socialMedia?.instagram || ''}
                            onChange={(e) => handlePersonalInfoChange('socialMedia.instagram', e.target.value)}
                            placeholder="URL Instagram"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Site Web</label>
                          <input
                            type="text"
                            value={personalInfo.socialMedia?.website || ''}
                            onChange={(e) => handlePersonalInfoChange('socialMedia.website', e.target.value)}
                            placeholder="URL Site Web"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Disponibilité</label>
                      <AvailabilityCalendar />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Prénom</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.firstName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Nom</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.lastName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Email</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.email}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Téléphone</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.phone || 'Non fourni'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Tarif horaire</p>
                      <p className="text-lg font-semibold text-gray-900">{personalInfo.hourlyRate || '—'} DT</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Disponibilité</p>
                      <p className="text-lg font-semibold text-gray-900 capitalize">{personalInfo.availability === 'available' ? 'Disponible' : 'Limité'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg md:col-span-2">
                      <p className="text-sm text-gray-600 mb-1">Réseaux Sociaux</p>
                      <div className="flex gap-4 mt-2">
                        {personalInfo.socialMedia?.linkedin && <a href={personalInfo.socialMedia.linkedin} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">LinkedIn</a>}
                        {personalInfo.socialMedia?.facebook && <a href={personalInfo.socialMedia.facebook} target="_blank" rel="noopener noreferrer" className="text-blue-800 hover:underline">Facebook</a>}
                        {personalInfo.socialMedia?.instagram && <a href={personalInfo.socialMedia.instagram} target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:underline">Instagram</a>}
                        {personalInfo.socialMedia?.website && <a href={personalInfo.socialMedia.website} target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">Site Web</a>}
                        {!personalInfo.socialMedia?.linkedin && !personalInfo.socialMedia?.facebook && !personalInfo.socialMedia?.instagram && !personalInfo.socialMedia?.website && <span className="text-gray-500 italic">Aucun réseau social ajouté</span>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Specialties Tab */}
            {activeTab === 'specialties' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mes Spécialités</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {specialtyOptions.map(specialty => (
                    <label key={specialty} className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-purple-50 cursor-pointer transition-all">
                      <input
                        type="checkbox"
                        checked={specialties.includes(specialty)}
                        onChange={() => handleSpecialtyToggle(specialty)}
                        disabled={!editMode}
                        className="w-4 h-4 text-purple-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-700">{specialty}</span>
                    </label>
                  ))}
                </div>
                {/* Autre Specialty */}
                <div className="mt-4">
                  <label className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-purple-50 cursor-pointer transition-all w-full md:w-1/2">
                    <input
                      type="checkbox"
                      checked={specialties.some(s => !specialtyOptions.includes(s))}
                      onChange={() => {
                        // Toggle "Autre" logic if needed, or just focus input
                      }}
                      disabled={!editMode}
                      className="w-4 h-4 text-purple-600 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700">Autre</span>
                  </label>
                  {specialties.some(s => !specialtyOptions.includes(s)) || editMode ? (
                    <div className="mt-2 pl-8">
                      <input
                        type="text"
                        placeholder="Précisez votre spécialité..."
                        className="w-full md:w-1/2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = e.target.value.trim();
                            if (val && !specialties.includes(val)) {
                              setSpecialties(prev => [...prev, val]);
                              e.target.value = '';
                            }
                          }
                        }}
                        disabled={!editMode}
                      />
                      <div className="flex flex-wrap gap-2 mt-2">
                        {specialties.filter(s => !specialtyOptions.includes(s)).map(s => (
                          <span key={s} className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-sm flex items-center gap-1">
                            {s}
                            {editMode && (
                              <button onClick={() => setSpecialties(prev => prev.filter(item => item !== s))} className="hover:text-purple-900">×</button>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
                {editMode && (
                  <button
                    onClick={handleSavePersonalInfo}
                    disabled={loading}
                    className="mt-6 bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer les spécialités'}
                  </button>
                )}
              </div>
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mes Documents</h2>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 mb-2 block">Télécharger mon CV</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleDocumentUpload}
                      disabled={!editMode}
                      multiple
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 disabled:opacity-50"
                    />
                    <p className="text-xs text-gray-600 mt-2">Formats acceptés: PDF, DOC, DOCX (Max 5MB). Vous pouvez sélectionner plusieurs fichiers.</p>
                  </label>
                </div>

                {/* Documents List */}
                <div className="grid grid-cols-1 gap-4">
                  {documents.map((doc, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📄</span>
                        <div>
                          <a href={doc.url} target="_blank" rel="noopener noreferrer" className="font-medium text-purple-600 hover:underline">
                            {doc.name}
                          </a>
                          <p className="text-xs text-gray-500">{doc.date}</p>
                        </div>
                      </div>
                      {editMode && (
                        <button
                          onClick={() => removeDocument(idx)}
                          className="text-red-500 hover:text-red-700 p-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  {documents.length === 0 && (
                    <p className="text-gray-500 italic text-center py-4">Aucun document ajouté</p>
                  )}
                </div>
              </div>
            )}

            {/* MALEK Tab */}
            {activeTab === 'malek' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Certification MALEK</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-6 rounded-lg">
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700 mb-2 block">📄 CV MALEK</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => handleMalekUpload('cv', e)}
                        disabled={!editMode}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 disabled:opacity-50"
                      />
                    </label>
                  </div>
                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-6 rounded-lg">
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700 mb-2 block">🏅 Badge/Certificat</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleMalekUpload('badge', e)}
                        disabled={!editMode}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 disabled:opacity-50"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 mb-2 block">Preuve / Description</span>
                    <textarea
                      value={malekData.proof}
                      onChange={(e) => setMalekData(prev => ({ ...prev, proof: e.target.value }))}
                      disabled={!editMode}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50"
                      placeholder="Décrivez votre certification MALEK..."
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <span className="text-sm text-gray-600">Statut: <span className="font-semibold text-blue-600 capitalize">{malekStatus}</span></span>
                </div>
              </div>
            )}

            {/* Domains Tab */}
            {activeTab === 'domains' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Suggérer des Domaines</h2>
                <div>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 mb-2 block">Nouveau domaine ou spécialité</span>
                    <textarea
                      value={domainSuggestion}
                      onChange={(e) => setDomainSuggestion(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Décrivez le domaine que vous souhaitez ajouter..."
                    />
                  </label>
                  <button
                    onClick={handleSubmitDomain}
                    disabled={loading || !domainSuggestion.trim()}
                    className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-semibold transition-all disabled:opacity-50"
                  >
                    {loading ? 'Envoi...' : 'Suggérer'}
                  </button>
                </div>
                {submittedDomains.length > 0 && (
                  <div className="mt-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Domaines suggérés</h3>
                    <div className="space-y-3">
                      {submittedDomains.map((domain, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <div>
                            <p className="font-medium text-gray-900">{domain.suggestion}</p>
                            <p className="text-xs text-gray-500 mt-1">{domain.date}</p>
                          </div>
                          <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${domain.status === 'approved' ? 'bg-green-100 text-green-800' :
                            domain.status === 'rejected' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                            {domain.status === 'pending' ? 'En attente' : domain.status === 'approved' ? 'Approuvé' : 'Rejeté'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                              <span className="text-purple-600 font-bold">{training.price} DT</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setSelectedTraining(training);
                                  setShowTrainingModal(true);
                                }}
                                className="flex-1 bg-purple-500 hover:bg-purple-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all"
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
                              className="w-full bg-purple-600 text-white py-2 px-4 rounded-md font-medium hover:bg-purple-700 transition-colors mb-2"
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

export default TrainerProfile;
