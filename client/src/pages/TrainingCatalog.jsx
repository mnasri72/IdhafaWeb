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
      const fetchedCategories = response.data.categories || [];
      
      // Remove duplicates by using a Map with slug as key
      const uniqueCategories = Array.from(
        new Map(fetchedCategories.map(cat => [cat.slug, cat])).values()
      );
      
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Failed to fetch categories, using mock data:', error);
      setCategories(mockCategories);
      setUseMockData(true);
    }
  };

  const fetchTrainings = async () => {
    try {
      setLoading(true);
      const response = await trainingsAPI.getAll({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });
      const fetchedTrainings = response.data.trainings || response.data;
      setTrainings(Array.isArray(fetchedTrainings) ? fetchedTrainings : []);
      
      if (response.data.pagination) {
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.pagination.totalPages || Math.ceil((response.data.pagination.total || fetchedTrainings.length) / prev.limit)
        }));
      } else {
        // Calculate totalPages from trainings count if pagination data not provided
        setPagination(prev => ({
          ...prev,
          totalPages: Math.ceil(fetchedTrainings.length / prev.limit) || 1
        }));
      }
    } catch (error) {
      console.error('Failed to fetch trainings:', error);
      setUseMockData(true);
      let filtered = [];
      if (syncedTrainings && syncedTrainings.length > 0) {
        filtered = applyFilters(syncedTrainings);
      } else {
        filtered = applyFilters(mockTrainings);
      }
      setTrainings(filtered);
      // Set pagination for mock/synced data
      setPagination(prev => ({
        ...prev,
        totalPages: Math.ceil(filtered.length / prev.limit) || 1
      }));
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = async () => {
    try {
      const response = await api.get('/favorites/trainings');
      const favTrainings = response.data.trainings || [];
      setFavorites(favTrainings.map(t => t.id));
    } catch (error) {
      console.error('Failed to load favorites:', error);
    }
  };

  const toggleFavorite = async (e, trainingId) => {
    e.stopPropagation();
    if (!user) {
      toast.show('Veuillez vous connecter pour ajouter des favoris', 'warning');
      return;
    }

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
      console.error('Error toggling favorite:', error);
      toast.show('Une erreur est survenue', 'error');
    }
  };

  const openTrainingModal = async (training) => {
    try {
      const response = await trainingsAPI.getById(training.id);
      setSelectedTraining(response.data);
      setShowModal(true);
    } catch (error) {
      console.error('Failed to fetch training details:', error);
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
      category: '',
      level: '',
      type: '',
      search: '',
      learningFormat: '',
      priceRange: [200, 10000],
      orderFormat: ''
    });
  };

  const getLevelBadge = (level) => {
    const badges = {
      beginner: { label: 'Débutant', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
      intermediate: { label: 'Intermédiaire', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      advanced: { label: 'Avancé', color: 'bg-purple-100 text-purple-700 border-purple-200' },
      expert: { label: 'Expert', color: 'bg-rose-100 text-rose-700 border-rose-200' }
    };
    return badges[level] || badges.beginner;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/30">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Hero Header with Gradient */}
      <div className="relative bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 overflow-hidden z-10">
        {/* Pattern Overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>

        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            {/* Quality Badge */}
            <div className="inline-flex items-center px-5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold mb-6 shadow-xl">
              <svg className="w-5 h-5 mr-2 text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              Formations certifiantes de qualité premium
            </div>

            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
              Catalogue de
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-pink-200 via-purple-200 to-indigo-200">
                Formations
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-purple-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
              Développez vos compétences avec nos programmes certifiants, personnalisés et adaptés à vos objectifs professionnels.
            </p>

            {/* Stats Row */}
            <div className="flex flex-wrap justify-center gap-8 md:gap-12">
              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 shadow-xl">
                <div className="w-14 h-14 bg-gradient-to-br from-pink-400 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-3xl font-black text-white">{trainings.length}+</div>
                  <div className="text-sm font-medium text-purple-200">Formations</div>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 shadow-xl">
                <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-3xl font-black text-white">Expert</div>
                  <div className="text-sm font-medium text-purple-200">Formateurs</div>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 shadow-xl">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-3xl font-black text-white">Certifié</div>
                  <div className="text-sm font-medium text-purple-200">Qualité</div>
                </div>
              </div>
            </div>

            {useMockData && (
              <div className="mt-8 inline-flex items-center px-5 py-3 rounded-xl bg-amber-500/20 backdrop-blur-md border border-amber-300/30 text-amber-50 text-sm font-semibold shadow-xl">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Mode démonstration
              </div>
            )}
          </div>
        </div>

        {/* Decorative Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-20 md:h-32" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient)"/>
            <defs>
              <linearGradient id="wave-gradient" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1"/>
                <stop offset="1" stopColor="rgb(248 250 252)"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Enhanced Sidebar Filters */}
          <div className="lg:w-80 flex-shrink-0">
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-purple-100/50 p-7 sticky top-24">
              <div className="flex items-center justify-between mb-7">
                <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                  </div>
                  Filtres
                </h2>
                <button
                  onClick={resetFilters}
                  className="text-sm font-bold text-purple-600 hover:text-purple-700 hover:underline transition-all"
                >
                  Réinitialiser
                </button>
              </div>

              <div className="space-y-6">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                    </svg>
                    Catégorie
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all outline-none cursor-pointer hover:border-purple-300"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                  >
                    <option value="">Toutes les catégories</option>
                    {/* Filter unique categories by name (most reliable for display) */}
                    {Array.from(
                      new Map(categories.map(cat => [cat.name, cat])).values()
                    ).map(cat => (
                      <option key={`${cat.slug}-${cat.name}`} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Level Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                      <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Niveau
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all outline-none cursor-pointer hover:border-purple-300"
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

                {/* Learning Format Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                    </svg>
                    Format d'apprentissage
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all outline-none cursor-pointer hover:border-purple-300"
                    value={filters.learningFormat}
                    onChange={(e) => handleFilterChange('learningFormat', e.target.value)}
                  >
                    <option value="">Tous les formats</option>
                    <option value="presentiel">🏢 Présentiel</option>
                    <option value="en_ligne">💻 En ligne</option>
                    <option value="hybride">🔄 Hybride</option>
                  </select>
                </div>

                {/* Type de Formation Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                    </svg>
                    Type de formation
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all outline-none cursor-pointer hover:border-purple-300"
                    value={filters.type}
                    onChange={(e) => handleFilterChange('type', e.target.value)}
                  >
                    <option value="">Tous les types</option>
                    <option value="continue">📚 Formation continue</option>
                    <option value="a_la_carte">🎯 Formation à la carte</option>
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                      </svg>
                      Fourchette de prix
                    </span>
                    <span className="text-purple-600 font-black">{filters.priceRange[0]} - {filters.priceRange[1]} DT</span>
                  </label>
                  <input
                    type="range"
                    min="200"
                    max="10000"
                    value={filters.priceRange[1]}
                    onChange={(e) => handleFilterChange('priceRange', [filters.priceRange[0], parseInt(e.target.value)])}
                    className="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer slider-thumb"
                  />
                </div>

                {/* Order Format */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    Format de commande
                  </label>
                  <div className="space-y-3">
                    <label className="flex items-center p-4 bg-gray-50/80 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-purple-300 transition-all group">
                      <input
                        type="radio"
                        name="orderFormat"
                        value="inter"
                        checked={filters.orderFormat === 'inter'}
                        onChange={(e) => handleFilterChange('orderFormat', e.target.value)}
                        className="sr-only peer"
                      />
                      <div className="relative flex items-center justify-center w-6 h-6 mr-3">
                        <div className="w-6 h-6 border-2 border-gray-300 rounded-full peer-checked:border-purple-600 peer-checked:border-[3px] transition-all"></div>
                        <div className="absolute w-2 h-2 bg-purple-600 rounded-full opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                      </div>
                      <span className="text-sm font-semibold text-gray-600 group-hover:text-gray-900">Inter-entreprise <span className="block text-xs text-gray-400 font-normal">(Groupe ouvert)</span></span>
                    </label>

                    <label className="flex items-center p-4 bg-gray-50/80 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-purple-300 transition-all group">
                      <input
                        type="radio"
                        name="orderFormat"
                        value="intra"
                        checked={filters.orderFormat === 'intra'}
                        onChange={(e) => handleFilterChange('orderFormat', e.target.value)}
                        className="sr-only peer"
                      />
                      <div className="relative flex items-center justify-center w-6 h-6 mr-3">
                        <div className="w-6 h-6 border-2 border-gray-300 rounded-full peer-checked:border-purple-600 peer-checked:border-[3px] transition-all"></div>
                        <div className="absolute w-2 h-2 bg-purple-600 rounded-full opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                      </div>
                      <span className="text-sm font-semibold text-gray-600 group-hover:text-gray-900">Intra-entreprise <span className="block text-xs text-gray-400 font-normal">(5+ personnes)</span></span>
                    </label>
                  </div>
                  {filters.orderFormat && (
                    <button
                      onClick={() => handleFilterChange('orderFormat', '')}
                      className="mt-4 w-full text-sm font-bold text-purple-600 hover:text-purple-700 transition-colors flex items-center justify-center gap-2 py-2 bg-purple-50 rounded-lg hover:bg-purple-100"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" stroke LinejoinWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Effacer la sélection
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Training Grid */}
          <div className="flex-1">
            {/* Search Bar & View Toggle */}
            <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl shadow-xl border border-purple-100/50 mb-8 flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex-1 w-full relative">
                <AutocompleteInput
                  value={filters.search}
                  onChange={(value) => handleFilterChange('search', value)}
                  suggestions={searchSuggestions}
                  placeholder="Rechercher une formation, un mot clé..."
                  className="w-full px-6 py-4 bg-gray-50/80 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 outline-none transition-all pl-14 font-medium text-gray-700"
                  icon={
                    <svg className="w-6 h-6 text-purple-500 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </div>
              <div className="flex bg-gray-100 p-2 rounded-2xl gap-1 shadow-inner">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-3 rounded-xl transition-all font-semibold ${viewMode === 'grid' ? 'bg-white text-purple-600 shadow-lg scale-105' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                  title="Vue grille"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-3 rounded-xl transition-all font-semibold ${viewMode === 'list' ? 'bg-white text-purple-600 shadow-lg scale-105' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                  title="Vue liste"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col justify-center items-center h-96 bg-white/60 backdrop-blur-xl rounded-3xl shadow-xl border border-purple-100/50">
                <div className="w-20 h-20 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mb-6 shadow-lg"></div>
                <p className="text-gray-600 font-bold text-lg">Chargement des formations...</p>
              </div>
            ) : (
              <>
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8' : 'space-y-6'}>
                  {trainings
                    .slice((pagination.page - 1) * pagination.limit, pagination.page * pagination.limit)
                    .map(training => (
                    <div
                      key={training.id}
                      className={`group bg-white/80 backdrop-blur-xl rounded-3xl border-2 border-purple-100/50 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-purple-300 transition-all duration-500 cursor-pointer overflow-hidden ${viewMode === 'list' ? 'flex flex-col md:flex-row' : 'flex flex-col'}`}
                      onClick={() => openTrainingModal(training)}
                    >
                      {/* Image Section */}
                      <div className={`relative overflow-hidden ${viewMode === 'list' ? 'w-full md:w-80 h-56 md:h-auto' : 'h-60'}`}>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent z-10 group-hover:from-purple-900/60 transition-all duration-500"></div>
                        {training.image_url ? (
                          <img
                            src={training.image_url}
                            alt={training.title}
                            className="w-full h-full object-cover transform group-hover:scale-125 transition-transform duration-1000"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-400 via-pink-400 to-indigo-500 flex items-center justify-center">
                            <span className="text-6xl animate-bounce">📚</span>
                          </div>
                        )}

                        {/* Badges */}
                        <div className="absolute top-5 left-5 z-20 flex flex-wrap gap-2">
                          <span className={`px-4 py-2 rounded-full text-xs font-black border-2 backdrop-blur-md shadow-xl ${getLevelBadge(training.level).color}`}>
                            {getLevelBadge(training.level).label}
                          </span>
                          {training.status === 'scheduled' && (
                            <span className="px-4 py-2 rounded-full text-xs font-black bg-emerald-500 text-white backdrop-blur-md shadow-xl border-2 border-emerald-300">
                              Programmée
                            </span>
                          )}
                        </div>

                        {/* Favorite Button */}
                        <button
                          onClick={(e) => toggleFavorite(e, training.id)}
                          className="absolute top-5 right-5 z-20 p-3 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl hover:bg-white transition-all transform hover:scale-125 active:scale-95"
                        >
                          <svg
                            className={`w-6 h-6 ${favorites.includes(training.id) ? 'text-rose-500 fill-current' : 'text-gray-400'} transition-colors`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </button>
                      </div>

                      {/* Content Section */}
                      <div className="flex-1 p-7 flex flex-col">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-4 flex-wrap">
                            <span className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 text-xs font-black uppercase tracking-wider border border-purple-200">
                              {training.category_name || 'Formation'}
                            </span>
                            <span className="text-gray-400 text-sm font-bold">•</span>
                            <span className="text-gray-600 text-sm font-bold flex items-center gap-2">
                              <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {training.duration_days ? `${training.duration_days} jours` : `${training.duration_hours}h`}
                            </span>
                          </div>

                          <h3 className="text-2xl font-black text-gray-900 mb-4 line-clamp-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-pink-600 transition-all leading-tight">
                            {training.title}
                          </h3>

                          <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 mb-6 font-medium">
                            {training.description || 'Découvrez cette formation professionnelle complète conçue pour développer vos compétences et booster votre carrière.'}
                          </p>
                        </div>

                        <div className="pt-6 border-t-2 border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="block text-xs text-gray-500 font-bold mb-1 uppercase tracking-wide">Prix</span>
                            <span className="text-3xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                              {training.price ? `${training.price.toLocaleString()} DT` : 'Gratuit'}
                            </span>
                          </div>
                          <button className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-black rounded-2xl hover:from-purple-700 hover:to-pink-700 transition-all shadow-xl shadow-purple-200 hover:shadow-2xl hover:shadow-purple-300 transform hover:scale-105 active:scale-95">
                            Voir détails
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Modern Pagination with Page Numbers */}
                {trainings.length > 0 && (
                  <div className="mt-16 flex flex-col items-center gap-8">
                    {/* Page Navigation */}
                    <div className="flex items-center gap-2 flex-wrap justify-center">
                      {/* Previous Button */}
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                        disabled={pagination.page === 1}
                        className="px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all border-2 border-purple-100 hover:border-purple-300 disabled:hover:border-purple-100 flex items-center gap-2 hover:-translate-x-1 active:scale-95"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                        <span className="hidden sm:inline">Précédent</span>
                      </button>

                      {/* Page Numbers */}
                      <div className="flex items-center gap-2">
                        {(() => {
                          const pages = [];
                          const totalPages = pagination.totalPages;
                          const currentPage = pagination.page;
                          
                          // Always show first page
                          pages.push(
                            <button
                              key={1}
                              onClick={() => setPagination(prev => ({ ...prev, page: 1 }))}
                              className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${
                                currentPage === 1
                                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-300 scale-110'
                                  : 'bg-white/80 backdrop-blur-xl text-gray-700 hover:bg-purple-50 border-2 border-purple-100 hover:border-purple-300 hover:scale-105 shadow-md'
                              }`}
                            >
                              1
                            </button>
                          );

                          // Show ellipsis after first page if needed
                          if (currentPage > 3) {
                            pages.push(
                              <span key="ellipsis-1" className="px-2 text-gray-400 font-bold">
                                ...
                              </span>
                            );
                          }

                          // Show pages around current page
                          const startPage = Math.max(2, currentPage - 1);
                          const endPage = Math.min(totalPages - 1, currentPage + 1);

                          for (let i = startPage; i <= endPage; i++) {
                            pages.push(
                              <button
                                key={i}
                                onClick={() => setPagination(prev => ({ ...prev, page: i }))}
                                className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${
                                  currentPage === i
                                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-300 scale-110'
                                    : 'bg-white/80 backdrop-blur-xl text-gray-700 hover:bg-purple-50 border-2 border-purple-100 hover:border-purple-300 hover:scale-105 shadow-md'
                                }`}
                              >
                                {i}
                              </button>
                            );
                          }

                          // Show ellipsis before last page if needed
                          if (currentPage < totalPages - 2) {
                            pages.push(
                              <span key="ellipsis-2" className="px-2 text-gray-400 font-bold">
                                ...
                              </span>
                            );
                          }

                          // Always show last page if more than 1 page
                          if (totalPages > 1) {
                            pages.push(
                              <button
                                key={totalPages}
                                onClick={() => setPagination(prev => ({ ...prev, page: totalPages }))}
                                className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${
                                  currentPage === totalPages
                                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-300 scale-110'
                                    : 'bg-white/80 backdrop-blur-xl text-gray-700 hover:bg-purple-50 border-2 border-purple-100 hover:border-purple-300 hover:scale-105 shadow-md'
                                }`}
                              >
                                {totalPages}
                              </button>
                            );
                          }

                          return pages;
                        })()}
                      </div>

                      {/* Next Button */}
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                        disabled={pagination.page === pagination.totalPages}
                        className="px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all border-2 border-purple-100 hover:border-purple-300 disabled:hover:border-purple-100 flex items-center gap-2 hover:translate-x-1 active:scale-95"
                      >
                        <span className="hidden sm:inline">Suivant</span>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>

                    {/* Page Info */}
                    <div className="text-center">
                      <p className="text-gray-600 font-semibold">
                        Page <span className="text-purple-600 font-black">{pagination.page}</span> sur <span className="text-purple-600 font-black">{pagination.totalPages}</span>
                        <span className="text-gray-400 mx-2">•</span>
                        <span className="text-gray-500">{trainings.length} formation{trainings.length > 1 ? 's' : ''} au total</span>
                      </p>
                    </div>
                  </div>
                )}

                {trainings.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-32 bg-white/60 backdrop-blur-xl rounded-3xl border-2 border-dashed border-purple-200 shadow-xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                      <svg className="w-12 h-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 mb-3">Aucune formation trouvée</h3>
                    <p className="text-gray-600 text-center max-w-md mb-8 font-medium">
                      Essayez de modifier vos filtres ou votre recherche pour trouver ce que vous cherchez.
                    </p>
                    <button
                      onClick={resetFilters}
                      className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black rounded-2xl hover:from-purple-700 hover:to-pink-700 transition-all shadow-xl hover:shadow-2xl transform hover:scale-105"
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
