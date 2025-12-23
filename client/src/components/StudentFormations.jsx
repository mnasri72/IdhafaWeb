import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Award, Calendar, MapPin, CheckCircle, Clock, Play, Eye } from 'lucide-react';
import api from '../services/api';
import { useToast } from './ToastContext';

const StudentFormations = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [formations, setFormations] = useState({
    ongoing: [],
    completed: [],
    presentielle: []
  });

  useEffect(() => {
    fetchFormations();
  }, []);

  const fetchFormations = async () => {
    setLoading(true);
    try {
      const response = await api.get('/students/formations');
      setFormations(response.data);
    } catch (error) {
      console.error('Error fetching formations:', error);
      toast.show('Erreur lors du chargement des formations', 'error');
      // Set empty arrays on error
      setFormations({ ongoing: [], completed: [], presentielle: [] });
    } finally {
      setLoading(false);
    }
  };

  const getTypeLabel = (type) => {
    const types = {
      'online': 'En ligne',
      'continue': 'Formation Continue',
      'carte': 'À la carte',
      'presentiel': 'Présentielle'
    };
    return types[type] || type;
  };

  const getTypeBadgeColor = (type) => {
    const colors = {
      'online': 'bg-blue-100 text-blue-700',
      'continue': 'bg-purple-100 text-purple-700',
      'carte': 'bg-green-100 text-green-700',
      'presentiel': 'bg-orange-100 text-orange-700'
    };
    return colors[type] || 'bg-gray-100 text-gray-700';
  };

  const getStatusBadge = (status) => {
    const badges = {
      'upcoming': { label: 'À venir', color: 'bg-blue-100 text-blue-700' },
      'ongoing': { label: 'En cours', color: 'bg-green-100 text-green-700' },
      'completed': { label: 'Terminée', color: 'bg-gray-100 text-gray-700' }
    };
    return badges[status] || badges.ongoing;
  };

  // Loading State
  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Chargement de vos formations...</p>
        </div>
      </div>
    );
  }

  const hasAnyFormations = formations.ongoing.length > 0 || formations.completed.length > 0 || formations.presentielle.length > 0;

  // Empty State
  if (!hasAnyFormations) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <BookOpen className="w-12 h-12 text-blue-600" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-3">Aucune formation inscrite</h3>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          Vous n'êtes inscrit à aucune formation pour le moment. Explorez notre catalogue et commencez votre parcours d'apprentissage dès aujourd'hui !
        </p>
        <button
          onClick={() => navigate('/formations')}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold shadow-md hover:shadow-lg"
        >
          Découvrir les formations
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Formations en cours */}
      {formations.ongoing.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Play className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Formations en cours</h2>
                <p className="text-blue-100 text-sm">{formations.ongoing.length} formation{formations.ongoing.length > 1 ? 's' : ''} active{formations.ongoing.length > 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {formations.ongoing.map((formation) => (
                <div
                  key={formation.id}
                  className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all group"
                >
                  {/* Image */}
                  {formation.image_url && (
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={formation.image_url}
                        alt={formation.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 right-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getTypeBadgeColor(formation.type)}`}>
                          {getTypeLabel(formation.type)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-5">
                    <h3 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {formation.title}
                    </h3>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Progression</span>
                        <span className="text-sm font-bold text-blue-600">{formation.progress || 0}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${formation.progress || 0}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Metadata */}
                    {formation.instructor && (
                      <p className="text-sm text-gray-600 mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                        Formateur: {formation.instructor}
                      </p>
                    )}

                    {/* Action Button */}
                    <button
                      onClick={() => navigate(`/formations/${formation.id}`)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow"
                    >
                      <Play className="w-4 h-4" />
                      Continuer la formation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Formations terminées */}
      {formations.completed.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Formations terminées</h2>
                <p className="text-green-100 text-sm">{formations.completed.length} formation{formations.completed.length > 1 ? 's' : ''} complétée{formations.completed.length > 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {formations.completed.map((formation) => (
                <div
                  key={formation.id}
                  className="bg-gradient-to-br from-white to-green-50/30 border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all group"
                >
                  {/* Image */}
                  {formation.image_url && (
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={formation.image_url}
                        alt={formation.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 right-3 flex gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Terminée
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-5">
                    <h3 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2">
                      {formation.title}
                    </h3>

                    {/* Completion Badge */}
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 text-green-700">
                        <Award className="w-5 h-5" />
                        <span className="text-sm font-semibold">Formation complétée à 100%</span>
                      </div>
                      {formation.completion_date && (
                        <p className="text-xs text-green-600 mt-1">
                          Complétée le {new Date(formation.completion_date).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => navigate(`/formations/${formation.id}`)}
                        className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        Voir détails
                      </button>
                      {formation.has_certificate && (
                        <button
                          onClick={() => navigate('/profile/certificats')}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg font-medium transition-all flex items-center justify-center gap-2 shadow-sm"
                        >
                          <Award className="w-4 h-4" />
                          Certificat
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Formations présentielles */}
      {formations.presentielle.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-orange-600 to-orange-700 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Formations présentielles</h2>
                <p className="text-orange-100 text-sm">{formations.presentielle.length} session{formations.presentielle.length > 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="space-y-4">
              {formations.presentielle.map((formation) => (
                <div
                  key={formation.id}
                  className="bg-gradient-to-r from-white to-orange-50/30 border border-gray-200 rounded-xl p-5 hover:shadow-md transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-6 h-6 text-orange-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900 mb-1">{formation.title}</h3>
                          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                            {formation.date && (
                              <span className="flex items-center gap-1.5">
                                <Clock className="w-4 h-4" />
                                {new Date(formation.date).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric'
                                })}
                              </span>
                            )}
                            {formation.location && (
                              <span className="flex items-center gap-1.5">
                                <MapPin className="w-4 h-4" />
                                {formation.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {formation.instructor && (
                        <p className="text-sm text-gray-600 ml-15">
                          Formateur: <span className="font-medium">{formation.instructor}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`px-4 py-2 rounded-lg text-sm font-semibold ${getStatusBadge(formation.status).color}`}>
                        {getStatusBadge(formation.status).label}
                      </span>
                      <button
                        onClick={() => navigate(`/formations/${formation.id}`)}
                        className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2 rounded-lg font-medium transition-all flex items-center gap-2 shadow-sm"
                      >
                        <Eye className="w-4 h-4" />
                        Détails
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentFormations;
