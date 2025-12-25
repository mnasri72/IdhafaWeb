import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api, { opportunitiesAPI } from '../services/api';
import BuyCreditsModal from '../components/BuyCreditsModal';
import { useToast } from '../components/ToastContext';
import Pagination from '../components/Pagination';

const Opportunities = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const toast = useToast();
    const [opportunities, setOpportunities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOp, setSelectedOp] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [credits, setCredits] = useState(0);
    const [showFilters, setShowFilters] = useState(false);

    const [filters, setFilters] = useState({
        type: '',
        search: '',
        location: '',
        sector: '',
        contract_type: '',
        experience_level: '',
        remote_type: ''
    });

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        totalPages: 1,
        totalCount: 0
    });

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        type: 'stage',
        location: '',
        is_remote: false,
        company_name: '',
        requirements: '',
        deadline: '',
        sector: '',
        contract_type: '',
        experience_level: '',
        duration: '',
        remote_type: 'on-site'
    });

    const sectors = [
        'Informatique / IT', 'Marketing / Digital', 'Finance / Comptabilité',
        'Management / RH', 'Ingénierie / Industrie', 'Design / Créativité',
        'Santé / Social', 'Commerce / Vente', 'Autre'
    ];

    const contractTypes = ['CDI', 'CDD', 'Stage PFE', 'Stage d\'été', 'Freelance', 'Temps Partiel', 'Stage Technicien', 'Stage Ouvrier'];
    const experienceLevels = ['Débutant (0-2 ans)', 'Junior (2-5 ans)', 'Senior (5-10 ans)', 'Expert (+10 ans)'];
    const remoteTypes = [
        { value: 'on-site', label: 'Sur site' },
        { value: 'hybrid', label: 'Hybride' },
        { value: 'remote', label: 'Télétravail total' }
    ];

    const isCompany = user?.role === 'company';
    const isAdmin = user?.role === 'admin';

    useEffect(() => {
        fetchOpportunities();
        if (user) {
            fetchUserCredits();
        }
    }, [user, filters, pagination.page]);

    const fetchOpportunities = async () => {
        try {
            setLoading(true);
            const res = await opportunitiesAPI.getAll({
                ...filters,
                page: pagination.page,
                limit: pagination.limit
            });
            setOpportunities(res.data.opportunities || []);
            if (res.data.pagination) {
                setPagination(prev => ({
                    ...prev,
                    totalPages: res.data.pagination.totalPages,
                    totalCount: res.data.pagination.totalCount
                }));
            }
        } catch (err) {
            console.error('Failed to fetch opportunities:', err);
            toast.show('Erreur lors du chargement des opportunités', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchUserCredits = async () => {
        try {
            if (isCompany) {
                const res = await api.get('/companies/profile');
                setCredits(res.data.company?.credits || res.data.credits || 0);
            } else {
                const res = await api.get('/auth/me');
                setCredits(res.data.user?.credits || 0);
            }
        } catch (err) {
            console.error('Failed to fetch credits:', err);
        }
    };

    const handleOpenOp = async (op) => {
        try {
            setModalLoading(true);
            setShowModal(true);
            const res = await opportunitiesAPI.getById(op.id);
            setSelectedOp(res.data.opportunity);
        } catch (err) {
            console.error('Failed to fetch opportunity details:', err);
            toast.show('Erreur lors du chargement des détails', 'error');
            setShowModal(false);
        } finally {
            setModalLoading(false);
        }
    };

    const handleUnlock = async () => {
        if (credits < 2) {
            setShowBuyCreditsModal(true);
            return;
        }

        try {
            setModalLoading(true);
            await opportunitiesAPI.unlock(selectedOp.id);
            toast.show('Opportunité débloquée !', 'success');
            const res = await opportunitiesAPI.getById(selectedOp.id);
            setSelectedOp(res.data.opportunity);
            fetchUserCredits();
        } catch (err) {
            console.error('Unlock failed:', err);
            toast.show(err.response?.data?.error || 'Échec du déblocage', 'error');
        } finally {
            setModalLoading(false);
        }
    };

    const handlePublish = async (e) => {
        e.preventDefault();
        if (isCompany && credits < 3) {
            setShowBuyCreditsModal(true);
            return;
        }

        try {
            setModalLoading(true);
            await opportunitiesAPI.create(formData);
            toast.show('Opportunité publiée !', 'success');
            setShowPublishModal(false);
            fetchOpportunities();
            fetchUserCredits();
            setFormData({
                title: '',
                description: '',
                type: 'stage',
                location: '',
                is_remote: false,
                company_name: '',
                requirements: '',
                deadline: '',
                sector: '',
                contract_type: '',
                experience_level: '',
                duration: '',
                remote_type: 'on-site'
            });
        } catch (err) {
            console.error('Publish failed:', err);
            toast.show(err.response?.data?.error || 'Échec de la publication', 'error');
        } finally {
            setModalLoading(false);
        }
    };

    const resetFilters = () => {
        setFilters({
            type: '',
            search: '',
            location: '',
            sector: '',
            contract_type: '',
            experience_level: '',
            remote_type: ''
        });
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-rose-50/30 to-pink-50/30">
            {/* Animated Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-rose-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-fuchsia-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Premium Hero Section - Indian Pink Theme */}
            <div className="relative bg-gradient-to-br from-pink-600 via-rose-700 to-fuchsia-800 overflow-hidden z-10">
                {/* Pattern Overlay */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}></div>
                </div>

                <div className="container mx-auto px-4 py-16 md:py-24 relative z-10 text-center">
                    <div className="inline-flex items-center px-5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold mb-6 shadow-xl">
                        💼 Stages & Emplois
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
                        Accélérez votre 
                        <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-pink-200 via-rose-200 to-fuchsia-200">
                            Carrière
                        </span>
                    </h1>
                    <p className="text-xl md:text-2xl text-pink-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
                        Trouvez les meilleures opportunités de stages et d'emplois ou publiez vos offres pour attirer les talents de demain.
                    </p>

                    <div className="flex justify-center flex-wrap gap-6 items-center">
                        {(isCompany || isAdmin) && (
                            <button
                                onClick={() => setShowPublishModal(true)}
                                className="bg-white text-rose-900 px-10 py-4 rounded-2xl font-black text-lg hover:scale-105 transition-all shadow-2xl flex items-center gap-2 group"
                            >
                                <span className="group-hover:rotate-12 transition-transform">🚀</span>
                                <span>Publier une offre</span>
                                <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-lg text-xs font-black">
                                    {isCompany ? '3 Crédits' : 'Gratuit'}
                                </span>
                            </button>
                        )}
                        
                        {user && (
                            <div className="group relative flex items-center gap-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-400/20 backdrop-blur-xl px-6 py-4 rounded-2xl border border-amber-300/40 shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-amber-500/30"
                                onClick={() => setShowBuyCreditsModal(true)}>
                                <div className="absolute inset-0 bg-gradient-to-r from-amber-400/10 via-orange-500/10 to-yellow-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform">
                                    <span className="text-2xl">💰</span>
                                </div>
                                <div className="relative z-10 text-left">
                                    <div className="text-2xl font-black text-white">{credits} pts</div>
                                    <div className="text-xs font-bold text-amber-200 uppercase tracking-widest">Mon Solde</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Wave Decoration */}
                <div className="absolute bottom-0 left-0 right-0">
                    <svg className="w-full h-20" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                        <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient-opportunities)" />
                        <defs>
                            <linearGradient id="wave-gradient-opportunities" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                                <stop offset="1" stopColor="rgb(248 250 252)" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12 relative z-10">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Filter Toggle for Mobile */}
                    <div className="lg:hidden flex items-center justify-between bg-white/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-rose-100">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className="flex items-center gap-2 text-slate-900 font-black"
                        >
                            <span className="bg-rose-100 p-2 rounded-xl text-rose-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                </svg>
                            </span>
                            {showFilters ? 'Masquer les filtres' : 'Afficher les filtres'}
                        </button>
                        {Object.values(filters).some(v => v !== '') && (
                            <button onClick={resetFilters} className="text-sm font-bold text-rose-600">Réinitialiser</button>
                        )}
                    </div>

                    <aside className={`lg:w-80 flex-shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
                        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl p-8 sticky top-24 border border-rose-100">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="hidden lg:flex items-center gap-2 text-xl font-black text-slate-900">
                                    <span className="bg-rose-100 p-2 rounded-xl text-rose-600">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                                    </span>
                                    Filtres
                                </h2>
                                <h2 className="lg:hidden text-lg font-black text-slate-900">Affiner la recherche</h2>
                                <button onClick={resetFilters} className="hidden lg:block text-sm font-bold text-rose-600 hover:text-rose-800 transition-colors">Réinitialiser</button>
                            </div>

                            <div className="space-y-8">
                                {/* Search */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Recherche</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Mots-clés..."
                                            className="w-full pl-4 pr-10 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 placeholder-slate-400"
                                            value={filters.search}
                                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                        />
                                        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                    </div>
                                </div>

                                {/* Type */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Type d'opportunité</label>
                                    <div className="flex gap-2">
                                        {['', 'stage', 'emploi'].map((type) => (
                                            <button
                                                key={type}
                                                onClick={() => setFilters({ ...filters, type })}
                                                className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${filters.type === type ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-lg shadow-rose-200' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                                            >
                                                {type === '' ? 'Tous' : type.charAt(0).toUpperCase() + type.slice(1)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Sector */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Secteur d'activité</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900"
                                        value={filters.sector}
                                        onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
                                    >
                                        <option value="">Tous les secteurs</option>
                                        {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>

                                {/* Contract Type */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Type de contrat</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900"
                                        value={filters.contract_type}
                                        onChange={(e) => setFilters({ ...filters, contract_type: e.target.value })}
                                    >
                                        <option value="">Tous les contrats</option>
                                        {contractTypes.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>

                                {/* Experience */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Niveau d'expérience</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900"
                                        value={filters.experience_level}
                                        onChange={(e) => setFilters({ ...filters, experience_level: e.target.value })}
                                    >
                                        <option value="">Tous les niveaux</option>
                                        {experienceLevels.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                                    </select>
                                </div>

                                {/* Remote */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Travail à distance</label>
                                    <select
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900"
                                        value={filters.remote_type}
                                        onChange={(e) => setFilters({ ...filters, remote_type: e.target.value })}
                                    >
                                        <option value="">Tous les formats</option>
                                        {remoteTypes.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                                    </select>
                                </div>

                                {/* Location */}
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Ville</label>
                                    <input
                                        type="text"
                                        placeholder="Ex: Tunis, Casa..."
                                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900"
                                        value={filters.location}
                                        onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Opportunities Grid */}
                    <main className="flex-1">
                        {loading ? (
                            <div className="grid md:grid-cols-2 gap-6">
                                {[1, 2, 3, 4].map(n => (
                                    <div key={n} className="bg-white rounded-3xl p-8 h-64 animate-pulse shadow-sm border border-slate-100"></div>
                                ))}
                            </div>
                        ) : opportunities.length === 0 ? (
                            <div className="bg-white rounded-3xl p-16 text-center shadow-xl shadow-slate-200/50 border border-slate-100">
                                <div className="text-6xl mb-6">🔍</div>
                                <h3 className="text-2xl font-black text-slate-900 mb-2">Aucune opportunité trouvée</h3>
                                <p className="text-slate-500">Essayez de modifier vos filtres pour voir plus de résultats.</p>
                                <button onClick={resetFilters} className="mt-8 px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors">Voir tout</button>
                            </div>
                        ) : (
                            <div className="grid md:grid-cols-2 gap-8">
                                {opportunities.map((op) => (
                                    <div
                                        key={op.id}
                                        onClick={() => handleOpenOp(op)}
                                        className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100 hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer group flex flex-col h-full"
                                    >
                                        <div className="flex justify-between items-start mb-6">
                                            <div className="w-16 h-16 bg-gradient-to-br from-slate-50 to-indigo-50 rounded-3xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
                                                {op.type === 'stage' ? '🎓' : '💼'}
                                            </div>
                                            <div className="flex flex-col items-end gap-2">
                                                <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${op.type === 'stage' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                                                    }`}>
                                                    {op.type}
                                                </span>
                                                {op.contract_type && (
                                                    <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold uppercase tracking-widest">
                                                        {op.contract_type}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <h3 className="text-2xl font-black text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors leading-tight">
                                            {op.title}
                                        </h3>
                                        <p className="text-indigo-600 font-bold mb-6 flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                                            {op.company_name || op.c_name || 'Administration'}
                                        </p>

                                        <div className="grid grid-cols-2 gap-4 mt-auto">
                                            <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                                                <span className="text-slate-400">📍</span> {op.location || 'N/A'}
                                            </div>
                                            <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                                                <span className="text-slate-400">📅</span> {new Date(op.created_at).toLocaleDateString()}
                                            </div>
                                            {op.remote_type && (
                                                <div className="flex items-center gap-2 text-emerald-600 text-xs font-black uppercase tracking-wider col-span-2">
                                                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                                                    {op.remote_type.replace('-', ' ')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination Component */}
                        <Pagination
                            currentPage={pagination.page}
                            totalPages={pagination.totalPages}
                            totalCount={pagination.totalCount}
                            onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                            colorScheme="indigo"
                            itemLabel="opportunité"
                        />
                    </main>
                </div>
            </div>

            {/* Detail Modal */}
            {showModal && selectedOp && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[3rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in relative">
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-8 right-8 w-12 h-12 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-400 hover:text-slate-600 text-3xl font-light transition-all z-10"
                        >
                            ×
                        </button>

                        <div className="p-10">
                            <div className="flex items-center gap-6 mb-10">
                                <div className="w-24 h-24 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-[2rem] flex items-center justify-center text-5xl shadow-inner">
                                    {selectedOp.type === 'stage' ? '🎓' : '💼'}
                                </div>
                                <div>
                                    <div className="flex gap-2 mb-2">
                                        <span className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest">{selectedOp.type}</span>
                                        {selectedOp.contract_type && <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest">{selectedOp.contract_type}</span>}
                                    </div>
                                    <h2 className="text-4xl font-black text-slate-900 leading-tight mb-2">{selectedOp.title}</h2>
                                    <p className="text-xl text-indigo-600 font-bold">{selectedOp.company_name || selectedOp.c_name || 'Administration'}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                                {[
                                    { label: 'Secteur', value: selectedOp.sector, icon: '🏢' },
                                    { label: 'Format', value: selectedOp.remote_type, icon: '🌍' },
                                    { label: 'Expérience', value: selectedOp.experience_level, icon: '📈' },
                                    { label: 'Ville', value: selectedOp.location, icon: '📍' }
                                ].map((item, i) => (
                                    <div key={i} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{item.label}</p>
                                        <p className="font-bold text-slate-700 text-xs truncate capitalize">{item.value?.replace('-', ' ') || 'N/A'}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-10">
                                <div>
                                    <h4 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                                        <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
                                        Description
                                    </h4>
                                    <p className="text-slate-600 leading-relaxed text-lg whitespace-pre-wrap">{selectedOp.description}</p>
                                </div>

                                {selectedOp.is_locked ? (
                                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-12 rounded-[2.5rem] text-center border border-indigo-100 relative overflow-hidden group">
                                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-200/20 rounded-full blur-3xl transition-all group-hover:scale-150"></div>
                                        <div className="text-6xl mb-6">🔒</div>
                                        <h4 className="text-2xl font-black text-indigo-900 mb-4 tracking-tight">Informations de contact masquées</h4>
                                        <p className="text-indigo-700/80 mb-10 font-medium leading-relaxed max-w-sm mx-auto">
                                            Débloquez cette opportunité pour accéder aux prérequis détaillés et aux instructions pour postuler.
                                        </p>
                                        <button
                                            onClick={handleUnlock}
                                            disabled={modalLoading}
                                            className="bg-indigo-600 text-white px-12 py-5 rounded-2xl font-black shadow-2xl hover:bg-slate-900 transition-all disabled:opacity-50 transform hover:scale-105 active:scale-95 text-lg"
                                        >
                                            {modalLoading ? 'Chargement...' : 'Débloquer pour 2 crédits'}
                                        </button>
                                        <p className="mt-6 text-xs text-indigo-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span>
                                            Solde: {credits} crédits
                                        </p>
                                    </div>
                                ) : (
                                    <div className="animate-fade-in-up">
                                        <h4 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                                            <span className="w-1.5 h-6 bg-emerald-500 rounded-full"></span>
                                            Prérequis
                                        </h4>
                                        <p className="text-slate-600 leading-relaxed text-lg backdrop-blur-sm bg-slate-50 p-6 rounded-3xl border border-slate-100 font-medium mb-10">
                                            {selectedOp.requirements || 'Aucun prérequis spécifié.'}
                                        </p>

                                        <div className="p-10 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[2.5rem] text-white shadow-2xl shadow-emerald-200">
                                            <div className="flex items-center gap-4 mb-4">
                                                <span className="text-3xl">📧</span>
                                                <h4 className="text-2xl font-black">Comment postuler ?</h4>
                                            </div>
                                            <p className="text-white/90 text-lg font-medium leading-relaxed">
                                                Envoyez votre candidature à l'adresse indiquée dans la description ou contactez l'entreprise directamente.
                                                {selectedOp.admin_first && <div className="mt-4 p-4 bg-white/10 rounded-2xl border border-white/20">Contact Admin: <span className="font-black underline">{selectedOp.admin_first} {selectedOp.admin_last}</span></div>}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Revamped Publish Modal */}
            {showPublishModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[3rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-10 relative border border-slate-100">
                        <button
                            onClick={() => setShowPublishModal(false)}
                            className="absolute top-8 right-8 w-12 h-12 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-400 hover:text-slate-600 text-3xl font-light transition-all"
                        >
                            ×
                        </button>
                        <div className="mb-10 text-center">
                            <h2 className="text-4xl font-black text-slate-900 mb-2">Publier une Opportunité</h2>
                            <p className="text-slate-500 font-medium text-lg">Donnez de la visibilité à vos projets et attirez les meilleurs talents.</p>
                        </div>

                        <form onSubmit={handlePublish} className="space-y-8">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="col-span-2">
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Titre du poste *</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-lg"
                                        placeholder="Ex: Senior UI/UX Designer"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Type *</label>
                                    <select
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    >
                                        <option value="stage">Stage</option>
                                        <option value="emploi">Emploi</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Secteur d'activité</label>
                                    <select
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={formData.sector}
                                        onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                                    >
                                        <option value="">Sélectionner</option>
                                        {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Type de contrat</label>
                                    <select
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={formData.contract_type}
                                        onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
                                    >
                                        <option value="">Sélectionner</option>
                                        {contractTypes.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Format de travail</label>
                                    <select
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={formData.remote_type}
                                        onChange={(e) => setFormData({ ...formData, remote_type: e.target.value })}
                                    >
                                        {remoteTypes.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Niveau requis</label>
                                    <select
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={formData.experience_level}
                                        onChange={(e) => setFormData({ ...formData, experience_level: e.target.value })}
                                    >
                                        <option value="">Sélectionner</option>
                                        {experienceLevels.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Localisation</label>
                                    <input
                                        type="text"
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        placeholder="Ville, Pays"
                                        value={formData.location}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    />
                                </div>
                            </div>

                            {isAdmin && (
                                <div>
                                    <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Nom de l'entreprise (Admin Posting)</label>
                                    <input
                                        type="text"
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                                        placeholder="Nom de l'entreprise..."
                                        value={formData.company_name}
                                        onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Description de l'offre *</label>
                                <textarea
                                    required
                                    rows="5"
                                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-lg leading-relaxed"
                                    placeholder="Détaillez les responsabilités du poste..."
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                ></textarea>
                            </div>

                            <div>
                                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Prérequis et Qualités</label>
                                <textarea
                                    rows="3"
                                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-lg leading-relaxed"
                                    placeholder="Compétences recherchées..."
                                    value={formData.requirements}
                                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                                ></textarea>
                            </div>

                            <div className="pt-6 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
                                <div className="bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100 flex items-center gap-3">
                                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                                    <span className="text-sm font-black text-slate-600 uppercase tracking-widest">Solde: {credits} crédits</span>
                                </div>
                                <button
                                    type="submit"
                                    disabled={modalLoading}
                                    className="w-full md:w-auto bg-slate-900 text-white px-16 py-5 rounded-2xl font-black shadow-2xl hover:bg-indigo-600 hover:-translate-y-1 transition-all disabled:opacity-50 text-xl"
                                >
                                    {modalLoading ? 'Publication en cours...' : `Publier l'offre (${isCompany ? '3' : '0'} crédits)`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showBuyCreditsModal && (
                <BuyCreditsModal
                    show={showBuyCreditsModal}
                    onClose={() => setShowBuyCreditsModal(false)}
                    onSuccess={() => {
                        fetchUserCredits();
                        toast.show('Crédits ajoutés avec succès !', 'success');
                    }}
                />
            )}
        </div>
    );
};

export default Opportunities;
