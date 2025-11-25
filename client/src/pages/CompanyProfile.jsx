import { useState, useEffect } from 'react';
import StatutAbonnementCard from '../components/StatutAbonnementCard';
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
    companyName: '',
    fiscalId: '',
    email: user?.email || '',
    phone1: '',
    phone2: '',
    email1: '',
    email2: '',
    logoUrl: '',
    nomUtilisateur: '',
    domain: '',
    domaineActivites: '',
    address: '',
    address2: '',
    city: '',
    companyType: [], // ['a','b','c','d']
    statutAbonnement: '',
    consultationsRestantesFormateurDetail: 0,
    communicationsRestantesFormateur: 0,
    consultationsRestantesAppelsOffres: 0,
    dateFinAbonnementGratuit: '',
    awaitingActivation: false,
    responsiblePerson: '',
    responsibleTitle: '',
    responsibleEmail: '',
    responsiblePhone: ''
  });

  // Helper: is unlimited access
  const isUnlimited = companyInfo.statutAbonnement === 'Pack Standard Annuel';
  // Helper: is free trial
  const isFreeTrial = companyInfo.statutAbonnement === 'Test Gratuit';
  // Helper: counters
  const isFormateurBlocked = isFreeTrial && companyInfo.consultationsRestantesFormateurDetail <= 0;
  const isCommunicationBlocked = isFreeTrial && companyInfo.communicationsRestantesFormateur <= 0;
  const isAOBlocked = isFreeTrial && companyInfo.consultationsRestantesAppelsOffres <= 0;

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
    loadCompanyProfile();
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      loadCompanyHistory();
    }
  }, [activeTab]);

  const loadCompanyData = async () => {
    try {
      const trainersResponse = await api.get('/favorites/trainers');
      setFavoriteTrainers(trainersResponse.data.trainers || []);
      
      const trainingsResponse = await api.get('/favorites/trainings');
      setFavoriteTrainingsRequests(trainingsResponse.data.trainings || []);
      
      const consultationResponse = await api.get('/companies/consultation-requests');
      setSubmittedRequests(consultationResponse.data.requests || []);
    } catch (error) {
      console.error('Failed to load company data:', error);
    }
  };

  const loadCompanyProfile = async () => {
    try {
      const res = await api.get('/companies/profile');
      const c = res.data.company || res.data;
      if (c) {
        // Convert relative logo URLs to absolute URLs
        let logoUrl = c.logo_url || prev.logoUrl;
        if (logoUrl && !logoUrl.startsWith('http')) {
          logoUrl = `http://localhost:5000${logoUrl}`;
        }
        
        setCompanyInfo(prev => ({
          ...prev,
          companyName: c.company_name || c.companyName || prev.companyName,
          fiscalId: c.fiscal_id || prev.fiscalId,
          email: c.email || prev.email,
          phone1: c.phone_1 || c.phone || prev.phone1,
          phone2: c.phone_2 || prev.phone2,
          email1: c.email_1 || prev.email1,
          email2: c.email_2 || prev.email2,
          logoUrl: logoUrl,
          nomUtilisateur: c.nom_utilisateur || prev.nomUtilisateur,
          domain: c.domain || prev.domain,
          domaineActivites: c.domaine_activites || prev.domaineActivites,
          address: c.address_1 || prev.address,
          address2: c.address_2 || prev.address2,
          city: c.city || prev.city,
          companyType: c.company_type || prev.companyType,
          statutAbonnement: c.statut_abonnement || prev.statutAbonnement,
          consultationsRestantesFormateurDetail: c.consultations_restantes_formateur_detail ?? prev.consultationsRestantesFormateurDetail,
          communicationsRestantesFormateur: c.communications_restantes_formateur ?? prev.communicationsRestantesFormateur,
          consultationsRestantesAppelsOffres: c.consultations_restantes_appels_offres ?? prev.consultationsRestantesAppelsOffres,
          awaitingActivation: c.awaiting_activation || false,
          dateFinAbonnementGratuit: c.date_fin_abonnement_gratuit || prev.dateFinAbonnementGratuit,
          responsiblePerson: c.responsible_name || prev.responsiblePerson,
          responsibleTitle: c.responsible_title || prev.responsibleTitle,
          responsibleEmail: c.responsible_email || prev.responsibleEmail,
          responsiblePhone: c.responsible_phone || prev.responsiblePhone
        }));
      }
    } catch (error) {
      console.error('Failed to load company profile:', error);
    }
  };

  // Company history
  const [companyHistory, setCompanyHistory] = useState(null);
  const loadCompanyHistory = async () => {
    try {
      const res = await api.get('/companies/history');
      setCompanyHistory(res.data || null);
    } catch (error) {
      console.error('Failed to load company history:', error);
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
      // Send companyInfo directly (backend expects snake_case keys but also accepts camelCase we've used earlier)
      await api.put('/companies/profile', companyInfo);
      toast.show('Profil entreprise mise à jour avec succès', 'success');
      setEditMode(false);
      loadCompanyProfile();
    } catch (error) {
      console.error('Failed to update company info:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavoriteTrainer = async (trainerId) => {
    try {
      await api.delete(`/favorites/trainers/${trainerId}`);
      setFavoriteTrainers(prev => prev.filter(t => t.id !== trainerId));
      toast.show('Formateur retiré des favoris', 'success');
    } catch (error) {
      toast.show('Erreur lors de la suppression', 'error');
    }
  };

  const handleRemoveFavoriteTraining = async (trainingId) => {
    try {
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-40 -mt-40"></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full -ml-32 -mb-32"></div>
        </div>

        <div className="relative container mx-auto px-4 py-16">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Company Logo/Image */}
            <div className="flex-shrink-0">
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/20 backdrop-blur-sm border-4 border-white shadow-2xl flex items-center justify-center overflow-hidden">
                {companyInfo.logoUrl ? (
                  <img src={companyInfo.logoUrl} alt="Logo Entreprise" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-5xl md:text-6xl font-bold text-white/80">
                    {companyInfo.companyName?.substring(0, 2).toUpperCase() || 'EN'}
                  </span>
                )}
              </div>
            </div>

            {/* Company Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-4xl md:text-5xl font-bold mb-2">
                {companyInfo.companyName || 'Entreprise'}
              </h1>
              <p className="text-indigo-100 text-lg mb-4">Partenaire Formation</p>
              <div className="flex flex-wrap gap-6 justify-center md:justify-start">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
                  </svg>
                  <span className="text-indigo-100">{companyInfo.email}</span>
                </div>
                {companyInfo.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773c.423 1.157 1.03 2.268 1.82 3.278l.91-.667a1 1 0 011.222.167l3.71 3.71a1 1 0 01.167 1.222l-.667.91c1.01.79 2.12 1.397 3.278 1.82l.773-1.548a1 1 0 011.06-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2.694a13 13 0 01-13-13V3z"></path>
                    </svg>
                    <span className="text-indigo-100">{companyInfo.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Edit Button */}
            <div className="mt-6 md:mt-0">
              {!editMode ? (
                <button
                  onClick={() => setEditMode(true)}
                  className="bg-white text-indigo-600 px-8 py-3 rounded-full font-semibold hover:bg-indigo-50 shadow-lg transition-all flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"></path>
                  </svg>
                  Modifier
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={handleSaveCompanyInfo}
                    disabled={loading}
                    className="bg-white text-indigo-600 px-6 py-3 rounded-full font-semibold hover:bg-indigo-50 shadow-lg transition-all disabled:opacity-50"
                  >
                    {loading ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                  <button
                    onClick={() => setEditMode(false)}
                    className="bg-white/20 text-white px-6 py-3 rounded-full font-semibold hover:bg-white/30 border border-white transition-all"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto">
          {/* Tabs */}
          <div className="flex gap-2 mb-8 flex-wrap border-b border-gray-200">
            {[
              { id: 'company', label: 'Informations', icon: '🏢' },
              { id: 'trainers', label: 'Formateurs', icon: '👨‍🏫' },
              { id: 'trainings', label: 'Formations', icon: '📚' },
              { id: 'consultation', label: 'Consultation', icon: '💼' },
              { id: 'history', label: 'Historique', icon: '📜' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium transition-all rounded-t-lg ${
                  activeTab === tab.id
                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>

          {/* Tab Contents */}
          <div className="bg-white rounded-lg shadow-md p-8">
            {/* Company Information Tab */}
            {activeTab === 'company' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Informations Entreprise</h2>
                  <button
                    onClick={() => setEditMode(!editMode)}
                    className={editMode ? 'btn-secondary' : 'btn-primary'}
                  >
                    {editMode ? 'Annuler' : '✏️ Modifier'}
                  </button>
                </div>
                  {/* Carte Statut et Abonnement - Section Informations (en bas) */}
                  <div className="mt-8">
                    <StatutAbonnementCard placement="informations" />
                  </div>

                {editMode ? (
                  <form onSubmit={(e) => { e.preventDefault(); handleSaveCompanyInfo(); }} className="space-y-8">
                    {/* En-tête statique */}
                    <div className="flex flex-col md:flex-row items-center gap-6 mb-8">
                      <div className="w-28 h-28 rounded-full bg-gray-100 border-4 border-indigo-200 shadow flex items-center justify-center overflow-hidden">
                        {companyInfo.logoUrl ? (
                          <img src={companyInfo.logoUrl} alt="Logo Entreprise" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-4xl font-bold text-indigo-400">
                            {companyInfo.companyName?.substring(0, 2).toUpperCase() || 'EN'}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 text-center md:text-left">
                        <h1 className="text-3xl font-bold mb-2">{companyInfo.companyName || 'Entreprise'}</h1>
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold shadow ${companyInfo.statutAbonnement === 'Pack Standard Annuel' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                          {companyInfo.statutAbonnement || 'Test Gratuit'}
                        </span>
                      </div>
                    </div>

                    {/* Carte 1 : Informations Générales 🏢 */}
                    <div className="bg-white rounded-xl shadow p-6 mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">🏢</span>
                        <h2 className="text-lg font-bold">Informations Générales</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Nom Entreprise *</label>
                          <input type="text" value={companyInfo.companyName} onChange={(e) => handleCompanyInfoChange('companyName', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" required />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Matricule Fiscale *</label>
                          <input type="text" value={companyInfo.fiscalId} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed text-gray-600" required />
                          <p className="text-xs text-gray-500 mt-1">Le Matricule Fiscale ne peut pas être modifié après l'enregistrement</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Nom d'utilisateur (interne)</label>
                          <input type="text" value={companyInfo.nomUtilisateur} onChange={(e) => handleCompanyInfoChange('nomUtilisateur', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder="Nom d'utilisateur public" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Domaine d'activités</label>
                          <select value={companyInfo.domaineActivites || companyInfo.domain} onChange={(e) => handleCompanyInfoChange('domaineActivites', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500">
                            <option value="">-- Sélectionner --</option>
                            {domainOptions.map(domain => (
                              <option key={domain} value={domain}>{domain}</option>
                            ))}
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium mb-2">Logo Entreprise</label>
                          <input type="file" accept="image/*" onChange={async (e) => {
                            const file = e.target.files[0];
                            if (!file) return;
                            const formData = new FormData();
                            formData.append('logo', file);
                            try {
                              const res = await api.post('/companies/upload-logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
                              handleCompanyInfoChange('logoUrl', res.data.logoUrl);
                              toast.show('Logo mis à jour', 'success');
                            } catch (err) {
                              toast.show('Erreur upload logo', 'error');
                            }
                          }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                          {companyInfo.logoUrl && (
                            <img src={companyInfo.logoUrl} alt="Logo" className="mt-2 w-24 h-24 object-cover rounded-full border" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Carte 2 : Contact et Adresse 📍 */}
                    <div className="bg-white rounded-xl shadow p-6 mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">📍</span>
                        <h2 className="text-lg font-bold">Contact et Adresse</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Email Compte</label>
                          <input type="email" value={companyInfo.email} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Téléphone Principal</label>
                          <input type="tel" value={companyInfo.phone1} onChange={(e) => handleCompanyInfoChange('phone1', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Téléphone 2 (optionnel)</label>
                          <input type="tel" value={companyInfo.phone2} onChange={(e) => handleCompanyInfoChange('phone2', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Email 2 (optionnel)</label>
                          <input type="email" value={companyInfo.email2} onChange={(e) => handleCompanyInfoChange('email2', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Adresse</label>
                          <input type="text" value={companyInfo.address} onChange={(e) => handleCompanyInfoChange('address', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder="Adresse complète" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Ville</label>
                          <input type="text" value={companyInfo.city} onChange={(e) => handleCompanyInfoChange('city', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                      </div>
                    </div>

                    {/* Carte 3 : Responsable et Rôles 🧑‍💼 */}
                    <div className="bg-white rounded-xl shadow p-6 mb-6">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">🧑‍💼</span>
                        <h2 className="text-lg font-bold">Responsable et Rôles</h2>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Nom Complet</label>
                          <input type="text" value={companyInfo.responsiblePerson} onChange={(e) => handleCompanyInfoChange('responsiblePerson', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Email Personnel</label>
                          <input type="email" value={companyInfo.responsibleEmail} onChange={(e) => handleCompanyInfoChange('responsibleEmail', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Qualité (titre)</label>
                          <input type="text" value={companyInfo.responsibleTitle} onChange={(e) => handleCompanyInfoChange('responsibleTitle', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Téléphone Responsable</label>
                          <input type="tel" value={companyInfo.responsiblePhone} onChange={(e) => handleCompanyInfoChange('responsiblePhone', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                        </div>
                      </div>
                      <div className="mt-6">
                        <h3 className="font-semibold mb-4">Types d'entreprise</h3>
                        <div className="flex gap-4 flex-wrap">
                          {[{k:'a',label:'Cherche formateurs'},{k:'b',label:'Cherche formations'},{k:'c',label:'Publie annonces / Appels d\'offres'},{k:'d',label:"Consulte/Télécharge Appels d'offres"}].map(t => (
                            <label key={t.k} className="inline-flex items-center gap-2">
                              <input type="checkbox" checked={companyInfo.companyType?.includes(t.k)} onChange={(e)=>{
                                const cur = companyInfo.companyType || [];
                                const next = e.target.checked ? [...cur, t.k] : cur.filter(x=>x!==t.k);
                                handleCompanyInfoChange('companyType', next);
                              }} />
                              <span className="text-sm">{t.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Compteurs : zone distincte */}
                    <div className="bg-indigo-50 rounded-xl shadow p-6 mb-6 flex flex-col md:flex-row items-center gap-6 justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🔢</span>
                        <span className="font-semibold">Consultations restantes (formateur) :</span>
                        <span className="text-indigo-700 font-bold">{companyInfo.consultationsRestantesFormateurDetail}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">💬</span>
                        <span className="font-semibold">Communications restantes :</span>
                        <span className="text-indigo-700 font-bold">{companyInfo.communicationsRestantesFormateur}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">📢</span>
                        <span className="font-semibold">Consultations AO restantes :</span>
                        <span className="text-indigo-700 font-bold">{companyInfo.consultationsRestantesAppelsOffres}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50">
                        {loading ? 'Enregistrement...' : 'Enregistrer'}
                      </button>
                      <button type="button" onClick={() => setEditMode(false)} className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-medium">
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Nom Entreprise</p>
                      <p className="text-lg font-semibold">{companyInfo.companyName}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Matricule Fiscale</p>
                      <p className="text-lg font-semibold">{companyInfo.fiscalId}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Email</p>
                      <p className="text-lg font-semibold">{companyInfo.email}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Téléphone</p>
                      <p className="text-lg font-semibold">{companyInfo.phone || 'Non défini'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Secteur d'activité</p>
                      <p className="text-lg font-semibold">{companyInfo.domain || 'Non défini'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Adresse</p>
                      <p className="text-lg font-semibold">{companyInfo.address || 'Non définie'}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Favorite Trainers Tab */}
            {activeTab === 'trainers' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold mb-6">Formateurs Favoris</h2>
                {favoriteTrainers.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-4">Vous n'avez pas encore de formateurs favoris</p>
                    <a href="/formateurs" className="bg-indigo-600 text-white px-4 py-2 rounded-lg">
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
                          <span className="text-yellow-500">{'⭐'.repeat(Math.round(trainer.rating || 0))}</span>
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
              <div className="space-y-6">
                <h2 className="text-2xl font-bold mb-6">Formations Favoris</h2>
                {favoriteTrainingsRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-4">Vous n'avez pas encore de formations favoris</p>
                    <a href="/formations" className="bg-indigo-600 text-white px-4 py-2 rounded-lg">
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
                              className="font-semibold cursor-pointer text-indigo-600 hover:text-indigo-700 hover:underline transition-colors"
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
              <div className="space-y-6">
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
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Message *</label>
                    <textarea
                      value={consultationRequest.message}
                      onChange={(e) => setConsultationRequest(prev => ({ ...prev, message: e.target.value }))}
                      placeholder="Décrivez vos besoins en détail..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      rows={6}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Date Préférée</label>
                    <input
                      type="date"
                      value={consultationRequest.preferredDate}
                      onChange={(e) => setConsultationRequest(prev => ({ ...prev, preferredDate: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50"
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

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="space-y-6">
                {/* Carte des Compteurs - Améliorée */}
                <div className="relative bg-white rounded-2xl shadow-lg p-8 mb-8 w-full max-w-3xl mx-auto flex flex-col items-center">
                  {/* Badge Statut en haut à gauche */}
                  <div className="absolute left-6 top-6 flex items-center gap-2">
                    {isUnlimited ? (
                      <span className="bg-green-200 text-green-800 px-4 py-1 rounded-full font-bold text-sm">Accès Illimité</span>
                    ) : (
                      <>
                        <span className="bg-green-100 text-green-700 px-4 py-1 rounded-full font-bold text-sm">Gratuit</span>
                        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold ml-1">Accès Limité</span>
                      </>
                    )}
                  </div>
                  {/* Compteurs */}
                  {!isUnlimited && (
                    <div className="flex flex-col md:flex-row gap-8 md:gap-6 w-full justify-center mt-8">
                      {/* Formateur */}
                      <div className="flex flex-col items-center flex-1 min-w-[180px] max-w-[220px]">
                        <span className="text-3xl mb-2">🧑‍🏫</span>
                        <div className="font-semibold mb-1 text-center">Consultations Formateur</div>
                        <div className="text-xl font-bold mb-1 text-center">{companyInfo.consultationsRestantesFormateurDetail} restants</div>
                        <div className="w-full h-2 bg-indigo-100 rounded-full mb-2">
                          <div className="h-2 bg-indigo-500 rounded-full transition-all" style={{ width: `${(companyInfo.consultationsRestantesFormateurDetail/10)*100}%` }}></div>
                        </div>
                      </div>
                      {/* Communications */}
                      <div className="flex flex-col items-center flex-1 min-w-[180px] max-w-[220px]">
                        <span className="text-3xl mb-2">💬</span>
                        <div className="font-semibold mb-1 text-center">Communications Formateur</div>
                        <div className="text-xl font-bold mb-1 text-center">{companyInfo.communicationsRestantesFormateur} restants</div>
                        <div className="w-full h-2 bg-indigo-100 rounded-full mb-2">
                          <div className="h-2 bg-indigo-500 rounded-full transition-all" style={{ width: `${(companyInfo.communicationsRestantesFormateur/10)*100}%` }}></div>
                        </div>
                      </div>
                      {/* Appels d'Offres */}
                      <div className="flex flex-col items-center flex-1 min-w-[180px] max-w-[220px]">
                        <span className="text-3xl mb-2">📢</span>
                        <div className="font-semibold mb-1 text-center">Consultations Appels d'Offres</div>
                        <div className="text-xl font-bold mb-1 text-center">{companyInfo.consultationsRestantesAppelsOffres} restants</div>
                        <div className="w-full h-2 bg-indigo-100 rounded-full mb-2">
                          <div className="h-2 bg-indigo-500 rounded-full transition-all" style={{ width: `${(companyInfo.consultationsRestantesAppelsOffres/10)*100}%` }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                  {/* Texte d'incitation */}
                  {!isUnlimited && (
                    <div className="mt-6 w-full flex flex-col items-center">
                      {companyInfo.awaitingActivation ? (
                        <div className="w-full max-w-3xl px-6 py-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-center">
                          <p className="font-semibold">Commande enregistrée — Activation en attente</p>
                          <p className="text-sm">Un administrateur validera votre paiement et activera le pack.</p>
                        </div>
                      ) : (
                        <div className="w-full max-w-3xl px-6 py-2 text-center">
                          <span className="text-gray-700 text-sm">Passez au Pack Standard pour débloquer l'accès illimité.</span>
                        </div>
                      )}

                      <div className="mt-4 flex gap-3 items-center">
                        {companyInfo.awaitingActivation ? (
                          <a href="/confirmation-abonnement?virement=1" className="bg-gray-400 text-white px-6 py-3 rounded-full font-semibold shadow-lg text-sm">Voir la confirmation</a>
                        ) : (
                          <a href="/paiement" className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:from-indigo-600 hover:to-purple-700 transition text-center text-sm">Acheter un pack ou s'abonner</a>
                        )}

                        <button onClick={loadCompanyProfile} className="text-indigo-600 underline text-sm">Vérifier le statut</button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-2 text-gray-900">Historique et Activité</h2>
                  <button onClick={loadCompanyHistory} className="text-indigo-500 font-semibold hover:underline float-right">Actualiser</button>
                  {(!companyHistory || Object.keys(companyHistory).length === 0) ? (
                    <div className="space-y-6">
                      {/* Demo Formateurs */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-indigo-700">🧑‍🏫 Historique des Formateurs</h3>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Formateurs consultés</div>
                          <ul className="divide-y divide-gray-100">
                            <li className="py-2 flex items-center gap-3">
                              <span className="text-indigo-500 text-xl">👤</span>
                              <span className="font-medium">Jean Dupont</span>
                              <span className="text-xs text-gray-500 ml-auto">23/11/2025 10:15</span>
                            </li>
                            <li className="py-2 flex items-center gap-3">
                              <span className="text-indigo-500 text-xl">👤</span>
                              <span className="font-medium">Sonia Ben Ali</span>
                              <span className="text-xs text-gray-500 ml-auto">22/11/2025 14:30</span>
                            </li>
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Invitations envoyées</div>
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-indigo-50">
                                <th className="py-2 px-2 text-left">Formateur</th>
                                <th className="py-2 px-2 text-left">Date</th>
                                <th className="py-2 px-2 text-left">Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b">
                                <td className="py-2 px-2">Jean Dupont</td>
                                <td className="py-2 px-2">21/11/2025 09:00</td>
                                <td className="py-2 px-2"><span className="px-3 py-1 rounded-full text-xs font-bold bg-green-200 text-green-800">accepted</span></td>
                              </tr>
                              <tr className="border-b">
                                <td className="py-2 px-2">Sonia Ben Ali</td>
                                <td className="py-2 px-2">20/11/2025 16:45</td>
                                <td className="py-2 px-2"><span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-200 text-yellow-800">pending</span></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Demo Appels d'Offres */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-xl font-bold flex items-center gap-2 text-indigo-700">📢 Gestion des Appels d'Offres</h3>
                          <a href="/deposer-appel-offre" className="bg-indigo-600 text-white px-4 py-2 rounded-full text-sm font-semibold shadow hover:bg-indigo-700 transition">Déposer un nouvel Appel d'Offre</a>
                        </div>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Appels d'offres consultés</div>
                          <ul className="divide-y divide-gray-100">
                            <li className="py-2 flex items-center gap-3">
                              <span className="text-indigo-500 text-xl">📄</span>
                              <span className="font-medium">AO Développement Web</span>
                              <span className="text-xs text-gray-500 ml-auto">22/11/2025 11:00</span>
                            </li>
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Appels d'offres publiés</div>
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-indigo-50">
                                <th className="py-2 px-2 text-left">Titre</th>
                                <th className="py-2 px-2 text-left">Date</th>
                                <th className="py-2 px-2 text-left">Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b">
                                <td className="py-2 px-2">AO Développement Web</td>
                                <td className="py-2 px-2">21/11/2025</td>
                                <td className="py-2 px-2"><span className="px-3 py-1 rounded-full text-xs font-bold bg-green-200 text-green-800">active</span></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Demo Activité du Profil et Formations */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-indigo-700">📈 Activité du Profil et Formations</h3>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Vues du profil</div>
                          <ul className="divide-y divide-gray-100">
                            <li className="py-2 flex items-center gap-3">
                              <span className="text-indigo-500 text-xl">👁️</span>
                              <span className="font-medium">Jean Dupont</span>
                              <span className="text-xs text-gray-500 ml-auto">23/11/2025 10:15</span>
                            </li>
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Formations consultées</div>
                          <ul className="divide-y divide-gray-100">
                            <li className="py-2 flex items-center gap-3">
                              <span className="text-indigo-500 text-xl">📚</span>
                              <span className="font-medium">Formation React Avancé</span>
                              <span className="text-xs text-gray-500 ml-auto">22/11/2025 14:00</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Carte Formateurs */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-indigo-700">🧑‍🏫 Historique des Formateurs</h3>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Formateurs consultés</div>
                          {companyHistory?.trainersConsulted?.length === 0 || !companyHistory?.trainersConsulted ? (
                            <div className="text-gray-400">Aucun formateur consulté récemment.</div>
                          ) : (
                            <ul className="divide-y divide-gray-100">
                              {(companyHistory.trainersConsulted || []).map(t => (
                                <li key={t.id} className="py-2 flex items-center gap-3">
                                  <span className="text-indigo-500 text-xl">👤</span>
                                  <span className="font-medium">{t.first_name} {t.last_name}</span>
                                  <span className="text-xs text-gray-500 ml-auto">{new Date(t.viewed_at).toLocaleString('fr-FR')}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Invitations envoyées</div>
                          {(companyHistory?.invitationsSent?.length === 0 || !companyHistory?.invitationsSent) ? (
                            <div className="text-gray-400">Aucune invitation envoyée.</div>
                          ) : (
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-indigo-50">
                                  <th className="py-2 px-2 text-left">Formateur</th>
                                  <th className="py-2 px-2 text-left">Date</th>
                                  <th className="py-2 px-2 text-left">Statut</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(companyHistory.invitationsSent || []).map(i => (
                                  <tr key={i.id} className="border-b">
                                    <td className="py-2 px-2">{i.first_name} {i.last_name}</td>
                                    <td className="py-2 px-2">{new Date(i.created_at).toLocaleString('fr-FR')}</td>
                                    <td className="py-2 px-2">
                                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${i.status==='pending'?'bg-yellow-200 text-yellow-800': i.status==='accepted'?'bg-green-200 text-green-800':'bg-gray-200 text-gray-800'}`}>{i.status}</span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </div>

                      {/* Carte Appels d'Offres */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-xl font-bold flex items-center gap-2 text-indigo-700">📢 Gestion des Appels d'Offres</h3>
                          <a href="/deposer-appel-offre" className="bg-indigo-600 text-white px-4 py-2 rounded-full text-sm font-semibold shadow hover:bg-indigo-700 transition">Déposer un nouvel Appel d'Offre</a>
                        </div>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Appels d'offres consultés</div>
                          {(companyHistory?.tendersConsulted?.length === 0 || !companyHistory?.tendersConsulted) ? (
                            <div className="text-gray-400">Aucun appel d'offres consulté.</div>
                          ) : (
                            <ul className="divide-y divide-gray-100">
                              {(companyHistory.tendersConsulted || []).map(a => (
                                <li key={a.id} className="py-2 flex items-center gap-3">
                                  <span className="text-indigo-500 text-xl">📄</span>
                                  <span className="font-medium">{a.title}</span>
                                  <span className="text-xs text-gray-500 ml-auto">{new Date(a.viewed_at).toLocaleString('fr-FR')}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Appels d'offres publiés</div>
                          {(companyHistory?.tenders?.length === 0 || !companyHistory?.tenders) ? (
                            <div className="text-gray-400">Aucun appel d'offres publié.</div>
                          ) : (
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-indigo-50">
                                  <th className="py-2 px-2 text-left">Titre</th>
                                  <th className="py-2 px-2 text-left">Date</th>
                                  <th className="py-2 px-2 text-left">Statut</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(companyHistory.tenders || []).map(t => (
                                  <tr key={t.id} className="border-b">
                                    <td className="py-2 px-2">{t.title}</td>
                                    <td className="py-2 px-2">{new Date(t.created_at).toLocaleDateString('fr-FR')}</td>
                                    <td className="py-2 px-2">
                                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${t.status==='active'?'bg-green-200 text-green-800':'bg-gray-200 text-gray-800'}`}>{t.status}</span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </div>

                      {/* Carte Activité du Profil et Formations */}
                      <div className="bg-white shadow-xl rounded-2xl p-6 border-l-8 border-indigo-500">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-indigo-700">📈 Activité du Profil et Formations</h3>
                        <div className="mb-4">
                          <div className="font-semibold mb-2">Vues du profil</div>
                          {(companyHistory?.profileViews?.length === 0 || !companyHistory?.profileViews) ? (
                            <div className="text-gray-400">Personne n'a encore consulté votre profil.</div>
                          ) : (
                            <ul className="divide-y divide-gray-100">
                              {(companyHistory.profileViews || []).map(v => (
                                <li key={v.id} className="py-2 flex items-center gap-3">
                                  <span className="text-indigo-500 text-xl">👁️</span>
                                  <span className="font-medium">{v.first_name} {v.last_name}</span>
                                  <span className="text-xs text-gray-500 ml-auto">{new Date(v.viewed_at).toLocaleString('fr-FR')}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold mb-2">Formations consultées</div>
                          {(companyHistory?.trainingsConsulted?.length === 0 || !companyHistory?.trainingsConsulted) ? (
                            <div className="text-gray-400">Aucune formation consultée.</div>
                          ) : (
                            <ul className="divide-y divide-gray-100">
                              {(companyHistory.trainingsConsulted || []).map(f => (
                                <li key={f.id} className="py-2 flex items-center gap-3">
                                  <span className="text-indigo-500 text-xl">📚</span>
                                  <span className="font-medium">{f.title}</span>
                                  <span className="text-xs text-gray-500 ml-auto">{new Date(f.viewed_at).toLocaleString('fr-FR')}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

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
      </div>
    </div>
  </div>
);
};

export default CompanyProfile;
