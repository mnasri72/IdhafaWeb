import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import api from '../services/api';

const PricingCard = ({ editMode }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState({
    dailyRate: '',
    hourlyRate: '',
    customOffers: '',
    showPublicly: false
  });
  const [originalPricing, setOriginalPricing] = useState({ ...pricing });

  useEffect(() => {
    loadPricing();
  }, []);

  const loadPricing = async () => {
    try {
      setLoading(true);
      const response = await api.get('/trainers-profile/pricing');
      
      if (response.data.success && response.data.pricing) {
        const data = response.data.pricing;
        const newPricing = {
          dailyRate: data.daily_rate || '',
          hourlyRate: data.hourly_rate || '',
          customOffers: data.custom_offers || '',
          showPublicly: data.show_publicly || false
        };
        setPricing(newPricing);
        setOriginalPricing({ ...newPricing });
      }
    } catch (error) {
      console.error('Error loading pricing:', error);
      // Don't show error toast on initial load
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setPricing(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleToggle = () => {
    setPricing(prev => ({
      ...prev,
      showPublicly: !prev.showPublicly
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // Validate inputs
      if (pricing.dailyRate && isNaN(parseFloat(pricing.dailyRate))) {
        toast.show('⚠️ Le tarif journalier doit être un nombre valide', 'error');
        return;
      }

      if (pricing.hourlyRate && isNaN(parseFloat(pricing.hourlyRate))) {
        toast.show('⚠️ Le tarif horaire doit être un nombre valide', 'error');
        return;
      }

      const response = await api.post('/trainers-profile/pricing', {
        dailyRate: pricing.dailyRate ? parseFloat(pricing.dailyRate) : null,
        hourlyRate: pricing.hourlyRate ? parseFloat(pricing.hourlyRate) : null,
        customOffers: pricing.customOffers || null,
        showPublicly: pricing.showPublicly
      });

      if (response.data.success) {
        toast.show('✅ Tarification sauvegardée avec succès', 'success');
        setOriginalPricing({ ...pricing });
      }
    } catch (error) {
      console.error('Error saving pricing:', error);
      toast.show('❌ Erreur lors de la sauvegarde de la tarification', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setPricing({ ...originalPricing });
  };

  const hasChanges = JSON.stringify(pricing) !== JSON.stringify(originalPricing);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">💰 Ma Tarification</h2>
        <p className="text-gray-600">Définissez vos tarifs pour les formations et services</p>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-purple-100">
        <div className="space-y-6">
          {/* Daily Rate */}
          <div>
            <label className="block">
              <span className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                📅 Tarif Journalier (TND)
              </span>
              <input
                type="number"
                value={pricing.dailyRate}
                onChange={(e) => handleInputChange('dailyRate', e.target.value)}
                disabled={!editMode}
                placeholder="Ex: 500"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
              />
            </label>
            <p className="text-xs text-gray-500 mt-1">Tarif pour une journée complète de formation</p>
          </div>

          {/* Hourly Rate */}
          <div>
            <label className="block">
              <span className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                ⏰ Tarif Horaire (TND)
              </span>
              <input
                type="number"
                value={pricing.hourlyRate}
                onChange={(e) => handleInputChange('hourlyRate', e.target.value)}
                disabled={!editMode}
                placeholder="Ex: 75"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
              />
            </label>
            <p className="text-xs text-gray-500 mt-1">Tarif pour une heure de formation</p>
          </div>

          {/* Custom Offers */}
          <div>
            <label className="block">
              <span className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                🎁 Offres Personnalisées
              </span>
              <textarea
                value={pricing.customOffers}
                onChange={(e) => handleInputChange('customOffers', e.target.value)}
                disabled={!editMode}
                rows={4}
                placeholder="Décrivez vos offres spéciales, réductions en groupe, forfaits personnalisés, etc."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500 resize-none"
              />
            </label>
            <p className="text-xs text-gray-500 mt-1">Décrivez les tarifs spéciaux que vous proposez</p>
          </div>

          {/* Public Toggle */}
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">👁️</span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Afficher publiquement</p>
                  <p className="text-xs text-gray-600">Rendez votre tarification visible sur votre profil public</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={pricing.showPublicly}
                  onChange={handleToggle}
                  disabled={!editMode}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"></div>
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          {editMode && hasChanges && (
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-semibold transition-all"
              >
                {loading ? '⏳ Enregistrement...' : '💾 Enregistrer'}
              </button>
              <button
                onClick={handleCancel}
                disabled={loading}
                className="flex-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-900 px-6 py-3 rounded-lg font-semibold transition-all"
              >
                ❌ Annuler
              </button>
            </div>
          )}

          {/* Display Mode Info */}
          {!editMode && (
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                💡 Cliquez sur le bouton "Modifier" en haut pour éditer votre tarification
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
        <p className="text-sm text-green-900">
          <strong>📌 Conseil:</strong> Une tarification claire et visible augmente vos chances de recevoir des demandes de formation. N'oubliez pas de cocher "Afficher publiquement" pour que les clients voient vos tarifs.
        </p>
      </div>
    </div>
  );
};

export default PricingCard;
