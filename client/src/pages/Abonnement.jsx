import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Abonnement = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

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

  const isGratuit = company?.statut_abonnement === 'Test Gratuit';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl md:text-4xl font-bold text-center mb-10 text-indigo-700">Choisissez le Pack qui correspond à vos besoins</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Carte Test Gratuit */}
          <div className="bg-white rounded-2xl shadow-xl p-8 flex flex-col items-center border-2 border-yellow-300">
            <h2 className="text-xl font-bold mb-2 text-yellow-700">Test Gratuit / Accès Découverte</h2>
            <div className="text-4xl font-extrabold text-yellow-600 mb-2">0 Dt <span className="text-base font-normal">/ An</span></div>
            <button
              className={`mt-4 px-6 py-2 rounded-full font-semibold shadow transition-all ${isGratuit ? 'bg-yellow-400 text-white cursor-default' : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'}`}
              disabled={isGratuit}
            >
              {isGratuit ? 'Mon Statut Actuel' : 'Continuer en mode Découverte'}
            </button>
            <ul className="mt-6 space-y-2 w-full">
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">👨‍🏫</span> Consultation Détail Formateur : <span className="font-bold">10</span></li>
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">💬</span> Communication avec Formateur : <span className="font-bold">10</span></li>
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">📢</span> Consultation Appels d'Offres : <span className="font-bold">10</span></li>
            </ul>
            <div className="mt-6 text-xs text-gray-500 text-center">Services de publication d'A.O. et de notation gratuits pour tous.</div>
          </div>

          {/* Carte Pack Standard Annuel */}
          <div className="bg-white rounded-2xl shadow-xl p-8 flex flex-col items-center border-2 border-indigo-400">
            <h2 className="text-xl font-bold mb-2 text-indigo-700">Pack Standard Annuel</h2>
            <div className="text-4xl font-extrabold text-indigo-600 mb-2">100 Dt <span className="text-base font-normal">/ An</span></div>
            <button
              className="mt-4 px-6 py-2 rounded-full font-semibold shadow bg-indigo-600 text-white hover:bg-indigo-700 transition-all"
              onClick={() => navigate('/paiement')}
            >
              S'abonner et Débloquer l'Accès
            </button>
            <ul className="mt-6 space-y-2 w-full">
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">✅👨‍🏫</span> Consultation Détail Formateur : <span className="font-bold text-green-600">Accès Illimité</span></li>
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">✅💬</span> Communication avec Formateur : <span className="font-bold text-green-600">Accès Illimité</span></li>
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">✅📢</span> Consultation Appels d'Offres : <span className="font-bold text-green-600">Accès Illimité</span></li>
              <li className="flex items-center gap-2 text-gray-700"><span className="text-lg">✅🏢</span> Consultation Détail Entreprise : <span className="font-bold text-green-600">Accès Illimité</span></li>
            </ul>
            <div className="mt-6 text-xs text-gray-500 text-center">Services de publication d'A.O. et de notation gratuits pour tous.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Abonnement;
