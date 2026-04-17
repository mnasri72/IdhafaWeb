import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api, { missionsAPI } from '../../services/api';
import { useToast } from '../../components/ToastContext';
import { useTranslation } from 'react-i18next';
import BuyCreditsModal from '../../components/BuyCreditsModal';
import Pagination from '../../components/Pagination';

const ClassicMissions = () => {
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

    const isCompany = user?.role === 'company' || user?.role === 'entreprise' || user?.role === 'organisme';
    const isTrainer = user?.role === 'trainer' || user?.role === 'formateur';
    const isAdminUser = user?.role === 'admin';
    const isStudent = user?.role === 'student';
    const isGuest = !user;

    const hasFullAccess = isCompany || isTrainer || isAdminUser;

    useEffect(() => {
        if (hasFullAccess) {
            fetchMissions();
            fetchCredits();
        } else {
            setLoading(false);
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
            if (user?.role === 'company' || user?.role === 'organisme') {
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

    if (isStudent || isGuest) {
        return (
            <div className="bg-gray-50 min-h-screen py-16 px-4">
                <div className="max-w-xl mx-auto">
                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl overflow-hidden">
                        <div className="h-3 bg-gradient-to-r from-orange-500 via-amber-600 to-yellow-600"></div>
                        <div className="p-10 text-center">
                            <div className="w-20 h-20 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-sm">
                                <svg className="w-10 h-10 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-extrabold text-gray-900 mb-4">Missions & Talents</h2>
                            <p className="text-gray-500 mb-8 leading-relaxed">
                                Cette section est exclusivement dédiée aux échanges professionnels entre Entreprises et Formateurs Experts pour la gestion des opportunités.
                            </p>
                            <div className="flex flex-col gap-3">
                                {!user ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                                        <a href="/register?role=company" className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                                            S'inscrire Entreprise
                                        </a>
                                        <a href="/register?role=trainer" className="px-6 py-3 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all">
                                            S'inscrire Formateur
                                        </a>
                                    </div>
                                ) : (
                                    <div className="p-4 bg-orange-50 rounded-xl mb-4 text-sm text-orange-800 font-medium">
                                        Accès réservé aux comptes professionnels.
                                    </div>
                                )}
                                <a href="/" className="text-indigo-600 font-semibold hover:text-indigo-700 transition-colors">
                                    ← Retour à l'accueil
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white min-h-screen">
            {/* ═══════════════ Hero Header ═══════════════ */}
            <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #7c2d12 0%, #9a3412 40%, #c2410c 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(251,146,60,.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(249,115,22,.3) 0%, transparent 40%)' }}></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                    <svg className="w-5 h-5 text-orange-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                </div>
                                <span className="text-xs font-semibold text-orange-200 uppercase tracking-wider">Missions</span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Missions & Expertises</h1>
                            <p className="text-orange-100 text-lg max-w-2xl">Trouvez les meilleures opportunités de collaboration ou proposez vos compétences aux entreprises.</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-white shadow-xl">
                                <div className="text-2xl font-black">{userCredits} pts</div>
                                <div className="text-[10px] font-bold text-orange-200 uppercase tracking-widest text-center">Mon Solde</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════════════ Action Bar ═══════════════ */}
            <div className="border-b border-gray-200 bg-gray-50/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                         {[
                            { id: 'opportunities', label: '💼 Missions Entreprises' },
                            { id: 'talents', label: '👨‍🏫 Talents & Experts' },
                            { id: 'my-missions', label: '📑 Mes Annonces' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => { setActiveTab(tab.id); setPagination(prev => ({ ...prev, page: 1 })); }}
                                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === tab.id
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                    : 'bg-white text-gray-600 border border-gray-100 hover:border-gray-200 shadow-sm'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    {(isCompany || isTrainer) && (
                        <button
                            onClick={() => setShowPublishModal(true)}
                            className="w-full md:w-auto px-6 py-2.5 bg-orange-600 text-white font-bold rounded-xl hover:bg-orange-700 transition-all shadow-lg shadow-orange-100 flex items-center justify-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                            {isCompany ? 'Publier une mission' : 'Publier mes compétences'}
                        </button>
                    )}
                </div>
            </div>

            {/* ═══════════════ Content ═══════════════ */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-24">
                        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="mt-4 text-gray-500 font-bold">Chargement des opportunités...</p>
                    </div>
                ) : missions.length === 0 ? (
                    <div className="text-center py-24 bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-200">
                        <div className="text-6xl mb-4 grayscale opacity-30">📂</div>
                        <h3 className="text-xl font-bold text-gray-900">Aucune annonce disponible</h3>
                        <p className="text-gray-500 mt-2">Soyez le premier à publier dans cette section !</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {missions.map(mission => (
                                <div key={mission.id} className="bg-white rounded-2xl border border-gray-200 hover:shadow-xl hover:border-orange-100 transition-all duration-300 overflow-hidden flex flex-col group">
                                    <div className="p-6 flex-1">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-xl overflow-hidden border border-gray-50">
                                                    {mission.logo_url || mission.trainer_avatar ? (
                                                        <img src={mission.logo_url || mission.trainer_avatar} alt="Logo" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span>{mission.source === 'trainer' ? '👨‍🏫' : '🏢'}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-sm text-gray-900 line-clamp-1">
                                                        {mission.source === 'trainer' ? `${mission.trainer_first_name} ${mission.trainer_last_name}` : (mission.company_name || 'Anonyme')}
                                                    </h4>
                                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{new Date(mission.created_at).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black tracking-widest uppercase ${mission.source === 'trainer' ? 'bg-orange-50 text-orange-600' : 'bg-indigo-50 text-indigo-600'}`}>
                                                {mission.source === 'trainer' ? 'Talent' : 'Mission'}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-extrabold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">{mission.title}</h3>
                                        <p className="text-gray-500 text-sm line-clamp-3 mb-4">{mission.description}</p>

                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {mission.tags && mission.tags.slice(0, 3).map((tag, i) => (
                                                <span key={i} className="px-2 py-0.5 bg-gray-50 text-gray-500 rounded text-[10px] uppercase font-black tracking-tighter">
                                                    #{tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                                        <div className="flex items-center gap-1.5 text-gray-500 text-xs font-bold">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                            {mission.location || 'Remote'}
                                        </div>
                                        <button
                                            onClick={() => setSelectedMission(mission)}
                                            className="text-indigo-600 font-black text-sm flex items-center gap-1 group-hover:gap-2 transition-all"
                                        >
                                            Détails <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-10">
                            <Pagination
                                currentPage={pagination.page}
                                totalPages={pagination.totalPages}
                                totalCount={pagination.totalCount}
                                onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                                colorScheme="blue"
                                itemLabel={activeTab === 'talents' ? 'talent' : 'mission'}
                            />
                        </div>
                    </>
                )}
            </div>

            {/* Detail Modal */}
            {selectedMission && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setSelectedMission(null)}></div>
                    <div className="bg-white rounded-3xl shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-8 overflow-y-auto">
                            <div className="flex justify-between items-start mb-8">
                                <div className="flex items-center gap-5">
                                    <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center text-3xl overflow-hidden border border-gray-100">
                                        {selectedMission.logo_url || selectedMission.trainer_avatar ? (
                                            <img src={selectedMission.logo_url || selectedMission.trainer_avatar} alt="Logo" className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{selectedMission.source === 'trainer' ? '👨‍🏫' : '🏢'}</span>
                                        )}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-gray-900 leading-tight mb-1">{selectedMission.title}</h2>
                                        <p className="text-indigo-600 font-bold text-sm">{selectedMission.source === 'trainer' ? `${selectedMission.trainer_first_name} ${selectedMission.trainer_last_name}` : selectedMission.company_name}</p>
                                    </div>
                                </div>
                                <button onClick={() => setSelectedMission(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors group">
                                    <svg className="w-6 h-6 text-gray-400 group-hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                            </div>

                            <div className="space-y-8">
                                <div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3">Description du projet</h4>
                                    <p className="text-gray-700 leading-relaxed font-medium whitespace-pre-wrap">{selectedMission.description}</p>
                                </div>

                                {selectedMission.requirements && (
                                    <div>
                                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3">Compétences / Exigences</h4>
                                        <p className="text-gray-700 leading-relaxed font-medium">{selectedMission.requirements}</p>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                     <div className="bg-gray-50 p-5 rounded-2xl">
                                        <span className="block text-[10px] text-gray-400 uppercase font-black mb-1">Localisation</span>
                                        <span className="text-gray-900 font-bold">{selectedMission.location || 'Remote'}</span>
                                    </div>
                                    <div className="bg-gray-50 p-5 rounded-2xl">
                                        <span className="block text-[10px] text-gray-400 uppercase font-black mb-1">Impact / Budget</span>
                                        <span className="text-gray-900 font-bold">{selectedMission.compensation || 'À discuter'}</span>
                                    </div>
                                </div>

                                {selectedMission.is_unlocked ? (
                                    <div className="bg-emerald-50 border-2 border-emerald-100 p-8 rounded-[2rem]">
                                        <h4 className="text-emerald-900 font-black mb-6 flex items-center gap-2">
                                            <span>📞 Coordonnées de contact</span>
                                            <span className="bg-emerald-200/50 text-emerald-700 text-[10px] px-2 py-1 rounded uppercase tracking-wider font-black">Validé</span>
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <a href={`mailto:${selectedMission.contact_email}`} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-colors group shadow-sm">
                                                <span className="text-emerald-600 text-xl group-hover:scale-110 transition-transform">📧</span>
                                                <span className="text-gray-700 font-bold">{selectedMission.contact_email}</span>
                                            </a>
                                            {selectedMission.contact_phone && (
                                                <a href={`tel:${selectedMission.contact_phone}`} className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-colors group shadow-sm">
                                                    <span className="text-emerald-600 text-xl group-hover:scale-110 transition-transform">📱</span>
                                                    <span className="text-gray-700 font-bold">{selectedMission.contact_phone}</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center p-10 bg-gray-50 rounded-[2rem] border-2 border-dashed border-gray-200">
                                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">🔓</div>
                                        <h4 className="text-lg font-bold text-gray-900 mb-2">Accès aux coordonnées</h4>
                                        <p className="text-gray-500 mb-8 max-w-xs mx-auto text-sm">Débloquez les informations de contact pour interagir directement avec cette annonce.</p>
                                        <button
                                            onClick={() => handleUnlock(selectedMission.id)}
                                            disabled={modalLoading}
                                            className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-2 mx-auto disabled:opacity-50"
                                        >
                                            {modalLoading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Débloquer (5 Crédits)'}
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
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowPublishModal(false)}></div>
                    <div className="bg-white rounded-[2rem] shadow-2xl relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto">
                        <div className="p-10">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-black text-gray-900">{isCompany ? 'Nouvelle Mission' : 'Mes Compétences'}</h2>
                                <button onClick={() => setShowPublishModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                            </div>

                            <form onSubmit={handlePublish} className="space-y-5">
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Titre de l'annonce</label>
                                    <input name="title" required className="w-full px-5 py-3.5 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-600 outline-none transition-all font-bold" placeholder={isCompany ? "ex: Développeur React Fullstack" : "ex: Formateur Expert en Cyber-sécurité"} />
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Détails</label>
                                    <textarea name="description" required rows="4" className="w-full px-5 py-3.5 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-600 outline-none transition-all font-medium" placeholder="Parlez-nous de votre projet ou de votre parcours..."></textarea>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Localisation</label>
                                        <input name="location" className="w-full px-5 py-3.5 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-600 outline-none transition-all font-bold" placeholder="ex: Tunis, Remote..." />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Budget / Rémun.</label>
                                        <input name="compensation" className="w-full px-5 py-3.5 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-600 outline-none transition-all font-bold" placeholder="ex: 500 DT / jour" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Tags (séparés par virgules)</label>
                                    <input name="tags" className="w-full px-5 py-3.5 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-600 outline-none transition-all font-bold" placeholder="ex: react, nodejs, coaching..." />
                                </div>
                                <div className="flex items-center gap-3 py-3 px-4 bg-gray-50 rounded-2xl">
                                    <input type="checkbox" name="is_remote" id="is_remote" className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
                                    <label htmlFor="is_remote" className="text-xs font-black text-gray-700 uppercase tracking-wider cursor-pointer">Disponible à distance</label>
                                </div>

                                <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                                    <div className="text-[10px] font-black uppercase tracking-widest">
                                        {isCompany ? (
                                            <span className="text-emerald-600">Offre Gratuite</span>
                                        ) : (
                                            <span className="text-orange-600">Coût: 10 crédits</span>
                                        )}
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={modalLoading}
                                        className="bg-indigo-600 text-white px-10 py-3.5 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-2 disabled:opacity-50"
                                    >
                                        {modalLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Publier'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {showBuyCreditsModal && (
                <BuyCreditsModal
                    onClose={() => setShowBuyCreditsModal(false)}
                    onSuccess={() => fetchCredits()}
                />
            )}
        </div>
    );
};

export default ClassicMissions;
