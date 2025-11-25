import { useState, useEffect } from 'react';
import { trainersAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { isAdmin } from '../utils/roleHelpers';
import TrainerProfileModal from '../components/TrainerProfileModal';
import LockedTrainerProfileModal from '../components/LockedTrainerProfileModal';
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
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [specialtySuggestions, setSpecialtySuggestions] = useState([]);
  const [isGuest, setIsGuest] = useState(false);
  const [clearVisibleCount, setClearVisibleCount] = useState(5);
  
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
      
      // If admin is logged in, remove blur from all trainers
      const trainersWithBlur = response.data.trainers.map((trainer, index) => ({
        ...trainer,
        isBlurred: isAdmin(user) ? false : index >= clearVisibleCount
      }));
      
      setTrainers(trainersWithBlur);
      setIsGuest(response.data.isGuest);
      setClearVisibleCount(response.data.clearVisibleCount);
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
      // Check if user is free/guest or has no subscription
      const isUserFreeOrGuest = !user || user.subscription_status !== 'active';
      
      // Load trainer data
      const response = await trainersAPI.getById(trainerId);
      if (!response.data.reviews) {
        response.data.reviews = [];
      }
      setSelectedTrainer(response.data);

      if (isUserFreeOrGuest) {
        // Show locked modal for free/guest users
        setShowLockedModal(true);
      } else {
        // Track consultation and show full modal for paid users
        await api.post('/history/trainers/view', { trainerId });
        await fetchCompanyLimits();
        setShowModal(true);
      }
    } catch (error) {
      console.error('Failed to fetch trainer profile:', error);
      toast.show('Erreur lors du chargement du profil', 'error');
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trainers.map(trainer => (
                  <div key={trainer.id} className={`card ${trainer.isBlurred ? 'blur-sm' : ''}`}>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                        {trainer.photo_url ? (
                          <img
                            src={trainer.photo_url}
                            alt={`${trainer.first_name} ${trainer.last_name}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{trainer.first_name?.[0]}{trainer.last_name?.[0]}</span>
                        )}
                      </div>

                      <div className={viewMode === 'list' ? 'flex-1' : ''}>
                        <h3 className="text-xl font-semibold mb-1">
                          {trainer.first_name} {trainer.last_name}
                        </h3>

                        {trainer.specialties && trainer.specialties.length > 0 && (
                          <p className="text-sm text-gray-600 mb-2">
                            {trainer.specialties.slice(0, 2).join(', ')}
                          </p>
                        )}

                        <div className="flex items-center gap-2 mb-3">
                          <div className="flex">{renderStars(Math.round(trainer.rating || 0))}</div>
                          <span className="text-sm text-gray-600">
                            ({trainer.total_reviews || 0} avis)
                          </span>
                        </div>

                        <div className="space-y-1 mb-4 text-sm">
                          {trainer.email !== 'N/A' ? (
                            <p className="text-gray-600">📧 {trainer.email}</p>
                          ) : (
                            <p className="text-gray-400">📧 Abonnement requis</p>
                          )}
                          {trainer.phone !== 'N/A' ? (
                            <p className="text-gray-600">📞 {trainer.phone}</p>
                          ) : (
                            <p className="text-gray-400">📞 Abonnement requis</p>
                          )}
                          <p className="text-primary-600 font-medium">
                            {trainer.intervention_count} interventions
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => !trainer.isBlurred && companyLimits.consultationsRestantesFormateurDetail > 0 && openTrainerProfile(trainer.id)}
                            disabled={trainer.isBlurred || (user && user.role === 'company' && companyLimits.consultationsRestantesFormateurDetail <= 0)}
                            className={`btn-primary flex-1 text-sm ${trainer.isBlurred || (user && user.role === 'company' && companyLimits.consultationsRestantesFormateurDetail <= 0) ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            Voir le profil
                          </button>
                          {user && user.role === 'company' && !trainer.isBlurred && (
                            <button
                              className={`btn-secondary text-sm ${companyLimits.communicationsRestantesFormateur <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                              disabled={companyLimits.communicationsRestantesFormateur <= 0}
                              onClick={async () => {
                                try {
                                  await api.post('/history/trainers/invite', { trainerId: trainer.id });
                                  await fetchCompanyLimits();
                                  toast.show('Invitation envoyée et enregistrée dans l’historique', 'success');
                                } catch (err) {
                                  toast.show('Erreur lors de l’envoi de l’invitation', 'error');
                                }
                              }}
                            >
                              Inviter
                            </button>
                          )}
                        </div>

                        {(trainer.isBlurred || (user && user.role === 'company' && companyLimits.consultationsRestantesFormateurDetail <= 0)) && (
                          <div className="mt-2 text-xs text-center text-amber-600 bg-amber-50 p-2 rounded">
                            {trainer.isBlurred
                              ? 'Créer un compte pour accéder'
                              : 'Limite atteinte : Abonnez-vous pour consulter plus de profils ou inviter des formateurs (100 Dt/an)'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {trainers.length > clearVisibleCount && (
                <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-blue-900 mb-1">
                        {isGuest ? 'Accès gratuit : 5 formateurs visibles' : 'Accès gratuit : 10 formateurs visibles'}
                      </h3>
                      <p className="text-blue-700 mb-4">
                        {isGuest
                          ? `Vous voyez actuellement ${clearVisibleCount} formateurs parmi les ${pagination.totalCount} disponibles. Créez un compte pour voir ${clearVisibleCount + 5} formateurs gratuitement.`
                          : `Vous voyez actuellement ${clearVisibleCount} formateurs parmi les ${pagination.totalCount} disponibles. Passez à un abonnement premium pour voir tous les formateurs.`
                        }
                      </p>
                      <div className="flex gap-3">
                        {isGuest && (
                          <>
                            <a href="/register" className="btn-primary text-sm">
                              S'inscrire
                            </a>
                            <a href="/login" className="btn-secondary text-sm">
                              Se connecter
                            </a>
                          </>
                        )}
                        {!isGuest && (
                          <a href="/pricing" className="btn-primary text-sm">
                            Voir les plans premium
                          </a>
                        )}
                      </div>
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
    </div>
  );
};

export default TrainersList;