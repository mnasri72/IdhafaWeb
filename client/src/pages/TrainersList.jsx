import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { trainersAPI, trainingsAPI } from '../services/api';
import { tunisianCities } from '../data/tunisianCities';
import { useAuth } from '../context/AuthContext';
import TrainerProfileModal from '../components/TrainerProfileModal';
import LockedTrainerProfileModal from '../components/LockedTrainerProfileModal';
import SendCollaborationRequestModal from '../components/SendCollaborationRequestModal';
import { useToast } from '../components/ToastContext';
import AutocompleteInput from '../components/AutocompleteInput';
import { useTranslation } from 'react-i18next';

import BuyCreditsModal from '../components/BuyCreditsModal';
import Pagination from '../components/Pagination';

const TrainersList = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
  const [credits, setCredits] = useState(0);

  const [companyLimits, setCompanyLimits] = useState({
    consultationsRestantesFormateurDetail: 10,
    communicationsRestantesFormateur: 10
  });
  const [showFilters, setShowFilters] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showLockedModal, setShowLockedModal] = useState(false);
  const [showCollaborationModal, setShowCollaborationModal] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [specialtySuggestions, setSpecialtySuggestions] = useState([]);
  const [isGuest, setIsGuest] = useState(false);
  const [clearVisibleCount, setClearVisibleCount] = useState(5);
  const [favorites, setFavorites] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);

  // Access control - only company, trainer, and admin/moderator can see content
  const isCompany = user?.role === 'company';
  const isTrainer = user?.role === 'trainer';
  const isAdmin = user?.role === 'admin';
  const isModerator = user?.role === 'moderator';
  const hasAccess = isCompany || isTrainer || isAdmin || isModerator;

  const [filters, setFilters] = useState({
    specialty: '',
    region: '',
    search: '',
    category: '',
    years_experience: '',
    cv_type: '',
    professional_status: '',
    availability: '',
    featured: false,
    new_trainers: false
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalPages: 1
  });

  const toast = useToast();

  useEffect(() => {
    // Only fetch data for authorized users
    if (hasAccess) {
      fetchCategories();
      fetchCities();
      fetchTrainers();
      if (user && user.role === 'company') {
        fetchCompanyLimits();
      }
      if (user && user.role === 'trainer') {
        fetchTrainerCredits();
      }
      if (user) {
        loadFavorites();
      }
    } else {
      // For guests/students, stop loading
      setLoading(false);
    }
  }, [filters, pagination.page, user, hasAccess]);

  useEffect(() => {
    const handler = () => {
      try {
        fetchCompanyLimits();
        fetchTrainers();
      } catch (e) {
        console.error('Error handling profile:refreshed event', e);
      }
    };
    window.addEventListener('profile:refreshed', handler);

    // Parse URL for shared profile
    const params = new URLSearchParams(window.location.search);
    const trainerId = params.get('id');
    if (trainerId && hasAccess) {
      // Small timeout to let initial fetch start if needed
      setTimeout(() => {
        openTrainerProfile(trainerId);
      }, 500);
    }

    return () => window.removeEventListener('profile:refreshed', handler);
  }, []);

  const fetchCompanyLimits = async () => {
    try {
      const res = await api.get('/companies/profile');
      const c = res.data.company || res.data;
      setCompanyLimits({
        consultationsRestantesFormateurDetail: c.consultations_restantes_formateur_detail ?? 0,
        communicationsRestantesFormateur: c.communications_restantes_formateur ?? 0
      });
      setCredits(c.credits || 0);
    } catch (e) {
      console.error('Failed to fetch company limits:', e);
      setCompanyLimits({ consultationsRestantesFormateurDetail: 0, communicationsRestantesFormateur: 0 });
      // Don't reset credits to 0 on error if we had a value, or maybe we should? 
      // safer to keep previous or 0.
      setCredits(prev => prev || 0);
    }
  };

  const fetchTrainerCredits = async () => {
    try {
      const res = await api.get('/trainers/profile');
      const t = res.data.trainer || res.data;
      setCredits(t.credits || 0);
    } catch (e) {
      console.error('Failed to fetch trainer credits:', e);
      setCredits(prev => prev || 0);
    }
  };

  const loadFavorites = async () => {
    try {
      const response = await api.get('/favorites/trainers');
      setFavorites(response.data.trainers.map(t => t.id));
    } catch (error) {
      console.warn('Failed to load favorites:', error);
    }
  };

  const toggleFavorite = async (e, trainerId) => {
    e.stopPropagation();

    if (!user) {
      toast.show('Veuillez vous connecter pour ajouter des favoris', 'error');
      return;
    }

    try {
      if (favorites.includes(trainerId)) {
        await api.delete(`/favorites/trainers/${trainerId}`);
        setFavorites(prev => prev.filter(id => id !== trainerId));
        toast.show('Retiré des favoris', 'success');
      } else {
        await api.post(`/favorites/trainers/${trainerId}`);
        setFavorites(prev => [...prev, trainerId]);
        toast.show('Ajouté aux favoris', 'success');
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      toast.show('Erreur lors de la modification des favoris', 'error');
    }
  };





  useEffect(() => {
    if (trainers.length > 0) {
      const names = trainers.map(t => `${t.first_name} ${t.last_name}`);
      setSearchSuggestions([...new Set(names)]);
      const specialties = trainers.flatMap(t => t.specialties || []);
      setSpecialtySuggestions([...new Set(specialties)]);
    }
  }, [trainers]);

  const fetchCategories = async () => {
    try {
      const response = await trainingsAPI.getCategories();
      const uniqueCategories = Array.from(
        new Map((response.data.categories || []).map(cat => [cat.name, cat])).values()
      );
      setCategories(uniqueCategories);
    } catch (error) {
      console.warn('Failed to fetch categories:', error);
    }
  };

  const fetchCities = async () => {
    try {
      const response = await trainersAPI.getCities();
      setCities(response.data.cities || []);
    } catch (error) {
      console.warn('Failed to fetch cities:', error);
    }
  };

  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const response = await trainersAPI.getAll({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });

      setTrainers(response.data.trainers);
      setIsGuest(response.data.isGuest);
      setClearVisibleCount(response.data.clearVisibleCount);

      if (response.data.hasActivePaidSubscription !== undefined) {
        setCompanyLimits(prev => ({
          ...prev,
          hasActivePaidSubscription: response.data.hasActivePaidSubscription,
          freeViewsRemaining: response.data.freeViewsRemaining || 0,
          freeViewsUsed: response.data.freeViewsUsed || 0
        }));
      }

      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination.totalPages,
        totalCount: response.data.pagination.totalCount || 0
      }));
    } catch (error) {
      console.error('Failed to fetch trainers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      specialty: '', region: '', search: '',
      category: '', years_experience: '', cv_type: '', professional_status: '', availability: '',
      featured: false, new_trainers: false
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const openTrainerProfile = async (trainerId) => {
    console.log('Opening trainer profile for:', trainerId);
    try {
      // 1. Get trainer details (this triggers deduction on backend if applicable)
      const response = await trainersAPI.getById(trainerId);

      if (!response.data.reviews) {
        response.data.reviews = [];
      }

      setSelectedTrainer(response.data);

      const accessInfo = response.data.accessInfo || {};

      if (accessInfo.unlockedWithFreeView) {
        toast.show(`Profil débloqué! ${accessInfo.freeViewsRemaining} consultations gratuites restantes`, 'success');
      }

      // 2. Refresh credits immediately to reflect deduction
      if (user?.role === 'company') {
        console.log('Refreshing company credits...');
        await fetchCompanyLimits();
      } else if (user?.role === 'trainer') {
        console.log('Refreshing trainer credits...');
        await fetchTrainerCredits();
      }

      setShowModal(true);

      // 3. Track view in history
      if (user && user.role === 'company') {
        try {
          await api.post('/history/trainers/view', { trainerId });
        } catch (err) {
          console.warn('Failed to track view in history:', err);
        }
      }
    } catch (error) {
      console.error('Failed to fetch trainer profile:', error);

      if (error.response?.status === 403) {
        const errorData = error.response.data;
        if (errorData.requiresAuth) {
          toast.show('Veuillez vous connecter pour voir ce profil', 'error');
          window.location.href = '/login';
        } else if (errorData.requiresSubscription) {
          toast.show(errorData.message || 'Crédits insuffisants pour voir ce profil', 'error');
        } else if (errorData.accessDeniedReason && errorData.accessDeniedReason.includes('Solde insuffisant')) {
          toast.show(errorData.accessDeniedReason, 'error');
          setShowBuyCreditsModal(true);
        } else {
          toast.show(errorData.message || 'Accès refusé', 'error');
        }
      } else {
        toast.show('Erreur lors du chargement du profil', 'error');
      }
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={i <= rating ? 'text-yellow-400' : 'text-gray-300'}>
          ★
        </span>
      );
    }
    return stars;
  };

  // Access restriction for guests and students
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30">
        {/* Animated Background */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-purple-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>

        {/* Hero Section - Identical to Main Page */}
        <div className="relative bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 overflow-hidden z-10">
          {/* Pattern Overlay */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}></div>
          </div>

          <div className="container mx-auto px-4 py-16 md:py-24 relative z-10 text-center">
            <div className="inline-flex items-center px-5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold mb-6 shadow-xl">
              🚀 {t('nav.trainers', 'Formateurs')} & Experts
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
              {t('trainers.hero_title', 'Trouver des')}
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-blue-200 to-indigo-200">
                {t('trainers.hero_title_accent', 'Formateurs Experts')}
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
              {t('trainers.hero_subtitle', 'Connectez-vous avec des experts qualifiés et développez les compétences de vos équipes')}
            </p>
          </div>

          {/* Wave Decoration */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg className="w-full h-20" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
              <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient-restricted)" />
              <defs>
                <linearGradient id="wave-gradient-restricted" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                  <stop offset="1" stopColor="rgb(248 250 252)" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Premium Restriction Message */}
        <div className="container mx-auto px-4 py-16 relative z-10">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white/80 backdrop-blur-xl border-2 border-indigo-100 rounded-[2.5rem] p-12 text-center shadow-2xl">
              <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl rotate-12 group hover:rotate-0 transition-transform duration-500">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>

              <h2 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-6">
                Contenu Réservé
              </h2>

              <div className="max-w-2xl mx-auto mb-10">
                <p className="text-xl text-gray-700 leading-relaxed mb-4">
                  La liste des formateurs est <strong className="text-indigo-600">réservée aux Entreprises et Formateurs</strong>.
                </p>
                {user ? (
                  <div className="mt-6 p-6 bg-blue-50 rounded-2xl border border-blue-200">
                    <p className="text-gray-700 font-medium">
                      Vous êtes connecté en tant que <strong className="text-blue-600 text-lg">{user.role === 'student' ? 'Étudiant' : user.role}</strong>.
                    </p>
                    <p className="text-gray-600 mt-2">
                      Pour accéder à cette section, créez un compte Entreprise ou Formateur.
                    </p>
                  </div>
                ) : (
                  <p className="text-lg text-gray-600 leading-relaxed">
                    Inscrivez-vous ou connectez-vous pour accéder à notre réseau d'experts.
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center flex-wrap max-w-3xl mx-auto">
                {user ? (
                  <>
                    <button
                      onClick={() => {
                        localStorage.removeItem('token');
                        window.location.href = '/register?role=company';
                      }}
                      className="group relative px-8 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:shadow-blue-500/50 transition-all transform hover:scale-105 active:scale-95 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="relative flex items-center gap-2 justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        S'inscrire comme Entreprise
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        localStorage.removeItem('token');
                        window.location.href = '/register?role=trainer';
                      }}
                      className="group relative px-8 py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105 active:scale-95 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-700 to-pink-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="relative flex items-center gap-2 justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        S'inscrire comme Formateur
                      </span>
                    </button>
                    <a href="/" className="px-8 py-5 bg-white text-gray-700 border-2 border-gray-300 rounded-2xl font-black text-lg hover:bg-gray-50 hover:border-gray-400 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2 justify-center">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                      Retour à l'accueil
                    </a>
                  </>
                ) : (
                  <>
                    <a href="/register?role=company" className="group relative px-8 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:shadow-blue-500/50 transition-all transform hover:scale-105 active:scale-95 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="relative flex items-center gap-2 justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        S'inscrire comme Entreprise
                      </span>
                    </a>
                    <a href="/register?role=trainer" className="group relative px-8 py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:shadow-purple-500/50 transition-all transform hover:scale-105 active:scale-95 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-700 to-pink-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="relative flex items-center gap-2 justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        S'inscrire comme Formateur
                      </span>
                    </a>
                    <a href="/login" className="px-8 py-5 bg-white text-blue-600 border-2 border-blue-600 rounded-2xl font-black text-lg hover:bg-blue-50 hover:border-blue-700 transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2 justify-center">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                      </svg>
                      Se connecter
                    </a>
                  </>
                )}
              </div>

              {/* Benefits Section */}
              <div className="mt-12 pt-12 border-t border-gray-200">
                <h3 className="text-2xl font-black text-gray-900 mb-8">Pourquoi rejoindre AL-IDHAFA ?</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center mb-4 mx-auto">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <h4 className="font-black text-gray-900 mb-2">Réseau d'experts</h4>
                    <p className="text-sm text-gray-600">Accédez à des formateurs certifiés et qualifiés</p>
                  </div>
                  <div className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl border border-purple-100">
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mb-4 mx-auto">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h4 className="font-black text-gray-900 mb-2">Qualité vérifiée</h4>
                    <p className="text-sm text-gray-600">Tous les profils sont vérifiés et certifiés</p>
                  </div>
                  <div className="p-6 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mb-4 mx-auto">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <h4 className="font-black text-gray-900 mb-2">Plateforme facile</h4>
                    <p className="text-sm text-gray-600">Interface intuitive et moderne</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-purple-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Hero Header - Identical to Missions Style */}
      <div className="relative bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 overflow-hidden z-10">
        {/* Pattern Overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>

        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10 text-center">
          <div className="inline-flex items-center px-5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-semibold mb-6 shadow-xl">
            🚀 {t('nav.trainers', 'Formateurs')} & Experts
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
            {t('trainers.hero_title', 'Trouver des')}
            <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-blue-200 to-indigo-200">
              {t('trainers.hero_title_accent', 'Formateurs Experts')}
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-blue-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
            {t('trainers.hero_subtitle', 'Connectez-vous avec des experts qualifiés et développez les compétences de vos équipes')}
          </p>

          <div className="flex justify-center flex-wrap gap-6 items-center">
            {isTrainer && (
              <button
                onClick={() => navigate('/profile?tab=personal')}
                className="bg-white text-indigo-900 px-10 py-4 rounded-2xl font-black text-lg hover:scale-105 transition-all shadow-2xl flex items-center gap-2 group"
              >
                <span className="group-hover:rotate-12 transition-transform">🎯</span>
                <span>Optimiser mon profil</span>
              </button>
            )}

            {isCompany && (
              <button
                onClick={() => navigate('/missions')}
                className="bg-white text-indigo-900 px-10 py-4 rounded-2xl font-black text-lg hover:scale-105 transition-all shadow-2xl flex items-center gap-2 group"
              >
                <span className="group-hover:rotate-12 transition-transform">🚀</span>
                <span>Publier une mission</span>
              </button>
            )}

            {(isCompany || isTrainer || isAdmin || isModerator) && (
              <div
                className="group relative flex items-center gap-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-400/20 backdrop-blur-xl px-6 py-4 rounded-2xl border border-amber-300/40 shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-amber-500/30"
                onClick={() => setShowBuyCreditsModal(true)}
              >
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
            <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient-trainers)" />
            <defs>
              <linearGradient id="wave-gradient-trainers" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                <stop offset="1" stopColor="rgb(248 250 252)" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 relative z-10">
        {/* Premium Results Header */}
        <div className="mb-10">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-blue-100/50 p-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-black text-gray-900">Nos Formateurs</h2>
                  <p className="text-gray-600 font-medium">
                    <span className="text-blue-600 font-black text-lg">{trainers.length}</span> {trainers.length > 1 ? 'experts disponibles' : 'expert disponible'}
                  </p>
                </div>
              </div>

              {/* View Mode Toggle - Desktop */}
              <div className="hidden md:flex bg-gray-100 p-2 rounded-2xl gap-1 shadow-inner">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-6 py-3 rounded-xl transition-all font-semibold flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-lg scale-105' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                  title="Vue grille"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  <span>Grille</span>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-6 py-3 rounded-xl transition-all font-semibold flex items-center gap-2 ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-lg scale-105' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                  title="Vue liste"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  <span>Liste</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => {
              setFilters(prev => ({
                ...prev,
                featured: !prev.featured,
                new_trainers: false  // Only one filter at a time
              }));
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className={`px-6 py-3 rounded-2xl font-bold text-lg transition-all transform hover:scale-105 flex items-center gap-2 ${filters.featured
              ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg shadow-orange-500/30'
              : 'bg-white/80 text-gray-700 border-2 border-yellow-400/50 hover:border-yellow-500'
              }`}
          >
            <span>⭐</span>
            <span>En vedette</span>
          </button>
          <button
            onClick={() => {
              setFilters(prev => ({
                ...prev,
                new_trainers: !prev.new_trainers,
                featured: false  // Only one filter at a time
              }));
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className={`px-6 py-3 rounded-2xl font-bold text-lg transition-all transform hover:scale-105 flex items-center gap-2 ${filters.new_trainers
              ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-lg shadow-emerald-500/30'
              : 'bg-white/80 text-gray-700 border-2 border-green-400/50 hover:border-green-500'
              }`}
          >
            <span>🆕</span>
            <span>Nouveaux Formateurs</span>
          </button>
          {(filters.featured || filters.new_trainers) && (
            <button
              onClick={() => {
                setFilters(prev => ({ ...prev, featured: false, new_trainers: false }));
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="px-6 py-3 rounded-2xl font-bold text-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all flex items-center gap-2"
            >
              <span>✕</span>
              <span>Effacer filtre</span>
            </button>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Mobile Filter Toggle */}
          <div className="lg:hidden flex items-center justify-between bg-white/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-blue-100">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 text-gray-900 font-bold"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              {showFilters ? 'Masquer les filtres' : 'Afficher les filtres'}
            </button>
            {Object.values(filters).some(v => v !== '' && v !== false) && (
              <button onClick={resetFilters} className="text-sm font-bold text-blue-600">Réinitialiser</button>
            )}
          </div>

          {/* Filters Sidebar */}
          <div className={`lg:w-80 flex-shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-blue-100/50 p-7 sticky top-24">
              <div className="flex items-center justify-between mb-7">
                <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                  </div>
                  Filtres
                </h2>
                <button
                  onClick={resetFilters}
                  className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline transition-all"
                >
                  Réinitialiser
                </button>
              </div>

              <div className="space-y-6">
                {/* Search Filter */}
                <form onSubmit={(e) => e.preventDefault()}>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                    </svg>
                    Recherche
                  </label>
                  <AutocompleteInput
                    value={filters.search}
                    onChange={(value) => handleFilterChange('search', value)}
                    suggestions={searchSuggestions}
                    placeholder="Nom du formateur..."
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none hover:border-blue-300"
                  />
                </form>

                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                    </svg>
                    Catégorie
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                  >
                    <option value="">Toutes les catégories</option>
                    {categories.map(cat => (
                      <option key={cat.id || cat.slug} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Region Filter (Renamed to Ville) */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    Ville
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.region}
                    onChange={(e) => handleFilterChange('region', e.target.value)}
                  >
                    <option value="">Toutes les régions</option>
                    {tunisianCities.map((city, index) => (
                      <option key={index} value={city}>📍 {city}</option>
                    ))}
                  </select>
                </div>

                {/* Specialty Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                    </svg>
                    Spécialité
                  </label>
                  <AutocompleteInput
                    value={filters.specialty}
                    onChange={(value) => handleFilterChange('specialty', value)}
                    suggestions={specialtySuggestions}
                    placeholder="Ex: React, Python..."
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none hover:border-blue-300"
                  />
                </div>

                {/* Years Experience Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                    Années d'expérience
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.years_experience}
                    onChange={(e) => handleFilterChange('years_experience', e.target.value)}
                  >
                    <option value="">Tous les niveaux</option>
                    <option value="0-2">0-2 ans</option>
                    <option value="3-5">3-5 ans</option>
                    <option value="5-10">5-10 ans</option>
                    <option value="10+">+10 ans</option>
                  </select>
                </div>

                {/* CV Type Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                    Type de CV
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.cv_type}
                    onChange={(e) => handleFilterChange('cv_type', e.target.value)}
                  >
                    <option value="">Tout</option>
                    <option value="malek">Malek</option>
                    <option value="standard">Standard</option>
                    <option value="both">Les deux (Malek & Standard)</option>
                  </select>
                </div>

                {/* Professional Status Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                      <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
                    </svg>
                    État Professionnel
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.professional_status}
                    onChange={(e) => handleFilterChange('professional_status', e.target.value)}
                  >
                    <option value="">Tout</option>
                    <option value="En poste">En poste</option>
                    <option value="En recherche active">En recherche active</option>
                    <option value="Freelance">Freelance</option>
                    <option value="Consultant">Consultant</option>
                    <option value="Étudiant">Étudiant</option>
                    <option value="Retraité">Retraité</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                {/* Availability Filter */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    Disponibilité
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-gray-50/80 border-2 border-gray-200 rounded-xl text-gray-700 font-medium focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all outline-none cursor-pointer hover:border-blue-300"
                    value={filters.availability}
                    onChange={(e) => handleFilterChange('availability', e.target.value)}
                  >
                    <option value="">Tout</option>
                    <option value="Disponible">Disponible</option>
                    <option value="Indisponible">Indisponible</option>
                    <option value="Indéfini">Indéfini</option>
                    <option value="Partiellement défini">Partiellement défini</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Search Bar */}
            <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl shadow-xl border border-blue-100/50 mb-8 relative z-30">
              <form onSubmit={(e) => e.preventDefault()} className="relative">
                <AutocompleteInput
                  value={filters.search}
                  onChange={(value) => handleFilterChange('search', value)}
                  suggestions={searchSuggestions}
                  placeholder="Rechercher un formateur..."
                  className="w-full px-6 py-4 bg-gray-50/80 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all pl-14 font-medium text-gray-700"
                  icon={
                    <svg className="w-6 h-6 text-blue-500 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </form>
            </div>

            {loading ? (
              <div className="flex flex-col justify-center items-center h-96 bg-white/60 backdrop-blur-xl rounded-3xl shadow-xl border border-blue-100/50">
                <div className="w-20 h-20 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-6 shadow-lg"></div>
                <p className="text-gray-600 font-bold text-lg">Chargement des formateurs...</p>
              </div>
            ) : (
              <>
                <div className={viewMode === 'grid'
                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                  : "flex flex-col gap-6"
                }>
                  {trainers.map((t, index) => {
                    const isBlurred = index >= clearVisibleCount;
                    const canUnlock = user && companyLimits.freeViewsRemaining > 0;
                    const trainer = { ...t, isBlurred, canUnlock };

                    return (
                      <div
                        key={trainer.id}
                        className={`group bg-white/80 backdrop-blur-xl rounded-3xl border-2 border-blue-100/50 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-blue-300 transition-all duration-500 cursor-pointer overflow-hidden relative ${viewMode === 'list' ? 'flex flex-col md:flex-row' : 'flex flex-col'}`}
                      >
                        {/* Blur Overlay for Locked Trainers */}
                        {trainer.isBlurred && (
                          <div className="absolute inset-0 backdrop-blur-md bg-white/40 z-20 flex items-center justify-center">
                            <div className="bg-white/95 backdrop-blur-sm p-8 rounded-3xl shadow-2xl text-center max-w-xs border-2 border-blue-200">
                              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                              </div>
                              <h4 className="font-black text-xl mb-3 text-gray-900">Profil Verrouillé</h4>
                              {!user ? (
                                <>
                                  <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                                    Créez un compte pour débloquer ce profil
                                  </p>
                                  <div className="flex gap-3">
                                    <a href="/register" className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg">
                                      S'inscrire
                                    </a>
                                    <a href="/login" className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-200 transition-all">
                                      Connexion
                                    </a>
                                  </div>
                                </>
                              ) : trainer.canUnlock ? (
                                <>
                                  <p className="text-sm text-gray-600 mb-2">
                                    Utilisez une consultation gratuite
                                  </p>
                                  <p className="text-xs text-blue-600 font-bold mb-5">
                                    {companyLimits.freeViewsRemaining} consultations restantes
                                  </p>
                                  <button
                                    onClick={() => openTrainerProfile(trainer.id)}
                                    className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-black rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl"
                                  >
                                    Débloquer ({companyLimits.freeViewsRemaining}/10)
                                  </button>
                                </>
                              ) : (
                                <>
                                  <p className="text-sm text-gray-600 mb-5">
                                    Achetez des crédits pour voir plus de profils
                                  </p>
                                  <button
                                    onClick={() => setShowBuyCreditsModal(true)}
                                    className="block w-full px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-black rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all shadow-xl"
                                  >
                                    Acheter des Crédits
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Profile Image */}
                        <div
                          onClick={() => !trainer.isBlurred && openTrainerProfile(trainer.id)}
                          className={`${viewMode === 'list' ? 'w-full md:w-80 h-56 md:h-auto' : 'w-full h-60'} relative overflow-hidden ${!trainer.isBlurred ? 'cursor-pointer' : ''}`}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent z-10 group-hover:from-blue-900/50 transition-all duration-500"></div>
                          {trainer.photo_url ? (
                            <img
                              src={trainer.photo_url}
                              alt={`${trainer.first_name} ${trainer.last_name}`}
                              className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 text-white text-5xl font-black">
                              {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                            </div>
                          )}

                          {/* Favorite Button */}
                          {!trainer.isBlurred && (
                            <button
                              onClick={(e) => toggleFavorite(e, trainer.id)}
                              className="absolute top-5 right-5 z-20 p-3 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl hover:bg-white transition-all transform hover:scale-125 active:scale-95"
                              title={favorites.includes(trainer.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                            >
                              <svg
                                className={`w-6 h-6 ${favorites.includes(trainer.id) ? 'text-rose-500 fill-current' : 'text-gray-400'} transition-colors`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                              </svg>
                            </button>
                          )}

                          {/* Intervention Badge */}
                          <div className="absolute bottom-5 left-5 z-20 px-4 py-2 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border-2 border-blue-200">
                            <span className="text-blue-600 font-black text-sm">
                              {trainer.intervention_count || 0} interventions
                            </span>
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="flex-1 p-7 flex flex-col">
                          <div className="flex-1">
                            {/* Name */}
                            <h3 className="text-2xl font-black text-gray-900 mb-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-indigo-600 transition-all">
                              {trainer.first_name} {trainer.last_name}
                            </h3>

                            {/* Rating */}
                            <div className="flex items-center gap-3 mb-5">
                              <div className="flex text-xl">{renderStars(Math.round(trainer.rating || 0))}</div>
                              <span className="text-sm font-bold text-gray-500">
                                ({trainer.total_reviews || 0} avis)
                              </span>
                            </div>

                            {/* Status Indicators */}
                            <div className="space-y-3 mb-6">
                              {/* Availability Status */}
                              {trainer.availability_status && (
                                <div className="flex items-center gap-3 text-sm">
                                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${trainer.availability_status === 'Disponible' || trainer.availability_status === 'available'
                                    ? 'bg-emerald-100'
                                    : trainer.availability_status === 'Indisponible' || trainer.availability_status === 'unavailable'
                                      ? 'bg-rose-100'
                                      : trainer.availability_status === 'Partiellement défini' || trainer.availability_status === 'busy'
                                        ? 'bg-amber-100'
                                        : 'bg-slate-100'
                                    }`}>
                                    <span className={`text-lg ${trainer.availability_status === 'Disponible' || trainer.availability_status === 'available'
                                      ? 'text-emerald-600'
                                      : trainer.availability_status === 'Indisponible' || trainer.availability_status === 'unavailable'
                                        ? 'text-rose-600'
                                        : trainer.availability_status === 'Partiellement défini' || trainer.availability_status === 'busy'
                                          ? 'text-amber-600'
                                          : 'text-slate-600'
                                      }`}>
                                      {trainer.availability_status === 'Disponible' || trainer.availability_status === 'available' ? '●' :
                                        trainer.availability_status === 'Indisponible' || trainer.availability_status === 'unavailable' ? '○' :
                                          trainer.availability_status === 'Partiellement défini' || trainer.availability_status === 'busy' ? '◍' : '○'}
                                    </span>
                                  </div>
                                  <span className={`font-semibold ${trainer.availability_status === 'Disponible' || trainer.availability_status === 'available'
                                    ? 'text-emerald-700'
                                    : trainer.availability_status === 'Indisponible' || trainer.availability_status === 'unavailable'
                                      ? 'text-rose-700'
                                      : trainer.availability_status === 'Partiellement défini' || trainer.availability_status === 'busy'
                                        ? 'text-amber-700'
                                        : 'text-slate-600'
                                    }`}>
                                    {trainer.availability_status === 'Disponible' || trainer.availability_status === 'available' ? 'Disponible' :
                                      trainer.availability_status === 'Indisponible' || trainer.availability_status === 'unavailable' ? 'Indisponible' :
                                        trainer.availability_status === 'Partiellement défini' || trainer.availability_status === 'busy' ? 'Partiellement défini' : 'Disponibilité non définie'}
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center gap-3 text-sm">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                  </svg>
                                </div>
                                <span className={`font-semibold ${trainer.email !== 'N/A' ? 'text-gray-700' : 'text-gray-400'}`}>
                                  {trainer.email !== 'N/A' ? 'Email vérifié' : 'Crédits requis'}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-sm">
                                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                                  <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                  </svg>
                                </div>
                                <span className={`font-semibold ${trainer.phone !== 'N/A' ? 'text-gray-700' : 'text-gray-400'}`}>
                                  {trainer.phone !== 'N/A' ? 'Téléphone vérifié' : 'Crédits requis'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Buttons */}
                          {!trainer.isBlurred && (
                            <div className="space-y-3 pt-6 border-t-2 border-gray-100">
                              <button
                                onClick={() => openTrainerProfile(trainer.id)}
                                className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-black rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl shadow-blue-200 hover:shadow-2xl hover:shadow-blue-300 transform hover:scale-105 active:scale-95"
                              >
                                Voir le profil complet
                              </button>

                              {user && user.role === 'company' && (
                                <button
                                  onClick={() => {
                                    setSelectedTrainer(trainer);
                                    setShowCollaborationModal(true);
                                  }}
                                  className="w-full px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-black rounded-2xl hover:from-emerald-700 hover:to-teal-700 transition-all shadow-xl shadow-emerald-200 hover:shadow-2xl hover:shadow-emerald-300 transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                  </svg>
                                  Demande de Collaboration
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Info Banner */}
                {(isGuest || (user && user.role === 'company' && !companyLimits.hasActivePaidSubscription)) && (
                  <div className="mt-12 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-3xl p-8 shadow-xl">
                    <div className="flex items-start gap-6">
                      <div className="flex-shrink-0">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl">
                          <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                      </div>
                      <div className="flex-1">
                        {isGuest ? (
                          <>
                            <h3 className="font-black text-blue-900 mb-3 text-xl">
                              Accès Invité : 5 formateurs visibles
                            </h3>
                            <p className="text-blue-700 mb-6 leading-relaxed">
                              Créez un compte gratuit pour débloquer 5 consultations supplémentaires (10 au total).
                              Ou souscrivez à un pack pour un accès illimité à tous les formateurs.
                            </p>
                            <div className="flex gap-4">
                              <a href="/register" className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl transform hover:scale-105">
                                S'inscrire Gratuitement
                              </a>
                              <a href="/login" className="px-8 py-4 bg-white text-gray-700 font-black rounded-2xl hover:bg-gray-100 transition-all shadow-lg transform hover:scale-105">
                                Se connecter
                              </a>
                            </div>
                          </>
                        ) : (
                          <>
                            <h3 className="font-black text-blue-900 mb-3 text-xl">
                              💰 {credits} Crédits disponibles
                            </h3>
                            <p className="text-blue-700 mb-6 leading-relaxed">
                              Chaque consultation de profil coûte 5 crédits.
                              Achetez des crédits pour voir plus de profils.
                            </p>
                            <button
                              onClick={() => setShowBuyCreditsModal(true)}
                              className="inline-block px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black rounded-2xl hover:from-emerald-700 hover:to-teal-700 transition-all shadow-xl transform hover:scale-105"
                            >
                              💳 Acheter des Crédits
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Pagination Component */}
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  totalCount={pagination.totalCount}
                  onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
                  colorScheme="blue"
                  itemLabel="formateur"
                />

                {/* Empty State */}
                {trainers.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-32 bg-white/60 backdrop-blur-xl rounded-3xl border-2 border-dashed border-blue-200 shadow-xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                      <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 mb-3">Aucun formateur trouvé</h3>
                    <p className="text-gray-600 text-center max-w-md mb-8 font-medium">
                      Essayez de modifier vos filtres pour trouver le formateur idéal.
                    </p>
                    <button
                      onClick={resetFilters}
                      className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl transform hover:scale-105"
                    >
                      Réinitialiser les filtres
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {
        showModal && selectedTrainer && (
          <TrainerProfileModal
            trainer={selectedTrainer.trainer}
            documents={selectedTrainer.trainer.documents}
            reviews={selectedTrainer.reviews}
            privacySettings={{
              showEmail: selectedTrainer.trainer.show_email,
              showPhone: selectedTrainer.trainer.show_phone,
              showPhoto: selectedTrainer.trainer.show_photo,
              showRating: selectedTrainer.trainer.show_rating,
              showAvailability: selectedTrainer.trainer.show_availability,
              showHourlyRate: selectedTrainer.trainer.show_hourly_rate,
              showReviews: selectedTrainer.trainer.show_reviews,
              showInstagram: selectedTrainer.trainer.show_instagram,
              showFacebook: selectedTrainer.trainer.show_facebook,
              showLinkedin: selectedTrainer.trainer.show_linkedin,
              showWhatsapp: selectedTrainer.trainer.show_whatsapp,
              showYearsExperience: selectedTrainer.trainer.show_years_experience,
              showProfessionalStatus: selectedTrainer.trainer.show_professional_status,
              showCity: selectedTrainer.trainer.show_city,
              showDomainFocus: selectedTrainer.trainer.show_domain_focus,
              showPortfolio: selectedTrainer.trainer.show_portfolio,
              showPricingPublicly: selectedTrainer.trainer.show_pricing_publicly,
            }}
            onClose={() => {
              setShowModal(false);
              setSelectedTrainer(null);
            }}
          />
        )
      }

      {
        showLockedModal && selectedTrainer && (
          <LockedTrainerProfileModal
            trainer={selectedTrainer.trainer || selectedTrainer}
            onClose={() => {
              setShowLockedModal(false);
              setSelectedTrainer(null);
            }}
          />
        )
      }

      {
        showCollaborationModal && selectedTrainer && (
          <SendCollaborationRequestModal
            trainer={selectedTrainer}
            onClose={() => {
              setShowCollaborationModal(false);
              setSelectedTrainer(null);
            }}
            onSuccess={() => {
              toast.show('Demande envoyée avec succès!', 'success');
            }}
          />
        )
      }
      {/* Buy Credits Modal */}
      {
        showBuyCreditsModal && (
          <BuyCreditsModal
            onClose={() => setShowBuyCreditsModal(false)}
            onSuccess={() => {
              fetchCompanyLimits();
            }}
          />
        )
      }
    </div >
  );
};

export default TrainersList;
