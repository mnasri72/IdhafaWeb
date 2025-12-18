import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import BuyCreditsModal from '../components/BuyCreditsModal';

const Missions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMission, setSelectedMission] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [missionCount, setMissionCount] = useState(0);
  const [credits, setCredits] = useState(0);
  const [trainerCredits, setTrainerCredits] = useState(0);
  const [publishedMissions, setPublishedMissions] = useState([]);
  const [missionSource, setMissionSource] = useState('company'); // 'company' or 'trainer'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    location: '',
    is_remote: false,
    compensation: '',
    tags: ''
  });

  const isCompany = user?.role === 'company';
  const isTrainer = user?.role === 'trainer';
  const isGuest = !user;
  const isStudent = user?.role === 'student';
  const hasAccess = isCompany || isTrainer || user?.role === 'admin';
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [editMissionId, setEditMissionId] = useState(null); // null = create, id = edit mode
  const [myMissions, setMyMissions] = useState([]); // Track user's own missions
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    totalPages: 1
  });

  useEffect(() => {
    // Only fetch missions for authorized users (company, trainer, admin)
    if (hasAccess) {
      fetchMissions(missionSource);
      if (user && isCompany) {
        fetchCompanyMissionCount();
        fetchCompanyProfile();
        fetchMyMissions();
      }
      if (user && isTrainer) {
        fetchTrainerCredits();
        fetchMyMissions();
      }
    } else {
      // For guests/students, just stop loading
      setLoading(false);
    }
  }, [user, isCompany, isTrainer, missionSource, hasAccess]);

  const fetchMissions = async (source = 'company') => {
    try {
      setLoading(true);
      const response = await api.get(`/missions?source=${source}`);
      const missionsData = response.data.missions || [];
      setMissions(missionsData);
      setMissionCount(response.data.missionCount || 0);
      // Set pagination
      setPagination(prev => ({
        ...prev,
        totalPages: Math.ceil(missionsData.length / prev.limit) || 1
      }));
    } catch (error) {
      console.error('Failed to fetch missions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyMissionCount = async () => {
    try {
      const response = await api.get('/missions/company/my-missions');
      setMissionCount(response.data.missionCount || 0);
    } catch (error) {
      console.error('Failed to fetch company mission count:', error);
    }
  };

  const fetchCompanyProfile = async () => {
    try {
      const res = await api.get('/companies/profile');
      const c = res.data.company || res.data;
      setCredits(c.credits || 0);
    } catch (e) {
      console.error('Failed to fetch company profile for credits:', e);
    }
  };

  const fetchTrainerCredits = async () => {
    try {
      const res = await api.get('/trainers-profile/profile');
      const t = res.data.trainer || res.data;
      setTrainerCredits(t.credits || 0);
    } catch (e) {
      console.error('Failed to fetch trainer credits:', e);
    }
  };

  // Fetch user's own missions to check ownership
  const fetchMyMissions = async () => {
    try {
      if (isCompany) {
        const res = await api.get('/missions/company/my-missions');
        setMyMissions(res.data.missions?.map(m => m.id) || []);
      } else if (isTrainer) {
        const res = await api.get('/missions/trainer/my-missions');
        setMyMissions(res.data.missions?.map(m => m.id) || []);
      }
    } catch (e) {
      console.error('Failed to fetch my missions:', e);
    }
  };

  // Check if user owns this mission
  const isMyMission = (missionId) => {
    return myMissions.includes(missionId);
  };

  // Open edit modal with mission data
  const handleOpenEditModal = (mission, e) => {
    e.stopPropagation(); // Prevent card click
    setEditMissionId(mission.id);
    setFormData({
      title: mission.title || '',
      description: mission.description || '',
      requirements: mission.requirements || '',
      location: mission.location || '',
      is_remote: mission.is_remote || false,
      compensation: mission.compensation || '',
      tags: Array.isArray(mission.tags) ? mission.tags.join(', ') : (mission.tags || '')
    });
    setShowPublishModal(true);
  };

  // Save edited mission
  const handleEditMission = async (e) => {
    e.preventDefault();
    try {
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      await api.put(`/missions/${editMissionId}`, {
        ...formData,
        tags: tagsArray
      });

      alert('Mission modifiée avec succès! (2 crédits déduits)');
      setShowPublishModal(false);
      setEditMissionId(null);
      setFormData({
        title: '',
        description: '',
        requirements: '',
        location: '',
        is_remote: false,
        compensation: '',
        tags: ''
      });

      // Refresh data
      fetchMissions(missionSource);
      fetchMyMissions();
      if (isTrainer) {
        fetchTrainerCredits();
      } else if (isCompany) {
        fetchCompanyProfile();
      }
    } catch (error) {
      console.error('Failed to edit mission:', error);
      if (error.response?.status === 403) {
        if (error.response.data.requiresCredits) {
          alert(error.response.data.error || 'Solde insuffisant (2 crédits requis).');
          setShowBuyCreditsModal(true);
        } else {
          alert(error.response.data.error || 'Accès refusé.');
        }
      } else {
        alert('Erreur lors de la modification de la mission');
      }
    }
  };

  const handlePublishMission = async (e) => {
    e.preventDefault();

    try {
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      await api.post('/missions', {
        ...formData,
        tags: tagsArray
      });

      alert('Mission publiée avec succès!');
      setShowPublishModal(false);
      setFormData({
        title: '',
        description: '',
        requirements: '',
        location: '',
        is_remote: false,
        compensation: '',
        tags: ''
      });

      // Refresh missions list with appropriate source
      if (isTrainer) {
        setMissionSource('trainer');
        fetchMissions('trainer');
        fetchTrainerCredits();
      } else {
        fetchMissions(missionSource);
        fetchCompanyMissionCount();
        fetchCompanyProfile();
      }
    } catch (error) {
      console.error('Failed to publish mission:', error);
      if (error.response?.status === 403) {
        if (error.response.data.requiresCredits) {
          alert(error.response.data.error || error.response.data.message || 'Solde insuffisant.');
          setShowBuyCreditsModal(true);
        } else {
          alert(error.response.data.error || 'Erreur d\'autorisation.');
        }
      } else {
        alert('Erreur lors de la publication de la mission');
      }
    }
  };

  const handleOpenPublishModal = () => {
    setEditMissionId(null); // Reset edit mode for new mission
    setFormData({
      title: '',
      description: '',
      requirements: '',
      location: '',
      is_remote: false,
      compensation: '',
      tags: ''
    });
    setShowPublishModal(true);
  };

  const handleMissionClick = async (mission) => {
    try {
      setModalLoading(true);
      setShowModal(true);
      const response = await api.get(`/missions/${mission.id}`);
      setSelectedMission(response.data.mission);

      // Refresh credits after successful view (deduction happened on backend)
      if (isCompany) {
        fetchCompanyProfile();
      } else if (isTrainer) {
        fetchTrainerCredits();
      }
    } catch (error) {
      console.error('Failed to fetch mission details:', error);
      if (error.response?.status === 403) {
        const errorData = error.response.data;
        // Check if it's a credit-related error
        if (errorData.requiresCredits) {
          setShowModal(false);
          alert(errorData.error || 'Crédits insuffisants');
          setShowBuyCreditsModal(true);
        } else {
          setSelectedMission({
            ...mission,
            requiresUpgrade: true
          });
        }
      }
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedMission(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mb-6 shadow-lg mx-auto"></div>
          <p className="text-gray-600 font-bold text-lg">Chargement des missions...</p>
        </div>
      </div>
    );
  }

  // Access restriction for guests and students
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30">
        {/* Hero Banner */}
        <div className="relative bg-gradient-to-br from-orange-500 via-amber-600 to-orange-700 overflow-hidden">
          <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="text-4xl md:text-6xl font-black text-white mb-6 drop-shadow-lg">
                🚀 Missions
              </h1>
              <p className="text-xl md:text-2xl text-white/90 font-medium">
                Découvrez les opportunités de collaboration
              </p>
            </div>
          </div>
        </div>

        {/* Restriction Message */}
        <div className="container mx-auto px-4 py-12">
          <div className="bg-white/80 backdrop-blur-xl border-2 border-orange-200 rounded-3xl p-12 text-center shadow-2xl max-w-3xl mx-auto">
            <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-4xl font-black text-gray-900 mb-4">
              Contenu Réservé
            </h2>
            <p className="text-gray-700 text-xl mb-8 leading-relaxed max-w-2xl mx-auto">
              Les missions sont réservées aux <strong>Entreprises</strong> et <strong>Formateurs</strong>.<br />
              Inscrivez-vous ou connectez-vous pour accéder à cette section.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              {/* Show different buttons based on login status */}
              {user ? (
                <>
                  <p className="w-full text-gray-600 mb-4">
                    Vous êtes connecté en tant que <strong className="text-orange-600">{user.role === 'student' ? 'Étudiant' : user.role}</strong>.
                    Pour accéder à cette section, vous devez créer un compte Entreprise ou Formateur.
                  </p>
                  <button
                    onClick={() => {
                      localStorage.removeItem('token');
                      window.location.href = '/register?role=company';
                    }}
                    className="px-10 py-4 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105"
                  >
                    Se déconnecter et s'inscrire comme Entreprise
                  </button>
                  <button
                    onClick={() => {
                      localStorage.removeItem('token');
                      window.location.href = '/register?role=trainer';
                    }}
                    className="px-10 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105"
                  >
                    Se déconnecter et s'inscrire comme Formateur
                  </button>
                  <a href="/" className="px-10 py-4 bg-white text-orange-600 border-2 border-orange-600 rounded-2xl font-black text-lg hover:bg-orange-50 transition-all">
                    Retour à l'accueil
                  </a>
                </>
              ) : (
                <>
                  <a href="/register?role=company" className="px-10 py-4 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                    S'inscrire comme Entreprise
                  </a>
                  <a href="/register?role=trainer" className="px-10 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105">
                    S'inscrire comme Formateur
                  </a>
                  <a href="/login" className="px-10 py-4 bg-white text-orange-600 border-2 border-orange-600 rounded-2xl font-black text-lg hover:bg-orange-50 transition-all">
                    Se connecter
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Hero Header */}
      <div className="relative bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-700 overflow-hidden z-10">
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
              <svg className="w-5 h-5 mr-2 text-yellow-200" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
              </svg>
              Opportunités professionnelles vérifiées
            </div>

            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
              Missions
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-200 to-orange-200">
                Disponibles
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-orange-100 font-light leading-relaxed mb-10 max-w-3xl mx-auto">
              {isGuest || user?.role === 'student'
                ? 'Connectez-vous en tant que Formateur ou Entreprise pour accéder aux missions'
                : (isCompany || isTrainer)
                  ? 'Publiez une mission pour trouver le collaborateur idéal'
                  : 'Découvrez les opportunités publiées'}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap justify-center gap-4">
              {isGuest ? (
                <button
                  onClick={() => navigate('/register')}
                  className="px-10 py-4 bg-white text-orange-600 rounded-2xl font-black text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
                >
                  📝 S'inscrire
                </button>
              ) : (
                <>
                  {(isCompany || isTrainer) && (
                    <button
                      onClick={handleOpenPublishModal}
                      className="px-10 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
                    >
                      {isTrainer ? '➕ Publier mes Compétences (10 crédits)' : '➕ Publier une Mission'}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Source Toggle Buttons */}
            {!isGuest && user?.role !== 'student' && (
              <div className="mt-8 flex justify-center gap-4">
                <button
                  onClick={() => setMissionSource('company')}
                  className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${missionSource === 'company'
                    ? 'bg-white text-orange-600 shadow-2xl scale-105'
                    : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                >
                  🏢 Missions Entreprises
                </button>
                <button
                  onClick={() => setMissionSource('trainer')}
                  className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${missionSource === 'trainer'
                    ? 'bg-white text-orange-600 shadow-2xl scale-105'
                    : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                >
                  👨‍🏫 Compétences Formateurs
                </button>
              </div>
            )}

            {/* Credits Display */}
            {isCompany && (
              <div className="mt-8 inline-flex items-center px-6 py-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-xl">
                <span className="text-3xl mr-4">💰</span>
                <div className="text-left">
                  <p className="font-bold text-lg">{credits} Crédits</p>
                  <p className="text-sm text-orange-100">
                    Publication gratuite, 5 crédits par consultation
                  </p>
                </div>
              </div>
            )}
            {isTrainer && (
              <div className="mt-8 inline-flex items-center px-6 py-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-xl">
                <span className="text-3xl mr-4">💰</span>
                <div className="text-left">
                  <p className="font-bold text-lg">{trainerCredits} Crédits</p>
                  <p className="text-sm text-orange-100">
                    10 crédits par publication
                  </p>
                </div>
              </div>
            )}

            {/* Company Credits Stat - Premium Modern Design */}
            {isCompany && (
              <div
                className="mt-8 ml-4 group relative inline-flex items-center gap-4 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-400/20 backdrop-blur-xl px-6 py-4 rounded-2xl border border-amber-300/40 shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-amber-500/30 hover:border-amber-400/60"
                onClick={() => setShowBuyCreditsModal(true)}
              >
                {/* Animated Background Glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-amber-400/10 via-orange-500/10 to-yellow-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Sparkle Effect */}
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-300/50 rounded-full blur-lg animate-pulse" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 bg-amber-400/40 rounded-full blur-md animate-pulse delay-75" />

                {/* Coin Icon with Animation */}
                <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/40 group-hover:rotate-12 transition-transform duration-300">
                  <span className="text-2xl drop-shadow-md">💰</span>
                </div>

                {/* Credits Info */}
                <div className="relative z-10 text-left">
                  <div className="flex items-baseline gap-2">
                    <div className="text-2xl font-black text-white drop-shadow-md">{credits}</div>
                    <div className="text-xs font-semibold text-amber-200">pts</div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-100/90">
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
                <div className="relative z-10 w-7 h-7 bg-white/10 rounded-full flex items-center justify-center group-hover:bg-white/20 transition-colors">
                  <svg className="w-3.5 h-3.5 text-white group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-20 md:h-32" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,64C960,75,1056,85,1152,80C1248,75,1344,53,1392,42.7L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z" fill="url(#wave-gradient3)" />
            <defs>
              <linearGradient id="wave-gradient3" x1="720" y1="0" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="rgb(248 250 252)" stopOpacity="0.1" />
                <stop offset="1" stopColor="rgb(248 250 252)" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 relative z-10">
        {/* Access Denied Banner for Guests and Students */}
        {(isGuest || user?.role === 'student') && (
          <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur-xl border-2 border-orange-200 rounded-3xl p-12 text-center shadow-2xl">
            <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-4xl font-black text-gray-900 mb-4">
              Accès Réservé
            </h3>
            <p className="text-gray-700 text-xl mb-8 max-w-2xl mx-auto leading-relaxed">
              Cette section est réservée aux <strong className="text-orange-600">Formateurs</strong> et aux <strong className="text-orange-600">Entreprises</strong>.
              {isGuest ? " Connectez-vous ou inscrivez-vous pour accéder au contenu." : " Votre compte étudiant ne permet pas d'accéder à cette section."}
            </p>

            {isGuest && (
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => navigate('/register')}
                  className="px-10 py-4 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl font-black text-lg hover:shadow-2xl transition-all transform hover:scale-105"
                >
                  📝 S'inscrire
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="px-10 py-4 bg-white text-orange-600 border-2 border-orange-600 rounded-2xl font-black text-lg hover:bg-orange-50 transition-all"
                >
                  🔑 Se connecter
                </button>
              </div>
            )}
          </div>
        )}

        {/* Missions Grid */}
        {
          !isGuest && user?.role !== 'student' && (
            missions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 bg-white/60 backdrop-blur-xl rounded-3xl border-2 border-dashed border-orange-200 shadow-xl">
                <div className="w-24 h-24 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                  <svg className="w-12 h-12 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h2 className="text-3xl font-black text-gray-900 mb-3">
                  Aucune mission disponible
                </h2>
                <p className="text-xl text-gray-600 font-medium">
                  Revenez plus tard pour découvrir de nouvelles opportunités
                </p>
              </div>
            ) : (
              <>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {missions
                    .slice((pagination.page - 1) * pagination.limit, pagination.page * pagination.limit)
                    .map((mission) => {
                      return (
                        <div
                          key={mission.id}
                          onClick={() => handleMissionClick(mission)}
                          className="group bg-white/80 backdrop-blur-xl rounded-3xl border-2 border-orange-100/50 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-orange-300 transition-all duration-500 cursor-pointer overflow-hidden relative"
                        >
                          {/* Card Content */}
                          <div className="p-7">
                            {/* Company Logo/Icon */}
                            <div className="flex items-start justify-between mb-6">
                              {mission.logo_url || mission.trainer_photo_url ? (
                                <img
                                  src={mission.logo_url || mission.trainer_photo_url}
                                  alt={mission.company_name || 'Publisher'}
                                  className="w-16 h-16 rounded-2xl object-cover shadow-lg ring-2 ring-orange-100"
                                />
                              ) : (
                                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl flex items-center justify-center text-white text-3xl shadow-lg">
                                  {mission.company_name ? '🏢' : '👤'}
                                </div>
                              )}
                              {mission.is_remote && (
                                <span className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl text-sm font-black border-2 border-emerald-200">
                                  🌍 Remote
                                </span>
                              )}
                            </div>

                            {/* Mission Title */}
                            <h3 className="text-2xl font-black text-gray-900 mb-3 line-clamp-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-orange-600 group-hover:to-amber-600 transition-all">
                              {mission.title}
                            </h3>

                            {/* Publisher Name */}
                            <p className="text-lg text-orange-600 font-black mb-4">
                              {mission.company_name || `${mission.trainer_first_name || ''} ${mission.trainer_last_name || ''}`.trim() || 'Auteur inconnu'}
                            </p>

                            {/* Description */}
                            <p className="text-gray-600 text-base mb-6 line-clamp-3 leading-relaxed">
                              {mission.description}
                            </p>

                            {/* Location */}
                            {mission.location && (
                              <div className="flex items-center text-gray-500 mb-5">
                                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                                  <svg className="w-4 h-4 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                  </svg>
                                </div>
                                <span className="font-semibold">{mission.location}</span>
                              </div>
                            )}

                            {/* Tags */}
                            {mission.tags && mission.tags.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-6">
                                {mission.tags.slice(0, 3).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="px-3 py-1.5 bg-orange-50 text-orange-700 rounded-xl text-sm font-bold border border-orange-200"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                {mission.tags.length > 3 && (
                                  <span className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold">
                                    +{mission.tags.length - 3}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-2">
                              <button className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl font-black hover:from-orange-700 hover:to-amber-700 transition-all text-base shadow-xl shadow-orange-200 hover:shadow-2xl hover:shadow-orange-300 transform hover:scale-105">
                                Voir les détails
                              </button>
                              {isMyMission(mission.id) && (
                                <button
                                  onClick={(e) => handleOpenEditModal(mission, e)}
                                  className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xl shadow-blue-200 hover:shadow-2xl hover:shadow-blue-300 transform hover:scale-105"
                                  title="Modifier (2 crédits)"
                                >
                                  ✏️
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* Simplified Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-16 flex flex-col items-center gap-6">
                    {/* Page Info */}
                    <div className="px-8 py-4 bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border-2 border-orange-200">
                      <p className="text-gray-700 font-bold text-lg">
                        Page <span className="text-3xl font-black bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mx-2">{pagination.page}</span>
                        sur <span className="text-3xl font-black bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent mx-2">{pagination.totalPages}</span>
                      </p>
                    </div>

                    {/* Navigation Buttons */}
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                        disabled={pagination.page === 1}
                        className="group px-8 py-4 bg-gradient-to-r from-orange-600 to-amber-600 text-white font-black rounded-2xl shadow-xl shadow-orange-300 hover:shadow-2xl hover:shadow-orange-400 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all transform hover:scale-105 active:scale-95 flex items-center gap-3"
                      >
                        <svg className="w-6 h-6 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                        </svg>
                        <span className="text-lg">Précédent</span>
                      </button>

                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                        disabled={pagination.page === pagination.totalPages}
                        className="group px-8 py-4 bg-gradient-to-r from-orange-600 to-amber-600 text-white font-black rounded-2xl shadow-xl shadow-orange-300 hover:shadow-2xl hover:shadow-orange-400 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none transition-all transform hover:scale-105 active:scale-95 flex items-center gap-3"
                      >
                        <span className="text-lg">Suivant</span>
                        <svg className="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )
          )
        }
      </div >

      {/* Publish Mission Modal */}
      {
        showPublishModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center just ify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl my-8">
              {/* Modal Header */}
              <div className="sticky top-0 bg-gradient-to-r from-orange-600 to-amber-600 p-8 flex items-center justify-between rounded-t-3xl">
                <div>
                  <h2 className="text-3xl font-black text-white">
                    {editMissionId ? 'Modifier la Mission' : 'Publier une Nouvelle Mission'}
                  </h2>
                  <p className="text-lg text-orange-100 mt-2">
                    {editMissionId ? 'Coût: 2 crédits par modification' : 'Trouvez le formateur idéal pour votre entreprise'}
                  </p>
                </div>
                <button
                  onClick={() => setShowPublishModal(false)}
                  className="text-white hover:text-orange-100 text-4xl font-light transition-colors"
                >
                  ×
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-8">
                <form onSubmit={editMissionId ? handleEditMission : handlePublishMission} className="space-y-6">
                  <div>
                    <label className="block text-lg font-black text-gray-700 mb-3">
                      Titre de la mission *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                      placeholder="Ex: Formateur en développement web"
                    />
                  </div>

                  <div>
                    <label className="block text-lg font-black text-gray-700 mb-3">
                      Description *
                    </label>
                    <textarea
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="6"
                      className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                      placeholder="Décrivez la mission en détail..."
                    />
                  </div>

                  <div>
                    <label className="block text-lg font-black text-gray-700 mb-3">
                      Compétences requises
                    </label>
                    <textarea
                      value={formData.requirements}
                      onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                      rows="4"
                      className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                      placeholder="Listez les compétences nécessaires..."
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-lg font-black text-gray-700 mb-3">
                        Localisation
                      </label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                        placeholder="Ex: Tunis, Tunisie"
                      />
                    </div>

                    <div>
                      <label className="block text-lg font-black text-gray-700 mb-3">
                        Compensation
                      </label>
                      <input
                        type="text"
                        value={formData.compensation}
                        onChange={(e) => setFormData({ ...formData, compensation: e.target.value })}
                        className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                        placeholder="Ex: 500 DT/jour"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center space-x-4 cursor-pointer p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-200 hover:border-emerald-400 transition-all">
                      <input
                        type="checkbox"
                        checked={formData.is_remote}
                        onChange={(e) => setFormData({ ...formData, is_remote: e.target.checked })}
                        className="w-7 h-7 text-emerald-600 border-gray-300 rounded-lg focus:ring-emerald-500"
                      />
                      <span className="text-lg font-black text-gray-700 flex items-center gap-2">
                        <span className="text-2xl">🌍</span> Mission en remote
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-lg font-black text-gray-700 mb-3">
                      Mots-clés (séparés par des virgules)
                    </label>
                    <input
                      type="text"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none text-lg transition-all"
                      placeholder="Ex: JavaScript, React, Formation"
                    />
                  </div>

                  <div className="flex gap-4 pt-6">
                    <button
                      type="submit"
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl font-black text-xl shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all"
                    >
                      {editMissionId ? '✏️ Modifier la mission (2 crédits)' : '📢 Publier la mission'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPublishModal(false)}
                      className="px-8 py-4 bg-gray-200 text-gray-700 rounded-2xl font-black text-xl hover:bg-gray-300 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )
      }

      {/* Mission Details Modal */}
      {
        showModal && selectedMission && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl my-8">
              {modalLoading ? (
                <div className="p-12 text-center">
                  <div className="w-20 h-20 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mb-6 shadow-lg mx-auto"></div>
                  <p className="text-gray-600 font-bold text-lg">Chargement...</p>
                </div>
              ) : selectedMission.requiresUpgrade ? (
                /* Credits Required Modal */
                <div className="p-12 text-center">
                  <div className="w-32 h-32 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl">
                    <span className="text-6xl">💰</span>
                  </div>
                  <h2 className="text-5xl font-black text-gray-900 mb-6">
                    Crédits Insuffisants
                  </h2>
                  <p className="text-xl text-gray-600 mb-10 max-w-xl mx-auto leading-relaxed">
                    Vous avez besoin de 5 crédits pour voir les détails de cette mission
                  </p>
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={() => {
                        closeModal();
                        setShowBuyCreditsModal(true);
                      }}
                      className="px-12 py-5 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl font-black text-xl shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
                    >
                      💳 Acheter des Crédits
                    </button>
                    <button
                      onClick={closeModal}
                      className="px-12 py-5 bg-gray-200 text-gray-700 rounded-2xl font-black text-xl hover:bg-gray-300 transition-colors"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              ) : (
                /* Full Mission Details */
                <>
                  {/* Modal Header */}
                  <div className="sticky top-0 bg-gradient-to-r from-orange-600 to-amber-600 p-8 flex items-center justify-between rounded-t-3xl">
                    <div className="flex items-center">
                      {selectedMission.logo_url || selectedMission.trainer_photo_url ? (
                        <img
                          src={selectedMission.logo_url || selectedMission.trainer_photo_url}
                          alt={selectedMission.company_name || 'Publisher'}
                          className="w-16 h-16 rounded-2xl object-cover mr-4 ring-4 ring-white/50"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-4xl mr-4 shadow-xl">
                          {selectedMission.company_name ? '🏢' : '👤'}
                        </div>
                      )}
                      <div>
                        <h2 className="text-3xl font-black text-white">
                          {selectedMission.title}
                        </h2>
                        <p className="text-xl text-orange-100 font-bold">
                          {selectedMission.company_name || `${selectedMission.trainer_first_name || ''} ${selectedMission.trainer_last_name || ''}`.trim() || 'Auteur inconnu'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={closeModal}
                      className="text-white hover:text-orange-100 text-4xl font-light transition-colors"
                    >
                      ×
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-8">
                    {/* Mission Info */}
                    <div className="grid md:grid-cols-3 gap-6 mb-8">
                      {selectedMission.location && (
                        <div className="flex items-center p-4 bg-orange-50 rounded-2xl border-2 border-orange-200">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 font-bold">Localisation</p>
                            <p className="text-lg font-black text-gray-900">
                              {selectedMission.location}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedMission.is_remote !== undefined && (
                        <div className="flex items-center p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-200">
                          <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 font-bold">Mode de travail</p>
                            <p className="text-lg font-black text-gray-900">
                              {selectedMission.is_remote ? 'Remote' : 'Sur site'}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedMission.compensation && (
                        <div className="flex items-center p-4 bg-yellow-50 rounded-2xl border-2 border-yellow-200">
                          <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 font-bold">Compensation</p>
                            <p className="text-lg font-black text-gray-900">
                              {selectedMission.compensation}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    <div className="mb-8">
                      <h3 className="text-2xl font-black text-gray-900 mb-4">
                        Description de la mission
                      </h3>
                      <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                        {selectedMission.description}
                      </p>
                    </div>

                    {/* Requirements */}
                    {selectedMission.requirements && (
                      <div className="mb-8">
                        <h3 className="text-2xl font-black text-gray-900 mb-4">
                          Compétences requises
                        </h3>
                        <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                          {selectedMission.requirements}
                        </p>
                      </div>
                    )}

                    {/* Tags */}
                    {selectedMission.tags && selectedMission.tags.length > 0 && (
                      <div className="mb-8">
                        <h3 className="text-2xl font-black text-gray-900 mb-4">
                          Mots-clés
                        </h3>
                        <div className="flex flex-wrap gap-3">
                          {selectedMission.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-5 py-2.5 bg-orange-50 text-orange-700 rounded-xl text-base font-black border-2 border-orange-200"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Company Contact */}
                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-3xl p-8 border-2 border-orange-200">
                      <h3 className="text-2xl font-black text-gray-900 mb-6">
                        Informations de contact
                      </h3>
                      <div className="space-y-4">
                        {selectedMission.company_email && (
                          <p className="text-gray-700 text-lg flex items-center gap-3">
                            <span className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                              ✉️
                            </span>
                            <span><span className="font-black">Email:</span> {selectedMission.company_email}</span>
                          </p>
                        )}
                        {selectedMission.phone_1 && (
                          <p className="text-gray-700 text-lg flex items-center gap-3">
                            <span className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                              📞
                            </span>
                            <span><span className="font-black">Téléphone:</span> {selectedMission.phone_1}</span>
                          </p>
                        )}
                        {selectedMission.domain && (
                          <p className="text-gray-700 text-lg flex items-center gap-3">
                            <span className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                              🏢
                            </span>
                            <span><span className="font-black">Domaine:</span> {selectedMission.domain}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-8 flex gap-4">
                      <button
                        onClick={() => {
                          alert('Fonctionnalité de candidature à venir');
                        }}
                        className="flex-1 px-8 py-4 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl font-black text-xl shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all"
                      >
                        📧 Postuler à cette mission
                      </button>
                      <button
                        onClick={closeModal}
                        className="px-8 py-4 bg-gray-200 text-gray-700 rounded-2xl font-black text-xl hover:bg-gray-300 transition-colors"
                      >
                        Fermer
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )
      }

      {/* Buy Credits Modal */}
      {
        showBuyCreditsModal && (
          <BuyCreditsModal
            onClose={() => setShowBuyCreditsModal(false)}
            onSuccess={() => {
              fetchCompanyMissionCount();
              // Maybe retry publish?
            }}
          />
        )
      }
    </div >
  );
};

export default Missions;
