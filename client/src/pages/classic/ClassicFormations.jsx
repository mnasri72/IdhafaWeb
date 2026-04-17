import { useState, useEffect } from 'react';
import { trainingsAPI } from '../../services/api';
import api from '../../services/api';
import TrainingModal from '../../components/TrainingModal';
import AutocompleteInput from '../../components/AutocompleteInput';
import { mockTrainings, mockCategories } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ToastContext';
import Pagination from '../../components/Pagination';
import { useTrainings } from '../../context/TrainingsContext';

const ClassicFormations = () => {
    const { user } = useAuth();
    const toast = useToast();
    const { trainings: syncedTrainings, refreshKey } = useTrainings();
    const [trainings, setTrainings] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [favorites, setFavorites] = useState([]);
    const [selectedTraining, setSelectedTraining] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [useMockData, setUseMockData] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [discount, setDiscount] = useState({ percentage: 0, is_active: false });

    const [filters, setFilters] = useState({
        category: '',
        level: '',
        type: '',
        search: '',
        learningFormat: '',
        priceRange: [200, 10000],
        orderFormat: '',
        filter: '',
        publishedByTrainer: false,
    });

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        totalPages: 1,
    });

    useEffect(() => {
        fetchCategories();
        if (user) {
            loadFavorites();
            if (user.role === 'student') {
                setFilters(prev => ({ ...prev, type: 'a_la_carte' }));
            }
        }
    }, [user]);

    useEffect(() => {
        api.get('/content/discount').then(res => {
            if (res.data?.is_active && res.data?.percentage > 0) {
                if (res.data.expires_at && new Date(res.data.expires_at) < new Date()) return;
                setDiscount(res.data);
            }
        }).catch(() => {});
    }, []);

    useEffect(() => {
        if (syncedTrainings && syncedTrainings.length > 0) {
            const filtered = applyFilters(syncedTrainings);
            setTrainings(filtered);
            setPagination(prev => ({
                ...prev,
                totalPages: Math.ceil(filtered.length / prev.limit),
            }));
        }
    }, [syncedTrainings, refreshKey]);

    useEffect(() => {
        fetchTrainings();
    }, [filters, pagination.page]);

    useEffect(() => {
        if (trainings.length > 0) {
            const suggestions = trainings.map(t => t.title);
            setSearchSuggestions([...new Set(suggestions)]);
        }
    }, [trainings]);

    const applyFilters = (allTrainings) => {
        let filtered = [...allTrainings];
        if (filters.category) filtered = filtered.filter(t => t.category_slug === filters.category);
        if (filters.level) filtered = filtered.filter(t => t.level === filters.level);
        if (filters.type) filtered = filtered.filter(t => t.type === filters.type);
        if (filters.search) {
            filtered = filtered.filter(t =>
                t.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                (t.description && t.description.toLowerCase().includes(filters.search.toLowerCase()))
            );
        }
        return filtered;
    };

    const fetchCategories = async () => {
        try {
            const response = await trainingsAPI.getCategories();
            const fetchedCategories = response.data.categories || [];
            const uniqueCategories = Array.from(new Map(fetchedCategories.map(cat => [cat.slug, cat])).values());
            setCategories(uniqueCategories);
        } catch (error) {
            setCategories(mockCategories);
            setUseMockData(true);
        }
    };

    const fetchTrainings = async () => {
        try {
            setLoading(true);
            const response = await trainingsAPI.getAll({ ...filters, page: pagination.page, limit: pagination.limit });
            const fetchedTrainings = response.data.trainings || response.data;
            setTrainings(Array.isArray(fetchedTrainings) ? fetchedTrainings : []);
            if (response.data.pagination) {
                setPagination(prev => ({
                    ...prev,
                    totalPages: response.data.pagination.totalPages || Math.ceil((response.data.pagination.total || fetchedTrainings.length) / prev.limit),
                }));
            }
        } catch (error) {
            setUseMockData(true);
            let filtered = syncedTrainings?.length > 0 ? applyFilters(syncedTrainings) : applyFilters(mockTrainings);
            setTrainings(filtered);
            setPagination(prev => ({ ...prev, totalPages: Math.ceil(filtered.length / prev.limit) || 1 }));
        } finally {
            setLoading(false);
        }
    };

    const loadFavorites = async () => {
        try {
            const response = await api.get('/favorites/trainings');
            setFavorites((response.data.trainings || []).map(t => t.id));
        } catch (error) { }
    };

    const toggleFavorite = async (e, trainingId) => {
        e.stopPropagation();
        if (!user) { toast.show('Veuillez vous connecter pour ajouter des favoris', 'warning'); return; }
        try {
            if (favorites.includes(trainingId)) {
                await api.delete(`/favorites/trainings/${trainingId}`);
                setFavorites(favorites.filter(id => id !== trainingId));
                toast.show('Retiré des favoris', 'success');
            } else {
                await api.post(`/favorites/trainings/${trainingId}`);
                setFavorites([...favorites, trainingId]);
                toast.show('Ajouté aux favoris', 'success');
            }
        } catch (error) {
            toast.show('Une erreur est survenue', 'error');
        }
    };

    const openTrainingModal = async (training) => {
        try {
            const response = await trainingsAPI.getById(training.id);
            setSelectedTraining(response.data);
            setShowModal(true);
        } catch (error) {
            setSelectedTraining({ training, trainers: [] });
            setShowModal(true);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const resetFilters = () => {
        setFilters({
            category: '', level: '', type: user?.role === 'student' ? 'a_la_carte' : '', search: '',
            learningFormat: '', priceRange: [200, 10000], orderFormat: '', filter: '', publishedByTrainer: false,
        });
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const getLevelLabel = (level) => {
        const labels = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé', expert: 'Expert' };
        return labels[level] || 'Débutant';
    };

    return (
        <div className="bg-white min-h-screen">
            {/* ═══════════════ Hero Header ═══════════════ */}
            <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)' }}>
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(139,92,246,.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(99,102,241,.3) 0%, transparent 40%)' }}></div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 relative z-10">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                            <svg className="w-5 h-5 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                        </div>
                        <span className="text-xs font-semibold text-indigo-200 uppercase tracking-wider">Catalogue</span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3">Catalogue de formations</h1>
                    <p className="text-indigo-200 text-lg max-w-2xl">Développez vos compétences avec nos programmes certifiants et accédez aux meilleures formations professionnelles.</p>
                </div>
            </div>

            {/* ═══════════════ Quick Filters ═══════════════ */}
            <div className="border-b border-gray-200 bg-gray-50/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { key: 'featured', label: '⭐ En vedette' },
                            { key: 'best_seller', label: '🔥 Best sellers' },
                            { key: 'new', label: '🆕 Nouveau' },
                        ].map(btn => (
                            <button
                                key={btn.key}
                                onClick={() => handleFilterChange('filter', filters.filter === btn.key ? '' : btn.key)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${filters.filter === btn.key
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                        : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300 hover:text-indigo-600'
                                    }`}
                            >
                                {btn.label}
                            </button>
                        ))}
                        {user?.role === 'organisme' && (
                            <button
                                onClick={() => handleFilterChange('publishedByTrainer', !filters.publishedByTrainer)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${filters.publishedByTrainer
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                        : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300 hover:text-indigo-600'
                                    }`}
                            >
                                🤝 Collaboration
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ═══════════════ Main Content ═══════════════ */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Mobile Filter Toggle */}
                    <div className="lg:hidden">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:border-indigo-300 transition-colors"
                        >
                            <span className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                                Filtres
                            </span>
                            <svg className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>

                    {/* Sidebar Filters */}
                    <div className={`lg:w-64 flex-shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-5 sticky top-20">
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="text-sm font-semibold text-gray-900">Filtres</h2>
                                <button onClick={resetFilters} className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                                    Réinitialiser
                                </button>
                            </div>
                            <div className="space-y-5">
                                {/* Search */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Recherche</label>
                                    <AutocompleteInput
                                        value={filters.search}
                                        onChange={(value) => handleFilterChange('search', value)}
                                        suggestions={searchSuggestions}
                                        placeholder="Mot-clé..."
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                    />
                                </div>
                                {/* Category */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Catégorie</label>
                                    <select
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                        value={filters.category}
                                        onChange={(e) => handleFilterChange('category', e.target.value)}
                                    >
                                        <option value="">Toutes</option>
                                        {Array.from(new Map(categories.map(cat => [cat.name, cat])).values()).map(cat => (
                                            <option key={`${cat.slug}-${cat.name}`} value={cat.slug}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                {/* Level */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Niveau</label>
                                    <select
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                        value={filters.level}
                                        onChange={(e) => handleFilterChange('level', e.target.value)}
                                    >
                                        <option value="">Tous</option>
                                        <option value="beginner">Débutant</option>
                                        <option value="intermediate">Intermédiaire</option>
                                        <option value="advanced">Avancé</option>
                                    </select>
                                </div>
                                {/* Format */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Format</label>
                                    <select
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                        value={filters.learningFormat}
                                        onChange={(e) => handleFilterChange('learningFormat', e.target.value)}
                                    >
                                        <option value="">Tous</option>
                                        <option value="onsite">Présentiel</option>
                                        <option value="online">En ligne</option>
                                        <option value="hybrid">Hybride</option>
                                    </select>
                                </div>
                                {/* Type */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Type</label>
                                    <select
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                        value={filters.type}
                                        onChange={(e) => handleFilterChange('type', e.target.value)}
                                    >
                                        {user?.role !== 'student' ? (
                                            <>
                                                <option value="">Tous</option>
                                                <option value="continue">Formation continue</option>
                                                <option value="a_la_carte">Formation à la carte</option>
                                            </>
                                        ) : (
                                            <option value="a_la_carte">Formation à la carte</option>
                                        )}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Training Grid */}
                    <div className="flex-1">
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="w-8 h-8 border-2 border-gray-200 border-t-indigo-600 rounded-full animate-spin"></div>
                                <span className="ml-3 text-sm text-gray-500">Chargement...</span>
                            </div>
                        ) : (
                            <>
                                <p className="text-sm text-gray-500 mb-6">
                                    <span className="font-semibold text-gray-900">{trainings.length}</span> formation{trainings.length > 1 ? 's' : ''} trouvée{trainings.length > 1 ? 's' : ''}
                                </p>
                                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {trainings.map(training => (
                                        <div
                                            key={training.id}
                                            className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-indigo-200 transition-all duration-200 cursor-pointer group"
                                            onClick={() => openTrainingModal(training)}
                                        >
                                            <div className="relative h-48">
                                                {training.image_url ? (
                                                    <img src={training.image_url} alt={training.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' }}>
                                                        <span className="text-3xl">📚</span>
                                                    </div>
                                                )}
                                                {/* Level badge */}
                                                <span className="absolute top-3 left-3 text-xs font-semibold bg-white/90 backdrop-blur-sm text-gray-700 px-2.5 py-1 rounded-lg shadow-sm">
                                                    {getLevelLabel(training.level)}
                                                </span>
                                                {/* Favorite */}
                                                <button
                                                    onClick={(e) => toggleFavorite(e, training.id)}
                                                    className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-lg hover:bg-white transition-colors shadow-sm"
                                                >
                                                    <svg className={`w-4 h-4 ${favorites.includes(training.id) ? 'text-red-500 fill-current' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="p-5">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-xs font-medium text-indigo-600">{training.category_name || 'Formation'}</span>
                                                    <span className="text-xs text-gray-300">•</span>
                                                    <span className="text-xs text-gray-400">
                                                        {training.duration_days ? `${training.duration_days} jours` : `${training.duration_hours}h`}
                                                    </span>
                                                </div>
                                                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                                                    {training.title}
                                                </h3>
                                                <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                                                    {training.description || 'Formation professionnelle complète.'}
                                                </p>
                                                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                                                    {discount.is_active && discount.percentage > 0 && training.price ? (
                                                        <>
                                                            <span className="text-sm text-gray-400 line-through mr-1">{training.price.toLocaleString()} DT</span>
                                                            <span className="text-lg font-bold text-red-600">{Math.round(training.price * (1 - discount.percentage / 100)).toLocaleString()} DT</span>
                                                            <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded">-{discount.percentage}%</span>
                                                        </>
                                                    ) : (
                                                        <span className="text-lg font-bold text-gray-900">
                                                            {training.price ? `${training.price.toLocaleString()} DT` : 'Gratuit'}
                                                        </span>
                                                    )}
                                                    <span className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                                                        Détails
                                                        <svg className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-8">
                                    <Pagination
                                        currentPage={pagination.page}
                                        totalPages={pagination.totalPages}
                                        totalCount={pagination.totalCount}
                                        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                                        colorScheme="blue"
                                        itemLabel="formation"
                                    />
                                </div>

                                {trainings.length === 0 && (
                                    <div className="text-center py-16 border border-dashed border-gray-200 rounded-xl">
                                        <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <svg className="w-8 h-8 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                        </div>
                                        <p className="text-gray-500 mb-4">Aucune formation trouvée.</p>
                                        <button
                                            onClick={resetFilters}
                                            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                                        >
                                            Effacer les filtres
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {showModal && selectedTraining && (
                <TrainingModal
                    training={selectedTraining.training}
                    trainers={selectedTraining.trainers}
                    onClose={() => { setShowModal(false); setSelectedTraining(null); }}
                />
            )}
        </div>
    );
};

export default ClassicFormations;
