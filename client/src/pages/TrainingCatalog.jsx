import { useState, useEffect } from 'react';
import { trainingsAPI } from '../services/api';
import api from '../services/api';
import TrainingModal from '../components/TrainingModal';
import AutocompleteInput from '../components/AutocompleteInput';
import { mockTrainings, mockCategories } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import { useTrainings } from '../context/TrainingsContext';

const TrainingCatalog = () => {
  const { user } = useAuth();
  const toast = useToast();
  const { trainings: syncedTrainings, refreshKey } = useTrainings();
  const [trainings, setTrainings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [useMockData, setUseMockData] = useState(false);
  
  const [filters, setFilters] = useState({
    category: '',
    level: '',
    type: '',
    search: '',
    learningFormat: '',
    priceRange: [200, 10000],
    orderFormat: ''
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalPages: 1
  });

  useEffect(() => {
    fetchCategories();
    if (user) loadFavorites();
  }, [user]);

  // Watch for synced trainings changes from admin
  useEffect(() => {
    if (syncedTrainings && syncedTrainings.length > 0) {
      const filtered = applyFilters(syncedTrainings);
      setTrainings(filtered);
      setPagination(prev => ({
        ...prev,
        totalPages: Math.ceil(filtered.length / prev.limit)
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
    
    if (filters.category) {
      filtered = filtered.filter(t => t.category_slug === filters.category);
    }
    if (filters.level) {
      filtered = filtered.filter(t => t.level === filters.level);
    }
    if (filters.type) {
      filtered = filtered.filter(t => t.type === filters.type);
    }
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
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Failed to fetch categories, using mock data:', error);
      setCategories(mockCategories);
      setUseMockData(true);
    }
  };

  const loadFavorites = async () => {
    try {
      const response = await api.get('/favorites/trainings');
      setFavorites(response.data.trainings.map(t => t.id));
    } catch (error) {
      console.warn('Failed to load favorites:', error);
    }
  };

  const toggleFavorite = async (e, trainingId) => {
    e.stopPropagation();
    if (!user) {
      toast.show('Veuillez vous connecter pour ajouter des favoris', 'error');
      return;
    }
    try {
      if (favorites.includes(trainingId)) {
        await api.delete(`/favorites/trainings/${trainingId}`);
        setFavorites(prev => prev.filter(id => id !== trainingId));
        toast.show('Retiré des favoris', 'success');
      } else {
        await api.post(`/favorites/trainings/${trainingId}`);
        setFavorites(prev => [...prev, trainingId]);
        toast.show('Ajouté aux favoris', 'success');
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      toast.show('Erreur lors de la modification des favoris', 'error');
    }
  };

  const fetchTrainings = async () => {
    setLoading(true);
    try {
      const response = await trainingsAPI.getAll({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });
      setTrainings(response.data.trainings);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination.totalPages
      }));
      setUseMockData(false);
    } catch (error) {
      console.error('Failed to fetch trainings, using mock data:', error);
      let filtered = [...mockTrainings];
      if (filters.category) filtered = filtered.filter(t => t.category_slug === filters.category);
      if (filters.level) filtered = filtered.filter(t => t.level === filters.level);
      if (filters.type) filtered = filtered.filter(t => t.type === filters.type);
      if (filters.search) {
        filtered = filtered.filter(t => 
          t.title.toLowerCase().includes(filters.search.toLowerCase()) ||
          t.description.toLowerCase().includes(filters.search.toLowerCase())
        );
      }
      setTrainings(filtered);
      setPagination(prev => ({
        ...prev,
        totalPages: Math.ceil(filtered.length / prev.limit)
      }));
      setUseMockData(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({ category: '', level: '', type: '', search: '', learningFormat: '', priceRange: [200, 10000], orderFormat: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const openTrainingModal = async (training) => {
    if (user && user.role === 'company') {
      try {
        await api.post('/history/trainings/view', { trainingId: training.id });
      } catch (error) {
        console.warn('Failed to track training view:', error);
      }
    }
    if (useMockData) {
      setSelectedTraining({ training, trainers: [] });
      setShowModal(true);
    } else {
      try {
        const response = await trainingsAPI.getById(training.id);
        setSelectedTraining(response.data);
        setShowModal(true);
      } catch (error) {
        console.error('Failed to fetch training details:', error);
        setSelectedTraining({ training, trainers: [] });
        setShowModal(true);
      }
    }
  };

  const getLevelBadge = (level) => {
    const badges = {
      beginner: { label: 'Débutant', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      intermediate: { label: 'Intermédiaire', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      advanced: { label: 'Avancé', color: 'bg-purple-100 text-purple-800 border-purple-200' },
      expert: { label: 'Expert', color: 'bg-rose-100 text-rose-800 border-rose-200' }
    };
    return badges[level] || badges.beginner;
  };

  return (
    <div className="min-h-screen bg-gray-50/50 font-sans">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
              Catalogue de <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">Formations</span>
            </h1>
            <p className="text-xl text-gray-600 font-light">
              Développez vos compétences avec nos programmes certifiants et sur-mesure.
            </p>
            {useMockData && (
              <div className="mt-4 inline-flex items-center px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-sm font-medium">
                <span className="mr-2">⚠️</span> Mode démonstration
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Sidebar Filters */}
          <div className="lg:w-72 flex-shrink-0">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                  Filtres
                </h2>
                <button
                  onClick={resetFilters}
                  className="text-sm font-medium text-purple-600 hover:text-purple-700 hover:underline transition-all"
                >
                  Réinitialiser
                </button>
              </div>

              <div className="space-y-6">
                {/* Category */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Catégorie</label>
                  <select
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none appearance-none"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                  >
                    <option value="">Toutes les catégories</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Level */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Niveau</label>
                  <select
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none"
                    value={filters.level}
                    onChange={(e) => handleFilterChange('level', e.target.value)}
                  >
                    <option value="">Tous les niveaux</option>
                    <option value="beginner">Débutant</option>
                    <option value="intermediate">Intermédiaire</option>
                    <option value="advanced">Avancé</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>

                {/* Learning Format */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Format d'apprentissage</label>
                  <select
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none"
                    value={filters.learningFormat}
                    onChange={(e) => handleFilterChange('learningFormat', e.target.value)}
                  >
                    <option value="">Tous les formats</option>
                    <option value="presentiel">Présentiel</option>
                    <option value="en_ligne">En ligne</option>
                    <option value="hybride">Hybride</option>
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Prix (DT)</label>
                  <div className="px-2">
                    <input
                      type="range"
                      min="200"
                      max="10000"
                      step="100"
                      value={filters.priceRange[1]}
                      onChange={(e) => handleFilterChange('priceRange', [200, parseInt(e.target.value)])}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                    />
                    <div className="flex justify-between mt-2 text-sm font-medium text-gray-500">
                      <span>200 DT</span>
                      <span className="text-purple-600 font-bold">{filters.priceRange[1].toLocaleString()} DT</span>
                    </div>
                  </div>
                </div>

                {/* Order Format */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Format de commande</label>
                  <div className="space-y-3">
                    <label className="flex items-start cursor-pointer group">
                      <div className="relative flex items-center">
                        <input
                          type="radio"
                          name="orderFormat"
                          value="inter"
                          checked={filters.orderFormat === 'inter'}
                          onChange={(e) => handleFilterChange('orderFormat', e.target.value)}
                          className="peer sr-only"
                        />
                        <div className="w-5 h-5 border-2 border-gray-300 rounded-full peer-checked:border-purple-600 peer-checked:border-4 transition-all"></div>
                      </div>
                      <span className="ml-3 text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Inter-entreprise <span className="block text-xs text-gray-400 font-normal">(1 à 4 personnes)</span></span>
                    </label>
                    <label className="flex items-start cursor-pointer group">
                      <div className="relative flex items-center">
                        <input
                          type="radio"
                          name="orderFormat"
                          value="intra"
                          checked={filters.orderFormat === 'intra'}
                          onChange={(e) => handleFilterChange('orderFormat', e.target.value)}
                          className="peer sr-only"
                        />
                        <div className="w-5 h-5 border-2 border-gray-300 rounded-full peer-checked:border-purple-600 peer-checked:border-4 transition-all"></div>
                      </div>
                      <span className="ml-3 text-sm text-gray-600 group-hover:text-gray-900 transition-colors">Intra-entreprise <span className="block text-xs text-gray-400 font-normal">(5+ personnes)</span></span>
                    </label>
                  </div>
                  {filters.orderFormat && (
                    <button
                      onClick={() => handleFilterChange('orderFormat', '')}
                      className="mt-3 text-xs font-medium text-gray-400 hover:text-purple-600 transition-colors flex items-center gap-1"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      Effacer la sélection
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Search and View Toggle */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-8 flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 w-full">
                <AutocompleteInput
                  value={filters.search}
                  onChange={(value) => handleFilterChange('search', value)}
                  suggestions={searchSuggestions}
                  placeholder="Rechercher une formation, un mot clé..."
                  className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all pl-12"
                  icon={
                    <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </div>
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  title="Vue grille"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  title="Vue liste"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col justify-center items-center h-96">
                <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 font-medium">Chargement des formations...</p>
              </div>
            ) : (
              <>
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8' : 'space-y-6'}>
                  {trainings.map(training => (
                    <div
                      key={training.id}
                      className={`group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden ${viewMode === 'list' ? 'flex flex-col md:flex-row' : 'flex flex-col'}`}
                      onClick={() => openTrainingModal(training)}
                    >
                      {/* Image Section */}
                      <div className={`relative overflow-hidden ${viewMode === 'list' ? 'w-full md:w-72 h-48 md:h-auto' : 'h-52'}`}>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10 opacity-60 group-hover:opacity-40 transition-opacity"></div>
                        {training.image_url ? (
                          <img
                            src={training.image_url}
                            alt={training.title}
                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center">
                            <span className="text-4xl">📚</span>
                          </div>
                        )}
                        
                        {/* Badges */}
                        <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${getLevelBadge(training.level).color}`}>
                            {getLevelBadge(training.level).label}
                          </span>
                          {training.status === 'scheduled' && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/90 text-white backdrop-blur-md shadow-sm">
                              Programmée
                            </span>
                          )}
                        </div>

                        {/* Favorite Button */}
                        <button
                          onClick={(e) => toggleFavorite(e, training.id)}
                          className="absolute top-4 right-4 z-20 p-2.5 bg-white/90 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-all transform hover:scale-110 active:scale-95"
                        >
                          <svg
                            className={`w-5 h-5 ${favorites.includes(training.id) ? 'text-rose-500 fill-current' : 'text-gray-400'}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </button>
                      </div>

                      {/* Content Section */}
                      <div className="flex-1 p-6 flex flex-col">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 text-xs font-bold uppercase tracking-wider">
                              {training.category_name || 'Formation'}
                            </span>
                            <span className="text-gray-400 text-xs">•</span>
                            <span className="text-gray-500 text-xs font-medium flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              {training.duration_days ? `${training.duration_days} jours` : `${training.duration_hours} heures`}
                            </span>
                          </div>

                          <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-purple-600 transition-colors leading-tight">
                            {training.title}
                          </h3>
                          
                          <p className="text-gray-600 text-sm leading-relaxed line-clamp-2 mb-6">
                            {training.description || 'Découvrez cette formation professionnelle complète conçue pour développer vos compétences.'}
                          </p>
                        </div>

                        <div className="pt-5 border-t border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="block text-xs text-gray-400 font-medium mb-0.5">Prix de la formation</span>
                            <span className="text-xl font-black text-gray-900">
                              {training.price ? `${training.price.toLocaleString()} DT` : 'Gratuit'}
                            </span>
                          </div>
                          <button className="px-5 py-2.5 bg-gray-900 text-white text-sm font-bold rounded-xl group-hover:bg-purple-600 transition-colors shadow-lg shadow-gray-200 group-hover:shadow-purple-200">
                            Voir détails
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {trainings.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-dashed border-gray-300">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                      <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune formation trouvée</h3>
                    <p className="text-gray-500 text-center max-w-md">
                      Essayez de modifier vos filtres ou votre recherche pour trouver ce que vous cherchez.
                    </p>
                    <button 
                      onClick={resetFilters}
                      className="mt-6 px-6 py-2.5 bg-purple-50 text-purple-700 font-bold rounded-xl hover:bg-purple-100 transition-colors"
                    >
                      Effacer tous les filtres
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
          onClose={() => {
            setShowModal(false);
            setSelectedTraining(null);
          }}
        />
      )}
    </div>
  );
};

export default TrainingCatalog;