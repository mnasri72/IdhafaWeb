import { useState, useEffect } from 'react';
import { collaborationAPI } from '../services/api';
import { useToast } from '../components/ToastContext';
import { useNavigate } from 'react-router-dom';

const CompanyCollaborationHistory = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, pending, accepted, rejected
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data } = await collaborationAPI.getSentRequests();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error fetching requests:', error);
      toast.show('Erreur lors du chargement de l\'historique', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocuments = async (trainerId) => {
    try {
      const { data } = await collaborationAPI.getTrainerDocuments(trainerId);
      // Open documents in a modal or new page
      console.log('Documents:', data.documents);
      toast.show('Documents chargés', 'success');
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.show(error.response?.data?.error || 'Accès refusé aux documents', 'error');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    const labels = {
      pending: 'En attente',
      accepted: 'Acceptée',
      rejected: 'Rejetée'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const filteredRequests = requests.filter(req => {
    if (filter === 'all') return true;
    return req.status === filter;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Historique des Demandes de Collaboration</h1>
        <p className="text-gray-600">Suivez vos demandes envoyées aux formateurs</p>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Toutes ({requests.length})
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'pending'
              ? 'bg-yellow-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          En attente ({requests.filter(r => r.status === 'pending').length})
        </button>
        <button
          onClick={() => setFilter('accepted')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'accepted'
              ? 'bg-green-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Acceptées ({requests.filter(r => r.status === 'accepted').length})
        </button>
        <button
          onClick={() => setFilter('rejected')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'rejected'
              ? 'bg-red-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Rejetées ({requests.filter(r => r.status === 'rejected').length})
        </button>
      </div>

      {/* Requests List */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Chargement...</div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {filter === 'all' 
              ? 'Aucune demande envoyée'
              : `Aucune demande ${filter === 'pending' ? 'en attente' : filter === 'accepted' ? 'acceptée' : 'rejetée'}`
            }
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Formateur</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Mission</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Spécialités</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date d'envoi</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Statut</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Contact</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRequests.map(request => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">
                        {request.trainer_first_name} {request.trainer_last_name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium text-gray-900">{request.title}</div>
                        <div className="text-gray-500 line-clamp-2">{request.message}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {request.trainer_specialties && Array.isArray(request.trainer_specialties) ? (
                          request.trainer_specialties.slice(0, 2).map((spec, idx) => (
                            <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                              {spec}
                            </span>
                          ))
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(request.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(request.status)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {request.visibility ? (
                        <div>
                          <div className="text-gray-900">{request.trainer_email}</div>
                          <div className="text-gray-500">{request.trainer_phone}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">Masqué</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/trainers/${request.trainer_id}`)}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          Voir Profil
                        </button>
                        {request.status === 'accepted' && request.visibility && (
                          <button
                            onClick={() => handleViewDocuments(request.trainer_id)}
                            className="text-green-600 hover:text-green-700 text-sm font-medium"
                          >
                            Documents
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyCollaborationHistory;
