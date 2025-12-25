import { useState, useEffect } from 'react';
import { collaborationAPI, BASE_URL } from '../services/api';
import { useToast } from '../components/ToastContext';
import { useNavigate } from 'react-router-dom';

const TrainerDashboard = () => {
  const [activeTab, setActiveTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddAvailability, setShowAddAvailability] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  
  // State for accept modal
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [startConversation, setStartConversation] = useState(false);
  const [acceptVisibility, setAcceptVisibility] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (activeTab === 'requests') fetchRequests();
    else if (activeTab === 'documents') fetchDocuments();
    else if (activeTab === 'availability') fetchAvailability();
  }, [activeTab]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data } = await collaborationAPI.getReceivedRequests();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error fetching requests:', error);
      toast.show('Erreur lors du chargement des demandes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const { data } = await collaborationAPI.getOwnDocuments();
      setDocuments(data.documents || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.show('Erreur lors du chargement des documents', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    setLoading(true);
    try {
      const { data } = await collaborationAPI.getOwnAvailability();
      setAvailability(data.availability || []);
    } catch (error) {
      console.error('Error fetching availability:', error);
      toast.show('Erreur lors du chargement des disponibilités', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (requestId, status, visibility) => {
    if (status === 'accepted') {
      const request = requests.find(r => r.id === requestId);
      setSelectedRequest(request);
      setAcceptVisibility(visibility);
      setReplyMessage('');
      setStartConversation(false);
      setShowAcceptModal(true);
      return;
    }

    try {
      await collaborationAPI.updateRequestStatus(requestId, status, visibility);
      toast.show(`Demande rejetée avec succès`, 'success');
      fetchRequests();
    } catch (error) {
      console.error('Error updating request:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
    }
  };

  const confirmAccept = async () => {
    if (!selectedRequest) return;
    
    try {
      await collaborationAPI.updateRequestStatus(
        selectedRequest.id, 
        'accepted', 
        acceptVisibility,
        replyMessage,
        startConversation
      );
      toast.show('Demande acceptée avec succès', 'success');
      setShowAcceptModal(false);
      fetchRequests();
    } catch (error) {
       console.error('Error updating request:', error);
       toast.show('Erreur lors de la mise à jour', 'error');
    }
  };

  const handleDocumentUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', document.getElementById('doc-type').value);

    setUploadingDoc(true);
    try {
      await collaborationAPI.uploadDocument(formData);
      toast.show('Document téléchargé avec succès', 'success');
      fetchDocuments();
      e.target.value = '';
    } catch (error) {
      console.error('Error uploading document:', error);
      toast.show('Erreur lors du téléchargement', 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (id) => {
    if (!confirm('Supprimer ce document ?')) return;
    try {
      await collaborationAPI.deleteDocument(id);
      toast.show('Document supprimé', 'success');
      fetchDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      start_date: formData.get('start_date'),
      end_date: formData.get('end_date'),
      notes: formData.get('notes')
    };

    try {
      await collaborationAPI.addAvailability(data);
      toast.show('Disponibilité ajoutée', 'success');
      setShowAddAvailability(false);
      fetchAvailability();
      e.target.reset();
    } catch (error) {
      console.error('Error adding availability:', error);
      toast.show('Erreur lors de l\'ajout', 'error');
    }
  };

  const handleDeleteAvailability = async (id) => {
    if (!confirm('Supprimer cette disponibilité ?')) return;
    try {
      await collaborationAPI.deleteAvailability(id);
      toast.show('Disponibilité supprimée', 'success');
      fetchAvailability();
    } catch (error) {
      console.error('Error deleting availability:', error);
      toast.show('Erreur lors de la suppression', 'error');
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Tableau de Bord Formateur</h1>
        <p className="text-gray-600">Gérez vos demandes de collaboration, documents et disponibilités</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-4 mb-8 border-b">
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'requests'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📨 Demandes de Collaboration
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'documents'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📄 Mes Documents
        </button>
        <button
          onClick={() => setActiveTab('availability')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'availability'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          📅 Disponibilités
        </button>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        {/* Collaboration Requests Tab */}
        {activeTab === 'requests' && (
          <div>
            <h2 className="text-2xl font-semibold mb-6">Demandes de Collaboration Reçues</h2>
            {loading ? (
              <div className="text-center py-12">Chargement...</div>
            ) : requests.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Aucune demande de collaboration reçue
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map(request => (
                  <div key={request.id} className="border rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold">{request.company_name}</h3>
                          {getStatusBadge(request.status)}
                        </div>
                        <p className="text-sm text-gray-500 mb-2">
                          Reçue le {new Date(request.created_at).toLocaleDateString('fr-FR')}
                        </p>
                        <button
                          onClick={() => navigate(`/company/${request.company_id}`)}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          Voir le profil de l'entreprise →
                        </button>
                      </div>
                    </div>

                    <div className="mb-4">
                      <h4 className="font-semibold mb-2">Opportunité: {request.title}</h4>
                      <p className="text-gray-700">{request.message}</p>
                    </div>

                    {request.status === 'pending' && (
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleRequestAction(request.id, 'accepted', true)}
                          className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                        >
                          ✓ Accepter (avec visibilité)
                        </button>
                        <button
                          onClick={() => handleRequestAction(request.id, 'accepted', false)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                        >
                          ✓ Accepter (sans visibilité)
                        </button>
                        <button
                          onClick={() => handleRequestAction(request.id, 'rejected', false)}
                          className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
                        >
                          ✗ Rejeter
                        </button>
                      </div>
                    )}

                    {request.status === 'accepted' && (
                      <div className="mt-4 p-3 bg-green-50 rounded-md">
                        <p className="text-sm text-green-800">
                          {request.visibility 
                            ? '✓ Demande acceptée - L\'entreprise peut voir vos coordonnées et télécharger vos documents'
                            : '✓ Demande acceptée - Vos coordonnées restent privées'}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Mes Documents</h2>
              <div className="flex gap-3 items-center">
                <select id="doc-type" className="input-field">
                  <option value="CV">CV</option>
                  <option value="Diplôme">Diplôme</option>
                  <option value="Certification">Certification</option>
                  <option value="Autre">Autre</option>
                </select>
                <label className="btn-primary cursor-pointer">
                  {uploadingDoc ? 'Téléchargement...' : '+ Ajouter Document'}
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleDocumentUpload}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    disabled={uploadingDoc}
                  />
                </label>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">Chargement...</div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Aucun document téléchargé
              </div>
            ) : (
              <div className="grid gap-4">
                {documents.map(doc => (
                  <div key={doc.id} className="border rounded-lg p-4 flex items-center justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className="text-4xl">📄</div>
                      <div>
                        <h3 className="font-semibold">{doc.file_name}</h3>
                        <p className="text-sm text-gray-500">
                          Type: {doc.document_type} • {(doc.file_size / 1024).toFixed(2)} KB
                        </p>
                        <p className="text-xs text-gray-400">
                          Ajouté le {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={`${BASE_URL}/${doc.file_path}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-sm"
                      >
                        Télécharger
                      </a>
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 text-sm"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Availability Tab */}
        {activeTab === 'availability' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Mes Disponibilités</h2>
              <button
                onClick={() => setShowAddAvailability(!showAddAvailability)}
                className="btn-primary"
              >
                + Ajouter Disponibilité
              </button>
            </div>

            {showAddAvailability && (
              <form onSubmit={handleAddAvailability} className="bg-gray-50 p-6 rounded-lg mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Date de début</label>
                    <input
                      type="date"
                      name="start_date"
                      required
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Date de fin</label>
                    <input
                      type="date"
                      name="end_date"
                      required
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
                  <textarea
                    name="notes"
                    rows="2"
                    className="input-field"
                    placeholder="Ex: Disponible pour opportunités courtes uniquement"
                  ></textarea>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary">
                    Ajouter
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddAvailability(false)}
                    className="btn-secondary"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <div className="text-center py-12">Chargement...</div>
            ) : availability.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Aucune disponibilité définie
              </div>
            ) : (
              <div className="grid gap-4">
                {availability.map(slot => (
                  <div key={slot.id} className="border rounded-lg p-4 flex items-center justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className="text-4xl">📅</div>
                      <div>
                        <h3 className="font-semibold">
                          {new Date(slot.start_date).toLocaleDateString('fr-FR')} - {new Date(slot.end_date).toLocaleDateString('fr-FR')}
                        </h3>
                        {slot.notes && (
                          <p className="text-sm text-gray-600 mt-1">{slot.notes}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteAvailability(slot.id)}
                      className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 text-sm"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accept Request Modal */}
      {showAcceptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Accepter la demande</h3>
            <p className="text-gray-600 mb-4">
              Vous êtes sur le point d'accepter la collaboration avec <strong>{selectedRequest?.company_name}</strong>.
            </p>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Envoyer un message de réponse (optionnel)
              </label>
              <textarea
                className="w-full border rounded-md p-2 h-24 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Merci pour votre proposition..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
              />
            </div>

            <div className="mb-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={startConversation}
                  onChange={(e) => setStartConversation(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-gray-700 font-medium">Commencer une conversation</span>
              </label>
              <p className="text-xs text-gray-500 mt-1 ml-6">
                Cela créera une conversation dans votre messagerie avec cette entreprise.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowAcceptModal(false)}
                className="px-4 py-2 border rounded-md text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmAccept}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Confirmer l'acceptation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerDashboard;
