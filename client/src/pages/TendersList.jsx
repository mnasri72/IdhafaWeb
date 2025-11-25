import { useState, useEffect } from 'react';
import { tendersAPI } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TenderModal from '../components/TenderModal';
import CreateTenderModal from '../components/CreateTenderModal';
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
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [accessDenied, setAccessDenied] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const [limitMessage, setLimitMessage] = useState('');
  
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
  }, [user]);

  const toast = useToast();

  useEffect(() => {
    fetchTenders();
  }, [filters, pagination.page]);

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
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchTenders = async () => {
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

    // Track tender view for companies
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
    } catch (error) {
      if (error.response?.status === 403 && error.response?.data?.error?.includes('Limite')) {
        setLimitReached(true);
        setLimitMessage(error.response.data.error);
        toast.show(error.response.data.error, 'error');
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Appels d'Offres</h1>
          <p className="text-gray-600">Découvrez les opportunités d'affaires</p>
        </div>
        {user && (user.role === 'company' || user.role === 'admin') && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            + Déposer un Appel d'Offre
          </button>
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
              <label className="block text-sm font-medium mb-2">Localisation</label>
              <select className="input-field">
                <option value="">Toutes les régions</option>
                <option value="tunis">Tunis</option>
                <option value="sfax">Sfax</option>
                <option value="sousse">Sousse</option>
                <option value="kasserine">Kasserine</option>
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Secteur d'activité</label>
              <select
                className="input-field"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="">Tous les secteurs</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Type d'information</label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input type="checkbox" className="mr-2" defaultChecked />
                  <span className="text-sm">Marchés en cours</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" className="mr-2" />
                  <span className="text-sm">Avis de préinformation</span>
                </label>
                <label className="flex items-center">
                  <input type="checkbox" className="mr-2" />
                  <span className="text-sm">Appels à projets</span>
                </label>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Date limite</label>
              <select className="input-field">
                <option value="">Toutes les dates</option>
                <option value="7">Dans 7 jours</option>
                <option value="15">Dans 15 jours</option>
                <option value="30">Dans 30 jours</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex-1">
          <div className="mb-6">
            <AutocompleteInput
              value={filters.search}
              onChange={(value) => handleFilterChange('search', value)}
              suggestions={searchSuggestions}
              placeholder="Rechercher par mot-clé..."
              className="input-field"
            />
          </div>

          {accessDenied ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
              <div className="flex justify-center mb-4">
                <svg className="w-16 h-16 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-blue-900 mb-2">Contenu Réservé aux Entreprises</h2>
              <p className="text-blue-700 mb-6">
                Seules les entreprises abonnées peuvent consulter et soumettre des appels d'offres.
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <a href="/register?role=company" className="btn-primary">
                  S'inscrire comme Entreprise
                </a>
                <a href="/login" className="btn-secondary">
                  Se connecter
                </a>
              </div>
            </div>
          ) : loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <>
              <p className="text-gray-600 mb-4">
                {tenders.length} appel{tenders.length > 1 ? 's' : ''} d'offre{tenders.length > 1 ? 's' : ''} en cours
              </p>

              {/* Alerte limite atteinte */}
              {limitReached && (
                <div className="bg-red-100 border border-red-300 rounded-lg p-6 text-center mb-6">
                  <h2 className="text-xl font-bold text-red-700 mb-2">Limite de consultation atteinte</h2>
                  <p className="text-red-700 mb-4">{limitMessage || "Vous avez atteint la limite de consultation d'appels d'offres. Veuillez vous abonner pour débloquer l'accès illimité."}</p>
                  <a href="/paiement" className="bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold shadow hover:bg-indigo-700 transition inline-block">Je m'abonne maintenant</a>
                </div>
              )}
              <div className="space-y-4">
                {tenders.map(tender => (
                  <div
                    key={tender.id}
                    className={`card transition-shadow relative ${limitReached ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg cursor-pointer'}`}
                    onClick={() => !limitReached && openTenderModal(tender.id)}
                  >
                    <button
                      onClick={(e) => toggleFavorite(e, tender.id)}
                      className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition-colors"
                      title={favorites.includes(tender.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                      disabled={limitReached}
                    >
                      <svg
                        className={`w-6 h-6 ${favorites.includes(tender.id) ? 'text-red-500 fill-current' : 'text-gray-400'}`}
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
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
                            Marché en cours
                          </span>
                          {isDeadlineSoon(tender.deadline) && (
                            <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded">
                              Urgent
                            </span>
                          )}
                        </div>
                        <h3 className="text-xl font-semibold mb-2">{tender.title}</h3>
                        <p className="text-gray-600 line-clamp-2 mb-3">{tender.description}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">Localisation</p>
                        <p className="font-medium">{tender.location || 'Tunisie'}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Temps restant</p>
                        <p className="font-medium text-orange-600">
                          {Math.ceil((new Date(tender.deadline) - new Date()) / (1000 * 60 * 60 * 24))} jours
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Date limite</p>
                        <p className="font-medium">{formatDate(tender.deadline)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Entreprise</p>
                        <p className="font-medium">{tender.company_name || 'Anonyme'}</p>
                      </div>
                    </div>

                    {tender.category_name && (
                      <div className="mt-3">
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {tender.category_name}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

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

              {tenders.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg">Aucun appel d'offre trouvé</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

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
    </div>
  );
};

export default TendersList;