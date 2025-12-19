import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import api from '../services/api';

const TrainerProfileInfo = ({ user, trainerData, editMode, toggleEditMode, onSave, loading: parentLoading, privacySettings, onPrivacyToggle }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    phone1: user?.phone || trainerData?.phone || '',
    phone2: user?.phone2 || trainerData?.phone2 || '',
    email: user?.email || trainerData?.email || '',
    address: user?.address || trainerData?.address || '',
    cin: user?.cin || trainerData?.cin || '',
    username: user?.username || trainerData?.username || '',
    hourlyRate: user?.hourlyRate || trainerData?.hourly_rate || '',
    availability: user?.availability || trainerData?.availability || 'available',
    availabilityDate: (user?.availability_date || trainerData?.availability_date)
      ? new Date(user?.availability_date || trainerData?.availability_date).toISOString().split('T')[0]
      : '',
    bio: user?.bio || trainerData?.bio || '',
    yearsExperience: user?.yearsExperience || trainerData?.years_experience || '',
    domainFocus: user?.domainFocus || trainerData?.domain_focus || '',
    certifications: user?.certifications || trainerData?.certifications || '',
    instagram: user?.instagram || trainerData?.instagram || '',
    facebook: user?.facebook || trainerData?.facebook || '',
    linkedin: user?.linkedin || trainerData?.linkedin || '',
    whatsapp: user?.whatsapp || trainerData?.whatsapp || '',
    professionalStatus: trainerData?.professional_status || '',
    city: trainerData?.city || ''
  });

  // CIN validation state
  const [cinError, setCinError] = useState('');
  const [modalCinError, setModalCinError] = useState('');

  // CIN validation helper
  const validateCIN = (value) => {
    if (!value) return '';
    // Only validate if user is actively editing (i.e., if we're checking during onChange)
    // Don't show error for incomplete CINs when just loading data
    if (value.length > 0 && value.length < 8) return 'Le CIN doit contenir exactement 8 chiffres';
    if (value.length > 8) return 'Le CIN doit contenir exactement 8 chiffres';
    if (!/^\d{1,8}$/.test(value)) return 'Le CIN doit contenir uniquement des chiffres';
    return '';
  };

  // CIN input handler (numbers only, max 8 digits)
  const handleCINChange = (value) => {
    const numericOnly = value.replace(/[^0-9]/g, '').slice(0, 8);
    setFormData(prev => ({ ...prev, cin: numericOnly }));
    setCinError(validateCIN(numericOnly));
  };

  // Modal CIN input handler
  const handleModalCINChange = (value) => {
    const numericOnly = value.replace(/[^0-9]/g, '').slice(0, 8);
    setModalForm(prev => ({ ...prev, cin: numericOnly }));
    setModalCinError(validateCIN(numericOnly));
  };

  // Categories and Status State
  const [categories, setCategories] = useState([]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Professional Status Options
  const professionalStatusOptions = [
    'En poste',
    'En recherche active',
    'Freelance',
    'Consultant',
    'Étudiant',
    'Retraité',
    'Autre'
  ];

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/trainings/categories/all');
      if (response.data.categories) {
        // Deduplicate categories by name
        const uniqueCategories = Array.from(
          new Map(response.data.categories.map(item => [item.name, item])).values()
        );
        setCategories(uniqueCategories);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.show('Veuillez entrer un nom de catégorie', 'error');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/trainings/categories', { name: newCategoryName });
      const newCategory = response.data.category;
      
      setCategories(prev => [...prev, newCategory]);
      setFormData(prev => ({ ...prev, domainFocus: newCategory.name }));
      setNewCategoryName('');
      setIsAddingCategory(false);
      toast.show('Catégorie ajoutée avec succès', 'success');
    } catch (error) {
      console.error('Failed to add category:', error);
      toast.show('Erreur lors de l\'ajout de la catégorie', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Modal form (for "Editer mes informations")
  const [modalForm, setModalForm] = useState(formData);

  useEffect(() => {
    if (showEditModal) {
      setModalForm(formData);
    }
  }, [showEditModal]);

  // Re-initialize form when trainerData changes (after save)
  useEffect(() => {
    if (trainerData) {
      const newFormData = {
        phone1: trainerData.phone || formData.phone1,
        phone2: trainerData.phone2 || formData.phone2,
        address: trainerData.address || formData.address,
        cin: trainerData.cin || formData.cin,
        username: trainerData.username || formData.username,
        email: formData.email,
        hourlyRate: trainerData.hourly_rate || formData.hourlyRate,
        availability: trainerData.availability || formData.availability,
        availabilityDate: trainerData.availability_date
          ? new Date(trainerData.availability_date).toISOString().split('T')[0]
          : formData.availabilityDate,
        bio: trainerData.bio || formData.bio,
        yearsExperience: trainerData.years_experience || formData.yearsExperience,
        domainFocus: trainerData.domain_focus || formData.domainFocus,
        certifications: trainerData.certifications || formData.certifications,
        instagram: trainerData.instagram || formData.instagram,
        facebook: trainerData.facebook || formData.facebook,
        linkedin: trainerData.linkedin || formData.linkedin,
        whatsapp: trainerData.whatsapp || formData.whatsapp,
        professionalStatus: trainerData.professional_status || formData.professionalStatus,
        city: trainerData.city || formData.city
      };
      setFormData(newFormData);
      // Clear CIN error when loading fresh data (not in edit mode)
      setCinError('');
    }
  }, [trainerData]);

  // Listen for header save trigger (dispatch by parent)
  useEffect(() => {
    const handler = async () => {
      await handleSave();
    };
    window.addEventListener('trainer:save', handler);
    return () => window.removeEventListener('trainer:save', handler);
  }, [formData]);

  // Clear validation errors when exiting edit mode
  useEffect(() => {
    if (!editMode) {
      setCinError('');
      setModalCinError('');
    }
  }, [editMode]);

  const handleModalChange = (field, value) => {
    setModalForm(prev => ({ ...prev, [field]: value }));
  };

  const handleModalSave = async () => {
    setLoading(true);
    try {
      // Update profile (reuse existing endpoint used elsewhere)
      await api.put('/trainers-profile/profile', {
        phone: modalForm.phone1,
        phone2: modalForm.phone2,
        email: modalForm.email,
        address: modalForm.address,
        cin: modalForm.cin,
        username: modalForm.username,
        hourlyRate: modalForm.hourlyRate || null,
        availability: modalForm.availability,
        availability_date: modalForm.availabilityDate || null,
        bio: modalForm.bio || null,
        yearsExperience: modalForm.yearsExperience || null,
        domainFocus: modalForm.domainFocus || null,
        certifications: modalForm.certifications || null,
        instagram: modalForm.instagram || null,
        facebook: modalForm.facebook || null,
        linkedin: modalForm.linkedin || null,
        whatsapp: modalForm.whatsapp || null
      });

      // Optionally save privacy toggles if changed in modal
      if (modalForm.showPhone !== undefined || modalForm.showEmail !== undefined || modalForm.showPhoto !== undefined) {
        // Note: This part might need adjustment if we want modal to use the parent's toggle handler
        // For now, we'll assume the modal mainly edits profile data, and privacy is handled by the main toggle
      }

      setFormData(prev => ({ ...prev, ...modalForm }));
      toast.show('Informations mises à jour', 'success');
      setShowEditModal(false);
    } catch (error) {
      console.error('Failed to save modal info:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSavePrivacySettings = async () => {
    setLoading(true);
    try {
      await api.put('/trainers-profile/settings/privacy', privacySettings);
      toast.show('Paramètres de confidentialité sauvegardés', 'success');
      setShowPrivacySettings(false);
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      toast.show('Erreur lors de la sauvegarde des paramètres', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (onSave) {
      // Let parent handle save
      await onSave({
        phone: formData.phone1,
        phone2: formData.phone2,
        email: formData.email,
        address: formData.address,
        cin: formData.cin,
        username: formData.username,
        hourlyRate: formData.hourlyRate,
        availability: formData.availability,
        availability_date: formData.availabilityDate,
        bio: formData.bio,
        yearsExperience: formData.yearsExperience,
        domainFocus: formData.domainFocus,
        certifications: formData.certifications,
        instagram: formData.instagram,
        facebook: formData.facebook,
        linkedin: formData.linkedin,
        whatsapp: formData.whatsapp,
        professionalStatus: formData.professionalStatus,
        city: formData.city
      });
      // After parent saved and refreshed trainerData, ensure we switch to view mode
      if (typeof toggleEditMode === 'function') toggleEditMode(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header with Privacy Button */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Informations Professionnelles</h2>
          <p className="text-gray-600 mt-1">Gérez vos données publiques et paramètres de confidentialité</p>
        </div>
        <div className="flex gap-3 items-center">
          {!editMode ? (
            <button
              onClick={() => toggleEditMode(true)}
              className="bg-purple-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-md"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Modifier
            </button>
          ) : (
            <>
              <label className="flex items-center gap-2 cursor-pointer select-none text-gray-700 font-medium bg-white px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={showPrivacySettings}
                  onChange={(e) => setShowPrivacySettings(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                />
                <span>Gérer la confidentialité</span>
              </label>
              <button
                onClick={() => toggleEditMode(false)}
                className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
            </>
          )}
        </div>
      </div>

      {/* Privacy Settings Panel */}
      {showPrivacySettings && editMode && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🔒 Paramètres de Confidentialité</h3>
          <p className="text-sm text-gray-600 mb-6">Contrôlez ce que les autres utilisateurs voient sur votre profil</p>

          <div className="space-y-4">
            {[
              { key: 'showPhone', label: 'Afficher le téléphone', icon: '📱' },
              { key: 'showEmail', label: 'Afficher l\'email', icon: '📧' },
              { key: 'showPhoto', label: 'Afficher la photo', icon: '📷' },
              { key: 'showAvailability', label: 'Afficher la disponibilité', icon: '📅' },
              { key: 'showRating', label: 'Afficher la note/évaluation', icon: '⭐' },
              { key: 'showInstagram', label: 'Afficher le profil Instagram', icon: '📸' },
              { key: 'showFacebook', label: 'Afficher le profil Facebook', icon: '👥' },
              { key: 'showLinkedin', label: 'Afficher le profil LinkedIn', icon: '💼' },
              { key: 'showWhatsapp', label: 'Afficher le numéro WhatsApp', icon: '💬' },
              { key: 'showYearsExperience', label: 'Afficher les années d\'expérience', icon: '📊' },
              { key: 'showProfessionalStatus', label: 'Afficher l\'état professionnel', icon: '💼' },
              { key: 'showCity', label: 'Afficher la ville', icon: '🏙️' },
              { key: 'showDomainFocus', label: 'Afficher la spécialisation', icon: '🎯' },
              { key: 'showPortfolio', label: 'Afficher le portfolio', icon: '🎨' }
            ].map(setting => (
              <label key={setting.key} className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={privacySettings?.[setting.key]}
                  onChange={() => onPrivacyToggle(setting.key)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-lg">{setting.icon}</span>
                <span className="flex-1 text-gray-700 font-medium">{setting.label}</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${privacySettings?.[setting.key]
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700'
                  }`}>
                  {privacySettings?.[setting.key] ? 'Visible' : 'Caché'}
                </span>
              </label>
            ))}
          </div>

          <div className="flex gap-3 mt-6 pt-6 border-t border-amber-200">
            <button
              onClick={handleSavePrivacySettings}
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer les paramètres'}
            </button>
            <button
              onClick={() => setShowPrivacySettings(false)}
              className="flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {editMode ? (
        // Edit Mode (inline)
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Phone 1 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📱 Téléphone 1</label>
              <div className="relative">
                <input
                  type="tel"
                  value={formData.phone1}
                  onChange={(e) => handleInputChange('phone1', e.target.value)}
                  placeholder="+216 XX XXX XXX"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                {privacySettings?.showPhone ? (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-600 text-xs font-semibold">✓ Public</div>
                ) : (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">Caché</div>
                )}
              </div>
            </div>

            {/* Phone 2 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📱 Téléphone 2</label>
              <input
                type="tel"
                value={formData.phone2}
                onChange={(e) => handleInputChange('phone2', e.target.value)}
                placeholder="+216 XX XXX XXX"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Email (read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📧 Email (lecture seule)</label>
              <input
                type="email"
                value={formData.email}
                readOnly
                className="w-full px-4 py-2.5 border border-gray-200 bg-gray-50 rounded-lg"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">👤 Username</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Adresse */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🏠 Adresse</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="Adresse complète"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Ville */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🏙️ Ville</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  placeholder="Votre ville"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold ${privacySettings?.showCity ? 'text-green-600' : 'text-gray-400'}`}>
                  {privacySettings?.showCity ? '✓ Public' : 'Caché'}
                </div>
              </div>
            </div>

            {/* CIN */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🆔 CIN (8 chiffres)</label>
              <input
                type="text"
                value={formData.cin}
                onChange={(e) => handleCINChange(e.target.value)}
                placeholder="Entrez 8 chiffres"
                maxLength="8"
                inputMode="numeric"
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:border-transparent ${cinError ? 'border-red-300 focus:ring-red-500' : 'border-gray-300 focus:ring-purple-500'
                  }`}
              />
              {cinError && <p className="text-xs text-red-600 mt-1 font-medium">⚠️ {cinError}</p>}
              {formData.cin && !cinError && (
                <p className="text-xs text-green-600 mt-1 font-medium">✓ CIN valide</p>
              )}
            </div>

            {/* Hourly Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">💰 Tarif Horaire (DT)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.hourlyRate}
                onChange={(e) => handleInputChange('hourlyRate', e.target.value)}
                placeholder="50"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Professional Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">💼 État Professionnel</label>
              <div className="relative">
                <select
                  value={formData.professionalStatus}
                  onChange={(e) => handleInputChange('professionalStatus', e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white appearance-none"
                >
                  <option value="">Sélectionner un statut</option>
                  {professionalStatusOptions.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none">▼</div>
                <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold ${privacySettings?.showProfessionalStatus ? 'text-green-600' : 'text-gray-400'}`}>
                   {/* Indicator might overlap with dropdown arrow, placed carefully or just use color border */}
                </div>
                <div className={`absolute -top-6 right-0 text-xs font-semibold ${privacySettings?.showProfessionalStatus ? 'text-green-600' : 'text-gray-500'}`}>
                  {privacySettings?.showProfessionalStatus ? '✓ Public' : 'Caché'}
                </div>
              </div>
            </div>

            {/* Years of Experience */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📊 Années d'Expérience</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="70"
                  value={formData.yearsExperience}
                  onChange={(e) => handleInputChange('yearsExperience', e.target.value)}
                  placeholder="5"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold ${privacySettings?.showYearsExperience ? 'text-green-600' : 'text-gray-400'}`}>
                  {privacySettings?.showYearsExperience ? '✓ Public' : 'Caché'}
                </div>
              </div>
            </div>

            {/* Availability - Auto-computed */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📅 Disponibilité (calculée automatiquement)
              </label>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className={`px-4 py-2 rounded-full font-semibold ${formData.availability === 'Disponible' || formData.availability === 'available'
                      ? 'bg-green-100 text-green-700'
                      : formData.availability === 'Partiellement défini' || formData.availability === 'busy'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-gray-100 text-gray-700'
                      }`}>
                      {formData.availability === 'Disponible' || formData.availability === 'available' ? '✅ Disponible' :
                        formData.availability === 'Partiellement défini' || formData.availability === 'busy' ? '⏳ Partiellement défini' :
                          formData.availability === 'Indisponible' || formData.availability === 'unavailable' ? '❌ Indisponible' :
                            '⚪ Indéfini'}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-blue-800">
                  💡 <strong>Info:</strong> Votre statut de disponibilité est calculé automatiquement à partir de votre calendrier dans la section
                  <button
                    onClick={() => {
                      // Trigger tab change to disponibilites
                      const event = new CustomEvent('change-tab', { detail: 'disponibilites' });
                      window.dispatchEvent(event);
                    }}
                    className="mx-1 text-blue-600 hover:text-blue-800 font-semibold underline"
                  >
                    Disponibilités
                  </button>.
                  Gérez vos dates disponibles là-bas pour mettre à jour ce statut.
                </p>
              </div>
            </div>

            {/* Domain Focus (Category) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🎯 Domaine Spécialisé (Catégorie)</label>
              {!isAddingCategory ? (
                <div className="flex gap-2">
                  <select
                    value={categories.some(c => c.name === formData.domainFocus) ? formData.domainFocus : (formData.domainFocus ? 'other_existing' : '')}
                    onChange={(e) => {
                      if (e.target.value === 'new_custom_category') {
                        setIsAddingCategory(true);
                      } else if (e.target.value === 'other_existing') {
                         // Keep current value if it doesn't match list (legacy data)
                      } else {
                        handleInputChange('domainFocus', e.target.value);
                      }
                    }}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                    {/* If existing value is not in list, show it optionally or force user to change? Let's assume we want them to pick valid ones, but preserve legacy if needed */}
                    {formData.domainFocus && !categories.some(c => c.name === formData.domainFocus) && (
                      <option value="other_existing" hidden>{formData.domainFocus}</option>
                    )}
                    <option value="new_custom_category" className="font-semibold text-purple-600">+ Autre (Ajouter)</option>
                  </select>
                  <div className={`flex items-center text-xs font-semibold px-2 ${privacySettings?.showDomainFocus ? 'text-green-600' : 'text-gray-400'}`}>
                     {privacySettings?.showDomainFocus ? '✓ Public' : 'Caché'}
                  </div>
                </div>
              ) : (
                <div className="flex gap-2 animate-fade-in">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Nom de la nouvelle catégorie"
                    className="flex-1 px-4 py-2.5 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    onClick={handleAddCategory}
                    disabled={loading || !newCategoryName.trim()}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                  >
                    Ajouter
                  </button>
                  <button
                    onClick={() => {
                      setIsAddingCategory(false);
                      setNewCategoryName('');
                    }}
                    className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>



            {/* Certifications */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🏆 Certifications (coma séparées)</label>
              <input
                type="text"
                value={formData.certifications}
                onChange={(e) => handleInputChange('certifications', e.target.value)}
                placeholder="Ex: AWS, CKAD, PMP"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Social Media - Instagram */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📸 Instagram</label>
              <input
                type="text"
                value={formData.instagram}
                onChange={(e) => handleInputChange('instagram', e.target.value)}
                placeholder="@username ou lien profil"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Social Media - Facebook */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">👥 Facebook</label>
              <input
                type="text"
                value={formData.facebook}
                onChange={(e) => handleInputChange('facebook', e.target.value)}
                placeholder="Lien profil Facebook"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Social Media - LinkedIn */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">💼 LinkedIn</label>
              <input
                type="text"
                value={formData.linkedin}
                onChange={(e) => handleInputChange('linkedin', e.target.value)}
                placeholder="Lien profil LinkedIn"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Social Media - WhatsApp */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">💬 WhatsApp</label>
              <input
                type="tel"
                value={formData.whatsapp}
                onChange={(e) => handleInputChange('whatsapp', e.target.value)}
                placeholder="+216 XX XXX XXX"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">✍️ Biographie Professionnelle</label>
            <textarea
              value={formData.bio}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              placeholder="Décrivez votre parcours, expertise et approche pédagogique..."
              rows={5}
              maxLength={1000}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
            />
            <p className="text-xs text-gray-500 mt-2">{formData.bio.length}/1000 caractères</p>
          </div>

          {/* Save Button */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={parentLoading}
              className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
            >
              {parentLoading ? 'Enregistrement...' : '✅ Enregistrer'}
            </button>
          </div>
        </div>
      ) : (
        // View Mode
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Contact Info Cards */}
          {(privacySettings?.showPhone && (formData.phone1 || formData.phone2)) && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📱 TÉLÉPHONES</p>
              <div className="text-lg font-semibold text-gray-900 space-y-1">
                {formData.phone1 && <div>{formData.phone1}</div>}
                {formData.phone2 && <div>{formData.phone2}</div>}
              </div>
              <p className="text-xs text-blue-600 mt-2">{privacySettings?.showPhone ? 'Public' : 'Caché'}</p>
            </div>
          )}

          {/* Hourly Rate */}
          {formData.hourlyRate && (
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-5 rounded-lg border border-green-200">
              <p className="text-xs text-gray-600 font-medium mb-1">💰 TARIF HORAIRE</p>
              <p className="text-lg font-semibold text-gray-900">{formData.hourlyRate} DT/h</p>
            </div>
          )}

          {/* Address Card */}
          {formData.address && (
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600 font-medium mb-1">🏠 ADRESSE</p>
              <p className="text-lg font-semibold text-gray-900 break-words">
                {formData.address}
                {(formData.city && privacySettings?.showCity) && <span className="block text-gray-600 text-base">{formData.city}</span>}
              </p>
            </div>
          )}

          {/* Username / CIN Card */}
          {(formData.username || formData.cin) && (
            <div className="bg-gradient-to-br from-stone-50 to-stone-100 p-5 rounded-lg border border-stone-200">
              <p className="text-xs text-gray-600 font-medium mb-1">👤 IDENTIFIANTS</p>
              <div className="text-lg font-semibold text-gray-900 space-y-1">
                {formData.username && <div>Username: <span className="font-medium">{formData.username}</span></div>}
                {formData.cin && <div>CIN: <span className="font-medium">{formData.cin}</span></div>}
              </div>
            </div>
          )}

          {/* Years Experience & Status */}
          {(formData.yearsExperience || formData.professionalStatus) && (
            (privacySettings?.showYearsExperience || privacySettings?.showProfessionalStatus) && (
            <div className={`bg-gradient-to-br from-indigo-50 to-indigo-100 p-5 rounded-lg border border-indigo-200 ${(!formData.yearsExperience || !privacySettings?.showYearsExperience) && (!formData.professionalStatus || !privacySettings?.showProfessionalStatus) ? 'hidden' : ''}`}>
              {(formData.yearsExperience && privacySettings?.showYearsExperience) && (
                <>
                  <p className="text-xs text-gray-600 font-medium mb-1">📊 EXPÉRIENCE</p>
                  <p className="text-lg font-semibold text-gray-900">{formData.yearsExperience} ans</p>
                </>
              )}
              
              {(formData.professionalStatus && privacySettings?.showProfessionalStatus) && (
                <div className={`${(formData.yearsExperience && privacySettings?.showYearsExperience) ? 'mt-2 pt-2 border-t border-indigo-200' : ''}`}>
                   <p className="text-xs text-gray-600 font-medium mb-1">💼 STATUT</p>
                   <p className="text-base font-medium text-indigo-900">{formData.professionalStatus}</p>
                </div>
              )}
            </div>
            )
          )}

          {/* Availability */}
          {privacySettings?.showAvailability && (
            <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-5 rounded-lg border border-amber-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📅 DISPONIBILITÉ</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">
                {formData.availability === 'available' ? '✅ Disponible' :
                  formData.availability === 'busy' ? '⏳ Occupé' :
                    formData.availability === 'unavailable' ? '❌ Indisponible' :
                      '—'}
              </p>
              {formData.availabilityDate && (
                <p className="text-xs text-gray-600 mt-2">Date prévue: {formData.availabilityDate}</p>
              )}
            </div>
          )}

          {/* Domain Focus */}
          {(formData.domainFocus && privacySettings?.showDomainFocus) && (
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-5 rounded-lg border border-purple-200">
              <p className="text-xs text-gray-600 font-medium mb-1">🎯 SPÉCIALISATION</p>
              <p className="text-lg font-semibold text-gray-900">{formData.domainFocus}</p>
            </div>
          )}



          {/* Certifications */}
          {formData.certifications && (
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-5 rounded-lg border border-orange-200">
              <p className="text-xs text-gray-600 font-medium mb-1">🏆 CERTIFICATIONS</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.certifications.split(',').map((cert, idx) => (
                  <span key={idx} className="bg-orange-200 text-orange-900 text-xs font-semibold px-3 py-1 rounded-full">
                    {cert.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Social Media - Instagram */}
          {privacySettings?.showInstagram && formData.instagram && (
            <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-5 rounded-lg border border-pink-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📸 INSTAGRAM</p>
              <a href={formData.instagram.startsWith('http') ? formData.instagram : `https://instagram.com/${formData.instagram}`} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-pink-600 hover:text-pink-700 break-all">
                {formData.instagram}
              </a>
            </div>
          )}

          {/* Social Media - Facebook */}
          {privacySettings?.showFacebook && formData.facebook && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-600 font-medium mb-1">👥 FACEBOOK</p>
              <a href={formData.facebook} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-blue-600 hover:text-blue-700 break-all">
                {formData.facebook}
              </a>
            </div>
          )}

          {/* Social Media - LinkedIn */}
          {privacySettings?.showLinkedin && formData.linkedin && (
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 p-5 rounded-lg border border-cyan-200">
              <p className="text-xs text-gray-600 font-medium mb-1">💼 LINKEDIN</p>
              <a href={formData.linkedin} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-cyan-600 hover:text-cyan-700 break-all">
                {formData.linkedin}
              </a>
            </div>
          )}

          {/* Social Media - WhatsApp */}
          {privacySettings?.showWhatsapp && formData.whatsapp && (
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-5 rounded-lg border border-green-200">
              <p className="text-xs text-gray-600 font-medium mb-1">💬 WHATSAPP</p>
              <a href={`https://wa.me/${formData.whatsapp.replace(/[^\d+]/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-green-600 hover:text-green-700 break-all">
                {formData.whatsapp}
              </a>
            </div>
          )}

          {/* Bio */}
          {formData.bio && (
            <div className="md:col-span-2 bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600 font-medium mb-2">✍️ BIOGRAPHIE</p>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{formData.bio}</p>
            </div>
          )}
        </div>
      )}

      {/* Privacy Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <span className="font-semibold">💡 Info:</span> Utilisez les paramètres de confidentialité pour contrôler ce que les autres formateurs et entreprises voient sur votre profil.
        </p>
      </div>
    </div>
  );
};

export default TrainerProfileInfo;
