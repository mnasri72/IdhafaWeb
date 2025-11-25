import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';
import TrainingModal from '../components/TrainingModal';

const CompanyProfile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('company');
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const [companyInfo, setCompanyInfo] = useState({
    companyName: user?.companyName || '',
    fiscalId: user?.fiscalId || '',
    email: user?.email || '',
    phone: user?.phone || '',
    domain: '',
    address: '',
    city: '',
    responsiblePerson: '',
    responsibleEmail: ''
  });

  const [favoriteTrainers, setFavoriteTrainers] = useState([]);
  const [favoriteTrainingsRequests, setFavoriteTrainingsRequests] = useState([]);
  const [consultationRequest, setConsultationRequest] = useState({
    subject: '',
    message: '',
    preferredDate: ''
  });
  const [submittedRequests, setSubmittedRequests] = useState([]);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [showTrainingModal, setShowTrainingModal] = useState(false);

  const domainOptions = [
    'IT / Informatique',
    'Finance / Comptabilité',
    'Ressources Humaines',
    'Marketing / Communication',
    'Vente / Commerce',
    'Logistique / Transport',
    'Production / Industrie',
    'Santé',
    'Education',
    'Construction',
    'Autre'
  ];

  useEffect(() => {
    loadCompanyData();
  }, []);

  const loadCompanyData = async () => {
    try {
      // Load favorite trainers
      const trainersResponse = await api.get('/favorites/trainers');
      setFavoriteTrainers(trainersResponse.data.trainers || []);
      
      // Load favorite trainings
      const trainingsResponse = await api.get('/favorites/trainings');
      setFavoriteTrainingsRequests(trainingsResponse.data.trainings || []);
      
      // Load submitted consultation requests
      const consultationResponse = await api.get('/companies/consultation-requests');
      setSubmittedRequests(consultationResponse.data.requests || []);
    } catch (error) {
      console.error('Failed to load company data:', error);
      setFavoriteTrainers([]);
      setFavoriteTrainingsRequests([]);
      setSubmittedRequests([]);
    }
  };

  const handleCompanyInfoChange = (field, value) => {
    setCompanyInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveCompanyInfo = async () => {
    if (!companyInfo.companyName || !companyInfo.fiscalId) {
      toast.show('Le nom et le Matricule Fiscale sont obligatoires', 'error');
      return;
    }

    setLoading(true);
    try {
      // TODO: Update company profile
      await api.put('/companies/profile', companyInfo);
      toast.show('Profil entreprise mise à jour avec succès', 'success');
      setEditMode(false);
    } catch (error) {
      console.error('Failed to update company info:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavoriteTrainer = async (trainerId) => {
    try {
      // TODO: Remove trainer from favorites
      await api.delete(`/favorites/trainers/${trainerId}`);
      setFavoriteTrainers(prev => prev.filter(t => t.id !== trainerId));
      toast.show('Formateur retiré des favoris', 'success');
    } catch (error) {
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleRemoveFavoriteTraining = async (trainingId) => {
    try {
      // TODO: Remove training from favorites
      await api.delete(`/favorites/trainings/${trainingId}`);
      setFavoriteTrainingsRequests(prev => prev.filter(t => t.id !== trainingId));
      toast.show('Formation retirée des favoris', 'success');
    } catch (error) {
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleSubmitConsultationRequest = async () => {
    if (!consultationRequest.subject || !consultationRequest.message) {
      toast.show('Veuillez remplir tous les champs', 'error');
      return;
    }

    setLoading(true);
    try {
      // TODO: Submit consultation request
      await api.post('/companies/consultation-request', consultationRequest);
      toast.show('Demande de consultation envoyée avec succès', 'success');
      setConsultationRequest({ subject: '', message: '', preferredDate: '' });
      loadCompanyData();
    } catch (error) {
      toast.show('Erreur lors de l\'envoi', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Profil Entreprise</h1>
          <p className="text-gray-600">Gérez vos informations et vos demandes de formation</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b overflow-x-auto">
          <button
            onClick={() => setActiveTab('company')}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'company'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Informations
          </button>
          <button
            onClick={() => setActiveTab('trainers')}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'trainers'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Formateurs Favoris
          </button>
          <button
            onClick={() => setActiveTab('trainings')}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'trainings'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Formations Favoris
          </button>
          <button
            onClick={() => setActiveTab('consultation')}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'consultation'
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Consultation
          </button>
        </div>

        {/* Company Information Tab */}
        {activeTab === 'company' && (
          <div className="card">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Informations Entreprise</h2>
              <button
                onClick={() => setEditMode(!editMode)}
                className={editMode ? 'btn-secondary' : 'btn-primary'}
              >
                {editMode ? 'Annuler' : '✏️ Modifier'}
              </button>
            </div>

            {editMode ? (
              <form onSubmit={(e) => { e.preventDefault(); handleSaveCompanyInfo(); }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Nom Entreprise *</label>
                    <input
                      type="text"
                      value={companyInfo.companyName}
                      onChange={(e) => handleCompanyInfoChange('companyName', e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Matricule Fiscale *</label>
                    <input
                      type="text"
                      value={companyInfo.fiscalId}
                      onChange={(e) => handleCompanyInfoChange('fiscalId', e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Email</label>
                    <input
                      type="email"
                      value={companyInfo.email}
                      disabled
                      className="input-field bg-gray-100 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Téléphone</label>
                    <input
                      type="tel"
                      value={companyInfo.phone}
                      onChange={(e) => handleCompanyInfoChange('phone', e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Secteur d'activité</label>
                  <select
                    value={companyInfo.domain}
                    onChange={(e) => handleCompanyInfoChange('domain', e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Sélectionner --</option>
                    {domainOptions.map(domain => (
                      <option key={domain} value={domain}>{domain}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Adresse</label>
                  <input
                    type="text"
                    value={companyInfo.address}
                    onChange={(e) => handleCompanyInfoChange('address', e.target.value)}
                    className="input-field"
                    placeholder="Adresse complète"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Ville</label>
                  <input
                    type="text"
                    value={companyInfo.city}
                    onChange={(e) => handleCompanyInfoChange('city', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="border-t pt-4 mt-6">
                  <h3 className="font-semibold mb-4">Personne Responsable</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Nom Complet</label>
                      <input
                        type="text"
                        value={companyInfo.responsiblePerson}
                        onChange={(e) => handleCompanyInfoChange('responsiblePerson', e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Email Personnel</label>
                      <input
                        type="email"
                        value={companyInfo.responsibleEmail}
                        onChange={(e) => handleCompanyInfoChange('responsibleEmail', e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary disabled:opacity-50"
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="btn-secondary"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nom Entreprise</p>
                    <p className="text-lg font-medium">{companyInfo.companyName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Matricule Fiscale</p>
                    <p className="text-lg font-medium">{companyInfo.fiscalId}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="text-lg font-medium">{companyInfo.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Téléphone</p>
                    <p className="text-lg font-medium">{companyInfo.phone || 'Non défini'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Secteur d'activité</p>
                  <p className="text-lg font-medium">{companyInfo.domain || 'Non défini'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Adresse</p>
                  <p className="text-lg font-medium">{companyInfo.address || 'Non définie'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Ville</p>
                  <p className="text-lg font-medium">{companyInfo.city || 'Non définie'}</p>
                </div>
                {(companyInfo.responsiblePerson || companyInfo.responsibleEmail) && (
                  <div className="border-t pt-4 mt-4">
                    <h3 className="font-semibold mb-3">Personne Responsable</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Nom</p>
                        <p className="text-lg font-medium">{companyInfo.responsiblePerson || 'Non défini'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="text-lg font-medium">{companyInfo.responsibleEmail || 'Non défini'}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Favorite Trainers Tab */}
        {activeTab === 'trainers' && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Formateurs Favoris</h2>
            {favoriteTrainers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">Vous n'avez pas encore de formateurs favoris</p>
                <a href="/trainers" className="btn-primary">
                  Parcourir les formateurs
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteTrainers.map(trainer => (
                  <div key={trainer.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold">{trainer.firstName} {trainer.lastName}</h3>
                        <p className="text-sm text-gray-600">{trainer.specialties?.join(', ')}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveFavoriteTrainer(trainer.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-yellow-500">{'⭐'.repeat(Math.round(trainer.rating))}</span>
                      <span className="text-gray-600">{trainer.hourlyRate} DT/h</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Favorite Trainings Tab */}
        {activeTab === 'trainings' && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Formations Favoris</h2>
            {favoriteTrainingsRequests.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">Vous n'avez pas encore de formations favoris</p>
                <a href="/formations" className="btn-primary">
                  Parcourir les formations
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {favoriteTrainingsRequests.map(training => (
                  <div key={training.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 
                          onClick={() => {
                            setSelectedTraining(training);
                            setShowTrainingModal(true);
                          }}
                          className="font-semibold cursor-pointer text-primary-600 hover:text-primary-700 hover:underline transition-colors"
                        >
                          {training.title}
                        </h3>
                        <p className="text-sm text-gray-600">{training.description}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveFavoriteTraining(training.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex gap-4 text-sm text-gray-600">
                      <span>📅 {training.duration} heures</span>
                      <span>👥 {training.level}</span>
                      <span className="font-medium text-gray-900">{training.price} DT</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Consultation Request Tab */}
        {activeTab === 'consultation' && (
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Demande de Consultation</h2>
            <p className="text-gray-600 mb-6">Demandez à notre équipe d'administration de vous contacter pour discuter de vos besoins en formation</p>

            <form onSubmit={(e) => { e.preventDefault(); handleSubmitConsultationRequest(); }} className="space-y-4 mb-8">
              <div>
                <label className="block text-sm font-medium mb-2">Sujet *</label>
                <input
                  type="text"
                  value={consultationRequest.subject}
                  onChange={(e) => setConsultationRequest(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="Ex: Formation personnalisée pour nos employés"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message *</label>
                <textarea
                  value={consultationRequest.message}
                  onChange={(e) => setConsultationRequest(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Décrivez vos besoins en détail..."
                  className="input-field"
                  rows="6"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Date Préférée</label>
                <input
                  type="date"
                  value={consultationRequest.preferredDate}
                  onChange={(e) => setConsultationRequest(prev => ({ ...prev, preferredDate: e.target.value }))}
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Envoyer la demande'}
              </button>
            </form>

            {submittedRequests.length > 0 && (
              <div className="border-t pt-8">
                <h3 className="text-lg font-semibold mb-4">Historique de vos demandes</h3>
                <div className="space-y-3">
                  {submittedRequests.map(request => (
                    <div key={request.id} className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium">{request.subject}</p>
                          <p className="text-sm text-gray-600 mt-1">{request.message}</p>
                        </div>
                        <span className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap ml-4 ${
                          request.status === 'resolved' ? 'bg-green-100 text-green-800' :
                          request.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {request.status === 'pending' ? '⏳ En attente' :
                           request.status === 'in-progress' ? '🔄 En cours' :
                           '✅ Résolue'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {new Date(request.createdAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Training Modal */}
      {showTrainingModal && selectedTraining && (
        <TrainingModal 
          training={selectedTraining} 
          onClose={() => {
            setShowTrainingModal(false);
            setSelectedTraining(null);
          }}
        />
      )}
    </div>
  );
};

export default CompanyProfile;
