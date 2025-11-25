import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { abonnementAPI } from '../services/api';

const ConfirmationAbonnement = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isVirement = searchParams.get('virement') === '1';
  const [company, setCompany] = useState(null);
  const [activated, setActivated] = useState(!isVirement); // if not virement, already activated
  const [checking, setChecking] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    // Redirect if not a company user
    if (!user || user.role !== 'company') {
      navigate('/login');
      return;
    }
  }, [user, navigate]);

  // Poll company status when virement flow
  useEffect(() => {
    let mounted = true;
    const checkStatus = async () => {
      try {
        setChecking(true);
        const res = await abonnementAPI.getInfo();
        const comp = res.data.company || null;
        if (!mounted) return;
        setCompany(comp);
        // activated if statut_abonnement equals the pack name or awaiting_activation is false and statut not test
        if (comp && (comp.statut_abonnement === 'Pack Standard Annuel' || comp.awaiting_activation === false)) {
          setActivated(true);
          // stop polling
          if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
          }
        }
      } catch (err) {
        // ignore
        console.error('Error checking activation status:', err?.response?.data || err.message);
      } finally {
        setChecking(false);
      }
    };

    if (isVirement) {
      // initial check
      checkStatus();
      // poll every 5s
      pollRef.current = setInterval(checkStatus, 5000);
    }

    return () => {
      mounted = false;
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [isVirement]);

  // When activation detected, refresh global user/profile so other pages update
  useEffect(() => {
    if (activated && isVirement && typeof refreshUser === 'function') {
      try {
        // refresh the global user/profile and notify other components
        Promise.resolve(refreshUser()).then(() => {
          try {
            window.dispatchEvent(new Event('profile:refreshed'));
          } catch (e) {
            // ignore
          }
        }).catch((err) => {
          console.error('refreshUser failed', err);
        });
      } catch (e) {
        // ignore
        console.error('Failed to refresh user after activation', e);
      }
    }
  }, [activated, isVirement, refreshUser]);

  if (!user || user.role !== 'company') {
    return null;
  }

  // If virement flow and not yet activated, show awaiting screen
  if (isVirement && !activated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-yellow-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m4-4h.01M12 20c4.418 0 8-3.582 8-8s-3.582-8-8-8-8 3.582-8 8 3.582 8 8 8z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-yellow-800 mb-2">Commande enregistrée — Activation en attente</h1>
            <p className="text-sm text-gray-700 mb-4">Votre commande a bien été enregistrée. Un administrateur va vérifier le paiement et activer votre pack.</p>

            <div className="mb-4">
              <button
                onClick={async () => {
                  try {
                    await abonnementAPI.getInfo();
                  } catch (e) {
                    // ignore
                  }
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-full mr-2"
              >
                Vérifier le statut
              </button>
              <button
                onClick={() => navigate('/profile/company')}
                className="px-4 py-2 bg-white border rounded-full"
              >
                Voir mon profil
              </button>
            </div>

            <div className="text-sm text-gray-500 mt-6">
              {checking ? 'Vérification en cours...' : 'Nous vérifierons automatiquement toutes les 5s.'}
            </div>
            <div className="mt-8 pt-6 border-t border-gray-200 text-xs text-gray-500">
              <p>Vous pouvez patienter ici ou revenir plus tard — nous mettrons à jour automatiquement la page.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default success / felicitations view
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          {/* Success Icon */}
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            🎉 Félicitations !
          </h1>

          <h2 className="text-xl font-semibold text-green-700 mb-6">
            Votre abonnement au Pack Standard Annuel a été activé avec succès !
          </h2>

          {/* Payment Method Info */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">Détails du paiement</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><span className="font-medium">Produit :</span> Pack Standard Annuel</p>
              <p><span className="font-medium">Montant :</span> 100 DT</p>
              <p><span className="font-medium">Méthode :</span> {isVirement ? 'Virement bancaire' : 'Carte bancaire'}</p>
              <p><span className="font-medium">Statut :</span> <span className="text-green-600 font-semibold">Payé</span></p>
            </div>
          </div>

          {/* Benefits */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-blue-900 mb-3">Vos avantages activés :</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>✅ Consultation illimitée des profils formateurs</li>
              <li>✅ Accès à tous les appels d'offres</li>
              <li>✅ Communication directe avec les formateurs</li>
              <li>✅ Support prioritaire</li>
            </ul>
          </div>

          {/* Next Steps */}
          <div className="bg-yellow-50 rounded-lg p-4 mb-8">
            <h3 className="font-semibold text-yellow-900 mb-2">Prochaines étapes :</h3>
            <p className="text-sm text-yellow-800">
              {isVirement
                ? "Votre pack est désormais activé. Vous pouvez commencer à explorer les formations et formateurs disponibles."
                : "Votre pack est maintenant actif ! Vous pouvez commencer à explorer les formateurs et les formations disponibles."
              }
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/formateurs')}
              className="bg-indigo-600 text-white px-6 py-3 rounded-full font-semibold hover:bg-indigo-700 transition-colors"
            >
              Explorer tous les formateurs
            </button>
            <button
              onClick={() => navigate('/appels-offres')}
              className="bg-purple-600 text-white px-6 py-3 rounded-full font-semibold hover:bg-purple-700 transition-colors"
            >
              Explorer les appels d'offres
            </button>
            <button
              onClick={() => navigate('/profile/company')}
              className="bg-green-600 text-white px-6 py-3 rounded-full font-semibold hover:bg-green-700 transition-colors"
            >
              Voir mon profil
            </button>
          </div>

          {/* Contact Info */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Des questions ? Contactez notre support à{' '}
              <a href="mailto:support@idhafa.com" className="text-indigo-600 hover:text-indigo-700">
                support@idhafa.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationAbonnement;