import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';
import TrainingModal from '../components/TrainingModal';
import TrainerProfileModal from '../components/TrainerProfileModal';
import TrainerTrainings from '../components/TrainerTrainings';
import TrainerProfileInfoComp from '../components/TrainerProfileInfo';
import ProfilePrivacySettings from '../components/ProfilePrivacySettings';
import Portfolio from '../components/Portfolio';
import ReviewsCard from '../components/ReviewsCard';
import PricingCard from '../components/PricingCard';
import TrainerDashboard from '../components/TrainerDashboard';
import AvailabilityManager from '../components/AvailabilityManager';
import Interactions from './Interactions';

const TrainerProfile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [trainerData, setTrainerData] = useState(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Profile Image
  const [profileImagePreview, setProfileImagePreview] = useState(null);

  // Personal Info
  const [personalInfo, setPersonalInfo] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    hourlyRate: user?.hourlyRate || '',
    availability: 'available'
  });

  // Specialties
  const specialtyOptions = [
    'React', 'Python', 'Node.js', 'JavaScript', 'TypeScript', 'Vue.js',
    'Angular', 'Java', 'C++', 'C#', '.NET', 'PHP',
    'Laravel', 'Django', 'Flask', 'SQL', 'MongoDB', 'PostgreSQL',
    'DevOps', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Git'
  ];
  const [specialties, setSpecialties] = useState([]); // Array of { name, visible }
  const [customSpecialty, setCustomSpecialty] = useState('');

  // Documents
  const [documents, setDocuments] = useState([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [showDiplomaModal, setShowDiplomaModal] = useState(false);
  const [newDiploma, setNewDiploma] = useState({ title: '', file: null });

  // Domains
  const [domainSuggestion, setDomainSuggestion] = useState('');
  const [submittedDomains, setSubmittedDomains] = useState([]);

  // Privacy Settings
  const [privacySettings, setPrivacySettings] = useState({
    showPhone: true,
    showEmail: true,
    showPhoto: true,
    showRating: true,
    showAvailability: true,
    showInstagram: true,
    showFacebook: true,
    showLinkedin: true,
    showWhatsapp: true
  });

  useEffect(() => {
    loadTrainerData();
    loadPrivacySettings();

    // Listen for tab change events (e.g., from availability info)
    const handleTabChange = (event) => {
      setActiveTab(event.detail);
    };
    window.addEventListener('change-tab', handleTabChange);

    return () => {
      window.removeEventListener('change-tab', handleTabChange);
    };
  }, []);

  const loadPrivacySettings = async () => {
    try {
      const response = await api.get('/trainers-profile/settings/privacy');
      if (response.data.privacy) {
        setPrivacySettings(response.data.privacy);
      }
    } catch (error) {
      console.error('Failed to load privacy settings:', error);
    }
  };

  const handlePrivacyToggle = async (field) => {
    const newSettings = { ...privacySettings, [field]: !privacySettings[field] };
    setPrivacySettings(newSettings);
    try {
      await api.put('/trainers-profile/settings/privacy', newSettings);
      toast.show('Paramètre de confidentialité mis à jour', 'success');
    } catch (error) {
      console.error('Failed to update privacy setting:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
      // Revert on error
      setPrivacySettings(prev => ({ ...prev, [field]: !prev[field] }));
    }
  };

  const loadTrainerData = async () => {
    try {
      const response = await api.get('/trainers-profile/profile');
      if (response.data.trainer) {
        const trainer = response.data.trainer;
        setTrainerData(trainer);
        setPersonalInfo(prev => ({
          ...prev,
          hourlyRate: trainer.hourly_rate || '',
          availability: trainer.availability || 'available'
        }));

        // Load specialties (support both new and legacy formats)
        if (trainer.specialties_details && Array.isArray(trainer.specialties_details)) {
          setSpecialties(trainer.specialties_details);
        } else if (trainer.specialties) {
          setSpecialties(trainer.specialties.map(s => ({ name: s, visible: true })));
        }

        loadDocuments();
      }
    } catch (error) {
      console.error('Failed to load trainer data:', error);
    }
  };

  const toggleEditMode = (next) => {
    if (typeof next === 'boolean') setEditMode(next);
    else setEditMode(prev => !prev);
  };

  const handlePersonalInfoChange = (field, value) => {
    setPersonalInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleProfileImageUpload = (e) => {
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
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSpecialtyToggle = (specialtyName) => {
    setSpecialties(prev => {
      const exists = prev.find(s => s.name === specialtyName);
      if (exists) {
        return prev.filter(s => s.name !== specialtyName);
      } else {
        return [...prev, { name: specialtyName, visible: true }];
      }
    });
  };

  const handleVisibilityToggle = (specialtyName) => {
    setSpecialties(prev => prev.map(s =>
      s.name === specialtyName ? { ...s, visible: !s.visible } : s
    ));
  };

  const handleAddCustomSpecialty = () => {
    if (customSpecialty.trim()) {
      const name = customSpecialty.trim();
      // Check if already exists
      if (specialties.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        toast.show('Cette spécialité est déjà ajoutée', 'warning');
        return;
      }
      setSpecialties(prev => [...prev, { name, visible: true }]);
      setCustomSpecialty('');
      setShowCustomInput(false);
      toast.show('Spécialité ajoutée', 'success');
    }
  };

  const loadDocuments = async () => {
    try {
      const response = await api.get('/trainers-profile/profile/documents-list');
      if (response.data.success) {
        setDocuments(response.data.documents);
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleDocumentUpload = async (type, file, title = null) => {
    if (!file) return;

    // Validate file type
    if (type === 'badge_malek') {
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
        toast.show('Format accepté: Image ou PDF', 'error');
        return;
      }
    } else {
      if (file.type !== 'application/pdf') {
        toast.show('Seul le format PDF est accepté', 'error');
        return;
      }
    }

    if (file.size > 5000000) {
      toast.show('Le fichier doit être inférieur à 5MB', 'error');
      return;
    }

    setUploadingDoc(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    if (title) formData.append('title', title);
    formData.append('is_visible', 'true');
    formData.append('is_downloadable', 'true');

    try {
      await api.post('/trainers-profile/profile/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.show('Document téléchargé avec succès', 'success');
      loadDocuments();
      if (type === 'diploma') {
        setShowDiplomaModal(false);
        setNewDiploma({ title: '', file: null });
      }
    } catch (error) {
      console.error('Failed to upload document:', error);
      toast.show('Erreur lors du téléchargement', 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleToggleDocument = async (id, field, currentValue) => {
    try {
      // Optimistic update
      setDocuments(prev => prev.map(doc =>
        doc.id === id ? { ...doc, [field]: !currentValue } : doc
      ));

      await api.put(`/trainers-profile/profile/documents/${id}`, {
        [field]: !currentValue
      });
    } catch (error) {
      console.error('Failed to update document:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
      // Revert
      setDocuments(prev => prev.map(doc =>
        doc.id === id ? { ...doc, [field]: currentValue } : doc
      ));
    }
  };

  const handleDeleteDocument = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {
      await api.delete(`/trainers-profile/profile/documents/${id}`);
      toast.show('Document supprimé', 'success');
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    } catch (error) {
      console.error('Failed to delete document:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleSavePersonalInfo = async (formData) => {
    setLoading(true);
    try {
      const payload = {
        ...formData,
        specialties_details: specialties // Send the full details array
      };

      await api.put('/trainers-profile/profile', payload);
      toast.show('Profil mis à jour avec succès', 'success');
      await loadTrainerData();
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

  const getInitials = () => {
    return `${personalInfo.firstName?.charAt(0) || 'F'}${personalInfo.lastName?.charAt(0) || 'T'}`.toUpperCase();
  };

  const getDocumentByType = (type) => documents.find(d => d.type === type);
  const getDiplomas = () => documents.filter(d => d.type === 'diploma');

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
                  {privacySettings.showPhoto ? (
                    profileImagePreview ? (
                      <img src={profileImagePreview} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl font-bold text-white/80">{getInitials()}</span>
                    )
                  ) : (
                    <span className="text-6xl font-bold text-white/80">🔒</span>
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
                  {privacySettings.showRating && [1, 2, 3, 4, 5].map(i => (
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
                {privacySettings.showEmail && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
                      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
                    </svg>
                    <span className="text-purple-100">{personalInfo.email}</span>
                  </div>
                )}
                {(privacySettings.showPhone && personalInfo.phone) && (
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
                    onClick={() => handleSavePersonalInfo(personalInfo)}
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

      {/* Main Content: Sidebar layout */}
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar (left) */}
          <aside className="w-full lg:w-64 bg-white rounded-lg shadow p-4">
            <nav className="space-y-2">
              {[
                { id: 'dashboard', label: 'Tableau de Bord', icon: '📄' },
                { id: 'personal', label: 'Informations', icon: '👤' },
                { id: 'interactions', label: 'Invitations & Interactions', icon: '✉️' },
                { id: 'formations', label: 'Mes Formations', icon: '📚' },
                { id: 'reviews', label: 'Avis & Notes', icon: '⭐' },
                { id: 'specialties', label: 'Spécialités', icon: '🎯' },
                { id: 'portfolio', label: 'Portfolio', icon: '🖼️' },
                { id: 'tarification', label: 'Tarification', icon: '💰' },
                { id: 'disponibilites', label: 'Disponibilités', icon: '📅' },
                { id: 'documents', label: 'Documents', icon: '📄' },
                { id: 'domains', label: 'Domaines', icon: '🌐' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${activeTab === tab.id ? 'bg-purple-50 text-purple-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Content (right) */}
          <section className="flex-1 bg-white rounded-lg shadow-md p-8">
            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
              <TrainerDashboard
                setActiveTab={setActiveTab}
                onShowPreview={() => setShowPreview(true)}
              />
            )}

            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <TrainerProfileInfoComp
                user={user}
                trainerData={trainerData}
                editMode={editMode}
                toggleEditMode={toggleEditMode}
                onSave={handleSavePersonalInfo}
                loading={loading}
                privacySettings={privacySettings}
                onPrivacyToggle={handlePrivacyToggle}
              />
            )}

            {/* Invitations & Interactions Tab */}
            {activeTab === 'interactions' && (
              <Interactions />
            )}

            {/* Formations Tab */}
            {activeTab === 'formations' && (
              <TrainerTrainings canCreateTrainings={trainerData?.can_create_trainings} />
            )}

            {/* Avis & Notes Tab */}
            {activeTab === 'reviews' && (
              <ReviewsCard />
            )}

            <ProfilePrivacySettings
              isOpen={privacyModalOpen}
              onClose={() => setPrivacyModalOpen(false)}
            />

            {/* Specialties Tab */}
            {activeTab === 'specialties' && (
              <div className="space-y-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-bold text-gray-900">Mes Spécialités</h2>
                </div>

                {/* Custom Input - Always visible */}
                <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex gap-3 animate-fade-in">
                  <input
                    type="text"
                    value={customSpecialty}
                    onChange={(e) => setCustomSpecialty(e.target.value)}
                    placeholder="Ajouter une nouvelle spécialité..."
                    className="flex-1 px-4 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    onKeyPress={(e) => e.key === 'Enter' && handleAddCustomSpecialty()}
                  />
                  <button
                    onClick={handleAddCustomSpecialty}
                    disabled={!customSpecialty.trim()}
                    className="bg-purple-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50"
                  >
                    Ajouter
                  </button>
                </div>

                {/* Active Specialties List */}
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex justify-between text-sm font-semibold text-gray-600">
                    <span>Spécialité & Visibilité</span>
                    <span>Actions</span>
                  </div>
                  {specialties.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                      {specialties.map((spec, index) => (
                        <div key={index} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-4">
                            {/* Visibility Toggle */}
                            <button
                              onClick={() => handleVisibilityToggle(spec.name)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${spec.visible
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                }`}
                              title={spec.visible ? "Visible sur le profil public" : "Masqué sur le profil public"}
                            >
                              {spec.visible ? (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  Visible
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                  </svg>
                                  Masqué
                                </>
                              )}
                            </button>

                            <span className="font-medium text-gray-800 text-lg">{spec.name}</span>
                          </div>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleSpecialtyToggle(spec.name)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                            title="Supprimer"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      Aucune spécialité ajoutée. Ajoutez-en une nouvelle ci-dessus ou sélectionnez une suggestion.
                    </div>
                  )}
                </div>

                {/* Predefined Options */}
                <div className="mt-8">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Suggestions Rapides</h3>
                  <div className="flex flex-wrap gap-2">
                    {specialtyOptions.map(option => {
                      const isSelected = specialties.some(s => s.name === option);
                      if (isSelected) return null; // Hide if already selected
                      return (
                        <button
                          key={option}
                          onClick={() => handleSpecialtyToggle(option)}
                          className="px-4 py-2 bg-white border border-gray-200 rounded-full text-gray-600 hover:border-purple-300 hover:text-purple-600 hover:bg-purple-50 transition-all text-sm font-medium"
                        >
                          + {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-6 border-t border-gray-100">
                  <button
                    onClick={() => handleSavePersonalInfo(personalInfo)}
                    disabled={loading}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-semibold transition-all shadow-lg disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Enregistrement...
                      </>
                    ) : (
                      'Enregistrer les modifications'
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Tarification Tab */}
            {activeTab === 'tarification' && (
              <PricingCard editMode={editMode} />
            )}

            {/* Disponibilités Tab */}
            {activeTab === 'disponibilites' && (
              <AvailabilityManager />
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
              <div className="space-y-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-bold text-gray-900">Mes Documents</h2>
                </div>

                {/* Core Documents Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Standard CV */}
                  <DocumentCard
                    title="CV Standard"
                    description="Votre CV professionnel principal"
                    icon="📄"
                    type="cv_standard"
                    document={getDocumentByType('cv_standard')}
                    onUpload={(file) => handleDocumentUpload('cv_standard', file)}
                    onToggle={handleToggleDocument}
                    color="purple"
                  />

                  {/* Malek CV */}
                  <DocumentCard
                    title="CV MALEK"
                    description="Votre CV format MALEK"
                    icon="🏆"
                    type="cv_malek"
                    document={getDocumentByType('cv_malek')}
                    onUpload={(file) => handleDocumentUpload('cv_malek', file)}
                    onToggle={handleToggleDocument}
                    color="indigo"
                  />

                  {/* Malek Badge */}
                  <DocumentCard
                    title="Badge / Certificat"
                    description="Votre badge ou certificat MALEK"
                    icon="🏅"
                    type="badge_malek"
                    document={getDocumentByType('badge_malek')}
                    onUpload={(file) => handleDocumentUpload('badge_malek', file)}
                    onToggle={handleToggleDocument}
                    color="blue"
                    accept="image/*,application/pdf"
                  />
                </div>

                {/* Diplomas Section */}
                <div className="mt-12">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold text-gray-800">Mes Diplômes & Certifications</h3>
                    <button
                      onClick={() => setShowDiplomaModal(true)}
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-2 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                      </svg>
                      Autre (Ajouter un diplôme)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {getDiplomas().map(doc => (
                      <DocumentCard
                        key={doc.id}
                        title={doc.title || 'Diplôme sans titre'}
                        description={`Ajouté le ${new Date(doc.created_at).toLocaleDateString()}`}
                        icon="🎓"
                        type="diploma"
                        document={doc}
                        onToggle={handleToggleDocument}
                        onDelete={() => handleDeleteDocument(doc.id)}
                        color="teal"
                        isDeletable={true}
                      />
                    ))}
                    {getDiplomas().length === 0 && (
                      <div className="col-span-full text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                        <p className="text-gray-500 text-lg">Aucun diplôme ajouté pour le moment</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Add Diploma Modal */}
                {showDiplomaModal && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in">
                      <h3 className="text-xl font-bold mb-4">Ajouter un diplôme</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Titre du diplôme</label>
                          <input
                            type="text"
                            value={newDiploma.title}
                            onChange={(e) => setNewDiploma({ ...newDiploma, title: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                            placeholder="Ex: Master en Informatique"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Fichier (PDF)</label>
                          <input
                            type="file"
                            accept=".pdf"
                            onChange={(e) => setNewDiploma({ ...newDiploma, file: e.target.files[0] })}
                            className="w-full"
                          />
                        </div>
                        <div className="flex justify-end gap-3 mt-6">
                          <button
                            onClick={() => setShowDiplomaModal(false)}
                            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                          >
                            Annuler
                          </button>
                          <button
                            onClick={() => handleDocumentUpload('diploma', newDiploma.file, newDiploma.title)}
                            disabled={!newDiploma.file || !newDiploma.title || uploadingDoc}
                            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                          >
                            {uploadingDoc ? 'Envoi...' : 'Ajouter'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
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


          </section>
        </div>
      </div>
      {/* Public Profile Preview Modal */}
      {showPreview && trainerData && (
        <TrainerProfileModal
          trainer={trainerData}
          documents={documents}
          reviews={[]} // You might want to fetch real reviews here if available in trainerData
          onClose={() => setShowPreview(false)}
          privacySettings={privacySettings}
        />
      )}
    </div>
  );
};

const DocumentCard = ({ title, description, icon, type, document, onUpload, onToggle, onDelete, color, accept = ".pdf", isDeletable = false }) => {
  const isUploaded = !!document;
  const fileUrl = document?.file_url;

  return (
    <div className={`bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden border border-${color}-100 flex flex-col h-full`}>
      <div className={`bg-gradient-to-r from-${color}-500 to-${color}-600 p-4 text-white`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div>
              <h3 className="font-bold text-lg leading-tight">{title}</h3>
              <p className={`text-${color}-100 text-xs`}>{description}</p>
            </div>
          </div>
          {isUploaded && (
            <span className="bg-white/20 px-2 py-1 rounded text-xs font-medium backdrop-blur-sm">
              PDF
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {isUploaded ? (
          <div className="flex-1 space-y-4">
            <div className={`p-4 bg-${color}-50 rounded-xl border border-${color}-100 flex items-center gap-3`}>
              <svg className={`w-8 h-8 text-${color}-600`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="overflow-hidden">
                <p className={`text-sm font-semibold text-${color}-900 truncate`}>Document actif</p>
                <a href={`http://localhost:5000${fileUrl}`} target="_blank" rel="noopener noreferrer" className={`text-xs text-${color}-600 hover:underline truncate block`}>
                  Voir le fichier
                </a>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Visible
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={document.is_visible}
                    onChange={() => onToggle(document.id, 'is_visible', document.is_visible)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Téléchargeable
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={document.is_downloadable}
                    onChange={() => onToggle(document.id, 'is_downloadable', document.is_downloadable)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 py-6 border-2 border-dashed border-gray-200 rounded-xl hover:border-purple-300 hover:bg-purple-50 transition-all group cursor-pointer relative">
            <svg className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform text-gray-300 group-hover:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-sm font-medium group-hover:text-purple-600">Télécharger PDF</span>
            <input
              type="file"
              accept={accept}
              onChange={(e) => onUpload(e.target.files[0])}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
        )}

        <div className="mt-4 flex gap-2">
          {isUploaded && (
            <label className={`flex-1 py-2 text-center rounded-lg text-sm font-medium cursor-pointer transition-colors bg-gray-100 text-gray-600 hover:bg-gray-200`}>
              Remplacer
              <input
                type="file"
                accept={accept}
                onChange={(e) => onUpload(e.target.files[0])}
                className="hidden"
              />
            </label>
          )}
          {isUploaded && isDeletable && (
            <button
              onClick={onDelete}
              className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrainerProfile;
