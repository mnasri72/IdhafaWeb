import { useState, useEffect } from 'react';
import { tendersAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TenderModal from '../components/TenderModal';
import CreateTenderModal from '../components/CreateTenderModal';
import BuyCreditsModal from '../components/BuyCreditsModal';
import { useToast } from '../components/ToastContext';
import AutocompleteInput from '../components/AutocompleteInput';

const TendersList = () => {
  const { user } = useAuth();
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

  const [filters, setFilters] = useState({
    category: '',
    search: '',
    status: 'active'
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalPages: 1
  });

  useEffect(() => {
    fetchCategories();
    if (user) loadFavorites();
    if (user?.role === 'company') fetchCompanyCredits();

    // Set accessDenied for non-company users (guest, trainer, student)
    // They can see the page but not the content
    if (!user || (user.role !== 'company' && user.role !== 'admin')) {
      setAccessDenied(true);
    } else {
      setAccessDenied(false);
    }
  }, [user]);

  const toast = useToast();

  useEffect(() => {
    fetchTenders();
  }, [filters, pagination.page]);

  const fetchCompanyCredits = async () => {
    try {
      const res = await api.get('/companies/profile');
      const c = res.data.company || res.data;
      setCredits(c.credits || 0);
    } catch (e) {
      console.error('Failed to fetch company credits:', e);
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

  useEffect(() => {
    if (tenders.length > 0) {
      const suggestions = tenders.map(t => t.title);
      setSearchSuggestions([...new Set(suggestions)]);
    }
  }, [tenders]);

  const fetchCategories = async () => {
    try {
      const response = await tendersAPI.getCategories();
      // Deduplicate categories based on name to prevent visual duplicate dropdown options
      const uniqueCategories = Array.from(
        new Map(response.data.categories.map(cat => [cat.name.trim(), cat])).values()
      );
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchTenders = async () => {
    // Don't fetch tenders for non-company users (they see restriction message)
    if (!user || (user.role !== 'company' && user.role !== 'admin')) {
      setLoading(false);
      setAccessDenied(true);
      setTenders([]);
      return;
    }

    setLoading(true);
    setAccessDenied(false);
    try {
      const response = await tendersAPI.getAll({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });
      setTenders(response.data.tenders);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination.totalPages
      }));
    } catch (error) {
      console.error('Failed to fetch tenders:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setAccessDenied(true);
        setTenders([]);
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

    if (user && user.role === 'company') {
      try {
        await api.post('/history/tenders/view', { tenderId });
      } catch (error) {
        console.warn('Failed to track tender view:', error);
      }
    }

    try {
      const response = await tendersAPI.getById(tenderId);
      setSelectedTender(response.data.tender);
      setShowTenderModal(true);

      // Refresh credits after successful view (deduction happened on backend)
      if (user?.role === 'company') {
        fetchCompanyCredits();
      }
    } catch (error) {
      if (error.response?.status === 403) {
        const errorData = error.response.data;

        // Check if it's a credit-related error
        if (errorData.requiresCredits) {
          toast.show(errorData.error, 'error');
          setShowBuyCreditsModal(true);
        } else if (errorData.error?.includes('Limite')) {
          setLimitReached(true);
          setLimitMessage(errorData.error);
          toast.show(errorData.error, 'error');
        } else {
          toast.show(errorData.error || 'Accès refusé', 'error');
        }
      } else {
        console.error('Failed to fetch tender details:', error);
        toast.show('Veuillez vous connecter pour voir les détails', 'error');
      }
    }
  };

  const handleTenderCreated = () => {
    setShowCreateModal(false);
    fetchTenders();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isDeadlineSoon = (deadline) => {
    const daysUntil = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    return daysUntil <= 7 && daysUntil > 0;
  };

  const getDaysRemaining = (deadline) => {
    return Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-teal-50/30">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-green-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Hero Header */}
      <div className="relative bg-gradient-to-br from-emerald-600 via-teal-600 to-green-700 overflow-hidden z-10">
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
              <svg className="w-5 h-5 mr-2 text-green-200" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
              </svg>
              Opportunités d'affaires certifiées
            </div>

            <h1 className="text-4xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
              Appels
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-green-200 via-emerald-200 to-teal-200">
                d'Offres
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-emerald-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
              Découvrez les opportunités d'affaires et soumettez vos propositions aux entreprises
            </p>

            {/* CTA */}
            {user && (user.role === 'company' || user.role === 'admin') && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-10 py-4 bg-white text-emerald-600 rounded-2xl font-black text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
              >
                📝 Déposer un Appel d'Offre
              </button>
            )}

            {/* Stats */}
            <div className="mt-10 flex flex-wrap justify-center gap-8">
              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 shadow-xl">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-3xl font-black text-white">{tenders.length}</div>
                  <div className="text-sm font-medium text-emerald-200">Appels d'offres</div>
                </div>
              </div>

              {/* Company Credits Stat - Premium Modern Design */}
              {user?.role === 'company' && (
                <div
                  className="mt-8 group relative flex items-center gap-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-400/20 backdrop-blur-xl px-6 py-4 rounded-2xl border border-amber-300/40 shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-amber-500/30 hover:border-amber-400/60"
                  onClick={() => setShowBuyCreditsModal(true)}
                >
                  {/* Animated Background Glow */}
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-400/10 via-orange-500/10 to-yellow-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  {/* Sparkle Effect */}
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-300/50 rounded-full blur-lg animate-pulse" />
                  <div className="absolute -bottom-1 -left-1 w-6 h-6 bg-amber-400/40 rounded-full blur-md animate-pulse delay-75" />

                  {/* Coin Icon with Animation */}
                  <div className="relative z-10 w-14 h-14 bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/40 group-hover:rotate-12 transition-transform duration-300">
                    <span className="text-3xl drop-shadow-md">💰</span>
                  </div>

                  {/* Credits Info */}
                  <div className="relative z-10 text-left flex-1">
                    <div className="flex items-baseline gap-2">
                      <div className="text-3xl font-black text-white drop-shadow-md">{credits}</div>
                      <div className="text-sm font-semibold text-amber-200">pts</div>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-100/90">
                      <span>Crédits</span>
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-white/20 rounded-full text-xs font-bold text-yellow-200 group-hover:bg-white/30 transition-colors">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Recharger
                      </span>
                    </div>
                  </div>

                  {/* Arrow Icon */}
                  <div className="relative z-10 w-8 h-8 bg-white/10 rounded-full flex items-center justify-center group-hover:bg-white/20 transition-colors">
                    <svg className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-20 md:h-32" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient4)" />
            <defs>
              <linearGradient id="wave-gradient4" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                <stop offset="1" stopColor="rgb(248 250 252)" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Mobile Filter Toggle */}
          <div className="lg:hidden flex items-center justify-between bg-white/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-emerald-100">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 text-gray-900 font-bold"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              {showFilters ? 'Masquer les filtres' : 'Afficher les filtres'}
            </button>
            {Object.values(filters).some(v => v !== '' && v !== 'active') && (
              <button onClick={resetFilters} className="text-sm font-bold text-emerald-600">Réinitialiser</button>
            )}
          </div>

          {/* Filters Sidebar */}
          <div className={`lg:w-80 flex-shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-emerald-100/50 p-7 sticky top-24">
              <div className="flex items-center justify-between mb-7">
                <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                  </div>
                  Filtres
                </h2>
                <button
                  onClick={resetFilters}
                  className="text-sm font-bold text-emerald-600 hover:text-emerald-700 hover:underline transition-all"
                >
                  Réinitialiser
                </button>
              </div>

              <div className="space-y-6">
                {/* Sector Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                    </svg>
                    Secteur d'activité
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all outline-none cursor-pointer hover:border-emerald-300"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                  >
                    <option value="">Tous les secteurs</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Location Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    Localisation
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all outline-none cursor-pointer hover:border-emerald-300"
                    value={filters.location || ''}
                    onChange={(e) => handleFilterChange('location', e.target.value)}
                  >
                    <option value="">Toutes les régions</option>
                    {[
                      "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa",
                      "Jendouba", "Kairouan", "Kasserine", "Kébili", "Le Kef",
                      "Mahdia", "La Manouba", "Médenine", "Monastir", "Nabeul",
                      "Sfax", "Sidi Bouzid", "Siliana", "Sousse", "Tataouine",
                      "Tozeur", "Tunis", "Zaghouan"
                    ].map(city => (
                      <option key={city} value={city}>📍 {city}</option>
                    ))}
                  </select>
                </div>

                {/* Deadline Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                    Date limite
                  </label>
                  <select className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all outline-none cursor-pointer hover:border-emerald-300">
                    <option value="">Toutes les dates</option>
                    <option value="7">⏰ Dans 7 jours</option>
                    <option value="15">⏰ Dans 15 jours</option>
                    <option value="30">⏰ Dans 30 jours</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Search Bar */}
            <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl shadow-xl border border-emerald-100/50 mb-8">
              <form onSubmit={(e) => e.preventDefault()} className="relative z-10">
                <AutocompleteInput
                  value={filters.search}
                  onChange={(value) => handleFilterChange('search', value)}
                  suggestions={searchSuggestions}
                  placeholder="Rechercher par mot-clé..."
                  className="w-full px-6 py-4 bg-gray-50/80 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 outline-none transition-all pl-14 font-medium text-gray-700"
                  icon={
                    <svg className="w-6 h-6 text-emerald-500 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </form>
            </div>

            {/* Access Denied Banner */}
            {accessDenied ? (
              <div className="bg-white/80 backdrop-blur-xl border-2 border-emerald-200 rounded-3xl p-12 text-center shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h2 className="text-4xl font-black text-gray-900 mb-4">
                  Contenu Réservé aux Entreprises
                </h2>
                <p className="text-gray-700 text-xl mb-8 leading-relaxed max-w-2xl mx-auto">
                  Seules les entreprises abonnées peuvent consulter et soumettre des appels d'offres.
                </p>
                <div className="flex gap-4 justify-center flex-wrap">
                  {/* Show different buttons based on login status */}
                  {user ? (
                    <>
                      <p className="w-full text-gray-600 mb-4">
                        Vous êtes connecté en tant que <strong className="text-emerald-600">{user.role === 'trainer' ? 'Formateur' : user.role}</strong>.
                        Pour accéder à cette section, vous devez créer un compte Entreprise.
                      </p>
                      <button
                        onClick={() => {
                          localStorage.removeItem('token');
                          window.location.href = '/register?role=company';
                        }}
                        className="px-10 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105"
                      >
                        Se déconnecter et s'inscrire comme Entreprise
                      </button>
                      <a href="/" className="px-10 py-4 bg-white text-emerald-600 border-2 border-emerald-600 rounded-2xl font-black text-lg hover:bg-emerald-50 transition-all">
                        Retour à l'accueil
                      </a>
                    </>
                  ) : (
                    <>
                      <a href="/register?role=company" className="px-10 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                        S'inscrire comme Entreprise
                      </a>
                      <a href="/login" className="px-10 py-4 bg-white text-emerald-600 border-2 border-emerald-600 rounded-2xl font-black text-lg hover:bg-emerald-50 transition-all">
                        Se connecter
                      </a>
                    </>
                  )}
                </div>
              </div>
            ) : loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-6"></div>
                <p className="text-gray-600 font-bold">Chargement des offres...</p>
              </div>
            ) : (
              <>
                {/* Results Count */}
                <p className="text-gray-600 font-semibold mb-6 text-lg">
                  <span className="text-emerald-600">{tenders.length}</span> appel{tenders.length > 1 ? 's' : ''} d'offre{tenders.length > 1 ? 's' : ''} en cours
                </p>

                {/* Limit Reached Alert */}
                {limitReached && (
                  <div className="mb-8 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 rounded-3xl p-8 text-center shadow-xl">
                    <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <h2 className="text-3xl font-black text-red-700 mb-3">
                      Limite de consultation atteinte
                    </h2>
                    <p className="text-red-700 text-lg mb-6 max-w-2xl mx-auto">
                      {limitMessage || "Vous avez atteint la limite de consultation d'appels d'offres. Veuillez vous abonner pour débloquer l'accès illimité."}
                    </p>
                    <a href="/paiement" className="inline-block px-10 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                      Je m'abonne maintenant
                    </a>
                  </div>
                )}

                {/* Tenders Grid */}
                <div className="grid md:grid-cols-2 gap-8">
                  {tenders.map(tender => {
                    const daysRemaining = getDaysRemaining(tender.deadline);
                    const isUrgent = isDeadlineSoon(tender.deadline);

                    return (
                      <div
                        key={tender.id}
                        className={`group bg-white/80 backdrop-blur-xl rounded-3xl border-2 border-emerald-100/50 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-emerald-300 transition-all duration-500 overflow-hidden relative ${limitReached ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        onClick={() => !limitReached && openTenderModal(tender.id)}
                      >
                        {/* Favorite Button */}
                        <button
                          onClick={(e) => toggleFavorite(e, tender.id)}
                          className="absolute top-6 right-6 z-20 p-3 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl hover:bg-white transition-all transform hover:scale-125 active:scale-95"
                          title={favorites.includes(tender.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                          disabled={limitReached}
                        >
                          <svg
                            className={`w-6 h-6 ${favorites.includes(tender.id) ? 'text-rose-500 fill-current' : 'text-gray-400'} transition-colors`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </button>

                        <div className="p-7">
                          {/* Badges */}
                          <div className="flex flex-wrap items-center gap-2 mb-5">
                            <span className="px-4 py-2 bg-emerald-100 text-emerald-700 text-sm font-black rounded-xl border-2 border-emerald-200">
                              ✅ Marché en cours
                            </span>
                            {isUrgent && (
                              <span className="px-4 py-2 bg-red-100 text-red-700 text-sm font-black rounded-xl border-2 border-red-200 animate-pulse">
                                ⚡ Urgent
                              </span>
                            )}
                          </div>

                          {/* Title */}
                          <h3 className="text-2xl font-black text-gray-900 mb-4 line-clamp-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-emerald-600 group-hover:to-teal-600 transition-all">
                            {tender.title}
                          </h3>

                          {/* Description */}
                          <p className="text-gray-600 text-base mb-6 line-clamp-3 leading-relaxed">
                            {tender.description}
                          </p>

                          {/* Info Grid */}
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            <div className="p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-200">
                              <p className="text-xs text-gray-500 font-bold mb-1">📍 Localisation</p>
                              <p className="font-black text-gray-900">{tender.location || 'Tunisie'}</p>
                            </div>
                            <div className={`p-4 rounded-2xl border-2 ${isUrgent ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
                              <p className="text-xs text-gray-500 font-bold mb-1">⏰ Temps restant</p>
                              <p className={`font-black ${isUrgent ? 'text-red-600' : 'text-orange-600'}`}>
                                {daysRemaining} jour{daysRemaining > 1 ? 's' : ''}
                              </p>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-2xl border-2 border-blue-200">
                              <p className="text-xs text-gray-500 font-bold mb-1">📅 Date limite</p>
                              <p className="font-black text-gray-900 text-sm">{formatDate(tender.deadline)}</p>
                            </div>
                            <div className="p-4 bg-purple-50 rounded-2xl border-2 border-purple-200">
                              <p className="text-xs text-gray-500 font-bold mb-1">🏢 Entreprise</p>
                              <p className="font-black text-gray-900 text-sm truncate">{tender.company_name || 'Anonyme'}</p>
                            </div>
                          </div>

                          {/* Category Badge */}
                          {tender.category_name && (
                            <div className="mb-6">
                              <span className="px-4 py-2 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 rounded-xl text-sm font-black border-2 border-emerald-200">
                                {tender.category_name}
                              </span>
                            </div>
                          )}

                          {/* View Button */}
                          <button className="w-full px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-base hover:from-emerald-700 hover:to-teal-700 transition-all shadow-xl shadow-emerald-200 hover:shadow-2xl hover:shadow-emerald-300 transform hover:scale-105">
                            Voir les détails
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex justify-center gap-3 mt-12">
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                      disabled={pagination.page === 1}
                      className="px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all border-2 border-emerald-100 hover:border-emerald-300"
                    >
                      Précédent
                    </button>
                    <span className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black rounded-xl shadow-xl">
                      Page {pagination.page} sur {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                      disabled={pagination.page === pagination.totalPages}
                      className="px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all border-2 border-emerald-100 hover:border-emerald-300"
                    >
                      Suivant
                    </button>
                  </div>
                )}

                {/* Empty State */}
                {tenders.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-32 bg-white/60 backdrop-blur-xl rounded-3xl border-2 border-dashed border-emerald-200 shadow-xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                      <svg className="w-12 h-12 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 mb-3">Aucun appel d'offre trouvé</h3>
                    <p className="text-gray-600 text-center max-w-md font-medium">
                      Aucun appel d'offre ne correspond à vos critères de recherche
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showTenderModal && selectedTender && (
        <TenderModal
          tender={selectedTender}
          onClose={() => {
            setShowTenderModal(false);
            setSelectedTender(null);
          }}
        />
      )}

      {showCreateModal && (
        <CreateTenderModal
          categories={categories}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleTenderCreated}
        />
      )}

      {showBuyCreditsModal && (
        <BuyCreditsModal
          onClose={() => setShowBuyCreditsModal(false)}
          onSuccess={() => {
            setShowBuyCreditsModal(false);
            fetchCompanyCredits();
          }}
        />
      )}
    </div>
  );
};

export default TendersList;