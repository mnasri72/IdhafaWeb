import { useState, useEffect } from 'react';
import axios from 'axios';
import { BASE_URL } from '../services/api';

const MissionManagement = () => {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('free');
  const [canCreateMore, setCanCreateMore] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    tags: '',
    requirements: '',
    compensation: '',
    is_remote: false
  });
  const [submitting, setSubmitting] = useState(false);

  const [credits, setCredits] = useState(0);

  useEffect(() => {
    fetchMissions();
  }, []);

  const fetchMissions = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/api/missions/company/my-missions`);
      setMissions(response.data.missions);
      setUserPlan(response.data.userPlan);
      setCanCreateMore(response.data.canCreateMore);
      setCredits(response.data.credits || 0);
    } catch (error) {
      console.error('Failed to fetch missions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (userPlan !== 'premium' && credits < 5) {
      alert('Solde insuffisant: Vous avez besoin de 5 crédits pour publier une mission.');
      return;
    }

    try {
      setSubmitting(true);
      
      // Convert tags string to array
      const tagsArray = formData.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      const payload = {
        ...formData,
        tags: tagsArray.length > 0 ? tagsArray : null
      };

      await axios.post(`${BASE_URL}/api/missions`, payload);
      
      // Reset form and close modal
      setFormData({
        title: '',
        description: '',
        location: '',
        tags: '',
        requirements: '',
        compensation: '',
        is_remote: false
      });
      setShowCreateModal(false);
      
      // Refresh missions list
      fetchMissions();
      
      alert('Mission créée avec succès! (5 Crédits déduits)');
    } catch (error) {
      console.error('Failed to create mission:', error);
      if (error.response?.data?.requiresUpgrade || error.response?.data?.requiresCredits) {
        alert(error.response.data.message);
      } else {
        alert('Erreur lors de la création de la mission');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (missionId) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette mission?')) {
      return;
    }

    try {
      await axios.delete(`${BASE_URL}/api/missions/${missionId}`);
      fetchMissions();
      alert('Mission supprimée avec succès');
    } catch (error) {
      console.error('Failed to delete mission:', error);
      alert('Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Gestion des Missions
          </h2>
          <p className="text-gray-600">
            Publiez des missions pour trouver les meilleurs formateurs
          </p>
        </div>
        <button
          onClick={() => {
            if (!canCreateMore) {
              alert('Vous avez atteint la limite de missions pour votre plan. Passez à Premium pour publier des missions illimitées.');
              return;
            }
            if (userPlan !== 'premium' && credits < 5) {
               alert(`Solde insuffisant: Vous avez ${credits} crédits. Il en faut 5.`);
               return;
            }
            setShowCreateModal(true);
          }}
          className={`px-8 py-4 rounded-full font-semibold text-lg shadow-xl transition-all ${
            canCreateMore && (userPlan === 'premium' || credits >= 5)
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-2xl transform hover:-translate-y-1'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          ➕ Publier une Mission
        </button>
      </div>

      {/* Plan Info / Credits Info */}
      {userPlan === 'premium' ? (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-6">
           <div className="flex items-start">
             <div className="text-4xl mr-4">🌟</div>
             <div>
               <h3 className="text-xl font-bold text-gray-900 mb-2">Plan Premium</h3>
               <p className="text-gray-700 text-lg">Vous bénéficiez de publications illimitées et gratuites.</p>
             </div>
           </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-start">
            <div className="text-4xl mr-4">💰</div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Solde Crédits: {credits}
              </h3>
              <p className="text-gray-700 text-lg">
                Publier une mission coûte <span className="font-bold">5 crédits</span>.
              </p>
            </div>
          </div>
          <button className="px-6 py-2 bg-amber-500 text-white rounded-lg font-semibold hover:bg-amber-600 transition-colors shadow">
             Recharger Crédits
          </button>
        </div>
      )}

      {/* Missions List */}
      {missions.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl shadow-lg">
          <div className="text-7xl mb-6">📋</div>
          <h3 className="text-3xl font-bold text-gray-900 mb-4">
            Aucune mission publiée
          </h3>
          <p className="text-xl text-gray-600 mb-8">
            Commencez par publier votre première mission
          </p>
          {canCreateMore && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all"
            >
              ➕ Publier une Mission
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6">
          {missions.map((mission) => (
            <div
              key={mission.id}
              className="bg-white rounded-3xl shadow-lg p-8 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <h3 className="text-2xl font-bold text-gray-900">
                      {mission.title}
                    </h3>
                    <span
                      className={`px-4 py-1 rounded-full text-sm font-semibold ${
                        mission.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : mission.status === 'closed'
                          ? 'bg-gray-100 text-gray-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {mission.status === 'active' ? '✓ Active' : mission.status === 'closed' ? 'Fermée' : 'Brouillon'}
                    </span>
                  </div>
                  <p className="text-gray-600 text-lg mb-4 line-clamp-2">
                    {mission.description}
                  </p>
                  <div className="flex flex-wrap gap-4 text-gray-500">
                    {mission.location && (
                      <span className="flex items-center">
                        <span className="text-xl mr-2">📍</span>
                        {mission.location}
                      </span>
                    )}
                    {mission.is_remote && (
                      <span className="flex items-center">
                        <span className="text-xl mr-2">🌍</span>
                        Remote
                      </span>
                    )}
                    {mission.compensation && (
                      <span className="flex items-center">
                        <span className="text-xl mr-2">💰</span>
                        {mission.compensation}
                      </span>
                    )}
                  </div>
                  {mission.tags && mission.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {mission.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-sm font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(mission.id)}
                  className="ml-4 px-6 py-3 bg-red-100 text-red-600 rounded-full font-semibold hover:bg-red-200 transition-colors"
                >
                  🗑️ Supprimer
                </button>
              </div>
              <div className="text-sm text-gray-400">
                Publiée le {new Date(mission.created_at).toLocaleDateString('fr-FR')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Mission Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-gray-900">
                Publier une Nouvelle Mission
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600 text-4xl font-light"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              {/* Title */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Titre de la mission *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Ex: Formateur React.js pour formation entreprise"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Décrivez la mission en détail..."
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Localisation
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Ex: Tunis, Tunisie"
                />
              </div>

              {/* Remote */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_remote"
                  checked={formData.is_remote}
                  onChange={(e) => setFormData({ ...formData, is_remote: e.target.checked })}
                  className="w-5 h-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <label htmlFor="is_remote" className="ml-3 text-lg text-gray-900">
                  Mission en remote
                </label>
              </div>

              {/* Requirements */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Compétences requises
                </label>
                <textarea
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Listez les compétences et qualifications requises..."
                />
              </div>

              {/* Compensation */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Compensation
                </label>
                <input
                  type="text"
                  value={formData.compensation}
                  onChange={(e) => setFormData({ ...formData, compensation: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Ex: 150 DT/heure ou À négocier"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-2">
                  Mots-clés (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                  placeholder="Ex: React, JavaScript, Formation, Web"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Publication...' : '✓ Publier la Mission'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-8 py-4 bg-gray-200 text-gray-700 rounded-full font-semibold text-xl hover:bg-gray-300 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MissionManagement;
