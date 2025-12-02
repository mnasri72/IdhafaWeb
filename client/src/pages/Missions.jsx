import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BASE_URL } from '../services/api';

const Missions = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('free');
  const [selectedMission, setSelectedMission] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [missionCount, setMissionCount] = useState(0);
  const [publishedMissions, setPublishedMissions] = useState([]);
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
  const [showPublishModal, setShowPublishModal] = useState(false);

  useEffect(() => {
    fetchMissions();
    if (user && isCompany) {
      fetchCompanyMissionCount();
    }
  }, [user, isCompany]);

  const fetchMissions = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/api/missions`);
      setMissions(response.data.missions);
      setUserPlan(response.data.userPlan);
      setMissionCount(response.data.missionCount || 0);
    } catch (error) {
      console.error('Failed to fetch missions:', error);
      // Don't redirect guests to login, just show empty state
      if (error.response?.status === 401 && !isGuest) {
        // Only redirect if we expected to be authenticated
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyMissionCount = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/missions/my-missions`);
      setMissionCount(response.data.missionCount || 0);
      setUserPlan(response.data.userPlan || 'free');
    } catch (error) {
      console.error('Failed to fetch company mission count:', error);
    }
  };

  const handlePublishMission = async (e) => {
    e.preventDefault();

    // Check if company can publish (1 free mission limit)
    if (userPlan === 'free' && missionCount >= 1) {
      alert('Vous avez atteint la limite de missions gratuites (1 mission). Passez à Premium pour publier des missions illimitées.');
      return;
    }

    try {
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      await axios.post(`${BASE_URL}/api/missions`, {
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
      fetchMissions();
      fetchCompanyMissionCount();
    } catch (error) {
      console.error('Failed to publish mission:', error);
      if (error.response?.status === 403) {
        alert(error.response.data.error || 'Vous avez atteint la limite de missions gratuites. Passez à Premium pour publier plus de missions.');
      } else {
        alert('Erreur lors de la publication de la mission');
      }
    }
  };

  const handleOpenPublishModal = () => {
    if (userPlan === 'free' && missionCount >= 1) {
      if (confirm('Vous avez atteint la limite de missions gratuites (1 mission). Voulez-vous passer à Premium pour publier des missions illimitées ?')) {
        navigate('/abonnement');
      }
      return;
    }
    setShowPublishModal(true);
  };

  const handleMissionClick = async (mission) => {
    if (mission.isBlurred) {
      // Show upgrade modal for blurred missions
      setSelectedMission({
        ...mission,
        requiresUpgrade: true
      });
      setShowModal(true);
      return;
    }

    // Fetch full mission details
    try {
      setModalLoading(true);
      setShowModal(true);
      const response = await axios.get(`${BASE_URL}/api/missions/${mission.id}`);
      setSelectedMission(response.data.mission);
    } catch (error) {
      console.error('Failed to fetch mission details:', error);
      if (error.response?.status === 403) {
        // Premium required
        setSelectedMission({
          ...mission,
          requiresUpgrade: true
        });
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des missions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-8 sm:px-12 lg:px-16">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-5xl font-bold text-gray-900 mb-4">
                Missions Disponibles
              </h1>
              <p className="text-xl text-gray-600">
                {isGuest || user?.role === 'student'
                  ? 'Connectez-vous en tant que Formateur ou Entreprise pour accéder aux missions'
                  : isCompany
                    ? 'Publiez une mission pour trouver le formateur idéal'
                    : 'Découvrez les opportunités publiées par les entreprises'}
              </p>
            </div>
            <div className="flex gap-4">
              {isGuest ? (
                <button
                  onClick={() => navigate('/register')}
                  className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  📝 S'inscrire
                </button>
              ) : (
                <>
                  {isCompany && (
                    <button
                      onClick={handleOpenPublishModal}
                      className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                    >
                      ➕ Publier une Mission
                    </button>
                  )}
                  {userPlan === 'free' && !isCompany && user?.role !== 'student' && (
                    <button
                      onClick={() => navigate('/abonnement')}
                      className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                    >
                      ⭐ Passer à Premium
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Access Denied Banner for Guests and Students */}
          {(isGuest || user?.role === 'student') && (
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-2xl p-8 mb-6 text-center">
              <div className="text-6xl mb-4">🔒</div>
              <h3 className="text-3xl font-bold text-gray-900 mb-4">
                Accès Réservé
              </h3>
              <p className="text-gray-700 text-xl mb-8 max-w-2xl mx-auto">
                Cette section est réservée aux <strong>Formateurs</strong> et aux <strong>Entreprises</strong>.
                {isGuest ? " Connectez-vous ou inscrivez-vous pour accéder au contenu." : " Votre compte étudiant ne permet pas d'accéder à cette section."}
              </p>

              {isGuest ? (
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => navigate('/register')}
                    className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg hover:shadow-xl transition-all"
                  >
                    📝 S'inscrire
                  </button>
                  <button
                    onClick={() => navigate('/login')}
                    className="px-8 py-3 bg-white text-indigo-600 border-2 border-indigo-600 rounded-full font-semibold text-lg hover:bg-indigo-50 transition-all"
                  >
                    🔑 Se connecter
                  </button>
                </div>
              ) : (
                <div className="flex gap-4 justify-center">
                  <p className="text-gray-600">Veuillez vous connecter avec un compte Formateur ou Entreprise.</p>
                </div>
              )}
            </div>
          )}

          {/* Company Plan Info */}
          {isCompany && (
            <div className={`mb-6 rounded-2xl p-6 ${userPlan === 'free' ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200' : 'bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-start">
                  <div className="text-4xl mr-4">{userPlan === 'free' ? 'ℹ️' : '⭐'}</div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {userPlan === 'free' ? 'Plan Gratuit' : 'Plan Premium'}
                    </h3>
                    <p className="text-gray-700 text-lg">
                      {userPlan === 'free'
                        ? `Vous pouvez publier 1 mission gratuite. Missions publiées: ${missionCount}/1`
                        : 'Vous pouvez publier des missions illimitées'}
                    </p>
                  </div>
                </div>
                {userPlan === 'free' && (
                  <button
                    onClick={() => navigate('/abonnement')}
                    className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold hover:shadow-xl transition-all"
                  >
                    ⭐ Passer à Premium
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Plan Info Banner */}
          {userPlan === 'free' && !isGuest && user?.role !== 'student' && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-6">
              <div className="flex items-start">
                <div className="text-4xl mr-4">ℹ️</div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Plan Gratuit - Accès Limité
                  </h3>
                  <p className="text-gray-700 text-lg">
                    Vous pouvez voir les détails complets des <strong>5 premières missions</strong>.
                    Les missions suivantes sont visibles mais floues.
                    <span className="text-indigo-600 font-semibold"> Passez à Premium</span> pour voir toutes les missions sans limite.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Missions Grid - Only show for authorized users */}
        {!isGuest && user?.role !== 'student' && (
          missions.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-7xl mb-6">📋</div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Aucune mission disponible
              </h2>
              <p className="text-xl text-gray-600">
                Revenez plus tard pour découvrir de nouvelles opportunités
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {missions.map((mission, index) => {
                const shouldBlur = mission.isBlurred;

                return (
                  <div
                    key={mission.id}
                    onClick={() => handleMissionClick(mission)}
                    className={`bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 cursor-pointer overflow-hidden ${shouldBlur ? 'relative' : ''
                      }`}
                  >
                    {/* Blur Overlay */}
                    {shouldBlur && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="text-center p-8">
                          <div className="text-6xl mb-4">🔒</div>
                          <h3 className="text-2xl font-bold text-gray-900 mb-3">
                            Premium Requis
                          </h3>
                          <p className="text-gray-600 text-lg mb-6">
                            Passez à Premium pour voir cette mission
                          </p>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate('/abonnement');
                            }}
                            className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold hover:shadow-xl transition-all"
                          >
                            Débloquer
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Card Content */}
                    <div className={`p-8 ${shouldBlur ? 'filter blur-sm' : ''}`}>
                      {/* Company Logo/Icon */}
                      <div className="flex items-start justify-between mb-6">
                        {mission.logo_url ? (
                          <img
                            src={mission.logo_url}
                            alt={mission.company_name}
                            className="w-16 h-16 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center text-white text-2xl">
                            🏢
                          </div>
                        )}
                        {mission.is_remote && (
                          <span className="px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                            🌍 Remote
                          </span>
                        )}
                      </div>

                      {/* Mission Title */}
                      <h3 className="text-2xl font-bold text-gray-900 mb-3 line-clamp-2">
                        {mission.title}
                      </h3>

                      {/* Company Name */}
                      <p className="text-lg text-indigo-600 font-semibold mb-4">
                        {mission.company_name}
                      </p>

                      {/* Description */}
                      <p className="text-gray-600 text-base mb-6 line-clamp-3">
                        {mission.description}
                      </p>

                      {/* Location */}
                      {mission.location && (
                        <div className="flex items-center text-gray-500 mb-4">
                          <span className="text-xl mr-2">📍</span>
                          <span className="text-base">{mission.location}</span>
                        </div>
                      )}

                      {/* Tags */}
                      {mission.tags && mission.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {mission.tags.slice(0, 3).map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-sm font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                          {mission.tags.length > 3 && (
                            <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">
                              +{mission.tags.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {/* View Details Button */}
                      <button className="w-full px-6 py-3 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition-colors text-lg">
                        Voir les détails
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Publish Mission Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">
                  Publier une Nouvelle Mission
                </h2>
                <p className="text-lg text-gray-600 mt-2">
                  Trouvez le formateur idéal pour votre entreprise
                </p>
              </div>
              <button
                onClick={() => setShowPublishModal(false)}
                className="text-gray-400 hover:text-gray-600 text-4xl font-light"
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8">
              <form onSubmit={handlePublishMission} className="space-y-6">
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">
                    Titre de la mission *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                    placeholder="Ex: Formateur en développement web"
                  />
                </div>

                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="6"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                    placeholder="Décrivez la mission en détail..."
                  />
                </div>

                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">
                    Compétences requises
                  </label>
                  <textarea
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    rows="4"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                    placeholder="Listez les compétences nécessaires..."
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-2">
                      Localisation
                    </label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                      placeholder="Ex: Tunis, Tunisie"
                    />
                  </div>

                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-2">
                      Compensation
                    </label>
                    <input
                      type="text"
                      value={formData.compensation}
                      onChange={(e) => setFormData({ ...formData, compensation: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                      placeholder="Ex: 500 DT/jour"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_remote}
                      onChange={(e) => setFormData({ ...formData, is_remote: e.target.checked })}
                      className="w-6 h-6 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                    />
                    <span className="text-lg font-semibold text-gray-700">
                      🌍 Mission en remote
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">
                    Mots-clés (séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:outline-none text-lg"
                    placeholder="Ex: JavaScript, React, Formation"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-full font-bold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all"
                  >
                    📢 Publier la mission
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPublishModal(false)}
                    className="px-8 py-4 bg-gray-200 text-gray-700 rounded-full font-semibold text-xl hover:bg-gray-300 transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Mission Details Modal */}
      {showModal && selectedMission && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {modalLoading ? (
              <div className="p-12 text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Chargement...</p>
              </div>
            ) : selectedMission.requiresUpgrade ? (
              /* Upgrade Required Modal */
              <div className="p-12 text-center">
                <div className="text-8xl mb-6">🔒</div>
                <h2 className="text-4xl font-bold text-gray-900 mb-4">
                  Passez à Premium
                </h2>
                <p className="text-xl text-gray-600 mb-8">
                  Débloquez l'accès à toutes les missions et opportunités sans limite
                </p>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => navigate('/abonnement')}
                    className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all"
                  >
                    ⭐ Voir les offres Premium
                  </button>
                  <button
                    onClick={closeModal}
                    className="px-10 py-4 bg-gray-200 text-gray-700 rounded-full font-semibold text-xl hover:bg-gray-300 transition-colors"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            ) : (
              /* Full Mission Details */
              <>
                {/* Modal Header */}
                <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between">
                  <div className="flex items-center">
                    {selectedMission.logo_url ? (
                      <img
                        src={selectedMission.logo_url}
                        alt={selectedMission.company_name}
                        className="w-16 h-16 rounded-xl object-cover mr-4"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center text-white text-3xl mr-4">
                        🏢
                      </div>
                    )}
                    <div>
                      <h2 className="text-3xl font-bold text-gray-900">
                        {selectedMission.title}
                      </h2>
                      <p className="text-xl text-indigo-600 font-semibold">
                        {selectedMission.company_name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600 text-4xl font-light"
                  >
                    ×
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-8">
                  {/* Mission Info */}
                  <div className="grid md:grid-cols-2 gap-6 mb-8">
                    {selectedMission.location && (
                      <div className="flex items-center">
                        <span className="text-3xl mr-3">📍</span>
                        <div>
                          <p className="text-sm text-gray-500">Localisation</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {selectedMission.location}
                          </p>
                        </div>
                      </div>
                    )}
                    {selectedMission.is_remote !== undefined && (
                      <div className="flex items-center">
                        <span className="text-3xl mr-3">🌍</span>
                        <div>
                          <p className="text-sm text-gray-500">Mode de travail</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {selectedMission.is_remote ? 'Remote' : 'Sur site'}
                          </p>
                        </div>
                      </div>
                    )}
                    {selectedMission.compensation && (
                      <div className="flex items-center">
                        <span className="text-3xl mr-3">💰</span>
                        <div>
                          <p className="text-sm text-gray-500">Compensation</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {selectedMission.compensation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="mb-8">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      Description de la mission
                    </h3>
                    <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-wrap">
                      {selectedMission.description}
                    </p>
                  </div>

                  {/* Requirements */}
                  {selectedMission.requirements && (
                    <div className="mb-8">
                      <h3 className="text-2xl font-bold text-gray-900 mb-4">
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
                      <h3 className="text-2xl font-bold text-gray-900 mb-4">
                        Mots-clés
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {selectedMission.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-5 py-2 bg-indigo-50 text-indigo-600 rounded-full text-base font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Company Contact */}
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      Informations de contact
                    </h3>
                    <div className="space-y-3">
                      {selectedMission.company_email && (
                        <p className="text-gray-700 text-lg">
                          <span className="font-semibold">Email:</span> {selectedMission.company_email}
                        </p>
                      )}
                      {selectedMission.phone_1 && (
                        <p className="text-gray-700 text-lg">
                          <span className="font-semibold">Téléphone:</span> {selectedMission.phone_1}
                        </p>
                      )}
                      {selectedMission.domain && (
                        <p className="text-gray-700 text-lg">
                          <span className="font-semibold">Domaine:</span> {selectedMission.domain}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-8 flex gap-4">
                    <button
                      onClick={() => {
                        // TODO: Implement apply functionality
                        alert('Fonctionnalité de candidature à venir');
                      }}
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all"
                    >
                      📧 Postuler à cette mission
                    </button>
                    <button
                      onClick={closeModal}
                      className="px-8 py-4 bg-gray-200 text-gray-700 rounded-full font-semibold text-xl hover:bg-gray-300 transition-colors"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Missions;
