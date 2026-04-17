import { useState, useEffect } from 'react';
import { tendersAPI } from '../../services/api';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import TenderModal from '../../components/TenderModal';
import CreateTenderModal from '../../components/CreateTenderModal';
import BuyCreditsModal from '../../components/BuyCreditsModal';
import { useToast } from '../../components/ToastContext';
import AutocompleteInput from '../../components/AutocompleteInput';
import Pagination from '../../components/Pagination';

const ClassicTenders = () => {
    const { user } = useAuth();
    const toast = useToast();
    const [tenders, setTenders] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTender, setSelectedTender] = useState(null);
    const [showTenderModal, setShowTenderModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [accessDenied, setAccessDenied] = useState(false);
    const [limitReached, setLimitReached] = useState(false);
    const [limitMessage, setLimitMessage] = useState('');
    const [credits, setCredits] = useState(0);
    const [showFilters, setShowFilters] = useState(false);

    const [filters, setFilters] = useState({ category: '', search: '', status: 'active' });
    const [pagination, setPagination] = useState({ page: 1, limit: 12, totalPages: 1 });

    useEffect(() => {
        fetchCategories();
        if (user) loadFavorites();
        if (user?.role === 'company' || user?.role === 'organisme') fetchCompanyCredits();
        if (!user || (user.role !== 'company' && user.role !== 'admin' && user.role !== 'organisme')) {
            setAccessDenied(true);
        } else {
            setAccessDenied(false);
        }
    }, [user]);

    useEffect(() => { if (!accessDenied) fetchTenders(); }, [filters, pagination.page, accessDenied]);

    useEffect(() => {
        if (tenders.length > 0) {
            setSearchSuggestions([...new Set(tenders.map(t => t.title))]);
        }
    }, [tenders]);

    const fetchCompanyCredits = async () => {
        try {
            const res = await api.get('/companies/profile');
            setCredits((res.data.company || res.data).credits || 0);
        } catch (e) { }
    };

    const loadFavorites = async () => {
        try {
            const response = await api.get('/favorites/trainings');
            setFavorites(response.data.trainings.map(t => t.id));
        } catch (error) { }
    };

    const fetchCategories = async () => {
        try {
            const response = await tendersAPI.getCategories();
            const uniqueCategories = Array.from(new Map(response.data.categories.map(cat => [cat.name.trim(), cat])).values());
            setCategories(uniqueCategories);
        } catch (error) { }
    };

    const fetchTenders = async () => {
        setLoading(true);
        try {
            const response = await tendersAPI.getAll({ ...filters, page: pagination.page, limit: pagination.limit });
            setTenders(response.data.tenders);
            setPagination(prev => ({ ...prev, totalPages: response.data.pagination.totalPages, totalCount: response.data.pagination.totalCount || 0 }));
        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                setAccessDenied(true);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const resetFilters = () => {
        setFilters({ category: '', search: '', status: 'active' });
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const openTenderModal = async (tenderId) => {
        if (limitReached) return;
        try {
            const response = await tendersAPI.getById(tenderId);
            setSelectedTender(response.data.tender);
            setShowTenderModal(true);
            if (user?.role === 'company' || user?.role === 'organisme') fetchCompanyCredits();
        } catch (error) {
            if (error.response?.status === 403) {
                const errorData = error.response.data;
                if (errorData.requiresCredits) {
                    toast.show(errorData.error, 'error');
                    setShowBuyCreditsModal(true);
                } else {
                    toast.show(errorData.error || 'Accès refusé', 'error');
                }
            } else {
                toast.show('Erreur lors du chargement', 'error');
            }
        }
    };

    const formatDate = (dateString) => new Date(dateString).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
    const getDaysRemaining = (deadline) => Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));

    if (accessDenied) {
        return (
            <div className="bg-gray-50 min-h-screen py-16 px-4">
                <div className="max-w-xl mx-auto">
                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl overflow-hidden">
                        <div className="h-3 bg-gradient-to-r from-amber-500 via-orange-600 to-indigo-600"></div>
                        <div className="p-10 text-center">
                            <div className="w-20 h-20 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-sm">
                                <svg className="w-10 h-10 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-extrabold text-gray-900 mb-4">Appels d'offres</h2>
                            <p className="text-gray-500 mb-8 leading-relaxed">
                                L'accès aux appels d'offres est réservé aux entreprises et organismes partenaires. Inscrivez-vous pour consulter les opportunités d'affaires.
                            </p>
                            <div className="flex flex-col gap-3">
                                {!user ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                                        <a href="/register?role=company" className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                                            S'inscrire Entreprise
                                        </a>
                                        <a href="/login" className="px-6 py-3 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all">
                                            Se connecter
                                        </a>
                                    </div>
                                ) : (
                                    <div className="p-4 bg-amber-50 rounded-xl mb-4 text-sm text-amber-800 font-medium font-bold">
                                        Accès réservé aux comptes de type Entreprise.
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
            <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #78350f 0%, #b45309 40%, #d97706 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(251,191,36,.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(245,158,11,.3) 0%, transparent 40%)' }}></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                    <svg className="w-5 h-5 text-amber-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                </div>
                                <span className="text-xs font-semibold text-amber-200 uppercase tracking-wider">Opportunités d'affaires</span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Appels d'Offres</h1>
                            <p className="text-amber-100 text-lg max-w-2xl">Découvrez les opportunités d'affaires en cours et soumettez vos meilleures propositions.</p>
                        </div>
                        {user && (user.role === 'company' || user.role === 'admin' || user.role === 'organisme') && (
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="px-6 py-3 bg-white text-amber-900 font-bold rounded-xl shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                                Déposer un appel d'offre
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar Filters */}
                    <div className={`lg:w-64 flex-shrink-0`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-5 sticky top-20">
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="text-sm font-semibold text-gray-900">Filtres</h2>
                                <button onClick={resetFilters} className="text-xs font-medium text-indigo-600 hover:text-indigo-700">Réinitialiser</button>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Recherche</label>
                                    <AutocompleteInput
                                        value={filters.search}
                                        onChange={(value) => handleFilterChange('search', value)}
                                        suggestions={searchSuggestions}
                                        placeholder="Titre, mot-clé..."
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Secteur</label>
                                    <select
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                        value={filters.category}
                                        onChange={(e) => handleFilterChange('category', e.target.value)}
                                    >
                                        <option value="">Tous les secteurs</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.slug}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {user?.role === 'company' && (
                                    <div className="mt-6 pt-5 border-t border-gray-100">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Crédits</span>
                                            <span className="text-sm font-black text-gray-900">{credits} pts</span>
                                        </div>
                                        <button
                                            onClick={() => setShowBuyCreditsModal(true)}
                                            className="w-full py-2 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                                        >
                                            + Recharger
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Main List */}
                    <div className="flex-1">
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="w-8 h-8 border-2 border-gray-200 border-t-amber-600 rounded-full animate-spin"></div>
                                <span className="ml-3 text-sm text-gray-500 font-bold">Chargement...</span>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between mb-6">
                                    <p className="text-sm text-gray-500">
                                        <span className="font-semibold text-gray-900">{tenders.length}</span> appel{tenders.length > 1 ? 's' : ''} d'offre{tenders.length > 1 ? 's' : ''} en cours
                                    </p>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                    {tenders.map(tender => {
                                        const daysRemaining = getDaysRemaining(tender.deadline);
                                        const isUrgent = daysRemaining <= 7 && daysRemaining > 0;
                                        return (
                                            <div
                                                key={tender.id}
                                                className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-xl hover:border-amber-100 transition-all duration-300 cursor-pointer group"
                                                onClick={() => openTenderModal(tender.id)}
                                            >
                                                <div className="flex items-center gap-2 mb-4">
                                                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600">Ouvert</span>
                                                    {isUrgent && (
                                                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-rose-50 text-rose-600 animate-pulse">Urgent</span>
                                                    )}
                                                </div>
                                                <h3 className="font-extrabold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-2 mb-3 text-lg">{tender.title}</h3>
                                                <p className="text-sm text-gray-500 line-clamp-2 mb-6 font-medium">{tender.description}</p>
                                                
                                                <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-xs font-bold text-gray-600 mb-6 bg-gray-50/50 p-4 rounded-xl">
                                                    <div className="flex items-center gap-2">
                                                        <span>📍</span> {tender.location || 'Tunisie'}
                                                    </div>
                                                    <div className={`flex items-center gap-2 ${isUrgent ? 'text-rose-600' : ''}`}>
                                                        <span>⏰</span> {daysRemaining > 0 ? `${daysRemaining} jours restants` : 'Expiré'}
                                                    </div>
                                                    <div className="flex items-center gap-2 col-span-2">
                                                        <span>🏢</span> {tender.company_name || 'Anonyme'}
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between pt-2">
                                                    <span className="text-xs font-black text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg uppercase tracking-wider">
                                                        {tender.category_name || 'Général'}
                                                    </span>
                                                    <span className="text-xs font-black text-indigo-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                                                        VOIR L'OFFRE <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="mt-8">
                                    <Pagination
                                        currentPage={pagination.page}
                                        totalPages={pagination.totalPages}
                                        totalCount={pagination.totalCount}
                                        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                                        colorScheme="blue"
                                        itemLabel="appel d'offre"
                                    />
                                </div>

                                {tenders.length === 0 && (
                                    <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm text-2xl">🔍</div>
                                        <p className="text-gray-500 font-bold">Aucun appel d'offre trouvé.</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
            {showTenderModal && selectedTender && (
                <TenderModal tender={selectedTender} onClose={() => { setShowTenderModal(false); setSelectedTender(null); }} />
            )}
            {showCreateModal && (
                <CreateTenderModal categories={categories} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); fetchTenders(); }} />
            )}
            {showBuyCreditsModal && (
                <BuyCreditsModal onClose={() => setShowBuyCreditsModal(false)} onSuccess={() => { setShowBuyCreditsModal(false); fetchCompanyCredits(); }} />
            )}
        </div>
    );
};

export default ClassicTenders;
