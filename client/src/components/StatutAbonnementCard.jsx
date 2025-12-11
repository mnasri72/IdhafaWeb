import { useEffect, useState } from 'react';
import api from '../services/api';

import BuyCreditsModal from './BuyCreditsModal';

const StatutAbonnementCard = ({ placement = 'default' }) => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);

  const fetchCompany = async () => {
    setLoading(true);
    try {
      const res = await api.get('/companies/profile');
      setCompany(res.data.company || res.data);
    } catch (e) {
      setCompany(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompany();
  }, []);

  if (loading || !company) return (
    <div className="bg-gray-50 p-6 rounded-xl shadow text-center">Chargement...</div>
  );

  // Helper for color and message
  const getBarColor = (val) => {
    if (val === 0) return 'bg-red-500';
    if (val <= 5) return 'bg-yellow-400';
    return 'bg-blue-500';
  };

  // Alert logic based on CREDITS if available, otherwise fallback to legacy
  const getAlert = () => {
    // If we have a credits system active (credits field exists)
    if (company.credits !== undefined) {
      if (company.credits <= 5) {
        return (
          <div className="bg-yellow-100 text-yellow-700 p-2 rounded mb-2 text-sm flex items-center justify-center gap-2">
            <span>⏳ Il vous reste peu de crédits ({company.credits}). Rechargez votre compte !</span>
          </div>
        );
      }
      return null;
    }

    // Legacy checks
    if (company.consultations_restantes_formateur_detail === 0 || company.communications_restantes_formateur === 0 || company.consultations_restantes_appels_offres === 0) {
      return (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4 font-semibold flex items-center justify-center gap-2">
          <span>⚠️ Attention : Vous avez atteint la limite de consultation ou communication. Veuillez recharger vos crédits !</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white shadow-xl rounded-2xl p-6 mb-6">
      {getAlert()}
      <div className="flex items-center gap-3 mb-4">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${company.statut_abonnement === 'Test Gratuit' || !company.statut_abonnement ? 'bg-yellow-100 text-yellow-800' : 'bg-green-200 text-green-800'}`}>
          {company.statut_abonnement === 'Pack Standard Annuel' ? 'Premium Illimité' : 'Compte Standard (Crédits)'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Affichage des CREDITS si disponible */}
        {company.credits !== undefined ? (
          <div className="flex flex-col items-center md:col-span-3">
            <span className="text-amber-500 text-4xl mb-2">🪙</span>
            <span className="font-semibold text-lg text-gray-700">Solde de Crédits</span>
            <div className="text-4xl font-black text-indigo-900 mb-2">{company.credits}</div>
            <div className="text-sm text-gray-500">Utilisez vos crédits pour voir des profils et publier des missions.</div>
          </div>
        ) : (
          <>
            {/* Fallback Legacy Counters */}
            <div className="flex flex-col items-center">
              <span className="text-indigo-600 text-2xl mb-1">🧑‍🏫</span>
              <span className="font-semibold">Consultations Formateur</span>
              <div className="text-2xl font-bold mb-1">{company.consultations_restantes_formateur_detail}/10</div>
              <div className="w-full h-3 rounded bg-gray-200 overflow-hidden mb-2">
                <div
                  className={`h-3 rounded transition-all ${getBarColor(company.consultations_restantes_formateur_detail)}`}
                  style={{ width: `${(company.consultations_restantes_formateur_detail / 10) * 100}%` }}
                ></div>
              </div>
            </div>
            {/* Carte Communications Formateur */}
            <div className="flex flex-col items-center">
              <span className="text-indigo-600 text-2xl mb-1">💬</span>
              <span className="font-semibold">Communications Formateur</span>
              <div className="text-2xl font-bold mb-1">{company.communications_restantes_formateur}/10</div>
              <div className="w-full h-3 rounded bg-gray-200 overflow-hidden mb-2">
                <div
                  className={`h-3 rounded transition-all ${getBarColor(company.communications_restantes_formateur)}`}
                  style={{ width: `${(company.communications_restantes_formateur / 10) * 100}%` }}
                ></div>
              </div>
            </div>
            {/* Carte Consultations Appels d'Offres */}
            <div className="flex flex-col items-center">
              <span className="text-indigo-600 text-2xl mb-1">📢</span>
              <span className="font-semibold">Consultations Appels d'Offres</span>
              <div className="text-2xl font-bold mb-1">{company.consultations_restantes_appels_offres}/10</div>
              <div className="w-full h-3 rounded bg-gray-200 overflow-hidden mb-2">
                <div
                  className={`h-3 rounded transition-all ${getBarColor(company.consultations_restantes_appels_offres)}`}
                  style={{ width: `${(company.consultations_restantes_appels_offres / 10) * 100}%` }}
                ></div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-8 text-center">
        {company.awaiting_activation ? (
          <a href="/confirmation-abonnement?virement=1" className="bg-gray-400 text-white px-6 py-2 rounded-full font-semibold shadow inline-flex items-center gap-2">
            Voir la confirmation
          </a>
        ) : (
          <button
            onClick={() => setShowBuyCreditsModal(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2 mx-auto"
          >
            <span>Acheter des Crédits / S'abonner</span>
            <span className="bg-white/20 px-2 py-0.5 rounded text-sm">🪙</span>
          </button>
        )}
      </div>

      {showBuyCreditsModal && (
        <BuyCreditsModal
          onClose={() => setShowBuyCreditsModal(false)}
          onSuccess={() => {
            fetchCompany();
            // Optionally trigger a global refresh or toast
          }}
        />
      )}
    </div>
  );
};

export default StatutAbonnementCard;
