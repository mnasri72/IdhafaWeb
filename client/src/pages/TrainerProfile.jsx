import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api, { trainersAPI, BASE_URL } from '../services/api';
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
import BuyCreditsModal from '../components/BuyCreditsModal';
import TrainerCollaborations from '../components/TrainerCollaborations';
import ShareProfileModal from '../components/ShareProfileModal';

const TrainerProfile = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [trainerData, setTrainerData] = useState(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Favorites State
  const [favorites, setFavorites] = useState([]);
  const [favoriteTrainers, setFavoriteTrainers] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [credits, setCredits] = useState(0);
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Profile Completion
  const [profileCompletion, setProfileCompletion] = useState({ completion: 0, isClaimed: false });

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

  // Referral Stats
  const [referralStats, setReferralStats] = useState({
    referral_code: '',
    referral_count: 0,
    referred_trainers: []
  });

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
    showWhatsapp: true,
    showYearsExperience: true,
    showProfessionalStatus: true,
    showCity: true,
    showDomainFocus: true
  });

  const fetchProfileCompletion = async () => {
    try {
      const response = await api.get('/trainers-profile/profile/completion');
      setProfileCompletion(response.data);
      if (response.data.rewardGranted) {
        toast.show('🎉 +100 Points! Profil Complété à 100%!', 'success');
        setCredits(response.data.credits); 
      }
    } catch (error) {
      console.error('Failed to load profile completion', error);
    }
  };

  useEffect(() => {
    loadTrainerData();
    loadPrivacySettings();
    fetchProfileCompletion();

    // Listen for tab change events (e.g., from availability info)
    const handleTabChange = (event) => {
      setActiveTab(event.detail);
    };
    window.addEventListener('change-tab', handleTabChange);

    return () => {
      window.removeEventListener('change-tab', handleTabChange);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'favorites') {
      fetchFavorites();
    }
    if (activeTab === 'referral') {
      fetchReferralStats();
    }
  }, [activeTab]);

  const fetchReferralStats = async () => {
    try {
      const response = await api.get('/trainers/referral-stats');
      setReferralStats(response.data);
    } catch (error) {
      console.error('Failed to fetch referral stats:', error);
    }
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}/register?ref=${referralStats.referral_code}`;
    navigator.clipboard.writeText(link);
    toast.show('Lien de parrainage copié!', 'success');
  };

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

  // Called when the privacy settings modal closes to sync state
  const handlePrivacyModalClose = async () => {
    setPrivacyModalOpen(false);
    await loadPrivacySettings();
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

        // Load specialties (support both new and legacy formats)
        if (trainer.specialties_details && Array.isArray(trainer.specialties_details)) {
          setSpecialties(trainer.specialties_details);
        } else if (trainer.specialties) {
          setSpecialties(trainer.specialties.map(s => ({ name: s, visible: true })));
        }

        // Load credits
        setCredits(trainer.credits || 0);

        loadDocuments();
      }
    } catch (error) {
      console.error('Failed to load trainer data:', error);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5000000) { // 5MB limit
      toast.show('L\'image est trop grande (max 5MB)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        setLoading(true);
        const base64String = reader.result;
        const response = await api.put('/trainers-profile/profile/photo', { photo: base64String });
        setTrainerData(prev => ({ ...prev, photo_url: response.data.trainer?.photo_url || base64String }));
        toast.show('Photo de profil mise à jour!', 'success');
        fetchProfileCompletion(); 
      } catch (error) {
        console.error('Failed to upload photo:', error);
        toast.show('Erreur lors de la mise à jour de la photo', 'error');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCVDownload = (cvType) => {
    // Fire and forget tracking but dispatch update on success
    const type = typeof cvType === 'string' ? cvType : 'cv_standard';
    try {
      trainersAPI.recordDownload(trainerData?.id, type)
        .then(() => {
          console.log('CV download recorded locally, refreshing dashboard...');
          window.dispatchEvent(new Event('interactions:updated'));
        });
    } catch (e) { console.error(e); }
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

  const toggleEditMode = (next) => {
    if (typeof next === 'boolean') setEditMode(next);
    else setEditMode(prev => !prev);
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
      const current = trainerData || {};

      // Sync specialties: Merge formData (strings) with state (objects with visibility)
      let updatedSpecialtiesDetails = [...specialties];

      // Only merge if formData actually includes specialties (meaning update comes from Info tab)
      if (formData.specialties && Array.isArray(formData.specialties)) {
        // 1. Remove items from details that are NOT in formData.specialties (deleted in Info tab)
        updatedSpecialtiesDetails = updatedSpecialtiesDetails.filter(d => formData.specialties.includes(d.name));

        // 2. Add items from formData.specialties that are NOT in details (added in Info tab)
        formData.specialties.forEach(specName => {
          if (!updatedSpecialtiesDetails.some(d => d.name === specName)) {
            updatedSpecialtiesDetails.push({ name: specName, visible: true });
          }
        });
      }

      // Construct payload with fallbacks to existing data to prevent wiping fields
      const payload = {
        // User fields
        phone: formData.phone ?? user?.phone,
        phone2: formData.phone2 ?? current.phone2,
        address: formData.address ?? current.address,
        cin: formData.cin ?? current.cin,
        username: formData.username ?? current.username,
        email: formData.email ?? user?.email,

        // Trainer fields
        hourlyRate: formData.hourlyRate ?? current.hourly_rate,
        availability: formData.availability ?? current.availability_status,
        availability_date: formData.availability_date ?? current.availability_date,
        yearsExperience: formData.yearsExperience ?? current.years_experience,
        domainFocus: formData.domainFocus ?? current.domain_focus,
        certifications: formData.certifications ?? current.certifications,
        bio: formData.bio ?? current.bio,
        instagram: formData.instagram ?? current.instagram,
        facebook: formData.facebook ?? current.facebook,
        linkedin: formData.linkedin ?? current.linkedin,
        whatsapp: formData.whatsapp ?? current.whatsapp,
        professionalStatus: formData.professionalStatus ?? current.professional_status,
        city: formData.city ?? current.city,

        // Specialties - use the merged list
        specialties_details: updatedSpecialtiesDetails
      };

      await api.put('/trainers-profile/profile', payload);

      // Update local state immediately for responsiveness
      setSpecialties(updatedSpecialtiesDetails);

      toast.show('Profil mis à jour avec succès', 'success');
      await loadTrainerData();
      await refreshUser();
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
              <div className="relative group cursor-pointer">
                <div className="w-40 h-40 rounded-full bg-white/20 backdrop-blur-sm border-4 border-white shadow-2xl flex items-center justify-center overflow-hidden">
                  {privacySettings.showPhoto ? (
                    trainerData?.photo_url ? (
                      <img src={trainerData.photo_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl font-bold text-white/80">
                        {user?.first_name?.[0]}{user?.last_name?.[0]}
                      </span>
                    )
                  ) : (
                    <span className="text-6xl font-bold text-white/80">🔒</span>
                  )}
                </div>
                {/* Image Upload Overlay */}
                {editMode && (
                  <label className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full sm:opacity-0 sm:group-hover:opacity-100 opacity-100 cursor-pointer transition-opacity backdrop-blur-sm shadow-inner z-10 m-0">
                    <div className="text-center font-semibold flex flex-col items-center">
                      <svg className="w-8 h-8 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                      <span className="text-sm">Changer</span>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={loading} />
                  </label>
                )}
              </div>
              <div className="text-center">
                <div className="flex justify-center gap-1 mb-1">
                  {privacySettings.showRating && [1, 2, 3, 4, 5].map(i => (
                    <svg key={i} className={`w-4 h-4 ${i <= (trainerData?.rating || 0) ? 'text-yellow-300' : 'text-gray-300'}`} fill="currentColor" viewBox="0 0 20 20">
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
                {user?.first_name} {user?.last_name}
              </h1>
              <p className="text-purple-100 text-lg mb-6">Expert en Développement &amp; Formation</p>
              <div className="flex flex-wrap gap-6 justify-center md:justify-start">
                {privacySettings.showEmail && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
                      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
                    </svg>
                    <span className="text-purple-100">{user?.email}</span>
                  </div>
                )}
                {(privacySettings.showPhone && user?.phone) && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773c.423 1.157 1.03 2.268 1.82 3.278l.91-.667a1 1 0 011.222.167l3.71 3.71a1 1 0 01.167 1.222l-.667.91c1.01.79 2.12 1.397 3.278 1.82l.773-1.548a1 1 0 011.06-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2.694a13 13 0 01-13-13V3z"></path>
                    </svg>
                    <span className="text-purple-100">{user?.phone}</span>
                  </div>
                )}
              </div>
            </div>
            {/* Edit & Share Buttons */}
            <div className="md:self-start mt-4 md:mt-0 flex gap-3">
              <button
                onClick={() => setShowShareModal(true)}
                className="px-6 py-2 rounded-full font-semibold transition-all shadow-lg flex items-center gap-2 bg-white text-indigo-600 hover:bg-gray-100 hover:text-indigo-700"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Partager
              </button>
              <button
                onClick={() => {
                  if (!editMode) setActiveTab('personal');
                  toggleEditMode();
                }}
                className={`px-6 py-2 rounded-full font-semibold transition-all shadow-lg flex items-center gap-2 ${editMode
                  ? 'bg-white text-purple-600 hover:bg-gray-100'
                  : 'bg-purple-700 text-white hover:bg-purple-800 border border-purple-500'
                  }`}
              >
                {editMode ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Fermer
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Modifier
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Sidebar layout */}
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar (left) */}
          <aside className="w-full lg:w-64 bg-white rounded-lg shadow p-4">
            {/* Credits Display */}
            <div className="mb-4 p-4 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs opacity-80">Mes Crédits</p>
                  <p className="text-2xl font-bold">{credits}</p>
                </div>
                <button
                  onClick={() => setShowBuyCreditsModal(true)}
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
                >
                  + Acheter
                </button>
              </div>
            </div>

            {/* Profile Completion Progress Bar */}
            <div className="mb-4 p-4 bg-white border border-gray-100 rounded-lg shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-gray-700">Profil</span>
                <span className="text-xs font-bold text-indigo-600">{profileCompletion.completion}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className={`h-2.5 rounded-full ${profileCompletion.completion === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`} style={{ width: `${profileCompletion.completion}%` }}></div>
              </div>
              {profileCompletion.completion === 100 && profileCompletion.isClaimed && (
                <p className="text-xs text-emerald-600 mt-2 font-medium flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  Récompense de 100 pts obtenue
                </p>
              )}
              {profileCompletion.completion < 100 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2 font-medium">À compléter pour gagner +100pts :</p>
                  <ul className="space-y-1">
                    {profileCompletion.missingFields?.map((field, idx) => (
                      <li key={idx} className="text-[11px] text-gray-600 flex items-start gap-1.5">
                        <svg className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                        <span>{field}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <nav className="space-y-2">
              {[
                { id: 'dashboard', label: 'Tableau de Bord', icon: '📄' },
                { id: 'personal', label: 'Informations', icon: '👤' },
                { id: 'interactions', label: 'Invitations & Interactions', icon: '✉️' },
                { id: 'collaborations', label: 'Collaborations', icon: '🤝' },
                { id: 'formations', label: 'Mes Formations', icon: '📚' },
                { id: 'reviews', label: 'Avis & Notes', icon: '⭐' },
                { id: 'specialties', label: 'Spécialités', icon: '🎯' },
                { id: 'portfolio', label: 'Portfolio', icon: '🖼️' },
                { id: 'tarification', label: 'Tarification', icon: '💰' },

                { id: 'disponibilites', label: 'Disponibilités', icon: '📅' },
                { id: 'documents', label: 'Documents', icon: '📄' },
                { id: 'referral', label: 'Parrainage', icon: '🔗' },
                { id: 'favorites', label: 'Favoris', icon: '❤️' }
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
                trainerData={trainerData}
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

            {/* Collaborations Tab */}
            {activeTab === 'collaborations' && (
              <TrainerCollaborations />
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
              onClose={handlePrivacyModalClose}
            />

            {/* Portfolio Tab */}
            {activeTab === 'portfolio' && (
              <Portfolio editMode={editMode} />
            )}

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
                    onClick={() => handleSavePersonalInfo({})}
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
            <div className={activeTab === 'disponibilites' ? '' : 'hidden'}>
              <AvailabilityManager key="availability-manager-singleton" />
            </div>

            {/* Referral Tab */}
            {activeTab === 'referral' && (
              <div className="space-y-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-bold text-gray-900">Parrainage</h2>
                </div>

                {/* Referral Link Widget */}
                <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-500 rounded-2xl p-6 text-white shadow-xl">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                      <span className="text-3xl">🔗</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">Invitez d'autres formateurs</h3>
                      <p className="text-purple-100">Partagez votre lien unique pour parrainer des collègues</p>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 flex items-center gap-3">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}/register?ref=${referralStats.referral_code}`}
                      className="flex-1 bg-transparent border-none text-white placeholder-purple-200 focus:outline-none text-sm font-mono"
                    />
                    <button
                      onClick={copyReferralLink}
                      className="px-4 py-2 bg-white text-purple-600 rounded-lg font-bold hover:bg-purple-100 transition-colors flex items-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copier
                    </button>
                  </div>

                  <div className="mt-4 text-sm text-purple-200">
                    <strong>Votre code:</strong> <span className="font-mono bg-white/20 px-2 py-1 rounded">{referralStats.referral_code || 'Chargement...'}</span>
                  </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border-2 border-purple-100 p-6 shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                        <span className="text-2xl">👥</span>
                      </div>
                      <div>
                        <p className="text-3xl font-black text-purple-600">{referralStats.referral_count}</p>
                        <p className="text-gray-600 font-medium">Formateurs parrainés</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Referred Trainers List */}
                {referralStats.referred_trainers?.length > 0 && (
                  <div className="bg-white rounded-xl border-2 border-gray-100 overflow-hidden shadow-lg">
                    <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
                      <h3 className="font-bold text-gray-900">Formateurs parrainés</h3>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {referralStats.referred_trainers.map((trainer, index) => (
                        <div key={index} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="text-lg font-bold text-purple-600">
                              {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                            </span>
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{trainer.first_name} {trainer.last_name}</p>
                            <p className="text-sm text-gray-500">{trainer.email}</p>
                          </div>
                          <div className="text-sm text-gray-400">
                            {new Date(trainer.created_at).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {referralStats.referred_trainers?.length === 0 && (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <span className="text-4xl mb-4 block">🎯</span>
                    <p className="text-gray-600 font-medium">Vous n'avez pas encore parrainé de formateurs.</p>
                    <p className="text-gray-500 text-sm mt-2">Partagez votre lien pour commencer!</p>
                  </div>
                )}
              </div>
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
                    onDelete={() => handleDeleteDocument(getDocumentByType('cv_standard')?.id)}
                    onDownload={() => handleCVDownload('cv_standard')}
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
                    onDelete={() => handleDeleteDocument(getDocumentByType('cv_malek')?.id)}
                    onDownload={() => handleCVDownload('cv_malek')}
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
                    onDelete={() => handleDeleteDocument(getDocumentByType('badge_malek')?.id)}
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
          privacySettings={{ ...privacySettings, showPricingPublicly: trainerData?.show_pricing_publicly }}
        />
      )}
      {/* Training Modal */}
      {showTrainingModal && selectedTraining && (
        <TrainingModal
          training={selectedTraining}
          onClose={() => {
            setShowTrainingModal(false);
            setSelectedTraining(null);
          }}
        />
      )}
      {/* Trainer Modal */}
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
      {/* Buy Credits Modal */}
      {showBuyCreditsModal && (
        <BuyCreditsModal
          onClose={() => setShowBuyCreditsModal(false)}
          onSuccess={() => {
            loadTrainerData();
            toast.show('Commande de crédits enregistrée!', 'success');
          }}
        />
      )}
      
      <ShareProfileModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        profileUrl={`${window.location.origin}/formateurs?id=${user?.id}`}
        trainerName={`${user?.first_name || ''} ${user?.last_name || ''}`}
      />
    </div>
  );
};

const DocumentCard = ({ title, description, icon, type, document, onUpload, onDownload, onToggle, onDelete, color, accept = ".pdf", isDeletable = false }) => {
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
              <div className="flex-1 overflow-hidden">
                <p className={`text-sm font-semibold text-${color}-900`}>Document téléchargé</p>
                <p className="text-xs text-gray-500 truncate">{fileUrl?.split('/').pop()}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-2 pt-2">
              {/* View Button */}
              <button
                onClick={() => {
                  const url = fileUrl?.startsWith('http') ? fileUrl : `${BASE_URL}${fileUrl}`;
                  console.log('Opening document:', url);
                  if (onDownload) onDownload();
                  window.open(url, '_blank');
                }}
                className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Voir
              </button>

              {/* Delete Button */}
              <button
                onClick={() => {
                  console.log('Delete button clicked');
                  if (onDelete) onDelete();
                }}
                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Supprimer
              </button>
            </div>

            <div className="space-y-3 pt-4 border-t border-gray-200">
              {/* Visibility Toggle */}
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs font-medium text-gray-600">Visible sur profil public</span>
                <div className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={document.is_visible}
                    onChange={() => onToggle(document.id, 'is_visible', document.is_visible)}
                    className="sr-only peer"
                  />
                  <div className={`w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-${color}-600`}></div>
                </div>
              </label>

              {/* Downloadable Toggle */}
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs font-medium text-gray-600">Téléchargeable</span>
                <div className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={document.is_downloadable}
                    onChange={() => onToggle(document.id, 'is_downloadable', document.is_downloadable)}
                    className="sr-only peer"
                  />
                  <div className={`w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-${color}-600`}></div>
                </div>
              </label>


            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center border-2 border-dashed border-gray-200 rounded-xl p-6 hover:border-${color}-300 hover:bg-${color}-50/30 transition-all group">
            <div className={`w-12 h-12 rounded-full bg-${color}-50 text-${color}-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900 mb-1">Télécharger</p>
            <p className="text-xs text-gray-500 mb-4">PDF, Max 5MB</p>
            <label className={`cursor-pointer bg-white text-${color}-600 px-4 py-2 rounded-lg border border-${color}-200 text-sm font-semibold hover:bg-${color}-50 transition-colors shadow-sm`}>
              Choisir un fichier
              <input
                id={`file-input-${type}`}
                type="file"
                accept={accept}
                onChange={(e) => onUpload(e.target.files[0])}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>

    </div>
  );
};

export default TrainerProfile;

