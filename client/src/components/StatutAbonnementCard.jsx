import { useEffect, useState } from 'react';
import api from '../services/api';

const StatutAbonnementCard = ({ placement = 'default' }) => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
  const getAlert = () => {
    if (company.consultations_restantes_formateur_detail === 0 || company.communications_restantes_formateur === 0 || company.consultations_restantes_appels_offres === 0) {
      return (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4 font-semibold flex items-center justify-center gap-2">
          <span>⚠️ Attention : Vous avez atteint la limite de consultation ou communication. Veuillez vous abonner pour continuer !</span>
        </div>
      );
    }
    if (company.consultations_restantes_formateur_detail <= 5 || company.communications_restantes_formateur <= 5 || company.consultations_restantes_appels_offres <= 5) {
      return (
        <div className="bg-yellow-100 text-yellow-700 p-2 rounded mb-2 text-sm flex items-center justify-center gap-2">
          <span>⏳ Il vous reste peu de consultations ou communications.</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white shadow-xl rounded-2xl p-6 mb-6">
      {getAlert()}
      <div className="flex items-center gap-3 mb-4">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${company.statut_abonnement === 'Test Gratuit' ? 'bg-yellow-200 text-yellow-800' : 'bg-green-200 text-green-800'}`}>{company.statut_abonnement || 'Gratuit'}</span>
        {company.statut_abonnement === 'Test Gratuit' && (
          <span className="ml-2 bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-xs font-semibold">DEBLOQUEZ L'ACCÈS ILLIMITÉ</span>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Carte Consultation Formateur */}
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
      </div>
      <div className="mt-6 text-center">
        {company.awaiting_activation ? (
          <a href="/confirmation-abonnement?virement=1" className="bg-gray-400 text-white px-6 py-2 rounded-full font-semibold shadow inline-flex items-center gap-2">
            Voir la confirmation
          </a>
        ) : (
          <a href="/paiement" className="bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold shadow hover:bg-indigo-700 transition inline-flex items-center gap-2">
            Acheter un pack ou s'abonner
            {company.statut_abonnement === 'Test Gratuit' && (
              <span className="ml-2 bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full text-xs font-semibold">🔓</span>
            )}
          </a>
        )}
      </div>
    </div>
  );
};

export default StatutAbonnementCard;
