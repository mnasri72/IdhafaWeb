import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import api from '../services/api';

const ProfilePrivacySettings = ({ isOpen, onClose }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [privacySettings, setPrivacySettings] = useState({
    showPhone: true,
    showEmail: true,
    showPhoto: true,
    showRating: true,
    showAvailability: true,
    showHourlyRate: true,
    allowDirectMessages: true,
    allowProfileViews: true,
    showProfileInSearch: true,
    showReviews: true,
    showInstagram: true,
    showFacebook: true,
    showLinkedin: true,
    showWhatsapp: true,
    showYearsExperience: true,
    showProfessionalStatus: true,
    showCity: true,
    showDomainFocus: true
  });

  useEffect(() => {
    if (isOpen) {
      loadPrivacySettings();
    }
  }, [isOpen]);

  const loadPrivacySettings = async () => {
    try {
      const response = await api.get('/trainers-profile/settings/privacy');
      if (response.data.privacy) {
        setPrivacySettings(response.data.privacy);
      }
    } catch (error) {
      console.error('Failed to load privacy settings:', error);
      toast.show('Erreur lors du chargement des paramètres', 'error');
    }
  };

  const handleToggle = (field) => {
    setPrivacySettings(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.put('/trainers-profile/settings/privacy', privacySettings);
      toast.show('Paramètres de confidentialité sauvegardés avec succès', 'success');
      onClose();
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      toast.show('Erreur lors de la sauvegarde', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const privacyGroups = [
    {
      title: 'Informations de Contact',
      icon: '📞',
      description: 'Contrôlez la visibilité de vos informations de contact',
      settings: [
        { key: 'showPhone', label: 'Afficher le téléphone', description: 'Les autres users peuvent voir votre numéro' },
        { key: 'showEmail', label: 'Afficher l\'email', description: 'Les autres users peuvent voir votre adresse email' },
        { key: 'showCity', label: 'Afficher la ville', description: 'Votre ville est visible sur votre profil' }
      ]
    },
    {
      title: 'Profil Public',
      icon: '👁️',
      description: 'Gérez votre visibilité et votre présence en ligne',
      settings: [
        { key: 'showPhoto', label: 'Afficher la photo de profil', description: 'Votre photo apparaît sur votre profil' },
        { key: 'showProfileInSearch', label: 'Visible dans les recherches', description: 'Les autres peuvent vous trouver via recherche' },
        { key: 'allowProfileViews', label: 'Permettre les visites de profil', description: 'Les autres peuvent consulter votre profil' }
      ]
    },
    {
      title: 'Informations Professionnelles',
      icon: '💼',
      description: 'Paramètres relatifs à votre offre de services',
      settings: [
        { key: 'showAvailability', label: 'Afficher la disponibilité', description: 'Votre statut de disponibilité est visible' },
        { key: 'showHourlyRate', label: 'Afficher le tarif horaire', description: 'Votre tarif est visible aux autres trainers' },
        { key: 'showRating', label: 'Afficher les évaluations', description: 'Vos notes et avis clients sont visibles' },
        { key: 'showYearsExperience', label: 'Afficher les années d\'expérience', description: 'Votre niveau d\'expérience est visible' },
        { key: 'showProfessionalStatus', label: 'Afficher l\'état professionnel', description: 'Votre statut (Freelance, En poste...) est visible' },
        { key: 'showDomainFocus', label: 'Afficher la spécialisation', description: 'Votre domaine d\'expertise principal est visible' }
      ]
    },
    {
      title: 'Communication & Feedback',
      icon: '💬',
      description: 'Contrôlez comment les autres peuvent interagir avec vous',
      settings: [
        { key: 'allowDirectMessages', label: 'Autoriser les messages directs', description: 'Les autres peuvent vous envoyer des messages' },
        { key: 'showReviews', label: 'Afficher les avis clients', description: 'Vos avis et commentaires sont visibles publiquement' }
      ]
    },
    {
      title: 'Réseaux Sociaux',
      icon: '📱',
      description: 'Contrôlez la visibilité de vos comptes de réseaux sociaux',
      settings: [
        { key: 'showInstagram', label: 'Afficher Instagram', description: 'Votre profil Instagram est visible aux autres' },
        { key: 'showFacebook', label: 'Afficher Facebook', description: 'Votre profil Facebook est visible aux autres' },
        { key: 'showLinkedin', label: 'Afficher LinkedIn', description: 'Votre profil LinkedIn est visible aux autres' },
        { key: 'showWhatsapp', label: 'Afficher WhatsApp', description: 'Votre numéro WhatsApp est visible aux autres' }
      ]
    }
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6 border-b border-purple-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd"></path>
              </svg>
              <div>
                <h2 className="text-2xl font-bold">Paramètres de Confidentialité</h2>
                <p className="text-purple-100 text-sm mt-1">Contrôlez votre visibilité et vos paramètres de sécurité</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {privacyGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="border border-gray-200 rounded-lg p-6 bg-gray-50">
              <div className="mb-6">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{group.icon}</span>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{group.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{group.description}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {group.settings.map(setting => (
                  <label
                    key={setting.key}
                    className="flex items-start gap-4 p-3 bg-white rounded-lg hover:bg-purple-50 cursor-pointer transition-colors border border-gray-200"
                  >
                    <input
                      type="checkbox"
                      checked={privacySettings[setting.key]}
                      onChange={() => handleToggle(setting.key)}
                      className="w-5 h-5 text-purple-600 rounded mt-0.5 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{setting.label}</p>
                      <p className="text-sm text-gray-600 mt-0.5">{setting.description}</p>
                    </div>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ml-2 ${
                      privacySettings[setting.key]
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-200 text-gray-700'
                    }`}>
                      {privacySettings[setting.key] ? '✓ Activé' : '✗ Désactivé'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {/* Privacy Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-xl">ℹ️</span>
              <div>
                <p className="font-semibold text-blue-900">Important</p>
                <p className="text-sm text-blue-800 mt-1">
                  Ces paramètres ne s'appliquent que à votre profil public. Les administrateurs et les entreprises ayant un lien avec vous peuvent toujours accéder à vos informations complémentaires.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-6 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold hover:bg-gray-100 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Enregistrement...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"></path>
                </svg>
                Enregistrer les paramètres
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePrivacySettings;
