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
    filter: ''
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
      console.log('TrainingCatalog: Synced trainings updated -', syncedTrainings.map(t => ({ id: t.id, hasImage: !!t.image_url })));
      // Apply filters if needed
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
    // Note: 'best_seller', 'new', 'featured' are handled by backend, 
    // but for synced/mock data we might want to implement them here too if needed.
    // For now, we leave them as backend-only or basic sorting.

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
      console.log('Trainings fetched:', response.data.trainings.map(t => ({ id: t.id, title: t.title, hasImage: !!t.image_url })));
      setTrainings(response.data.trainings);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination.totalPages
      }));
      setUseMockData(false);
    } catch (error) {
      console.error('Failed to fetch trainings, using mock data:', error);
      // Use mock data and apply filters
      let filtered = [...mockTrainings];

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
    setFilters({ category: '', level: '', type: '', search: '', filter: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const openTrainingModal = async (training) => {
    // Track training view for companies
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
      beginner: { label: 'Débutant', color: 'bg-green-100 text-green-800' },
      intermediate: { label: 'Intermédiaire', color: 'bg-yellow-100 text-yellow-800' },
      advanced: { label: 'Avancé', color: 'bg-orange-100 text-orange-800' },
      expert: { label: 'Expert', color: 'bg-red-100 text-red-800' }
    };
    return badges[level] || badges.beginner;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Catalogue de Formations</h1>
        <p className="text-gray-600">Découvrez nos formations professionnelles</p>
        {useMockData && (
          <p className="text-sm text-orange-600 mt-2">
            ⚠️ Mode démonstration - Données d'exemple affichées
          </p>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-64 flex-shrink-0">
          <div className="card sticky top-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Filtres</h2>
              <button
                onClick={resetFilters}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                Réinitialiser
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Catégorie</label>
              <select
                className="input-field"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="">Toutes les catégories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Niveau</label>
              <select
                className="input-field"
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

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Type de formation</label>
              <select
                className="input-field"
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">Tous les types</option>
                <option value="continue">Formation Continue</option>
                <option value="a_la_carte">À la carte</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex-1">
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <AutocompleteInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                suggestions={searchSuggestions}
                placeholder="Rechercher une formation..."
                className="input-field"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleFilterChange('filter', filters.filter === 'best_seller' ? '' : 'best_seller')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${filters.filter === 'best_seller' ? 'bg-yellow-500 text-white shadow-md' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
              >
                🔥 Best Sellers
              </button>
              <button
                onClick={() => handleFilterChange('filter', filters.filter === 'new' ? '' : 'new')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${filters.filter === 'new' ? 'bg-green-500 text-white shadow-md' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
              >
                🆕 Nouveau
              </button>
              <button
                onClick={() => handleFilterChange('filter', filters.filter === 'featured' ? '' : 'featured')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${filters.filter === 'featured' ? 'bg-purple-500 text-white shadow-md' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
              >
                ⭐ En vedette
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}
                title="Vue grille"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}
                title="Vue liste"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <>
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-4'}>
                {trainings.map(training => (
                  <div
                    key={training.id}
                    className={`card overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer group ${viewMode === 'list' ? 'flex gap-4' : 'flex flex-col'}`}
                    onClick={() => openTrainingModal(training)}
                  >
                    {/* Image Section */}
                    <div className="relative h-40 md:h-48 bg-gradient-to-br from-primary-500 via-primary-400 to-purple-500 overflow-hidden">
                      {training.image_url ? (
                        <img
                          src={training.image_url}
                          alt={training.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white">
                          <svg className="w-16 h-16 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}

                      {/* Favorite Button */}
                      <button
                        onClick={(e) => toggleFavorite(e, training.id)}
                        className="absolute top-3 right-3 z-10 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition-colors"
                        title={favorites.includes(training.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                      >
                        <svg
                          className={`w-5 h-5 ${favorites.includes(training.id) ? 'text-red-500 fill-current' : 'text-gray-400'}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                          />
                        </svg>
                      </button>

                      {/* Level Badge */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getLevelBadge(training.level).color} shadow-md`}>
                          {getLevelBadge(training.level).label}
                        </span>
                      </div>
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 flex flex-col p-4">
                      <h3 className="text-lg font-bold text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-600 transition">
                        {training.title}
                      </h3>

                      <p className="text-sm text-gray-600 mb-3 line-clamp-2 flex-1">
                        {training.description}
                      </p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-2 mb-4">
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full font-medium">
                          {training.category_name}
                        </span>
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full font-medium">
                          {training.duration_days ? `${training.duration_days}j` : `${training.duration_hours}h`}
                        </span>
                        {training.status === 'scheduled' && (
                          <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full font-medium">
                            Programmée
                          </span>
                        )}
                      </div>

                      {/* Footer - Price and Views */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <span className="text-lg font-bold text-primary-600">
                          {training.price ? `${training.price} DT` : 'Gratuit'}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          {training.views}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {trainings.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg">Aucune formation trouvée</p>
                </div>
              )}
            </>
          )}

          {/* Pagination */}
          {!loading && pagination.totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-8">
              <button
                onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                disabled={pagination.page === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Précédent
              </button>

              <span className="text-gray-600 font-medium">
                Page {pagination.page} sur {pagination.totalPages}
              </span>

              <button
                onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.totalPages, prev.page + 1) }))}
                disabled={pagination.page === pagination.totalPages}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Suivant
              </button>
            </div>
          )}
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