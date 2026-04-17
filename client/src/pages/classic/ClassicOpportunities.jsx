import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api, { opportunitiesAPI } from '../../services/api';
import BuyCreditsModal from '../../components/BuyCreditsModal';
import { useToast } from '../../components/ToastContext';
import Pagination from '../../components/Pagination';

const ClassicOpportunities = () => {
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
        sector: '',
        contract_type: '',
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
    });

    const sectors = [
        'Informatique / IT', 'Marketing / Digital', 'Finance / Comptabilité',
        'Management / RH', 'Ingénierie / Industrie', 'Design / Créativité',
        'Santé / Social', 'Commerce / Vente', 'Autre'
    ];

    const contractTypes = ['CDI', 'CDD', 'Stage PFE', 'Stage d\'été', 'Freelance', 'Temps Partiel', 'Stage Technicien', 'Stage Ouvrier'];

    const isCompany = user?.role === 'company' || user?.role === 'organisme';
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
            } else if (user?.role === 'trainer' || user?.role === 'formateur') {
                const res = await api.get('/trainers/profile');
                setCredits(res.data.trainer?.credits || res.data.credits || 0);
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
            });
        } catch (err) {
            console.error('Publish failed:', err);
            toast.show(err.response?.data?.error || 'Échec de la publication', 'error');
        } finally {
            setModalLoading(false);
        }
    };

    const resetFilters = () => {
        setFilters({ type: '', search: '', sector: '', contract_type: '' });
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    return (
        <div className="bg-white min-h-screen">
            {/* ═══════════════ Hero Header ═══════════════ */}
            <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #065f46 40%, #059669 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, rgba(16,185,129,.4) 0%, transparent 50%), radial-gradient(circle at 20% 20%, rgba(5,150,105,.3) 0%, transparent 40%)' }}></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                    <svg className="w-5 h-5 text-emerald-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                </div>
                                <span className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">Carrière & Emploi</span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Opportunités Professionnelles</h1>
                            <p className="text-emerald-50 text-lg max-w-2xl">Trouvez votre prochain défi professionnel ou publiez vos offres pour attirer les talents.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            {user && (
                                <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-white shadow-xl">
                                    <div className="text-2xl font-black">{credits} pts</div>
                                    <div className="text-[10px] font-bold text-emerald-200 uppercase tracking-widest text-center">Mon Solde</div>
                                </div>
                            )}
                            {(isCompany || isAdmin) && (
                                <button
                                    onClick={() => setShowPublishModal(true)}
                                    className="px-6 py-4 bg-white text-emerald-900 font-extrabold rounded-2xl shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                                    Publier une offre
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ═════════ Content ═════════ */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col lg:flex-row gap-10">
                    {/* Filters */}
                    <aside className="lg:w-72 flex-shrink-0">
                        <div className="bg-white border border-gray-200 rounded-[2rem] p-8 sticky top-24 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center justify-between">
                                Filtres
                                <button onClick={resetFilters} className="text-xs font-bold text-indigo-600 hover:underline">Réinitialiser</button>
                            </h2>
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Recherche</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                        placeholder="Mots-clés..."
                                        value={filters.search}
                                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Type</label>
                                    <select
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={filters.type}
                                        onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                                    >
                                        <option value="">Tous les types</option>
                                        <option value="stage">Stage</option>
                                        <option value="emploi">Emploi</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Secteur</label>
                                    <select
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                                        value={filters.sector}
                                        onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
                                    >
                                        <option value="">Tous les secteurs</option>
                                        {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Grid */}
                    <div className="flex-1">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24">
                                <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                <p className="mt-4 text-gray-500 font-bold">Chargement des offres...</p>
                            </div>
                        ) : opportunities.length === 0 ? (
                            <div className="text-center py-24 bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-200">
                                <div className="text-6xl mb-4 grayscale opacity-30">🔍</div>
                                <h3 className="text-xl font-bold text-gray-900">Aucune offre trouvée</h3>
                                <p className="text-gray-500 mt-2">Essayez de modifier vos critères de recherche.</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {opportunities.map(op => (
                                        <div
                                            key={op.id}
                                            onClick={() => handleOpenOp(op)}
                                            className="bg-white rounded-[2rem] p-8 border border-gray-200 hover:shadow-xl hover:border-emerald-100 transition-all duration-300 cursor-pointer group flex flex-col h-full"
                                        >
                                            <div className="flex justify-between items-start mb-6">
                                                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform group-hover:bg-emerald-50">
                                                    {op.type === 'stage' ? '🎓' : '💼'}
                                                </div>
                                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${op.type === 'stage' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                    {op.type}
                                                </span>
                                            </div>
                                            <h3 className="text-xl font-black text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">{op.title}</h3>
                                            <p className="text-emerald-600 font-bold mb-6 flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"></span>
                                                {op.company_name || 'Administration'}
                                            </p>
                                            <div className="mt-auto grid grid-cols-2 gap-4 pt-6 border-t border-gray-50">
                                                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
                                                    <span>📍</span> {op.location || 'Tunisie'}
                                                </div>
                                                <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
                                                    <span>📅</span> {new Date(op.created_at).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-12">
                                    <Pagination
                                        currentPage={pagination.page}
                                        totalPages={pagination.totalPages}
                                        totalCount={pagination.totalCount}
                                        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                                        colorScheme="blue"
                                        itemLabel="opportunité"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Detail Modal */}
            {showModal && selectedOp && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50" onClick={() => setShowModal(false)}></div>
                    <div className="bg-white rounded-xl shadow-xl border border-gray-200 relative z-10 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="border-b border-gray-100 p-6 flex justify-between items-center bg-white">
                            <h2 className="text-xl font-bold text-gray-900">Détails de l'opportunité</h2>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-md p-2 transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-8 overflow-y-auto flex-1">
                            <div className="flex items-center gap-6 mb-8">
                                <div className="w-16 h-16 bg-white border border-gray-200 rounded-lg flex items-center justify-center text-3xl shadow-sm">
                                    {selectedOp.type === 'stage' ? '🎓' : '💼'}
                                </div>
                                <div>
                                    <div className="flex gap-2 mb-2">
                                        <span className="px-3 py-1 bg-gray-100 text-gray-700 border border-gray-200 rounded-md text-xs font-bold uppercase">{selectedOp.type}</span>
                                        {selectedOp.contract_type && <span className="px-3 py-1 bg-gray-50 text-gray-600 border border-gray-200 rounded-md text-xs font-bold uppercase">{selectedOp.contract_type}</span>}
                                    </div>
                                    <h2 className="text-2xl font-bold text-gray-900 leading-tight">{selectedOp.title}</h2>
                                    <p className="text-sm font-medium text-gray-500 mt-1">{selectedOp.company_name || 'Administration'}</p>
                                </div>
                            </div>

                            <div className="space-y-8">
                                <div>
                                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Description de l'offre</h4>
                                    <p className="text-gray-700 leading-relaxed text-sm whitespace-pre-wrap">{selectedOp.description}</p>
                                </div>

                                {selectedOp.is_locked ? (
                                    <div className="bg-gray-50 rounded-xl p-8 text-center border border-gray-200">
                                        <div className="text-4xl mb-4 text-gray-400">🔒</div>
                                        <h4 className="text-lg font-bold text-gray-900 mb-2">Coordonnées masquées</h4>
                                        <p className="text-gray-500 mb-6 text-sm max-w-sm mx-auto">Débloquez cette opportunité pour accéder aux prérequis et aux instructions de candidature.</p>
                                        <button
                                            onClick={handleUnlock}
                                            disabled={modalLoading}
                                            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-all disabled:opacity-50"
                                        >
                                            {modalLoading ? 'Chargement...' : 'Débloquer (2 Crédits)'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-8">
                                        <div>
                                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Prérequis</h4>
                                            <div className="p-4 bg-gray-50 border border-gray-100 rounded-lg text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                                {selectedOp.requirements || 'Aucun prérequis spécifique.'}
                                            </div>
                                        </div>
                                        <div>
                                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Comment postuler ?</h4>
                                            <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800 leading-relaxed">
                                                Utilisez les coordonnées fournies ou suivez les instructions de la description pour envoyer votre candidature.
                                            </div>
                                        </div>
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
                    <div className="absolute inset-0 bg-gray-900/50" onClick={() => setShowPublishModal(false)}></div>
                    <div className="bg-white rounded-xl shadow-xl border border-gray-200 relative z-10 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="border-b border-gray-100 p-6 flex justify-between items-center bg-white flex-shrink-0">
                            <h2 className="text-xl font-bold text-gray-900">Nouvelle Opportunité</h2>
                            <button onClick={() => setShowPublishModal(false)} className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-md p-2 transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-8 overflow-y-auto flex-1">
                            <form onSubmit={handlePublish} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Titre du poste <span className="text-red-500">*</span></label>
                                    <input type="text" required className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Ex: Développeur PHP Junior" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Type <span className="text-red-500">*</span></label>
                                        <select className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}>
                                            <option value="stage">Stage</option>
                                            <option value="emploi">Emploi</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Contrat</label>
                                        <select className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.contract_type} onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}>
                                            <option value="">Sélectionner</option>
                                            {contractTypes.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Secteur</label>
                                    <select className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.sector} onChange={(e) => setFormData({ ...formData, sector: e.target.value })}>
                                        <option value="">Sélectionner</option>
                                        {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
                                    <textarea required rows="4" className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm" placeholder="Détaillez les missions..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}></textarea>
                                </div>
                                <div className="pt-6 flex justify-between items-center border-t border-gray-200">
                                    <span className="text-xs font-bold text-gray-500">Coût: {isCompany ? '3 crédits' : 'Gratuit'}</span>
                                    <button type="submit" disabled={modalLoading} className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-all disabled:opacity-50">
                                        {modalLoading ? 'Publication...' : 'Publier'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {showBuyCreditsModal && (
                <BuyCreditsModal onClose={() => setShowBuyCreditsModal(false)} onSuccess={() => fetchUserCredits()} />
            )}
        </div>
    );
};

export default ClassicOpportunities;
