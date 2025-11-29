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
  const [specialties, setSpecialties] = useState([]);

  // CV Upload
  const [cvFile, setCvFile] = useState(null);
  const [cvPreview, setCvPreview] = useState('CV not uploaded');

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
        if (trainer.specialties) {
          setSpecialties(trainer.specialties);
        }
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

  const handleSpecialtyToggle = (specialty) => {
    setSpecialties(prev =>
      prev.includes(specialty)
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  const handleCVUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
        toast.show('Format accepté: PDF, DOC, DOCX', 'error');
        return;
      }
      if (file.size > 5000000) {
        toast.show('Le fichier doit être inférieur à 5MB', 'error');
        return;
      }
      setCvFile(file);
      setCvPreview(`CV: ${file.name}`);
    }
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

  const handleSavePersonalInfo = async (formData) => {
    console.log('handleSavePersonalInfo called with:', formData);
    setLoading(true);
    try {
      console.log('Sending PUT request to /trainers-profile/profile...');
      const payload = {
        phone: formData.phone,
        phone2: formData.phone2,
        address: formData.address,
        cin: formData.cin,
        username: formData.username,
        hourlyRate: formData.hourlyRate ? parseFloat(formData.hourlyRate) : null,
        availability: formData.availability,
        availability_date: formData.availability_date || null,
        yearsExperience: formData.yearsExperience || null,
        domainFocus: formData.domainFocus || null,
        certifications: formData.certifications || null,
        bio: formData.bio || null,
        instagram: formData.instagram || null,
        facebook: formData.facebook || null,
        linkedin: formData.linkedin || null,
        whatsapp: formData.whatsapp || null,
        specialties: specialties
      };
      console.log('Payload:', payload);

      const response = await api.put('/trainers-profile/profile', payload);
      console.log('Response received:', response);

      toast.show('Profil mis à jour avec succès', 'success');
      // Refresh trainer data and switch to card display mode
      await loadTrainerData();
      setEditMode(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
      console.error('Error response:', error.response);
      toast.show('Erreur lors de la mise à jour: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      console.log('Setting loading to false');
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
                { id: 'specialties', label: 'Spécialités', icon: '⭐' },
                { id: 'portfolio', label: 'Portfolio', icon: '🎯' },
                { id: 'tarification', label: 'Tarification', icon: '💰' },
                { id: 'disponibilites', label: 'Disponibilités', icon: '📅' },
                { id: 'documents', label: 'Documents', icon: '📄' },
                { id: 'malek', label: 'MALEK', icon: '🏆' },
                { id: 'domains', label: 'Domaines', icon: '🎯' }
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

            {/* Portfolio Tab */}
            {activeTab === 'portfolio' && (
              <Portfolio editMode={editMode} />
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
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Mes Documents</h2>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 mb-2 block">Télécharger mon CV</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleCVUpload}
                      disabled={!editMode}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 disabled:opacity-50"
                    />
                    <p className="text-xs text-gray-600 mt-2">Formats acceptés: PDF, DOC, DOCX (Max 5MB)</p>
                  </label>
                  {cvPreview && (
                    <div className="mt-4 p-3 bg-white rounded-lg border border-purple-200">
                      <p className="text-sm font-medium text-gray-900">{cvPreview}</p>
                    </div>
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


          </section>
        </div>
      </div>
      {/* Public Profile Preview Modal */}
      {showPreview && trainerData && (
        <TrainerProfileModal
          trainer={trainerData}
          reviews={[]} // You might want to fetch real reviews here if available in trainerData
          onClose={() => setShowPreview(false)}
          privacySettings={privacySettings}
        />
      )}
    </div>
  );
};

export default TrainerProfile;
