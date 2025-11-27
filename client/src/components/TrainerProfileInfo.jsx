import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import api from '../services/api';

const TrainerProfileInfo = ({ user, trainerData, editMode, toggleEditMode, onSave, loading: parentLoading }) => {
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
    availabilityDate: user?.availability_date || trainerData?.availability_date || '',
    bio: user?.bio || trainerData?.bio || '',
    yearsExperience: user?.yearsExperience || trainerData?.years_experience || '',
    domainFocus: user?.domainFocus || trainerData?.domain_focus || '',
    certifications: user?.certifications || trainerData?.certifications || '',
    instagram: user?.instagram || trainerData?.instagram || '',
    facebook: user?.facebook || trainerData?.facebook || '',
    linkedin: user?.linkedin || trainerData?.linkedin || '',
    whatsapp: user?.whatsapp || trainerData?.whatsapp || ''
  });

  // Privacy state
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
        availabilityDate: trainerData.availability_date || formData.availabilityDate,
        bio: trainerData.bio || formData.bio,
        yearsExperience: trainerData.years_experience || formData.yearsExperience,
        domainFocus: trainerData.domain_focus || formData.domainFocus,
        certifications: trainerData.certifications || formData.certifications,
        instagram: trainerData.instagram || formData.instagram,
        facebook: trainerData.facebook || formData.facebook,
        linkedin: trainerData.linkedin || formData.linkedin,
        whatsapp: trainerData.whatsapp || formData.whatsapp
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
      await api.put('/trainers/profile', {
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
        const payload = {
          showPhone: modalForm.showPhone ?? privacySettings.showPhone,
          showEmail: modalForm.showEmail ?? privacySettings.showEmail,
          showPhoto: modalForm.showPhoto ?? privacySettings.showPhoto
        };
        await api.put('/trainers-profile/settings/privacy', payload);
        setPrivacySettings(prev => ({ ...prev, ...payload }));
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

  // Load privacy settings on mount
  useEffect(() => {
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
      // Use defaults if loading fails
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePrivacyToggle = (field) => {
    setPrivacySettings(prev => ({ ...prev, [field]: !prev[field] }));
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
        whatsapp: formData.whatsapp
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
        {editMode && (
          <button
            onClick={() => setShowPrivacySettings(!showPrivacySettings)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z"></path>
            </svg>
            Confidentialité
          </button>
        )}
        {/* Modal trigger - available even when not in full page edit mode */}
        {/* Hidden - "Editer mes informations" button removed */}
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
              { key: 'showWhatsapp', label: 'Afficher le numéro WhatsApp', icon: '💬' }
            ].map(setting => (
              <label key={setting.key} className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={privacySettings[setting.key]}
                  onChange={() => handlePrivacyToggle(setting.key)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-lg">{setting.icon}</span>
                <span className="flex-1 text-gray-700 font-medium">{setting.label}</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${
                  privacySettings[setting.key]
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {privacySettings[setting.key] ? 'Visible' : 'Caché'}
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

      {/* Form Section */}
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
                {privacySettings.showPhone ? (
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
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:border-transparent ${
                  cinError ? 'border-red-300 focus:ring-red-500' : 'border-gray-300 focus:ring-purple-500'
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

            {/* Years of Experience */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📊 Années d'Expérience</label>
              <input
                type="number"
                min="0"
                max="70"
                value={formData.yearsExperience}
                onChange={(e) => handleInputChange('yearsExperience', e.target.value)}
                placeholder="5"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Availability */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📅 Disponibilité</label>
              <select
                value={formData.availability}
                onChange={(e) => handleInputChange('availability', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="available">Disponible</option>
                <option value="busy">Occupé</option>
                <option value="unavailable">Indisponible</option>
              </select>
            </div>

            {/* Date de disponibilité */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">📅 Date de disponibilité</label>
              <input
                type="date"
                value={formData.availabilityDate}
                onChange={(e) => handleInputChange('availabilityDate', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Domain Focus */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">🎯 Domaine Spécialisé</label>
              <input
                type="text"
                value={formData.domainFocus}
                onChange={(e) => handleInputChange('domainFocus', e.target.value)}
                placeholder="Ex: Développement Web, IA, DevOps"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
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
          {(privacySettings.showPhone && (formData.phone1 || formData.phone2)) && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📱 TÉLÉPHONES</p>
              <div className="text-lg font-semibold text-gray-900 space-y-1">
                {formData.phone1 && <div>{formData.phone1}</div>}
                {formData.phone2 && <div>{formData.phone2}</div>}
              </div>
              <p className="text-xs text-blue-600 mt-2">{privacySettings.showPhone ? 'Public' : 'Caché'}</p>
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
              <p className="text-lg font-semibold text-gray-900 break-words">{formData.address}</p>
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

          {/* Years Experience */}
          {formData.yearsExperience && (
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-5 rounded-lg border border-indigo-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📊 EXPÉRIENCE</p>
              <p className="text-lg font-semibold text-gray-900">{formData.yearsExperience} ans</p>
            </div>
          )}

          {/* Availability */}
          {privacySettings.showAvailability && (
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
          {formData.domainFocus && (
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
          {privacySettings.showInstagram && formData.instagram && (
            <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-5 rounded-lg border border-pink-200">
              <p className="text-xs text-gray-600 font-medium mb-1">📸 INSTAGRAM</p>
              <a href={formData.instagram.startsWith('http') ? formData.instagram : `https://instagram.com/${formData.instagram}`} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-pink-600 hover:text-pink-700 break-all">
                {formData.instagram}
              </a>
            </div>
          )}

          {/* Social Media - Facebook */}
          {privacySettings.showFacebook && formData.facebook && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-lg border border-blue-200">
              <p className="text-xs text-gray-600 font-medium mb-1">👥 FACEBOOK</p>
              <a href={formData.facebook} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-blue-600 hover:text-blue-700 break-all">
                {formData.facebook}
              </a>
            </div>
          )}

          {/* Social Media - LinkedIn */}
          {privacySettings.showLinkedin && formData.linkedin && (
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 p-5 rounded-lg border border-cyan-200">
              <p className="text-xs text-gray-600 font-medium mb-1">💼 LINKEDIN</p>
              <a href={formData.linkedin} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-cyan-600 hover:text-cyan-700 break-all">
                {formData.linkedin}
              </a>
            </div>
          )}

          {/* Social Media - WhatsApp */}
          {privacySettings.showWhatsapp && formData.whatsapp && (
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

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-3xl bg-white rounded-lg shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">✏️ Editer mes informations</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-500 hover:text-gray-700">Fermer</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Téléphone 1</span>
                <input type="tel" value={modalForm.phone1} onChange={(e) => handleModalChange('phone1', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Téléphone 2</span>
                <input type="tel" value={modalForm.phone2} onChange={(e) => handleModalChange('phone2', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">Email (lecture seule)</span>
                <input type="email" value={modalForm.email} readOnly className="mt-1 block w-full px-3 py-2 border border-gray-200 bg-gray-50 rounded-md" />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Username</span>
                <input type="text" value={modalForm.username} onChange={(e) => handleModalChange('username', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-medium text-gray-700">Adresse</span>
                <input type="text" value={modalForm.address} onChange={(e) => handleModalChange('address', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">CIN (8 chiffres)</span>
                <input
                  type="text"
                  value={modalForm.cin}
                  onChange={(e) => handleModalCINChange(e.target.value)}
                  maxLength="8"
                  inputMode="numeric"
                  placeholder="Entrez 8 chiffres"
                  className={`mt-1 block w-full px-3 py-2 border rounded-md ${
                    modalCinError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                />
                {modalCinError && <p className="text-xs text-red-600 mt-1 font-medium">⚠️ {modalCinError}</p>}
                {modalForm.cin && !modalCinError && (
                  <p className="text-xs text-green-600 mt-1 font-medium">✓ CIN valide</p>
                )}
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">Tarif Horaire (DT)</span>
                <input type="number" value={modalForm.hourlyRate} onChange={(e) => handleModalChange('hourlyRate', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">Disponibilité</span>
                <select value={modalForm.availability} onChange={(e) => handleModalChange('availability', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option value="available">Disponible</option>
                  <option value="busy">Occupé</option>
                  <option value="unavailable">Indisponible</option>
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">Date de disponibilité</span>
                <input type="date" value={modalForm.availabilityDate} onChange={(e) => handleModalChange('availabilityDate', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-medium text-gray-700">Biographie</span>
                <textarea value={modalForm.bio} onChange={(e) => handleModalChange('bio', e.target.value)} rows={4} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
              </label>

              <div className="md:col-span-2 flex items-center gap-4 mt-2">
                <label className="flex items-center gap-2"><input type="checkbox" checked={modalForm.showPhone ?? privacySettings.showPhone} onChange={(e) => handleModalChange('showPhone', e.target.checked)} /> Afficher le téléphone</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={modalForm.showEmail ?? privacySettings.showEmail} onChange={(e) => handleModalChange('showEmail', e.target.checked)} /> Afficher l'email</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={modalForm.showPhoto ?? privacySettings.showPhoto} onChange={(e) => handleModalChange('showPhoto', e.target.checked)} /> Afficher la photo</label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowEditModal(false)} className="px-4 py-2 rounded-lg border border-gray-300">Annuler</button>
              <button onClick={handleModalSave} className="px-4 py-2 rounded-lg bg-purple-600 text-white">Enregistrer</button>
            </div>
          </div>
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
