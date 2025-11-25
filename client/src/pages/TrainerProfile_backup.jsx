import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';

const TrainerProfile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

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

  useEffect(() => {
    loadTrainerData();
  }, []);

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
      }
    } catch (error) {
      console.error('Failed to load trainer data:', error);
    }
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

  const handleSavePersonalInfo = async () => {
    setLoading(true);
    try {
      await api.put('/trainers/profile', {
        phone: personalInfo.phone,
        hourlyRate: personalInfo.hourlyRate ? parseInt(personalInfo.hourlyRate) : null,
        availability: personalInfo.availability,
        specialties: specialties
      });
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

  const getInitials = () => {
    return `${personalInfo.firstName?.charAt(0) || 'F'}${personalInfo.lastName?.charAt(0) || 'T'}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-400 text-white overflow-hidden">
        <div className=\"absolute inset-0 opacity-20\">
          <div className=\"absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-40 -mt-40\"></div>
          <div className=\"absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full -ml-32 -mb-32\"></div>
        </div>

        <div className=\"relative container mx-auto px-4 py-16\">
          <div className=\"flex flex-col md:flex-row items-center gap-8 md:gap-12\">
            {/* Profile Image */}
            <div className=\"flex flex-col items-center gap-4\">
              <div className=\"relative\">
                <div className=\"w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/20 backdrop-blur-sm border-4 border-white shadow-2xl flex items-center justify-center overflow-hidden\">
                  {profileImagePreview ? (
                    <img src={profileImagePreview} alt=\"Profile\" className=\"w-full h-full object-cover\" />
                  ) : (
                    <span className=\"text-5xl md:text-6xl font-bold text-white/80\">{getInitials()}</span>
                  )}
                </div>
                {editMode && (
                  <label className=\"absolute bottom-0 right-0 bg-purple-400 hover:bg-purple-500 rounded-full p-3 cursor-pointer shadow-lg transition-all\">
                    <input
                      type=\"file\"
                      accept=\"image/*\"
                      onChange={handleProfileImageUpload}
                      className=\"hidden\"
                    />
                    <svg className=\"w-5 h-5 text-white\" fill=\"currentColor\" viewBox=\"0 0 20 20\">
                      <path d=\"M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z\" />
                    </svg>
                  </label>
                )}
              </div>
              <div className=\"text-center\">
                <div className=\"flex justify-center gap-1 mb-1\">
                  {[1, 2, 3, 4, 5].map(i => (
                    <svg key={i} className=\"w-4 h-4 text-yellow-300\" fill=\"currentColor\" viewBox=\"0 0 20 20\">
                      <path d=\"M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z\" />
                    </svg>
                  ))}
                </div>
                <p className=\"text-sm text-purple-100\">Formateur</p>\n              </div>\n            </div>\n\n            {/* Profile Info */}\n            <div className=\"flex-1 text-center md:text-left\">\n              <h1 className=\"text-4xl md:text-5xl font-bold mb-2\">\n                {personalInfo.firstName} {personalInfo.lastName}\n              </h1>\n              <p className=\"text-purple-100 text-lg mb-6\">Expert en Développement & Formation</p>\n              <div className=\"flex flex-wrap gap-6 justify-center md:justify-start\">\n                <div className=\"flex items-center gap-2\">\n                  <svg className=\"w-5 h-5\" fill=\"currentColor\" viewBox=\"0 0 20 20\">\n                    <path d=\"M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z\"></path>\n                    <path d=\"M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z\"></path>\n                  </svg>\n                  <span className=\"text-purple-100\">{personalInfo.email}</span>\n                </div>\n                {personalInfo.phone && (\n                  <div className=\"flex items-center gap-2\">\n                    <svg className=\"w-5 h-5\" fill=\"currentColor\" viewBox=\"0 0 20 20\">\n                      <path d=\"M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773c.423 1.157 1.03 2.268 1.82 3.278l.91-.667a1 1 0 011.222.167l3.71 3.71a1 1 0 01.167 1.222l-.667.91c1.01.79 2.12 1.397 3.278 1.82l.773-1.548a1 1 0 011.06-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2.694a13 13 0 01-13-13V3z\"></path>\n                    </svg>\n                    <span className=\"text-purple-100\">{personalInfo.phone}</span>\n                  </div>\n                )}\n              </div>\n            </div>\n\n            {/* Edit Button */}\n            <div className=\"mt-6 md:mt-0\">\n              {!editMode ? (\n                <button\n                  onClick={() => setEditMode(true)}\n                  className=\"bg-white text-purple-600 px-8 py-3 rounded-full font-semibold hover:bg-purple-50 shadow-lg transition-all flex items-center gap-2\"\n                >\n                  <svg className=\"w-5 h-5\" fill=\"currentColor\" viewBox=\"0 0 20 20\">\n                    <path d=\"M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z\"></path>\n                  </svg>\n                  Modifier\n                </button>\n              ) : (\n                <div className=\"flex gap-3\">\n                  <button\n                    onClick={handleSavePersonalInfo}\n                    disabled={loading}\n                    className=\"bg-white text-purple-600 px-6 py-3 rounded-full font-semibold hover:bg-purple-50 shadow-lg transition-all disabled:opacity-50\"\n                  >\n                    {loading ? 'Enregistrement...' : 'Enregistrer'}\n                  </button>\n                  <button\n                    onClick={() => setEditMode(false)}\n                    className=\"bg-white/20 text-white px-6 py-3 rounded-full font-semibold hover:bg-white/30 border border-white transition-all\"\n                  >\n                    Annuler\n                  </button>\n                </div>\n              )}\n            </div>\n          </div>\n        </div>\n      </div>\n\n      {/* Main Content */}\n      <div className=\"container mx-auto px-4 py-12\">\n        <div className=\"max-w-5xl mx-auto\">\n          {/* Tabs */}\n          <div className=\"flex gap-2 mb-8 flex-wrap border-b border-gray-200\">\n            {[\n              { id: 'personal', label: 'Informations', icon: '👤' },\n              { id: 'specialties', label: 'Spécialités', icon: '⭐' },\n              { id: 'documents', label: 'Documents', icon: '📄' },\n              { id: 'malek', label: 'MALEK', icon: '🏆' },\n              { id: 'domains', label: 'Domaines', icon: '🎯' }\n            ].map(tab => (\n              <button\n                key={tab.id}\n                onClick={() => setActiveTab(tab.id)}\n                className={`px-6 py-3 font-medium transition-all rounded-t-lg ${\n                  activeTab === tab.id\n                    ? 'text-purple-600 border-b-2 border-purple-600 bg-white'\n                    : 'text-gray-600 hover:text-gray-900'\n                }`}\n              >\n                <span className=\"mr-2\">{tab.icon}</span>{tab.label}\n              </button>\n            ))}\n          </div>\n\n          {/* Tab Contents */}\n          <div className=\"bg-white rounded-lg shadow-md p-8\">\n            {/* Personal Info Tab */}\n            {activeTab === 'personal' && (\n              <div className=\"space-y-6\">\n                <h2 className=\"text-2xl font-bold text-gray-900 mb-6\">Informations Personnelles</h2>\n                {editMode ? (\n                  <div className=\"space-y-4\">\n                    <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n                      <div>\n                        <label className=\"block text-sm font-medium text-gray-700 mb-2\">Prénom</label>\n                        <input\n                          type=\"text\"\n                          value={personalInfo.firstName}\n                          disabled\n                          className=\"w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed\"\n                        />\n                      </div>\n                      <div>\n                        <label className=\"block text-sm font-medium text-gray-700 mb-2\">Nom</label>\n                        <input\n                          type=\"text\"\n                          value={personalInfo.lastName}\n                          disabled\n                          className=\"w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed\"\n                        />\n                      </div>\n                    </div>\n                    <div>\n                      <label className=\"block text-sm font-medium text-gray-700 mb-2\">Email</label>\n                      <input\n                        type=\"email\"\n                        value={personalInfo.email}\n                        disabled\n                        className=\"w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"block text-sm font-medium text-gray-700 mb-2\">Téléphone</label>\n                      <input\n                        type=\"tel\"\n                        value={personalInfo.phone}\n                        onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}\n                        className=\"w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"block text-sm font-medium text-gray-700 mb-2\">Tarif horaire (DT)</label>\n                      <input\n                        type=\"number\"\n                        value={personalInfo.hourlyRate}\n                        onChange={(e) => handlePersonalInfoChange('hourlyRate', e.target.value)}\n                        className=\"w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"block text-sm font-medium text-gray-700 mb-2\">Disponibilité</label>\n                      <select\n                        value={personalInfo.availability}\n                        onChange={(e) => handlePersonalInfoChange('availability', e.target.value)}\n                        className=\"w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent\"\n                      >\n                        <option value=\"available\">Disponible</option>\n                        <option value=\"limited\">Disponibilité limitée</option>\n                        <option value=\"unavailable\">Non disponible</option>\n                      </select>\n                    </div>\n                  </div>\n                ) : (\n                  <div className=\"grid grid-cols-1 md:grid-cols-2 gap-6\">\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Prénom</p>\n                      <p className=\"text-lg font-semibold text-gray-900\">{personalInfo.firstName}</p>\n                    </div>\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Nom</p>\n                      <p className=\"text-lg font-semibold text-gray-900\">{personalInfo.lastName}</p>\n                    </div>\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Email</p>\n                      <p className=\"text-lg font-semibold text-gray-900\">{personalInfo.email}</p>\n                    </div>\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Téléphone</p>\n                      <p className=\"text-lg font-semibold text-gray-900\">{personalInfo.phone || 'Non fourni'}</p>\n                    </div>\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Tarif horaire</p>\n                      <p className=\"text-lg font-semibold text-gray-900\">{personalInfo.hourlyRate || '—'} DT</p>\n                    </div>\n                    <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg\">\n                      <p className=\"text-sm text-gray-600 mb-1\">Disponibilité</p>\n                      <p className=\"text-lg font-semibold text-gray-900 capitalize\">{personalInfo.availability === 'available' ? 'Disponible' : 'Limité'}</p>\n                    </div>\n                  </div>\n                )}\n              </div>\n            )}\n\n            {/* Specialties Tab */}\n            {activeTab === 'specialties' && (\n              <div className=\"space-y-6\">\n                <h2 className=\"text-2xl font-bold text-gray-900 mb-6\">Mes Spécialités</h2>\n                <div className=\"grid grid-cols-2 md:grid-cols-4 gap-3\">\n                  {specialtyOptions.map(specialty => (\n                    <label key={specialty} className=\"flex items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-purple-50 cursor-pointer transition-all\">\n                      <input\n                        type=\"checkbox\"\n                        checked={specialties.includes(specialty)}\n                        onChange={() => handleSpecialtyToggle(specialty)}\n                        disabled={!editMode}\n                        className=\"w-4 h-4 text-purple-600 rounded\"\n                      />\n                      <span className=\"text-sm font-medium text-gray-700\">{specialty}</span>\n                    </label>\n                  ))}\n                </div>\n                {editMode && (\n                  <button\n                    onClick={handleSavePersonalInfo}\n                    disabled={loading}\n                    className=\"mt-6 bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-semibold transition-all disabled:opacity-50\"\n                  >\n                    {loading ? 'Enregistrement...' : 'Enregistrer les spécialités'}\n                  </button>\n                )}\n              </div>\n            )}\n\n            {/* Documents Tab */}\n            {activeTab === 'documents' && (\n              <div className=\"space-y-6\">\n                <h2 className=\"text-2xl font-bold text-gray-900 mb-6\">Mes Documents</h2>\n                <div className=\"bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg\">\n                  <label className=\"block\">\n                    <span className=\"text-sm font-medium text-gray-700 mb-2 block\">Télécharger mon CV</span>\n                    <input\n                      type=\"file\"\n                      accept=\".pdf,.doc,.docx\"\n                      onChange={handleCVUpload}\n                      disabled={!editMode}\n                      className=\"block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 disabled:opacity-50\"\n                    />\n                    <p className=\"text-xs text-gray-600 mt-2\">Formats acceptés: PDF, DOC, DOCX (Max 5MB)</p>\n                  </label>\n                  {cvPreview && (\n                    <div className=\"mt-4 p-3 bg-white rounded-lg border border-purple-200\">\n                      <p className=\"text-sm font-medium text-gray-900\">{cvPreview}</p>\n                    </div>\n                  )}\n                </div>\n              </div>\n            )}\n\n            {/* MALEK Tab */}\n            {activeTab === 'malek' && (\n              <div className=\"space-y-6\">\n                <h2 className=\"text-2xl font-bold text-gray-900 mb-6\">Certification MALEK</h2>\n                <div className=\"grid grid-cols-1 md:grid-cols-2 gap-6\">\n                  <div className=\"bg-gradient-to-br from-indigo-50 to-indigo-100 p-6 rounded-lg\">\n                    <label className=\"block\">\n                      <span className=\"text-sm font-medium text-gray-700 mb-2 block\">📄 CV MALEK</span>\n                      <input\n                        type=\"file\"\n                        accept=\".pdf,.doc,.docx\"\n                        onChange={(e) => handleMalekUpload('cv', e)}\n                        disabled={!editMode}\n                        className=\"block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 disabled:opacity-50\"\n                      />\n                    </label>\n                  </div>\n                  <div className=\"bg-gradient-to-br from-indigo-50 to-indigo-100 p-6 rounded-lg\">\n                    <label className=\"block\">\n                      <span className=\"text-sm font-medium text-gray-700 mb-2 block\">🏅 Badge/Certificat</span>\n                      <input\n                        type=\"file\"\n                        accept=\"image/*\"\n                        onChange={(e) => handleMalekUpload('badge', e)}\n                        disabled={!editMode}\n                        className=\"block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 disabled:opacity-50\"\n                      />\n                    </label>\n                  </div>\n                </div>\n                <div>\n                  <label className=\"block\">\n                    <span className=\"text-sm font-medium text-gray-700 mb-2 block\">Preuve / Description</span>\n                    <textarea\n                      value={malekData.proof}\n                      onChange={(e) => setMalekData(prev => ({ ...prev, proof: e.target.value }))}\n                      disabled={!editMode}\n                      rows={4}\n                      className=\"w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50\"\n                      placeholder=\"Décrivez votre certification MALEK...\"\n                    />\n                  </label>\n                </div>\n                <div className=\"flex items-center gap-2 p-4 bg-blue-50 rounded-lg border border-blue-200\">\n                  <span className=\"text-sm text-gray-600\">Statut: <span className=\"font-semibold text-blue-600 capitalize\">{malekStatus}</span></span>\n                </div>\n              </div>\n            )}\n\n            {/* Domains Tab */}\n            {activeTab === 'domains' && (\n              <div className=\"space-y-6\">\n                <h2 className=\"text-2xl font-bold text-gray-900 mb-6\">Suggérer des Domaines</h2>\n                <div>\n                  <label className=\"block\">\n                    <span className=\"text-sm font-medium text-gray-700 mb-2 block\">Nouveau domaine ou spécialité</span>\n                    <textarea\n                      value={domainSuggestion}\n                      onChange={(e) => setDomainSuggestion(e.target.value)}\n                      rows={3}\n                      className=\"w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent\"\n                      placeholder=\"Décrivez le domaine que vous souhaitez ajouter...\"\n                    />\n                  </label>\n                  <button\n                    onClick={handleSubmitDomain}\n                    disabled={loading || !domainSuggestion.trim()}\n                    className=\"mt-4 bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-semibold transition-all disabled:opacity-50\"\n                  >\n                    {loading ? 'Envoi...' : 'Suggérer'}\n                  </button>\n                </div>\n                {submittedDomains.length > 0 && (\n                  <div className=\"mt-8\">\n                    <h3 className=\"text-lg font-semibold text-gray-900 mb-4\">Domaines suggérés</h3>\n                    <div className=\"space-y-3\">\n                      {submittedDomains.map((domain, idx) => (\n                        <div key={idx} className=\"flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200\">\n                          <div>\n                            <p className=\"font-medium text-gray-900\">{domain.suggestion}</p>\n                            <p className=\"text-xs text-gray-500 mt-1\">{domain.date}</p>\n                          </div>\n                          <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${\n                            domain.status === 'approved' ? 'bg-green-100 text-green-800' :\n                            domain.status === 'rejected' ? 'bg-red-100 text-red-800' :\n                            'bg-yellow-100 text-yellow-800'\n                          }`}>\n                            {domain.status === 'pending' ? 'En attente' : domain.status === 'approved' ? 'Approuvé' : 'Rejeté'}\n                          </span>\n                        </div>\n                      ))}\n                    </div>\n                  </div>\n                )}\n              </div>\n            )}\n          </div>\n        </div>\n      </div>\n    </div>\n  );\n};\n\nexport default TrainerProfile;
