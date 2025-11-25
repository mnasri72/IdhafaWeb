import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { abonnementAPI } from '../services/api';

const PaiementPackAnnuel = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('carte');
  const [form, setForm] = useState({
    cardName: '',
    cardNumber: '',
    cardExp: '',
    cardCVV: '',
  });
  const [submitting, setSubmitting] = useState(false);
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
    // load pack info (price, ribs)
    const loadPack = async () => {
      try {
        const res = await abonnementAPI.getInfo();
        // server returns { pack: { name, amount }, rib }
        if (res.data) {
          // merge into company state for display if needed
          // but keep separate variables if needed
        }
      } catch (err) {
        // ignore
      }
    };
    loadPack();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    // Simuler le paiement et la mise à jour du statut
    setTimeout(async () => {
      try {
        await api.put('/companies/abonnement', {
          statut_abonnement: 'Pack Standard Annuel',
        });
        navigate('/confirmation-abonnement');
      } catch (err) {
        alert('Erreur lors de la finalisation.');
      } finally {
        setSubmitting(false);
      }
    }, 1500);
  };

  const handleVirement = async () => {
    setSubmitting(true);
    try {
      const res = await abonnementAPI.finalizeOffline();
      // success: backend creates order and sends RIB email
      navigate('/confirmation-abonnement?virement=1');
    } catch (err) {
      console.error('Erreur finalisation virement:', err?.response?.data || err.message);
      alert('Erreur lors de la finalisation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <h1 className="text-3xl md:text-4xl font-bold text-center mb-8 text-indigo-700">Finaliser l'Abonnement au Pack Standard Annuel</h1>
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-xl font-bold mb-4 text-indigo-700">Récapitulatif de la commande</h2>
          <div className="mb-4 flex items-center gap-2">
            <span className="text-2xl">📦</span>
            <span className="font-semibold">Produit :</span> Pack Standard Annuel
          </div>
          <div className="mb-2 flex items-center gap-2">
            <span className="font-semibold">Prix :</span> 100 Dt
          </div>
          <div className="mb-2 flex items-center gap-2">
            <span className="font-semibold">Taxe (TVA) :</span> 0 Dt
          </div>
          <div className="mb-4 flex items-center gap-2 text-lg">
            <span className="font-bold">Total à payer :</span> <span className="text-indigo-600 font-extrabold">100 Dt</span>
          </div>
          <div className="border-t pt-4 mt-4">
            <h3 className="font-semibold mb-2">Informations de l'Acheteur</h3>
            {company ? (
              <ul className="text-gray-700 text-sm space-y-1">
                <li><span className="font-medium">Entreprise :</span> {company.company_name || company.companyName}</li>
                <li><span className="font-medium">Matricule Fiscale :</span> {company.fiscal_id || company.fiscalId}</li>
                <li><span className="font-medium">Email :</span> {company.email}</li>
              </ul>
            ) : (
              <div>Chargement...</div>
            )}
            <button
              className="mt-3 text-xs text-indigo-600 underline"
              onClick={() => navigate('/profile/company')}
            >
              Modifier les informations de facturation
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-xl font-bold mb-4 text-indigo-700">Méthode de paiement</h2>
          <div className="flex gap-6 mb-6">
            <button
              className={`px-4 py-2 rounded-full font-semibold border ${mode === 'carte' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-gray-100 text-indigo-700 border-gray-300'}`}
              onClick={() => setMode('carte')}
              disabled={submitting}
            >
              Paiement par Carte Bancaire
            </button>
            <button
              className={`px-4 py-2 rounded-full font-semibold border ${mode === 'virement' ? 'bg-yellow-400 text-white border-yellow-400' : 'bg-gray-100 text-yellow-700 border-gray-300'}`}
              onClick={() => setMode('virement')}
              disabled={submitting}
            >
              Virement Bancaire / Poste
            </button>
          </div>

          {mode === 'carte' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-green-600 text-xl">🔒</span>
                <span className="text-sm text-gray-600">Paiement sécurisé</span>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nom sur la carte</label>
                <input
                  type="text"
                  name="cardName"
                  value={form.cardName}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Numéro de carte</label>
                <input
                  type="text"
                  name="cardNumber"
                  value={form.cardNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  required
                  maxLength={19}
                  pattern="[0-9 ]{16,19}"
                  placeholder="0000 0000 0000 0000"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Date d'expiration</label>
                  <input
                    type="text"
                    name="cardExp"
                    value={form.cardExp}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    required
                    placeholder="MM/AA"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">CVV</label>
                  <input
                    type="password"
                    name="cardCVV"
                    value={form.cardCVV}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    required
                    maxLength={4}
                    placeholder="123"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full mt-6 bg-indigo-600 text-white px-6 py-3 rounded-full font-semibold shadow hover:bg-indigo-700 transition disabled:opacity-50"
                disabled={submitting}
              >
                {submitting ? 'Paiement en cours...' : 'Payer 100 Dt et Activer le Pack'}
              </button>
            </form>
          )}

          {mode === 'virement' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-green-600 text-xl">🔒</span>
                <span className="text-sm text-gray-600">Paiement sécurisé</span>
              </div>
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
                <p className="text-yellow-800 font-medium mb-2">Après validation, vous recevrez les coordonnées bancaires pour effectuer le virement. Votre pack sera activé dès réception du paiement.</p>
                <p className="text-xs text-gray-600">Un email de confirmation vous sera envoyé avec les instructions.</p>
              </div>
              <button
                className="w-full mt-6 bg-yellow-400 text-white px-6 py-3 rounded-full font-semibold shadow hover:bg-yellow-500 transition disabled:opacity-50"
                onClick={handleVirement}
                disabled={submitting}
              >
                {submitting ? 'Finalisation en cours...' : 'Finaliser la commande (Paiement Hors Ligne)'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaiementPackAnnuel;
