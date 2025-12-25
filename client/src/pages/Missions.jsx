import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { missionsAPI } from '../services/api';
import { useToast } from '../components/ToastContext';
import { useTranslation } from 'react-i18next';
import BuyCreditsModal from '../components/BuyCreditsModal';
import Pagination from '../components/Pagination';

const Missions = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const toast = useToast();
    const [activeTab, setActiveTab] = useState('opportunities'); // 'opportunities' or 'talents' or 'my-missions'
    const [missions, setMissions] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        totalPages: 1,
        totalCount: 0
    });
    const [loading, setLoading] = useState(true);
    const [selectedMission, setSelectedMission] = useState(null);
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [userCredits, setUserCredits] = useState(0);

    const isCompany = user?.role === 'company' || user?.role === 'entreprise';
    const isTrainer = user?.role === 'trainer' || user?.role === 'formateur';
    const isAdminUser = user?.role === 'admin';
    const isStudent = user?.role === 'student';
    const isGuest = !user;

    const hasFullAccess = isCompany || isTrainer || isAdminUser;

    useEffect(() => {
        if (hasFullAccess) {
            fetchMissions();
            fetchCredits();
        }
    }, [activeTab, user, hasFullAccess, pagination.page]);

    const fetchMissions = async () => {
        try {
            setLoading(true);
            const source = activeTab === 'talents' ? 'trainer' : 'company';
            const res = await missionsAPI.getAll({ 
                source,
                page: pagination.page,
                limit: pagination.limit
            });
            setMissions(res.data.missions || []);
            if (res.data.pagination) {
                setPagination(prev => ({
                    ...prev,
                    totalPages: res.data.pagination.totalPages,
                    totalCount: res.data.pagination.totalCount
                }));
            }
        } catch (err) {
            console.error('Failed to fetch missions:', err);
            toast.show('Erreur lors du chargement des missions', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchCredits = async () => {
        try {
            if (user?.role === 'company') {
                const res = await api.get('/companies/profile');
                setUserCredits(res.data.company?.credits || res.data.credits || 0);
            } else if (user?.role === 'trainer' || user?.role === 'formateur') {
                const res = await api.get('/trainers/profile');
                setUserCredits(res.data.trainer?.credits || res.data.credits || 0);
            }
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
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30">
            {/* Animated Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-400/20 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Hero Section - Orange Theme */}
            <div className="relative bg-gradient-to-br from-orange-600 via-amber-700 to-yellow-800 overflow-hidden z-10">
                {/* Pattern Overlay */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}></div>
                </div>

                <div className="container mx-auto px-4 py-16 md:py-24 relative z-10 text-center">
                    <div className="inline-flex items-center px-5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold mb-6 shadow-xl">
                        🚀 {t('nav.missions', 'Missions')} & Talents
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
                        {t('missions.hero_title', 'Opportunités')} 
                        <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-orange-200 via-amber-200 to-yellow-200">
                            Professionnelles
                        </span>
                    </h1>
                    <p className="text-xl md:text-2xl text-orange-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
                        {t('missions.hero_subtitle', 'Connectez-vous aux meilleures opportunités de collaboration entre entreprises et formateurs experts.')}
                    </p>

                    <div className="flex justify-center flex-wrap gap-6 items-center">
                        {(isCompany || isTrainer) && (
                            <button 
                                onClick={() => setShowPublishModal(true)}
                                className="bg-white text-orange-900 px-10 py-4 rounded-2xl font-black text-lg hover:scale-105 transition-all shadow-2xl flex items-center gap-2 group"
                            >
                                <span className="group-hover:rotate-12 transition-transform">
                                    {isCompany ? "🚀" : "🎯"}
                                </span>
                                <span>{isCompany ? "Publier une mission" : "Publier mes compétences"}</span>
                            </button>
                        )}
                        
                        {(isCompany || isTrainer || isAdminUser) && (
                            <div
                                className="group relative flex items-center gap-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-400/20 backdrop-blur-xl px-6 py-4 rounded-2xl border border-amber-300/40 shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-amber-500/30"
                                onClick={() => setShowBuyCreditsModal(true)}
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-amber-400/10 via-orange-500/10 to-yellow-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform">
                                    <span className="text-2xl">💰</span>
                                </div>
                                <div className="relative z-10 text-left">
                                    <div className="text-2xl font-black text-white">{userCredits} pts</div>
                                    <div className="text-xs font-bold text-amber-200 uppercase tracking-widest">Mon Solde</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Wave Decoration */}
                <div className="absolute bottom-0 left-0 right-0">
                    <svg className="w-full h-20" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                        <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient-missions)" />
                        <defs>
                            <linearGradient id="wave-gradient-missions" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                                <stop offset="1" stopColor="rgb(248 250 252)" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

            {/* Content Section */}
            <div className="container mx-auto px-4 py-12 relative z-20">
                {isStudent || isGuest ? (
                    <div className="max-w-4xl mx-auto">
                        <div className="bg-white/80 backdrop-blur-xl border-2 border-indigo-100 rounded-[2.5rem] p-12 text-center shadow-2xl">
                            <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl rotate-12 group hover:rotate-0 transition-transform duration-500">
                                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h2 className="text-4xl font-black text-slate-900 mb-6 tracking-tight">
                                {t('missions.restricted_title', 'Accès Réservé')}
                            </h2>
                            <p className="text-slate-600 text-xl mb-10 leading-relaxed max-w-2xl mx-auto">
                                Cette section est exclusivement dédiée aux échanges entre <strong>Entreprises</strong> et <strong>Formateurs Experts</strong> pour la gestion des missions et opportunités.
                            </p>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                                {!user ? (
                                    <>
                                        <a href="/register?role=company" className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                                            S'inscrire Entreprise
                                        </a>
                                        <a href="/register?role=trainer" className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                                            S'inscrire Formateur
                                        </a>
                                        <a href="/login" className="md:col-span-2 px-8 py-4 bg-white text-indigo-600 border-2 border-indigo-600 rounded-2xl font-black text-lg hover:bg-slate-50 transition-all">
                                            Se connecter
                                        </a>
                                    </>
                                ) : (
                                    <>
                                        <div className="md:col-span-2 bg-indigo-50/50 p-6 rounded-2xl mb-6">
                                            <p className="text-indigo-900 font-bold mb-4">
                                                Vous êtes connecté en tant qu'étudiant. Les missions sont réservées aux profils professionnels.
                                            </p>
                                        </div>
                                        <button onClick={() => window.location.href = '/'} className="px-8 py-4 bg-white text-slate-600 border-2 border-slate-200 rounded-2xl font-black text-lg hover:bg-slate-50 transition-all">
                                            Retour à l'accueil
                                        </button>
                                        <button onClick={() => { localStorage.removeItem('token'); window.location.href = '/register'; }} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-lg">
                                            Changer de profil
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Navigation Tabs - Modern Style */}
                        <div className="flex flex-wrap justify-center gap-4 mb-12">
                            {[
                                { id: 'opportunities', icon: '💼', label: 'Missions Entreprises' },
                                { id: 'talents', icon: '👨‍🏫', label: 'Talents & Experts' },
                                { id: 'my-missions', icon: '📑', label: 'Mes Missions', role: true }
                            ].map((tab) => {
                                if (tab.role && !isCompany && !isTrainer) return null;
                                return (
                                    <button 
                                        key={tab.id}
                                        onClick={() => {
                                            setActiveTab(tab.id);
                                            setPagination(prev => ({ ...prev, page: 1 }));
                                        }}
                                        className={`px-8 py-4 rounded-2xl font-bold text-lg transition-all transform hover:scale-105 flex items-center gap-3 border-2 ${activeTab === tab.id 
                                            ? 'bg-gradient-to-r from-indigo-600 to-blue-700 text-white shadow-xl shadow-indigo-500/20 border-transparent' 
                                            : 'bg-white text-slate-600 border-slate-100 hover:border-indigo-200 shadow-sm'}`}
                                    >
                                        <span className="text-xl">{tab.icon}</span>
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="w-20 h-20 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin shadow-xl"></div>
                                <p className="mt-6 text-slate-500 font-black text-xl animate-pulse">Chargement des opportunités...</p>
                            </div>
                        ) : missions.length === 0 ? (
                            <div className="text-center py-24 bg-white/50 backdrop-blur-sm rounded-[3rem] border-4 border-dashed border-slate-200">
                                <div className="text-8xl mb-6 grayscale opacity-30">🔍</div>
                                <h3 className="text-3xl font-black text-slate-800">Aucune mission trouvée</h3>
                                <p className="text-slate-500 mt-2 font-medium text-lg">Soyez le premier à publier une opportunité !</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                    {missions.map(mission => (
                                        <div key={mission.id} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group overflow-hidden flex flex-col hover:-translate-y-2 duration-300">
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
                                <Pagination
                                    currentPage={pagination.page}
                                    totalPages={pagination.totalPages}
                                    totalCount={pagination.totalCount}
                                    onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                                    colorScheme="blue"
                                    itemLabel={activeTab === 'talents' ? 'talent' : 'mission'}
                                />
                            </>
                        )}
                    </>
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
