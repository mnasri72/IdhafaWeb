import { useState, useEffect } from 'react';
import { creditsAPI } from '../services/api';
import { useLayout } from '../context/LayoutContext';
import { useToast } from './ToastContext';
import { useNavigate } from 'react-router-dom';

const BuyCreditsModal = ({ onClose, onSuccess }) => {
    const toast = useToast();
    const navigate = useNavigate();
    const { layoutType } = useLayout();
    const isClassic = layoutType === 'classic';
    const [activeTab, setActiveTab] = useState('plans'); // 'credits' or 'plans'
    const [step, setStep] = useState(1); // 1: Select Pack/Plan, 2: Payment Method
    const [selectedPack, setSelectedPack] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('virement');
    const [loading, setLoading] = useState(false);
    const [activePlan, setActivePlan] = useState(null);

    const creditPacks = [
        { credits: 250, price: 100, label: 'Pack Découverte', packType: 'credits' },
        { credits: 500, price: 180, label: 'Pack Pro', popular: true, packType: 'credits' },
        { credits: 1000, price: 250, label: 'Pack Enterprise', packType: 'credits' }
    ];

    const plans = [
        {
            id: 'plan_basic',
            name: 'Basic',
            price: 150,
            period: '/mois',
            packType: 'plan_basic',
            features: [
                '20 consultations par jour',
                'Accès profils formateurs',
                'Accès appels d\'offres',
                'Support par email'
            ],
            limitations: [
                'Limité à 20 vues/jour'
            ]
        },
        {
            id: 'plan_premium',
            name: 'Premium',
            price: 350,
            period: '/mois',
            packType: 'plan_premium',
            popular: true,
            features: [
                'Consultations illimitées',
                'Accès profils formateurs',
                'Accès appels d\'offres',
                'Support prioritaire',
                'Accès complet à tout le contenu',
                'Sans déduction de crédits'
            ],
            limitations: []
        }
    ];

    useEffect(() => {
        creditsAPI.getPlanInfo().then(res => {
            setActivePlan(res.data);
        }).catch(() => {});
    }, []);

    const handleSelectPack = (pack) => {
        setSelectedPack(pack);
        setStep(2);
    };

    const handleSubmit = async () => {
        if (!selectedPack) return;
        setLoading(true);

        try {
            const payload = {
                packType: selectedPack.packType,
                paymentMethod: paymentMethod
            };

            if (selectedPack.packType === 'credits') {
                payload.creditAmount = selectedPack.credits;
            }

            await creditsAPI.buy(payload);

            if (paymentMethod === 'virement') {
                toast.show('Commande enregistrée! Vérifiez votre email pour les instructions de virement.', 'success');
            } else {
                toast.show('Paiement enregistré. En attente de validation par l\'administrateur.', 'success');
            }

            if (onSuccess) onSuccess();
            onClose();
        } catch (error) {
            console.error('Purchase error:', error);
            toast.show('Erreur lors de la commande', 'error');
        } finally {
            setLoading(false);
        }
    };

    const accent = isClassic ? 'blue' : 'violet';
    const accentGradient = isClassic ? 'from-blue-600 to-blue-700' : 'from-violet-600 to-indigo-600';

    return (
        <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${isClassic ? 'bg-gray-900/50' : 'bg-black/50 backdrop-blur-sm'}`}>
            <div className={`bg-white w-full max-w-3xl overflow-hidden relative ${isClassic ? 'rounded-xl shadow-xl border border-gray-200' : 'rounded-2xl shadow-2xl animate-fade-in-up'}`}>
                {/* Header */}
                <div className={`p-6 flex justify-between items-center ${isClassic ? 'bg-white border-b border-gray-100' : `bg-gradient-to-r ${accentGradient} text-white`}`}>
                    <div>
                        <h2 className={`font-bold ${isClassic ? 'text-2xl text-gray-900' : 'text-2xl text-white'}`}>
                            Crédits & Abonnements
                        </h2>
                        <p className={`text-sm mt-0.5 ${isClassic ? 'text-gray-500' : 'text-white/70'}`}>
                            Choisissez la formule adaptée à vos besoins
                        </p>
                    </div>
                    <button onClick={onClose} className={`${isClassic ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-50' : 'text-white/80 hover:text-white hover:bg-white/10'} rounded-full p-2 transition`}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* Active Plan Badge */}
                {activePlan?.activePlan && (
                    <div className="mx-6 mt-4 p-3 rounded-xl bg-green-50 border border-green-200 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <div className="flex-1">
                            <span className="text-sm font-bold text-green-800">
                                Plan {activePlan.activePlan === 'premium' ? 'Premium' : 'Basic'} actif
                            </span>
                            <span className="text-xs text-green-600 ml-2">
                                expire le {new Date(activePlan.planExpiresAt).toLocaleDateString('fr-FR')}
                            </span>
                        </div>
                        {activePlan.activePlan === 'basic' && (
                            <div className="text-xs font-medium text-green-700 bg-green-100 px-2 py-1 rounded-lg">
                                {activePlan.dailyViewsRemaining}/20 vues restantes aujourd'hui
                            </div>
                        )}
                    </div>
                )}

                <div className="p-6">
                    {step === 1 ? (
                        <>
                            {/* Tabs */}
                            <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
                                <button
                                    onClick={() => setActiveTab('plans')}
                                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all duration-200 ${activeTab === 'plans'
                                        ? `bg-white shadow-sm ${isClassic ? 'text-blue-600' : 'text-violet-600'}`
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    📋 Abonnements Mensuels
                                </button>
                                <button
                                    onClick={() => setActiveTab('credits')}
                                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all duration-200 ${activeTab === 'credits'
                                        ? `bg-white shadow-sm ${isClassic ? 'text-blue-600' : 'text-violet-600'}`
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    🪙 Packs Crédits
                                </button>
                            </div>

                            {/* Plans Tab */}
                            {activeTab === 'plans' && (
                                <div className="space-y-4">
                                    <div className="grid md:grid-cols-2 gap-5">
                                        {plans.map((plan) => (
                                            <div
                                                key={plan.id}
                                                onClick={() => handleSelectPack(plan)}
                                                className={`relative border-2 rounded-2xl p-6 transition-all cursor-pointer group ${plan.popular
                                                    ? (isClassic ? 'border-blue-500 shadow-lg shadow-blue-100' : 'border-violet-500 shadow-lg shadow-violet-100')
                                                    : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                                                }`}
                                            >
                                                {plan.popular && (
                                                    <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold text-white ${isClassic ? 'bg-blue-600' : 'bg-gradient-to-r from-violet-600 to-indigo-600'}`}>
                                                        ⭐ RECOMMANDÉ
                                                    </div>
                                                )}
                                                <div className="text-center mb-5">
                                                    <h3 className="text-lg font-extrabold text-gray-900 mb-1">{plan.name}</h3>
                                                    <div className="flex items-baseline justify-center gap-1">
                                                        <span className={`text-4xl font-black ${plan.popular ? (isClassic ? 'text-blue-600' : 'text-violet-600') : 'text-gray-900'}`}>
                                                            {plan.price}
                                                        </span>
                                                        <span className="text-gray-500 text-sm font-medium">DT{plan.period}</span>
                                                    </div>
                                                </div>

                                                <div className="space-y-2.5 mb-5">
                                                    {plan.features.map((f, i) => (
                                                        <div key={i} className="flex items-center gap-2.5 text-sm">
                                                            <svg className={`w-4 h-4 flex-shrink-0 ${plan.popular ? (isClassic ? 'text-blue-500' : 'text-violet-500') : 'text-green-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                            <span className="text-gray-700">{f}</span>
                                                        </div>
                                                    ))}
                                                    {plan.limitations.map((l, i) => (
                                                        <div key={`l-${i}`} className="flex items-center gap-2.5 text-sm">
                                                            <svg className="w-4 h-4 flex-shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                                            </svg>
                                                            <span className="text-gray-500">{l}</span>
                                                        </div>
                                                    ))}
                                                </div>

                                                <button className={`w-full py-3 font-bold rounded-xl transition-all text-sm ${plan.popular
                                                    ? `text-white ${isClassic ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-lg'} shadow-md`
                                                    : `${isClassic ? 'bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white' : 'bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white'}`
                                                }`}>
                                                    Choisir {plan.name}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-center text-xs text-gray-400 mt-3">
                                        Les abonnements sont activés manuellement après réception du paiement.
                                    </p>
                                </div>
                            )}

                            {/* Credits Tab */}
                            {activeTab === 'credits' && (
                                <div className="space-y-4">
                                    <p className="text-gray-500 text-center text-sm mb-2">Payez à la consultation. 5 crédits par vue de profil ou appel d'offre.</p>
                                    <div className="grid md:grid-cols-3 gap-5">
                                        {creditPacks.map((pack) => (
                                            <div
                                                key={pack.credits}
                                                onClick={() => handleSelectPack(pack)}
                                                className={`relative border-2 rounded-2xl p-5 transition-all cursor-pointer text-center group ${pack.popular
                                                    ? (isClassic ? 'border-blue-500 shadow-lg shadow-blue-50' : 'border-violet-500 shadow-lg shadow-violet-50')
                                                    : `border-gray-200 ${isClassic ? 'hover:border-blue-400' : 'hover:border-violet-400'} hover:shadow-md`
                                                }`}
                                            >
                                                {pack.popular && (
                                                    <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold text-white ${isClassic ? 'bg-blue-600' : 'bg-violet-600'}`}>
                                                        POPULAIRE
                                                    </div>
                                                )}
                                                <div className={`font-black text-3xl mb-1 transition-transform ${isClassic ? 'text-blue-600' : 'text-violet-600'} group-hover:scale-110`}>
                                                    {pack.credits}
                                                </div>
                                                <div className="text-gray-500 font-medium text-sm mb-3">Crédits</div>
                                                <div className="text-2xl font-bold text-gray-900 mb-1">{pack.price} DT</div>
                                                <div className="text-xs text-gray-400 mb-4">
                                                    = {Math.round(pack.credits / 5)} consultations
                                                </div>
                                                <button className={`w-full py-2.5 font-bold rounded-xl text-sm transition-colors ${isClassic ? 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white' : 'bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white'}`}>
                                                    Choisir
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="space-y-5">
                            <button onClick={() => setStep(1)} className={`text-sm flex items-center gap-1 ${isClassic ? 'text-gray-500 hover:text-blue-600' : 'text-gray-500 hover:text-violet-600'}`}>
                                ← Retour
                            </button>

                            {/* Selected Summary */}
                            <div className={`p-5 rounded-xl border flex justify-between items-center ${isClassic ? 'bg-blue-50 border-blue-100' : 'bg-violet-50 border-violet-100'}`}>
                                <div>
                                    <h3 className={`font-bold text-lg ${isClassic ? 'text-blue-900' : 'text-violet-900'}`}>
                                        {selectedPack.name || selectedPack.label}
                                    </h3>
                                    <p className={`text-sm ${isClassic ? 'text-blue-700' : 'text-violet-700'}`}>
                                        {selectedPack.credits ? `${selectedPack.credits} Crédits` : selectedPack.packType === 'plan_basic' ? '20 consultations/jour' : 'Accès illimité'}
                                    </p>
                                </div>
                                <div className={`text-3xl font-black ${isClassic ? 'text-blue-600' : 'text-violet-600'}`}>
                                    {selectedPack.price} DT
                                    {selectedPack.period && <span className="text-sm font-medium text-gray-500">{selectedPack.period}</span>}
                                </div>
                            </div>

                            {/* Payment Method */}
                            <h3 className="font-bold text-gray-800">Méthode de Paiement</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setPaymentMethod('carte')}
                                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMethod === 'carte' ? (isClassic ? 'border-blue-600 bg-blue-600 text-white shadow-lg' : 'border-violet-600 bg-violet-600 text-white shadow-lg') : (isClassic ? 'border-gray-200 hover:border-blue-300 text-gray-600' : 'border-gray-200 hover:border-violet-300 text-gray-600')}`}
                                >
                                    <span className="text-2xl">💳</span>
                                    <span className="font-bold text-sm">Carte Bancaire</span>
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('virement')}
                                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMethod === 'virement' ? (isClassic ? 'border-blue-600 bg-blue-600 text-white shadow-lg' : 'border-violet-600 bg-violet-600 text-white shadow-lg') : (isClassic ? 'border-gray-200 hover:border-blue-300 text-gray-600' : 'border-gray-200 hover:border-violet-300 text-gray-600')}`}
                                >
                                    <span className="text-2xl">🏦</span>
                                    <span className="font-bold text-sm">Virement</span>
                                </button>
                            </div>

                            {paymentMethod === 'carte' && (
                                <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-200 animate-fade-in">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">Numéro de carte</label>
                                        <input type="text" placeholder="0000 0000 0000 0000" className={`w-full px-4 py-2.5 border rounded-lg text-sm outline-none ${isClassic ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-violet-500'}`} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">Expiration</label>
                                            <input type="text" placeholder="MM/AA" className={`w-full px-4 py-2.5 border rounded-lg text-sm outline-none ${isClassic ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-violet-500'}`} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">CVC</label>
                                            <input type="text" placeholder="123" className={`w-full px-4 py-2.5 border rounded-lg text-sm outline-none ${isClassic ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-violet-500'}`} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">Titulaire de la carte</label>
                                        <input type="text" placeholder="Nom Prénom" className={`w-full px-4 py-2.5 border rounded-lg text-sm outline-none ${isClassic ? 'focus:ring-2 focus:ring-blue-500' : 'focus:ring-2 focus:ring-violet-500'}`} />
                                    </div>
                                </div>
                            )}

                            {paymentMethod === 'virement' && (
                                <div className={`p-4 rounded-xl text-sm ${isClassic ? 'bg-blue-50 text-blue-800 border border-blue-100' : 'bg-violet-50 text-violet-800 border border-violet-100'}`}>
                                    <p className="font-bold mb-1">📩 Instructions virement :</p>
                                    <p>Vous recevrez un email avec le RIB et la référence de commande à inclure dans le motif du virement.</p>
                                </div>
                            )}

                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className={`w-full py-4 text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-lg transition-all ${isClassic ? 'bg-blue-600 hover:bg-blue-700 hover:shadow-xl' : `bg-gradient-to-r ${accentGradient} hover:shadow-xl hover:scale-[1.02]`}`}
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                                        Traitement...
                                    </span>
                                ) : (
                                    `Confirmer — ${selectedPack.price} DT${selectedPack.period || ''}`
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BuyCreditsModal;
