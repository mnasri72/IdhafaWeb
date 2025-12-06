import { useState, useEffect } from 'react';
import { trainersAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TrainerProfileModal from '../components/TrainerProfileModal';
import LockedTrainerProfileModal from '../components/LockedTrainerProfileModal';
import SendCollaborationRequestModal from '../components/SendCollaborationRequestModal';
import { useToast } from '../components/ToastContext';
import AutocompleteInput from '../components/AutocompleteInput';

const TrainersList = () => {
  const { user } = useAuth();
  const [companyLimits, setCompanyLimits] = useState({
    consultationsRestantesFormateurDetail: 10,
    communicationsRestantesFormateur: 10
  });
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

  const [filters, setFilters] = useState({
    specialty: '',
    region: '',
    search: ''
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalPages: 1
  });

  const toast = useToast();

  useEffect(() => {
    fetchTrainers();
    if (user && user.role === 'company') {
      fetchCompanyLimits();
    }
    if (user) {
      loadFavorites();
    }
  }, [filters, pagination.page, user]);

  // Listen for external profile refresh events (e.g. after activation)
  useEffect(() => {
    const handler = () => {
      try {
        fetchCompanyLimits();
        fetchTrainers();
      } catch (e) {
        // ignore
        console.error('Error handling profile:refreshed event', e);
      }
    };
    window.addEventListener('profile:refreshed', handler);
    return () => window.removeEventListener('profile:refreshed', handler);
  }, []);

  const fetchCompanyLimits = async () => {
    try {
      const res = await fetch('/api/companies/profile', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      const c = data.company || data;
      setCompanyLimits({
        consultationsRestantesFormateurDetail: c.consultations_restantes_formateur_detail ?? 0,
        communicationsRestantesFormateur: c.communications_restantes_formateur ?? 0
      });
    } catch (e) {
      setCompanyLimits({ consultationsRestantesFormateurDetail: 0, communicationsRestantesFormateur: 0 });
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
      // Generate suggestions from trainer names
      const names = trainers.map(t => `${t.first_name} ${t.last_name}`);
      setSearchSuggestions([...new Set(names)]);

      // Generate specialty suggestions
      const specialties = trainers.flatMap(t => t.specialties || []);
      setSpecialtySuggestions([...new Set(specialties)]);
    }
  }, [trainers]);

  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const response = await trainersAPI.getAll({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });

      // Trainers already have isBlurred and canUnlock from backend
      setTrainers(response.data.trainers);
      setIsGuest(response.data.isGuest);
      setClearVisibleCount(response.data.clearVisibleCount);

      // Store subscription info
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
        totalPages: response.data.pagination.totalPages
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
    setFilters({ specialty: '', region: '', search: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const openTrainerProfile = async (trainerId) => {
    try {
      // Load trainer data
      const response = await trainersAPI.getById(trainerId);

      if (!response.data.reviews) {
        response.data.reviews = [];
      }

      setSelectedTrainer(response.data);

      // Check access info from response
      const accessInfo = response.data.accessInfo || {};

      if (accessInfo.unlockedWithFreeView) {
        // Trainer was just unlocked with a free view
        toast.show(`Profil débloqué! ${accessInfo.freeViewsRemaining} consultations gratuites restantes`, 'success');
        // Refresh the trainers list to update the blur status
        fetchTrainers();
      }

      // Always show the full modal since backend handles access control
      setShowModal(true);

      // Track view in history if company
      if (user && user.role === 'company') {
        try {
          await api.post('/history/trainers/view', { trainerId });
        } catch (err) {
          console.warn('Failed to track view in history:', err);
        }
      }
    } catch (error) {
      console.error('Failed to fetch trainer profile:', error);

      // Handle specific error cases
      if (error.response?.status === 403) {
        const errorData = error.response.data;
        if (errorData.requiresAuth) {
          toast.show('Veuillez vous connecter pour voir ce profil', 'error');
          window.location.href = '/login';
        } else if (errorData.requiresSubscription) {
          toast.show(errorData.message || 'Abonnement requis pour voir ce profil', 'error');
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Trouver des Formateurs</h1>
        <p className="text-gray-600">Connectez-vous avec des experts qualifiés</p>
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
              <label className="block text-sm font-medium mb-2">Recherche</label>
              <AutocompleteInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                suggestions={searchSuggestions}
                placeholder="Nom du formateur..."
                className="input-field"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Région</label>
              <select
                className="input-field"
                value={filters.region}
                onChange={(e) => handleFilterChange('region', e.target.value)}
              >
                <option value="">Toutes les régions</option>
                <option value="tunis">Tunis</option>
                <option value="sfax">Sfax</option>
                <option value="sousse">Sousse</option>
                <option value="kasserine">Kasserine</option>
                <option value="gabes">Gabès</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Spécialité</label>
              <AutocompleteInput
                value={filters.specialty}
                onChange={(value) => handleFilterChange('specialty', value)}
                suggestions={specialtySuggestions}
                placeholder="Ex: React, Python..."
                className="input-field"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Expérience mini (années)</label>
              <input
                type="number"
                min="0"
                className="input-field"
                placeholder="0"
              />
            </div>

            <button className="btn-primary w-full">Appliquer</button>
          </div>
        </div>

        <div className="flex-1">
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <AutocompleteInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                suggestions={searchSuggestions}
                placeholder="Rechercher un formateur..."
                className="input-field"
              />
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

          <p className="text-gray-600 mb-6">
            Résultats: {trainers.length}
          </p>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <>
              <div className={viewMode === 'grid'
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                : "flex flex-col gap-4"
              }>
                {trainers.map(trainer => (
                  <div key={trainer.id} className={`bg-white rounded-lg shadow-md overflow-hidden relative group ${viewMode === 'list' ? 'flex flex-row h-auto min-h-[12rem]' : 'flex flex-col'
                    }`}>
                    {/* Blur Overlay for locked trainers */}
                    {trainer.isBlurred && (
                      <div className="absolute inset-0 backdrop-blur-md bg-white/30 z-20 flex items-center justify-center">
                        <div className="bg-white p-6 rounded-lg shadow-xl text-center max-w-xs">
                          <div className="text-4xl mb-3">🔒</div>
                          <h4 className="font-bold text-lg mb-2">Profil Verrouillé</h4>
                          {!user ? (
                            <>
                              <p className="text-sm text-gray-600 mb-4">
                                Créez un compte pour débloquer ce profil
                              </p>
                              <div className="flex gap-2">
                                <a href="/register" className="btn-primary text-sm flex-1">
                                  S'inscrire
                                </a>
                                <a href="/login" className="btn-secondary text-sm flex-1">
                                  Connexion
                                </a>
                              </div>
                            </>
                          ) : trainer.canUnlock ? (
                            <>
                              <p className="text-sm text-gray-600 mb-2">
                                Utilisez une consultation gratuite pour débloquer
                              </p>
                              <p className="text-xs text-blue-600 mb-4">
                                {companyLimits.freeViewsRemaining} consultations restantes
                              </p>
                              <button
                                onClick={() => openTrainerProfile(trainer.id)}
                                className="btn-primary text-sm w-full"
                              >
                                Débloquer ({companyLimits.freeViewsRemaining}/10)
                              </button>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-gray-600 mb-4">
                                Vous avez utilisé vos 10 consultations gratuites
                              </p>
                              <a href="/abonnement" className="btn-primary text-sm block">
                                Souscrire un Pack
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Profile Image */}
                    <div
                      onClick={() => !trainer.isBlurred && openTrainerProfile(trainer.id)}
                      className={`${viewMode === 'list' ? 'w-48 shrink-0' : 'w-full h-48'
                        } bg-gray-200 flex items-center justify-center overflow-hidden relative ${!trainer.isBlurred ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                    >
                      {trainer.photo_url ? (
                        <img
                          src={trainer.photo_url}
                          alt={`${trainer.first_name} ${trainer.last_name}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 text-4xl font-semibold">
                          {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                        </div>
                      )}

                      {/* Favorite Button */}
                      {!trainer.isBlurred && (
                        <button
                          onClick={(e) => toggleFavorite(e, trainer.id)}
                          className="absolute top-3 right-3 z-10 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition-colors"
                          title={favorites.includes(trainer.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                        >
                          <svg
                            className={`w-5 h-5 ${favorites.includes(trainer.id) ? 'text-red-500 fill-current' : 'text-gray-400'}`}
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
                      )}
                    </div>

                    {/* Card Content */}
                    <div className={`p-4 ${viewMode === 'list' ? 'flex-1 flex flex-col' : ''}`}>
                      <div className={viewMode === 'list' ? 'flex justify-between items-start' : ''}>
                        <div>
                          {/* Name */}
                          <h3 className="text-lg font-semibold mb-2 text-gray-900">
                            {trainer.first_name} {trainer.last_name}
                          </h3>

                          {/* Rating */}
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex">{renderStars(Math.round(trainer.rating || 0))}</div>
                            <span className="text-sm text-gray-500">
                              ({trainer.total_reviews || 0} avis)
                            </span>
                          </div>
                        </div>

                        {/* Interventions Count - moved for list view */}
                        {viewMode === 'list' && (
                          <p className="text-blue-600 font-medium text-sm">
                            {trainer.intervention_count || 0} interventions
                          </p>
                        )}
                      </div>

                      {/* Status Indicators */}
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-2 text-sm">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          <span className={trainer.email !== 'N/A' ? 'text-gray-700' : 'text-gray-400'}>
                            {trainer.email !== 'N/A' ? 'Email vérifié' : 'Abonnement requis'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <span className={trainer.phone !== 'N/A' ? 'text-gray-700' : 'text-gray-400'}>
                            {trainer.phone !== 'N/A' ? 'Téléphone vérifié' : 'Abonnement requis'}
                          </span>
                        </div>
                      </div>

                      {/* Interventions Count - for grid view */}
                      {viewMode === 'grid' && (
                        <p className="text-blue-600 font-medium text-sm mb-4">
                          {trainer.intervention_count || 0} interventions
                        </p>
                      )}

                      {/* Spacer for list view to push buttons to bottom */}
                      {viewMode === 'list' && <div className="flex-1"></div>}

                      {/* View Profile Button */}
                      {!trainer.isBlurred && (
                        <div className={viewMode === 'list' ? 'flex gap-2 mt-2' : ''}>
                          <button
                            onClick={() => openTrainerProfile(trainer.id)}
                            className={`${viewMode === 'list' ? 'flex-1' : 'w-full'} bg-blue-600 text-white py-2 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors mb-2`}
                          >
                            Voir le profil
                          </button>

                          {/* Collaboration Request Button (for companies only) */}
                          {user && user.role === 'company' && (
                            <button
                              onClick={() => {
                                setSelectedTrainer(trainer);
                                setShowCollaborationModal(true);
                              }}
                              className={`${viewMode === 'list' ? 'flex-1' : 'w-full'} bg-green-600 text-white py-2 px-4 rounded-md font-medium hover:bg-green-700 transition-colors`}
                            >
                              📨 Demande de Collaboration
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Info Banner */}
              {(isGuest || (user && user.role === 'company' && !companyLimits.hasActivePaidSubscription)) && (
                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      {isGuest ? (
                        <>
                          <h3 className="font-semibold text-blue-900 mb-1">
                            Accès Invité : 5 formateurs visibles
                          </h3>
                          <p className="text-blue-700 mb-4">
                            Créez un compte gratuit pour débloquer 5 consultations supplémentaires (10 au total).
                            Ou souscrivez à un pack pour un accès illimité à tous les formateurs.
                          </p>
                          <div className="flex gap-3">
                            <a href="/register" className="btn-primary text-sm">
                              S'inscrire Gratuitement
                            </a>
                            <a href="/login" className="btn-secondary text-sm">
                              Se connecter
                            </a>
                          </div>
                        </>
                      ) : (
                        <>
                          <h3 className="font-semibold text-blue-900 mb-1">
                            Pack Gratuit : {companyLimits.freeViewsRemaining || 0} consultations restantes
                          </h3>
                          <p className="text-blue-700 mb-4">
                            Vous avez utilisé {companyLimits.freeViewsUsed || 0} sur 10 consultations gratuites.
                            {companyLimits.freeViewsRemaining > 0
                              ? ' Cliquez sur un profil verrouillé pour le débloquer.'
                              : ' Souscrivez à un pack pour un accès illimité.'}
                          </p>
                          <div className="flex gap-3">
                            <a href="/abonnement" className="btn-primary text-sm">
                              Voir les Packs Premium
                            </a>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {pagination.totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={pagination.page === 1}
                    className="btn-secondary disabled:opacity-50"
                  >
                    Précédent
                  </button>
                  <span className="px-4 py-2">
                    Page {pagination.page} sur {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                    disabled={pagination.page === pagination.totalPages}
                    className="btn-secondary disabled:opacity-50"
                  >
                    Suivant
                  </button>
                </div>
              )}

              {trainers.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg">Aucun formateur trouvé</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showModal && selectedTrainer && (
        <TrainerProfileModal
          trainer={selectedTrainer.trainer}
          reviews={selectedTrainer.reviews}
          onClose={() => {
            setShowModal(false);
            setSelectedTrainer(null);
          }}
        />
      )}

      {showLockedModal && selectedTrainer && (
        <LockedTrainerProfileModal
          trainer={selectedTrainer.trainer || selectedTrainer}
          onClose={() => {
            setShowLockedModal(false);
            setSelectedTrainer(null);
          }}
        />
      )}

      {showCollaborationModal && selectedTrainer && (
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
      )}
    </div>
  );
};

export default TrainersList;
