import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api, { trainersAPI, trainingsAPI } from '../../services/api';
import { tunisianCities } from '../../data/tunisianCities';
import TrainerProfileModal from '../../components/TrainerProfileModal';
import LockedTrainerProfileModal from '../../components/LockedTrainerProfileModal';
import SendCollaborationRequestModal from '../../components/SendCollaborationRequestModal';
import BuyCreditsModal from '../../components/BuyCreditsModal';
import Pagination from '../../components/Pagination';
import { useToast } from '../../components/ToastContext';
import { useTranslation } from 'react-i18next';
import AutocompleteInput from '../../components/AutocompleteInput';

const ClassicTrainers = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const toast = useToast();

    const [trainers, setTrainers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTrainer, setSelectedTrainer] = useState(null);
    const [selectedTrainerReviews, setSelectedTrainerReviews] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showLockedModal, setShowLockedModal] = useState(false);
    const [showCollaborationModal, setShowCollaborationModal] = useState(false);
    const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
    const [credits, setCredits] = useState(0);

    const [filters, setFilters] = useState({
        specialty: '',
        region: '',
        search: '',
        category: '',
    });

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        totalPages: 1
    });

    const [categories, setCategories] = useState([]);
    const isCompany = user?.role === 'company' || user?.role === 'organisme';
    const isTrainer = user?.role === 'trainer' || user?.role === 'formateur';
    const isAdmin = user?.role === 'admin';
    const hasAccess = isCompany || isTrainer || isAdmin;

    useEffect(() => {
        if (hasAccess) {
            fetchCategories();
            fetchTrainers();
            fetchCredits();
        } else {
            setLoading(false);
        }
    }, [filters.specialty, filters.region, filters.search, filters.category, pagination.page, hasAccess]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const trainerId = params.get('id');
        if (trainerId && hasAccess) {
            setTimeout(() => handleOpenTrainer(trainerId), 500);
        }
    }, [hasAccess]);

    const fetchCategories = async () => {
        try {
            const res = await trainingsAPI.getCategories();
            setCategories(res.data.categories || []);
        } catch (err) { }
    };

    const fetchTrainers = async () => {
        try {
            setLoading(true);
            const res = await trainersAPI.getAll({ ...filters, page: pagination.page, limit: pagination.limit });
            setTrainers(res.data.trainers || []);
            setPagination(prev => ({ ...prev, totalPages: res.data.pagination.totalPages }));
        } catch (err) {
            toast.show('Erreur lors du chargement des formateurs', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchCredits = async () => {
        try {
            if (isCompany) {
                const res = await api.get('/companies/profile');
                setCredits(res.data.company?.credits || res.data.credits || 0);
            } else if (isTrainer) {
                const res = await api.get('/trainers/profile');
                setCredits(res.data.trainer?.credits || res.data.credits || 0);
            }
        } catch (err) { }
    };

    const handleOpenTrainer = async (trainerId) => {
        try {
            const res = await trainersAPI.getById(trainerId);
            // API returns { trainer: {...}, reviews: [...], accessInfo: {...} }
            const trainerObj = res.data.trainer || res.data;
            setSelectedTrainer(trainerObj);
            setSelectedTrainerReviews(res.data.reviews || []);
            setShowModal(true);
        } catch (err) {
            if (err.response?.status === 403) {
                const errorData = err.response.data;
                if (errorData.requiresCredits || (errorData.accessDeniedReason && errorData.accessDeniedReason.includes('Solde insuffisant'))) {
                    setShowBuyCreditsModal(true);
                } else {
                    toast.show(errorData.error || 'Accès refusé', 'error');
                }
            } else {
                toast.show('Erreur lors du chargement du profil', 'error');
            }
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    if (!hasAccess) {
        return (
            <div className="bg-gray-50 min-h-screen py-16 px-4">
                <div className="max-w-xl mx-auto">
                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl overflow-hidden">
                        <div className="h-3 bg-gradient-to-r from-rose-500 via-purple-600 to-indigo-600"></div>
                        <div className="p-10 text-center">
                            <div className="w-20 h-20 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-sm">
                                <svg className="w-10 h-10 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-extrabold text-gray-900 mb-4">Espace Experts</h2>
                            <p className="text-gray-500 mb-8 leading-relaxed">
                                L'accès à l'annuaire des formateurs est exclusivement réservé aux entreprises et aux experts partenaires.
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
                                    <div className="p-4 bg-rose-50 rounded-xl mb-4 text-sm text-rose-800 font-medium">
                                        Votre profil actuel ne permet pas d'accéder à cette section.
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
            <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #4c0519 0%, #881337 40%, #be123c 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(244,63,94,.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(225,29,72,.3) 0%, transparent 40%)' }}></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                    <svg className="w-5 h-5 text-rose-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                </div>
                                <span className="text-xs font-semibold text-rose-200 uppercase tracking-wider">Annuaire</span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Experts & Formateurs</h1>
                            <p className="text-rose-100 text-lg max-w-2xl">Collaborez avec les meilleurs talents pour vos projets de formation et de développement.</p>
                        </div>
                        <div className="flex items-center gap-4">
                             <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-white shadow-xl">
                                <div className="text-2xl font-black">{credits} pts</div>
                                <div className="text-[10px] font-bold text-rose-200 uppercase tracking-widest text-center">Mon Solde</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Filters Sidebar */}
                    <aside className="lg:w-72 flex-shrink-0">
                        <div className="bg-white border border-gray-200 rounded-[2rem] p-8 sticky top-24 shadow-sm">
                             <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center justify-between">
                                Filtres
                                <button onClick={() => setFilters({ specialty: '', region: '', search: '', category: '' })} className="text-xs font-bold text-indigo-600 hover:underline">Reset</button>
                            </h2>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Recherche</label>
                                    <AutocompleteInput
                                        value={filters.search}
                                        onChange={(val) => handleFilterChange('search', val)}
                                        placeholder="Nom, mot-clé..."
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Ville</label>
                                    <select
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={filters.region}
                                        onChange={(e) => handleFilterChange('region', e.target.value)}
                                    >
                                        <option value="">Toutes les villes</option>
                                        {tunisianCities.map(city => <option key={city} value={city}>{city}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Catégorie</label>
                                    <select
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={filters.category}
                                        onChange={(e) => handleFilterChange('category', e.target.value)}
                                    >
                                        <option value="">Tous les domaines</option>
                                        {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Trainers Grid */}
                    <div className="flex-1">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24">
                                <div className="w-12 h-12 border-4 border-rose-600 border-t-transparent rounded-full animate-spin"></div>
                                <p className="mt-4 text-gray-500 font-bold">Chargement des experts...</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                                    {trainers.map(trainer => (
                                        <div
                                            key={trainer.id}
                                            onClick={() => handleOpenTrainer(trainer.id)}
                                            className="bg-white rounded-[2rem] border border-gray-200 hover:shadow-xl hover:border-rose-100 transition-all duration-300 overflow-hidden cursor-pointer group flex flex-col"
                                        >
                                            <div className="p-8 flex-1">
                                                <div className="flex justify-center mb-6">
                                                    <div className="relative">
                                                        <div className="w-24 h-24 rounded-3xl overflow-hidden border-4 border-gray-50 shadow-inner">
                                                            <img 
                                                                src={trainer.photo_url || `https://ui-avatars.com/api/?name=${trainer.first_name}+${trainer.last_name}&background=f43f5e&color=fff`} 
                                                                alt={trainer.first_name} 
                                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                                                            />
                                                        </div>
                                                        {trainer.is_verified && (
                                                            <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-xl shadow-lg border-2 border-white">
                                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-center mb-6">
                                                    <h3 className="text-xl font-black text-gray-900 group-hover:text-indigo-600 transition-colors uppercase truncate">{trainer.first_name} {trainer.last_name}</h3>
                                                    <p className="text-rose-600 font-bold text-sm tracking-wide">{trainer.specialty || 'Expert Formateur'}</p>
                                                </div>
                                                <div className="flex flex-wrap justify-center gap-2 mb-6">
                                                    {trainer.years_experience && (
                                                        <span className="px-3 py-1 bg-gray-50 text-gray-500 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                            {trainer.years_experience} ans exp.
                                                        </span>
                                                    )}
                                                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                        {trainer.region || 'Tunisie'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="px-8 py-5 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                                                <div className="flex items-center gap-1">
                                                    {[1,2,3,4,5].map(star => (
                                                        <span key={star} className={`text-xs ${star <= (trainer.rating || 5) ? 'text-amber-400' : 'text-gray-200'}`}>★</span>
                                                    ))}
                                                </div>
                                                <span className="text-indigo-600 font-black text-xs group-hover:translate-x-1 transition-transform tracking-widest uppercase">Voir Profil</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-12">
                                    <Pagination
                                        currentPage={pagination.page}
                                        totalPages={pagination.totalPages}
                                        onPageChange={(p) => setPagination(prev => ({ ...prev, page: p }))}
                                        colorScheme="blue"
                                        itemLabel="formateur"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            {showModal && selectedTrainer && (
                <TrainerProfileModal
                    trainer={selectedTrainer}
                    reviews={selectedTrainerReviews}
                    documents={selectedTrainer.documents || []}
                    onClose={() => { setShowModal(false); setSelectedTrainer(null); setSelectedTrainerReviews([]); }}
                    onCollaborationRequest={() => setShowCollaborationModal(true)}
                />
            )}

            {showLockedModal && (
                <LockedTrainerProfileModal
                    onClose={() => setShowLockedModal(false)}
                    onUnlock={() => setShowBuyCreditsModal(true)}
                />
            )}

            {showCollaborationModal && selectedTrainer && (
                <SendCollaborationRequestModal
                    trainer={selectedTrainer}
                    onClose={() => setShowCollaborationModal(false)}
                />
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

export default ClassicTrainers;
