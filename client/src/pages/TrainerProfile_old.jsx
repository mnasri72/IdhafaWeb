import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  DollarSign,
  Edit,
  Save,
  X,
  Upload,
  Award,
  FileText,
  Code2,
  CheckCircle,
  AlertCircle,
  Briefcase,
  Target,
  ChevronDown,
  Eye,
  EyeOff
} from 'lucide-react';

const TrainerProfile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('informations');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [rating, setRating] = useState(4.8);
  const [reviewCount, setReviewCount] = useState(125);

  // Personal Info State
  const [personalInfo, setPersonalInfo] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    hourlyRate: '',
    availability: 'available',
    address: '',
    city: ''
  });

  // Specialties State
  const [selectedSpecialties, setSelectedSpecialties] = useState([]);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);

  // Documents State
  const [cvFile, setCvFile] = useState(null);
  const [cvUrl, setCvUrl] = useState(null);
  const [cvLoading, setCvLoading] = useState(false);

  // MALEK Certification State
  const [malekData, setMalekData] = useState({
    cvMalek: null,
    badge: null,
    proof: ''
  });
  const [malekPreview, setMalekPreview] = useState({
    cvMalekUrl: null,
    badgeUrl: null
  });
  const [malekStatus, setMalekStatus] = useState('pending');
  const [malekLoading, setMalekLoading] = useState(false);

  // Domains State
  const [domainInput, setDomainInput] = useState('');
  const [domains, setDomains] = useState([]);
  const [domainsLoading, setDomainsLoading] = useState(false);

  const availabilityOptions = [
    { value: 'available', label: 'Disponible', icon: '✓' },
    { value: 'busy', label: 'Occupé', icon: '⏳' },
    { value: 'unavailable', label: 'Non disponible', icon: '✕' }
  ];

  const specialtyOptions = [
    { name: 'React', icon: '⚛️' },
    { name: 'Vue.js', icon: '💚' },
    { name: 'Angular', icon: '🔴' },
    { name: 'Node.js', icon: '🟢' },
    { name: 'Python', icon: '🐍' },
    { name: 'Java', icon: '☕' },
    { name: 'C#', icon: '🟪' },
    { name: 'PHP', icon: '🐘' },
    { name: 'Ruby', icon: '💎' },
    { name: 'Go', icon: '🐹' },
    { name: 'Rust', icon: '🦀' },
    { name: 'TypeScript', icon: '📘' },
    { name: 'JavaScript', icon: '⚡' },
    { name: 'SQL', icon: '🗄️' },
    { name: 'MongoDB', icon: '🍃' },
    { name: 'PostgreSQL', icon: '🐘' },
    { name: 'AWS', icon: '☁️' },
    { name: 'Docker', icon: '🐳' },
    { name: 'Kubernetes', icon: '☸️' },
    { name: 'DevOps', icon: '🔧' },
    { name: 'Machine Learning', icon: '🤖' },
    { name: 'AI', icon: '🧠' },
    { name: 'Web Design', icon: '🎨' },
    { name: 'Mobile Dev', icon: '📱' }
  ];

  // Load trainer profile data on mount
  useEffect(() => {
    loadTrainerProfile();
  }, []);

  // Load specific tab data
  useEffect(() => {
    if (activeTab === 'specialties') {
      loadSpecialties();
    } else if (activeTab === 'documents') {
      loadDocuments();
    } else if (activeTab === 'malek') {
      loadMalekData();
    } else if (activeTab === 'domains') {
      loadDomains();
    }
  }, [activeTab]);

  const loadTrainerProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get('/trainers/profile');
      const trainer = response.data.trainer;
      
      setPersonalInfo(prev => ({
        ...prev,
        firstName: trainer.first_name || user?.firstName || '',
        lastName: trainer.last_name || user?.lastName || '',
        email: user?.email || '',
        phone: trainer.phone || user?.phone || '',
        hourlyRate: trainer.hourly_rate || '',
        availability: trainer.availability_status || 'available',
        address: trainer.address || '',
        city: trainer.city || ''
      }));
      
      setProfilePhoto(trainer.photo_url);
      setCvUrl(trainer.cv_url);
      
      // Load MALEK status if available
      if (trainer.has_cv_malek) {
        setMalekStatus('pending');
        setMalekPreview({
          cvMalekUrl: trainer.cv_malek_url,
          badgeUrl: trainer.badge_malek_url
        });
      }
    } catch (error) {
      console.error('Failed to load trainer profile:', error);
      if (error.response?.status !== 404) {
        toast.show('Erreur lors du chargement du profil', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadSpecialties = async () => {
    setSpecialtiesLoading(true);
    try {
      // Get current trainer specialties from profile
      const response = await api.get('/trainers/profile');
      const trainer = response.data.trainer;
      if (trainer.specialties && Array.isArray(trainer.specialties)) {
        setSelectedSpecialties(trainer.specialties);
      }
    } catch (error) {
      console.error('Failed to load specialties:', error);
    } finally {
      setSpecialtiesLoading(false);
    }
  };

  const loadDocuments = async () => {
    setCvLoading(true);
    try {
      const response = await api.get('/trainers/profile');
      const trainer = response.data.trainer;
      setCvUrl(trainer.cv_url);
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setCvLoading(false);
    }
  };

  const loadMalekData = async () => {
    setMalekLoading(true);
    try {
      const response = await api.get('/trainers/profile');
      const trainer = response.data.trainer;
      
      if (trainer.has_cv_malek) {
        setMalekPreview({
          cvMalekUrl: trainer.cv_malek_url,
          badgeUrl: trainer.badge_malek_url
        });
        setMalekData(prev => ({
          ...prev,
          proof: trainer.malek_proof_description || ''
        }));
        setMalekStatus('pending');
      }
    } catch (error) {
      console.error('Failed to load MALEK data:', error);
    } finally {
      setMalekLoading(false);
    }
  };

  const loadDomains = async () => {
    setDomainsLoading(true);
    try {
      const response = await api.get('/trainers/domain-suggestions');
      setDomains(response.data.suggestions || []);
    } catch (error) {
      console.error('Failed to load domains:', error);
      setDomains([]);
    } finally {
      setDomainsLoading(false);
    }
  };

  // Photo Upload Handler
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1000000) {
      toast.show('La photo doit faire moins de 1MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewPhoto(event.target.result);
      setProfilePhoto(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Save Personal Info
  const handleSavePersonalInfo = async () => {
    if (!personalInfo.firstName || !personalInfo.lastName) {
      toast.show('Le prénom et le nom sont obligatoires', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        firstName: personalInfo.firstName,
        lastName: personalInfo.lastName,
        phone: personalInfo.phone,
        hourlyRate: personalInfo.hourlyRate,
        availability: personalInfo.availability,
        address: personalInfo.address,
        city: personalInfo.city
      };

      await api.put('/trainers/profile', payload);

      // Save photo if changed
      if (previewPhoto && previewPhoto !== profilePhoto) {
        await api.put('/trainers/profile/photo', { photo: previewPhoto });
      }

      toast.show('Profil mis à jour avec succès', 'success');
      setEditMode(false);
      setPreviewPhoto(null);
      loadTrainerProfile();
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.show('Erreur lors de la sauvegarde du profil', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Save Specialties
  const handleSaveSpecialties = async () => {
    setSpecialtiesLoading(true);
    try {
      await api.put('/trainers/profile', { specialties: selectedSpecialties });
      toast.show('Spécialités mises à jour', 'success');
    } catch (error) {
      console.error('Failed to save specialties:', error);
      toast.show('Erreur lors de la sauvegarde des spécialités', 'error');
    } finally {
      setSpecialtiesLoading(false);
    }
  };

  // Toggle Specialty Selection
  const toggleSpecialty = (specialty) => {
    setSelectedSpecialties(prev =>
      prev.includes(specialty)
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  // CV Upload Handler
  const handleCVChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5000000) {
      toast.show('Le fichier doit faire moins de 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setCvFile(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Save CV
  const handleSaveCV = async () => {
    if (!cvFile) {
      toast.show('Veuillez sélectionner un fichier', 'error');
      return;
    }

    setCvLoading(true);
    try {
      await api.put('/trainers/profile', { cv_url: cvFile });
      setCvUrl(cvFile);
      setCvFile(null);
      toast.show('CV mis à jour avec succès', 'success');
    } catch (error) {
      console.error('Failed to upload CV:', error);
      toast.show('Erreur lors du téléchargement du CV', 'error');
    } finally {
      setCvLoading(false);
    }
  };

  // MALEK File Handlers
  const handleMalekCVChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setMalekData(prev => ({ ...prev, cvMalek: event.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleMalekBadgeChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setMalekData(prev => ({ ...prev, badge: event.target.result }));
    };
    reader.readAsDataURL(file);
  };

  // Save MALEK Certification
  const handleSaveMalek = async () => {
    if (!malekData.cvMalek || !malekData.badge || !malekData.proof) {
      toast.show('Tous les champs MALEK sont obligatoires', 'error');
      return;
    }

    setMalekLoading(true);
    try {
      const payload = {
        cv_malek_url: malekData.cvMalek,
        badge_malek_url: malekData.badge,
        malek_proof_description: malekData.proof,
        has_cv_malek: true
      };

      await api.put('/trainers/profile', payload);
      setMalekPreview({
        cvMalekUrl: malekData.cvMalek,
        badgeUrl: malekData.badge
      });
      setMalekData({ cvMalek: null, badge: null, proof: '' });
      setMalekStatus('pending');
      toast.show('Certification MALEK soumise avec succès', 'success');
    } catch (error) {
      console.error('Failed to save MALEK:', error);
      toast.show('Erreur lors de la soumission MALEK', 'error');
    } finally {
      setMalekLoading(false);
    }
  };

  // Save Domain Suggestions
  const handleSaveDomains = async () => {
    if (!domainInput.trim()) {
      toast.show('Veuillez entrer au moins un domaine', 'error');
      return;
    }

    setDomainsLoading(true);
    try {
      const response = await api.post('/trainers/domain-suggestions', {
        domains: domainInput
      });
      setDomains(prev => [...prev, ...response.data.suggestions]);
      setDomainInput('');
      toast.show('Domaines suggérés avec succès', 'success');
    } catch (error) {
      console.error('Failed to submit domains:', error);
      toast.show('Erreur lors de la suggestion de domaines', 'error');
    } finally {
      setDomainsLoading(false);
    }
  };

  if (loading && !personalInfo.firstName) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 text-white pt-12 pb-20">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-6">
            {/* Profile Photo */}
            <div className="relative">
              <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white flex items-center justify-center">
                {profilePhoto ? (
                  <img src={profilePhoto} alt={`${personalInfo.firstName} ${personalInfo.lastName}`} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full bg-gradient-to-br from-purple-200 to-indigo-200">
                    <span className="text-4xl font-bold text-purple-600">
                      {personalInfo.firstName?.[0]}{personalInfo.lastName?.[0]}
                    </span>
                  </div>
                )}
              </div>
              {editMode && (
                <label className="absolute bottom-0 right-0 bg-white text-purple-600 p-2 rounded-full cursor-pointer hover:bg-purple-50 shadow-lg">
                  <Upload size={18} />
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-3">
                <h1 className="text-3xl md:text-4xl font-bold">
                  {personalInfo.firstName} {personalInfo.lastName}
                </h1>
                <div className="flex gap-2">
                  {editMode ? (
                    <>
                      <button
                        onClick={handleSavePersonalInfo}
                        disabled={loading}
                        className="flex items-center gap-2 bg-white text-purple-600 px-4 py-2 rounded-lg font-medium hover:bg-opacity-90 transition disabled:opacity-50"
                      >
                        <Save size={18} />
                        Enregistrer
                      </button>
                      <button
                        onClick={() => {
                          setEditMode(false);
                          setPreviewPhoto(null);
                          loadTrainerProfile();
                        }}
                        className="flex items-center gap-2 bg-purple-400 text-white px-4 py-2 rounded-lg font-medium hover:bg-purple-500 transition"
                      >
                        <X size={18} />
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setEditMode(true)}
                      className="flex items-center gap-2 bg-white text-purple-600 px-4 py-2 rounded-lg font-medium hover:bg-opacity-90 transition"
                    >
                      <Edit size={18} />
                      Modifier
                    </button>
                  )}
                </div>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={18} className="fill-yellow-300 text-yellow-300" />
                  ))}
                  <span className="ml-2 font-semibold">4.8 (125 avis)</span>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Mail size={18} />
                  <span>{personalInfo.email}</span>
                </div>
                {personalInfo.phone && (
                  <div className="flex items-center gap-3">
                    <Phone size={18} />
                    <span>{personalInfo.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex gap-6 overflow-x-auto">
            {[
              { id: 'personal', label: 'Informations', icon: User },
              { id: 'specialties', label: 'Spécialités', icon: Briefcase },
              { id: 'documents', label: 'Documents', icon: FileText },
              { id: 'malek', label: 'Certification MALEK', icon: Award },
              { id: 'domains', label: 'Domaines', icon: CheckCircle }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-4 font-medium transition-colors border-b-2 whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'text-purple-600 border-purple-600'
                      : 'text-gray-600 border-transparent hover:text-gray-900'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl">
          {/* Personal Info Tab */}
          {activeTab === 'personal' && (
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold mb-6">Informations Personnelles</h2>
              
              <div className="space-y-6">
                {/* First Name & Last Name */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                    <input
                      type="text"
                      value={personalInfo.firstName}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, firstName: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                    <input
                      type="text"
                      value={personalInfo.lastName}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, lastName: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                </div>

                {/* Email (Disabled) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={personalInfo.email}
                      disabled
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                    <span className="text-xs text-gray-500">(Ne peut pas être modifié)</span>
                  </div>
                </div>

                {/* Phone & Hourly Rate */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                    <input
                      type="tel"
                      value={personalInfo.phone}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, phone: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tarif horaire (DZD)</label>
                    <input
                      type="number"
                      value={personalInfo.hourlyRate}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, hourlyRate: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                </div>

                {/* Availability & City */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Disponibilité</label>
                    <select
                      value={personalInfo.availability}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, availability: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    >
                      {availabilityOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ville</label>
                    <input
                      type="text"
                      value={personalInfo.city}
                      onChange={(e) => setPersonalInfo(prev => ({ ...prev, city: e.target.value }))}
                      disabled={!editMode}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Adresse</label>
                  <textarea
                    value={personalInfo.address}
                    onChange={(e) => setPersonalInfo(prev => ({ ...prev, address: e.target.value }))}
                    disabled={!editMode}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Specialties Tab */}
          {activeTab === 'specialties' && (
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold mb-6">Spécialités</h2>
              
              {specialtiesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                    {specialtyOptions.map(specialty => (
                      <label key={specialty} className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={selectedSpecialties.includes(specialty)}
                          onChange={() => toggleSpecialty(specialty)}
                          className="w-4 h-4 text-purple-600 rounded"
                        />
                        <span className="text-sm font-medium text-gray-700">{specialty}</span>
                      </label>
                    ))}
                  </div>

                  <button
                    onClick={handleSaveSpecialties}
                    disabled={specialtiesLoading}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50"
                  >
                    Enregistrer les spécialités
                  </button>
                </>
              )}
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold mb-6">Gestion des Documents</h2>

              {cvLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* CV Upload */}
                  <div className="border-2 border-dashed border-purple-300 rounded-lg p-6">
                    <div className="flex items-center gap-4">
                      <FileText size={32} className="text-purple-600" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">Curriculum Vitae</h3>
                        <p className="text-sm text-gray-600">Partagez votre CV avec les entreprises</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      {cvFile ? (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                          <p className="text-sm text-green-700">Fichier prêt à être envoyé</p>
                        </div>
                      ) : null}

                      <label className="block">
                        <span className="relative cursor-pointer inline-block">
                          <span className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition">
                            <Upload size={18} />
                            Choisir un fichier
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx"
                            onChange={handleCVChange}
                            className="hidden"
                          />
                        </span>
                      </label>

                      {cvFile && (
                        <button
                          onClick={handleSaveCV}
                          disabled={cvLoading}
                          className="ml-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                        >
                          Enregistrer le CV
                        </button>
                      )}
                    </div>

                    {cvUrl && !cvFile && (
                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3">
                        <CheckCircle size={20} className="text-blue-600" />
                        <div>
                          <p className="font-medium text-blue-900">CV actualisé</p>
                          <p className="text-sm text-blue-700">Votre CV est accessible aux entreprises</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MALEK Certification Tab */}
          {activeTab === 'malek' && (
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold mb-2">Certification MALEK</h2>
              <p className="text-gray-600 mb-6">Soumettez votre certificat de qualification professionnelle MALEK</p>

              {malekLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Status Badge */}
                  {malekStatus && (
                    <div className={`p-4 rounded-lg flex items-center gap-3 ${
                      malekStatus === 'approved' ? 'bg-green-50 border border-green-200' :
                      malekStatus === 'rejected' ? 'bg-red-50 border border-red-200' :
                      'bg-yellow-50 border border-yellow-200'
                    }`}>
                      {malekStatus === 'approved' && <CheckCircle className="text-green-600" />}
                      {malekStatus === 'rejected' && <AlertCircle className="text-red-600" />}
                      {malekStatus === 'pending' && <Clock className="text-yellow-600" />}
                      <div>
                        <p className="font-medium text-gray-900">
                          {malekStatus === 'approved' ? 'Certification approuvée' :
                           malekStatus === 'rejected' ? 'Certification rejetée' :
                           'En attente de vérification'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {malekStatus === 'pending' && 'Votre demande est en cours de vérification par notre équipe'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Only show form if not approved */}
                  {malekStatus !== 'approved' && (
                    <>
                      {/* CV MALEK Upload */}
                      <div className="border-2 border-dashed border-purple-300 rounded-lg p-6">
                        <label className="block">
                          <div className="text-center">
                            <Upload size={32} className="mx-auto text-purple-600 mb-2" />
                            <p className="font-medium text-gray-900 mb-1">CV MALEK</p>
                            <p className="text-sm text-gray-600 mb-4">Téléchargez votre CV au format MALEK</p>
                            <span className="inline-block bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 cursor-pointer transition">
                              Choisir un fichier
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx"
                              onChange={handleMalekCVChange}
                              className="hidden"
                            />
                          </div>
                          {malekData.cvMalek && (
                            <p className="text-center text-green-600 text-sm mt-2">✓ Fichier sélectionné</p>
                          )}
                        </label>
                      </div>

                      {/* Badge/Certificate Upload */}
                      <div className="border-2 border-dashed border-purple-300 rounded-lg p-6">
                        <label className="block">
                          <div className="text-center">
                            <Award size={32} className="mx-auto text-purple-600 mb-2" />
                            <p className="font-medium text-gray-900 mb-1">Insigne/Certificat MALEK</p>
                            <p className="text-sm text-gray-600 mb-4">Téléchargez une image de votre insigne ou certificat</p>
                            <span className="inline-block bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 cursor-pointer transition">
                              Choisir une image
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleMalekBadgeChange}
                              className="hidden"
                            />
                          </div>
                          {malekData.badge && (
                            <p className="text-center text-green-600 text-sm mt-2">✓ Image sélectionnée</p>
                          )}
                        </label>
                      </div>

                      {/* Proof Description */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description/Preuve</label>
                        <textarea
                          value={malekData.proof}
                          onChange={(e) => setMalekData(prev => ({ ...prev, proof: e.target.value }))}
                          rows="4"
                          placeholder="Décrivez votre parcours MALEK, dates d'obtention, domaines certifiés..."
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      <button
                        onClick={handleSaveMalek}
                        disabled={malekLoading || !malekData.cvMalek || !malekData.badge || !malekData.proof}
                        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50"
                      >
                        Soumettre la certification MALEK
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Domains Tab */}
          {activeTab === 'domains' && (
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold mb-6">Suggérer des Domaines d'Expertise</h2>

              {domainsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Input Section */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nouveaux domaines</label>
                    <p className="text-sm text-gray-600 mb-3">Entrez les domaines séparés par des virgules ou des sauts de ligne</p>
                    <textarea
                      value={domainInput}
                      onChange={(e) => setDomainInput(e.target.value)}
                      rows="4"
                      placeholder="Ex: Machine Learning, Data Analysis, Cloud Computing..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      onClick={handleSaveDomains}
                      disabled={domainsLoading || !domainInput.trim()}
                      className="mt-4 w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-medium hover:shadow-lg transition disabled:opacity-50"
                    >
                      Soumettre les domaines
                    </button>
                  </div>

                  {/* Submitted Domains */}
                  {domains.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">Domaines soumis</h3>
                      <div className="space-y-3">
                        {domains.map(domain => (
                          <div key={domain.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{domain.domain}</p>
                              <p className="text-sm text-gray-600">Soumis le {new Date(domain.created_at).toLocaleDateString('fr-FR')}</p>
                              {domain.admin_feedback && (
                                <p className="text-sm text-purple-600 mt-1">Retour: {domain.admin_feedback}</p>
                              )}
                            </div>
                            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                              domain.status === 'approved' ? 'bg-green-100 text-green-700' :
                              domain.status === 'rejected' ? 'bg-red-100 text-red-700' :
                              'bg-yellow-100 text-yellow-700'
                            }`}>
                              {domain.status === 'approved' ? 'Approuvé' :
                               domain.status === 'rejected' ? 'Rejeté' :
                               'En attente'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrainerProfile;
