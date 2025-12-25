import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { missionsAPI } from '../services/api';
import { useToast } from '../components/ToastContext';
import BuyCreditsModal from '../components/BuyCreditsModal';

const Missions = () => {
    const { user } = useAuth();
    const toast = useToast();
    const [activeTab, setActiveTab] = useState('opportunities'); // 'opportunities' or 'talents' or 'my-missions'
    const [missions, setMissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedMission, setSelectedMission] = useState(null);
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [userCredits, setUserCredits] = useState(0);

    const isCompany = user?.role === 'company';
    const isTrainer = user?.role === 'trainer';

    useEffect(() => {
        fetchMissions();
        if (user) {
            fetchCredits();
        }
    }, [activeTab, user]);

    const fetchMissions = async () => {
        try {
            setLoading(true);
            const source = activeTab === 'talents' ? 'trainer' : 'company';
            const res = await missionsAPI.getAll({ source });
            setMissions(res.data.missions || []);
        } catch (err) {
            console.error('Failed to fetch missions:', err);
            toast.show('Erreur lors du chargement des missions', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchCredits = async () => {
        try {
            const res = await missionsAPI.getMyMissions();
            setUserCredits(res.data.credits || 0);
        } catch (err) {
            console.error('Failed to fetch credits:', err);
        }
    };

    const handlePublish = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            title: formData.get('title'),
            description: formData.get('description'),
            location: formData.get('location'),
            is_remote: formData.get('is_remote') === 'on',
            tags: formData.get('tags').split(',').map(t => t.trim()).filter(Boolean),
            requirements: formData.get('requirements'),
            compensation: formData.get('compensation')
        };

        try {
            setModalLoading(true);
            await missionsAPI.create(data);
            toast.show(isCompany ? 'Mission publiée avec succès' : 'Compétences publiées avec succès', 'success');
            setShowPublishModal(false);
            fetchMissions();
            fetchCredits();
        } catch (err) {
            console.error('Publish error:', err);
            if (err.response?.status === 403 && err.response?.data?.requiresCredits) {
                setShowBuyCreditsModal(true);
            }
            toast.show(err.response?.data?.error || 'Erreur lors de la publication', 'error');
        } finally {
            setModalLoading(false);
        }
    };

    const handleUnlock = async (id) => {
        try {
            setModalLoading(true);
            const res = await missionsAPI.getById(id);
            setSelectedMission(res.data.mission);
            toast.show('Détails débloqués !', 'success');
            fetchCredits();
        } catch (err) {
            console.error('Unlock error:', err);
            if (err.response?.status === 403 && err.response?.data?.requiresCredits) {
                setShowBuyCreditsModal(true);
            }
            toast.show(err.response?.data?.error || 'Erreur lors du déblocage', 'error');
        } finally {
            setModalLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Hero Section */}
            <div className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 py-16 text-white relative overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>
                </div>
                <div className="container mx-auto px-4 text-center relative z-10">
                    <h1 className="text-5xl font-black mb-4 tracking-tight">Missions & Talents</h1>
                    <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto font-light">
                        Connectez-vous aux meilleures opportunités de collaboration entre entreprises et formateurs experts.
                    </p>
                    
                    <div className="flex justify-center flex-wrap gap-4">
                        {(isCompany || isTrainer) && (
                            <button 
                                onClick={() => setShowPublishModal(true)}
                                className="bg-white text-indigo-900 px-8 py-3 rounded-xl font-bold hover:scale-105 transition-all shadow-xl flex items-center gap-2"
                            >
                                <span>{isCompany ? "🚀 Publier une mission" : "🎯 Publier mes compétences"}</span>
                            </button>
                        )}
                        <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-xl border border-white/20 flex items-center gap-2">
                             <span className="text-indigo-200">💰 Mon Solde:</span>
                             <span className="font-bold">{userCredits} Crédits</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="container mx-auto px-4 -mt-8 relative z-20">
                <div className="bg-white rounded-2xl shadow-xl p-2 flex flex-wrap justify-center gap-2 max-w-fit mx-auto border border-slate-100">
                    <button 
                        onClick={() => setActiveTab('opportunities')}
                        className={`px-6 md:px-8 py-3 rounded-xl font-semibold transition-all ${activeTab === 'opportunities' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                        💼 Missions Entreprises
                    </button>
                    <button 
                        onClick={() => setActiveTab('talents')}
                        className={`px-6 md:px-8 py-3 rounded-xl font-semibold transition-all ${activeTab === 'talents' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                        👨‍🏫 Talents & Experts
                    </button>
                    {(isCompany || isTrainer) && (
                        <button 
                            onClick={() => setActiveTab('my-missions')}
                            className={`px-6 md:px-8 py-3 rounded-xl font-semibold transition-all ${activeTab === 'my-missions' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                            📑 Mes Missions
                        </button>
                    )}
                </div>
            </div>

            {/* Content Section */}
            <div className="container mx-auto px-4 py-12">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="mt-4 text-slate-500 font-medium">Chargement des missions...</p>
                    </div>
                ) : missions.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                        <div className="text-6xl mb-4">🔍</div>
                        <h3 className="text-2xl font-bold text-slate-800">Aucune mission trouvée</h3>
                        <p className="text-slate-500 mt-2">Soyez le premier à publier une opportunité !</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {missions.map(mission => (
                            <div key={mission.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden flex flex-col">
                                <div className="p-6 flex-1">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-xl overflow-hidden">
                                                {mission.logo_url || mission.trainer_avatar ? (
                                                    <img src={mission.logo_url || mission.trainer_avatar} alt="Logo" className="w-full h-full object-cover" />
                                                ) : (
                                                    <span>{mission.source === 'trainer' ? '👨‍🏫' : '🏢'}</span>
                                                )}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-900 line-clamp-1">{mission.source === 'trainer' ? `${mission.trainer_first_name} ${mission.trainer_last_name}` : (mission.company_name || 'Entreprise')}</h4>
                                                <p className="text-xs text-slate-500">{new Date(mission.created_at).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${mission.source === 'trainer' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {mission.source === 'trainer' ? 'TALENT' : 'MISSION'}
                                        </div>
                                    </div>
                                    
                                    <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-indigo-600 transition-colors">{mission.title}</h3>
                                    <p className="text-slate-600 text-sm line-clamp-3 mb-4">{mission.description}</p>
                                    
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {mission.tags && mission.tags.slice(0, 3).map((tag, i) => (
                                            <span key={i} className="px-2 py-1 bg-slate-50 text-slate-500 rounded-md text-[10px] uppercase font-bold tracking-wider">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                                        <span className="text-base">📍</span>
                                        <span>{mission.location || 'Remote'}</span>
                                    </div>
                                    <button 
                                        onClick={() => setSelectedMission(mission)}
                                        className="text-indigo-600 font-bold text-sm hover:underline"
                                    >
                                        Voir détails →
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Detail Modal */}
            {selectedMission && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedMission(null)}></div>
                    <div className="bg-white rounded-3xl shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-8">
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl overflow-hidden">
                                        {selectedMission.logo_url || selectedMission.trainer_avatar ? (
                                            <img src={selectedMission.logo_url || selectedMission.trainer_avatar} alt="Logo" className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{selectedMission.source === 'trainer' ? '👨‍🏫' : '🏢'}</span>
                                        )}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900">{selectedMission.title}</h2>
                                        <p className="text-slate-500">{selectedMission.source === 'trainer' ? `${selectedMission.trainer_first_name} ${selectedMission.trainer_last_name}` : selectedMission.company_name}</p>
                                    </div>
                                </div>
                                <button onClick={() => setSelectedMission(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Description</h4>
                                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{selectedMission.description}</p>
                                </div>

                                {selectedMission.requirements && (
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Exigences</h4>
                                        <p className="text-slate-700 leading-relaxed">{selectedMission.requirements}</p>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl">
                                    <div>
                                        <span className="block text-xs text-slate-400 uppercase font-bold">Localisation</span>
                                        <span className="text-slate-900 font-semibold">{selectedMission.location || 'Remote'}</span>
                                    </div>
                                    <div>
                                        <span className="block text-xs text-slate-400 uppercase font-bold">Rémunération</span>
                                        <span className="text-slate-900 font-semibold">{selectedMission.compensation || 'À discuter'}</span>
                                    </div>
                                </div>

                                {selectedMission.is_unlocked ? (
                                    <div className="bg-emerald-50 border-2 border-emerald-100 p-6 rounded-2xl">
                                        <h4 className="text-emerald-900 font-bold mb-4 flex items-center gap-2">
                                            <span>📞 Coordonnées de contact</span>
                                            <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-0.5 rounded uppercase">Débloqué</span>
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <a href={`mailto:${selectedMission.contact_email}`} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-emerald-100 hover:border-emerald-300 transition-colors">
                                                <span className="text-emerald-600">📧</span>
                                                <span className="text-slate-700 font-medium">{selectedMission.contact_email}</span>
                                            </a>
                                            {selectedMission.contact_phone && (
                                                <a href={`tel:${selectedMission.contact_phone}`} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-emerald-100 hover:border-emerald-300 transition-colors">
                                                    <span className="text-emerald-600">📱</span>
                                                    <span className="text-slate-700 font-medium">{selectedMission.contact_phone}</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center p-8 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                        <p className="text-slate-600 mb-6">Les coordonnées sont masquées. Débloquez-les pour 5 crédits.</p>
                                        <button 
                                            onClick={() => handleUnlock(selectedMission.id)}
                                            disabled={modalLoading}
                                            className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg flex items-center gap-2 mx-auto disabled:opacity-50"
                                        >
                                            {modalLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : '🔓 Débloquer (5 Crédits)'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Publish Modal */}
            {showPublishModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowPublishModal(false)}></div>
                    <div className="bg-white rounded-3xl shadow-2xl relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto">
                        <div className="p-8">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-black text-slate-900">{isCompany ? 'Nouvelle Mission' : 'Mes Compétences'}</h2>
                                <button onClick={() => setShowPublishModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                            </div>

                            <form onSubmit={handlePublish} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Titre</label>
                                    <input name="title" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none transition-all" placeholder={isCompany ? "ex: Développeur React Fullstack" : "ex: Formateur Expert en Cyber-sécurité"} />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Description</label>
                                    <textarea name="description" required rows="4" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none transition-all" placeholder="Détails de l'offre ou de vos compétences..."></textarea>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1">Localisation</label>
                                        <input name="location" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none transition-all" placeholder="ex: Tunis, France..." />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-1">Budget / Rémunération</label>
                                        <input name="compensation" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none transition-all" placeholder="ex: 500€ / jour" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Tags (séparés par des virgules)</label>
                                    <input name="tags" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none transition-all" placeholder="ex: react, nodejs, formation..." />
                                </div>
                                <div className="flex items-center gap-2 py-2">
                                    <input type="checkbox" name="is_remote" id="is_remote" className="w-4 h-4 text-indigo-600" />
                                    <label htmlFor="is_remote" className="text-sm font-medium text-slate-700">Travail à distance</label>
                                </div>
                                
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                                    <div className="text-xs text-slate-500">
                                        {isCompany ? (
                                            <span className="text-emerald-600 font-bold">Gratuit pour les entreprises</span>
                                        ) : (
                                            <span className="text-amber-600 font-bold">Coût: 10 crédits</span>
                                        )}
                                    </div>
                                    <button 
                                        type="submit"
                                        disabled={modalLoading}
                                        className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                                    >
                                        {modalLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Publier maintenant'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {showBuyCreditsModal && (
                <BuyCreditsModal 
                    isOpen={showBuyCreditsModal} 
                    onClose={() => setShowBuyCreditsModal(false)} 
                />
            )}
        </div>
    );
};

export default Missions;
