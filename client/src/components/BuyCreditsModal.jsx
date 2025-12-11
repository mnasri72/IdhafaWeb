import { useState } from 'react';
import { abonnementAPI } from '../services/api';
import { useToast } from './ToastContext';
import { useNavigate } from 'react-router-dom';

const BuyCreditsModal = ({ onClose, onSuccess }) => {
    const toast = useToast();
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Select Pack, 2: Payment Method
    const [selectedPack, setSelectedPack] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('virement');
    const [loading, setLoading] = useState(false);

    const packs = [
        { credits: 250, price: 100, label: 'Pack Découverte' },
        { credits: 500, price: 180, label: 'Pack Pro' },
        { credits: 1000, price: 250, label: 'Pack Enterprise' }
    ];

    const handleSelectPack = (pack) => {
        setSelectedPack(pack);
        setStep(2);
    };

    const handleSubmit = async () => {
        if (!selectedPack) return;
        setLoading(true);

        try {
            // Unify logic: Both Virement and Card create a PENDING order
            await abonnementAPI.finalizeOffline({
                packType: 'credits',
                creditAmount: selectedPack.credits,
                paymentMethod: paymentMethod // 'virement' or 'carte'
            });

            if (paymentMethod === 'virement') {
                toast.show('Commande enregistrée! Vérifiez votre email pour les instructions de virement.', 'success');
            } else {
                toast.show('Paiement par carte enregistré. En attente de validation par l\'administrateur.', 'success');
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden relative animate-fade-in-up">
                {/* Header */}
                <div className="bg-gradient-to-r from-violet-600 to-indigo-600 p-6 text-white flex justify-between items-center">
                    <h2 className="text-2xl font-bold">Acheter des Crédits</h2>
                    <button onClick={onClose} className="text-white/80 hover:text-white hover:bg-white/10 rounded-full p-2 transition">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="p-8">
                    {step === 1 ? (
                        <div className="space-y-6">
                            <p className="text-gray-600 text-center text-lg">Choisissez un pack de crédits adapté à vos besoins.</p>
                            <div className="grid md:grid-cols-3 gap-6">
                                {packs.map((pack) => (
                                    <div
                                        key={pack.credits}
                                        onClick={() => handleSelectPack(pack)}
                                        className="border-2 border-gray-100 rounded-xl p-6 hover:border-violet-500 hover:shadow-lg hover:scale-105 transition-all cursor-pointer text-center group"
                                    >
                                        <div className="text-violet-600 font-black text-3xl mb-2 group-hover:scale-110 transition-transform">{pack.credits}</div>
                                        <div className="text-gray-500 font-medium mb-4">Crédits</div>
                                        <div className="text-2xl font-bold text-gray-900 mb-1">{pack.price} DT</div>
                                        <button className="w-full mt-4 py-2 bg-violet-50 text-violet-700 font-bold rounded-lg group-hover:bg-violet-600 group-hover:text-white transition-colors">
                                            Choisir
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <button onClick={() => setStep(1)} className="text-sm text-gray-500 hover:text-violet-600 mb-4 flex items-center gap-1">
                                ← Retour aux packs
                            </button>

                            <div className="bg-violet-50 p-6 rounded-xl border border-violet-100 flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-violet-900 text-lg">{selectedPack.label}</h3>
                                    <p className="text-violet-700">{selectedPack.credits} Crédits</p>
                                </div>
                                <div className="text-3xl font-black text-violet-600">{selectedPack.price} DT</div>
                            </div>

                            <h3 className="font-bold text-gray-800">Méthode de Paiement</h3>
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <button
                                    onClick={() => setPaymentMethod('carte')}
                                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMethod === 'carte' ? 'border-violet-600 bg-violet-600 text-white shadow-lg' : 'border-gray-200 hover:border-violet-300 text-gray-600'}`}
                                >
                                    <span className="text-2xl">💳</span>
                                    <span className="font-bold">Carte Bancaire</span>
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('virement')}
                                    className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMethod === 'virement' ? 'border-violet-600 bg-violet-600 text-white shadow-lg' : 'border-gray-200 hover:border-violet-300 text-gray-600'}`}
                                >
                                    <span className="text-2xl">🏦</span>
                                    <span className="font-bold">Virement</span>
                                </button>
                            </div>

                            {paymentMethod === 'carte' && (
                                <div className="space-y-4 mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200 animate-fade-in">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de carte</label>
                                        <input type="text" placeholder="0000 0000 0000 0000" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Expiration</label>
                                            <input type="text" placeholder="MM/AA" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">CVC</label>
                                            <input type="text" placeholder="123" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Titulaire de la carte</label>
                                        <input type="text" placeholder="Nom Prénom" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                    </div>
                                </div>
                            )}

                            {paymentMethod === 'virement' && (
                                <div className="bg-blue-50 p-4 rounded-lg mb-6 text-sm text-blue-800">
                                    <p className="font-bold mb-1">Instructions virement :</p>
                                    <p>Vous recevrez un email avec le RIB et la référence de commande à inclure dans le motif.</p>
                                </div>
                            )}

                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                            >
                                {loading ? 'Traitement...' : `Payer ${selectedPack.price} DT`}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BuyCreditsModal;
