import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { BASE_URL } from '../services/api';

const CompanyPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/companies/${id}`);
        console.log('📦 Company API Response:', response.data);
        setCompany(response.data);
      } catch (err) {
        console.error('Error fetching company:', err);
        setError('Impossible de charger les informations de l\'entreprise.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchCompany();
    }
  }, [id]);

  // Helper to resolve fields with fallback
  const getCompanyActivity = () => {
    if (!company) return null;
    return company.domaine_activites || 
           company.domaineActivites || 
           company.mainActivity || 
           company.activity || 
           company.activite_principale || 
           null;
  };

  const getCompanyType = () => {
    if (!company) return null;
    const typeValue = company.company_type || 
                      company.companyType || 
                      company.type || 
                      company.typeEntreprise;
                      
    if (Array.isArray(typeValue)) {
      return typeValue.join(', ');
    }
    return typeValue;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
          <p className="text-gray-500">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="container mx-auto px-4 py-8">
        <button 
          onClick={() => navigate(-1)}
          className="mb-6 text-gray-600 hover:text-gray-900 flex items-center gap-2 font-medium"
        >
          ← Retour
        </button>
        <div className="bg-red-50 text-red-600 p-8 rounded-xl text-center shadow-sm border border-red-100">
          <p className="text-lg font-semibold mb-2">Une erreur est survenue</p>
          <p>{error || 'Entreprise introuvable'}</p>
        </div>
      </div>
    );
  }

  const activity = getCompanyActivity();
  const companyType = getCompanyType();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-5xl">
        <button 
          onClick={() => navigate(-1)}
          className="mb-6 text-gray-600 hover:text-purple-600 flex items-center gap-2 font-medium transition-colors"
        >
          ← Retour au tableau de bord
        </button>
        
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-purple-100 overflow-hidden mb-8">
          <div className="h-32 bg-gradient-to-r from-purple-600 to-indigo-600"></div>
          <div className="px-8 pb-8 relative">
            <div className="flex flex-col md:flex-row items-start md:items-end -mt-12 mb-6 gap-6">
              <div className="h-32 w-32 rounded-2xl bg-white p-2 shadow-xl ring-4 ring-white">
                {company.logo_url ? (
                  <img 
                    src={company.logo_url.startsWith('http') ? company.logo_url : `${BASE_URL}${company.logo_url}`} 
                    alt={company.company_name}
                    className="h-full w-full object-contain rounded-xl"
                  />
                ) : (
                  <div className="h-full w-full bg-purple-50 rounded-xl flex items-center justify-center text-4xl font-bold text-purple-600">
                    {company.company_name.substring(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="flex-1 pb-2">
                <h1 className="text-3xl font-bold text-gray-900 mb-1">{company.company_name}</h1>
                <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                   {activity && (
                     <span className="bg-purple-50 text-purple-700 px-3 py-1 rounded-full font-medium">
                       {activity}
                     </span>
                   )}
                   {company.address_1 && (
                     <span className="flex items-center gap-1">
                       📍 {company.address_1}
                     </span>
                   )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t pt-6">
              <div className="flex items-center gap-3 text-gray-700">
                <div className="bg-blue-50 p-2 rounded-lg text-blue-600">📧</div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Email</p>
                  <p className="font-medium truncate">{company.email || 'Non renseigné'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <div className="bg-green-50 p-2 rounded-lg text-green-600">📞</div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Téléphone</p>
                  <p className="font-medium">{company.phone || 'Non renseigné'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <div className="bg-orange-50 p-2 rounded-lg text-orange-600">🌐</div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Site Web</p>
                  <p className="font-medium truncate">{company.domain || 'Non renseigné'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {/* Main Info */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                🏢 À propos de l'entreprise
              </h2>
              <div className="space-y-4 text-gray-600">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <span className="block text-sm text-gray-500 mb-1">Activité Principale</span>
                    <span className="font-semibold text-gray-900">{activity || 'Non spécifié'}</span>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <span className="block text-sm text-gray-500 mb-1">Type d'entreprise</span>
                    <span className="font-semibold text-gray-900">
                      {companyType || 'Non spécifié'}
                    </span>
                  </div>
                </div>
                
                {company.address_1 && (
                   <div className="mt-4">
                     <h3 className="text-sm font-semibold text-gray-900 mb-2">Adresse</h3>
                     <p className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                       {company.address_1}
                     </p>
                   </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
             {company.responsible_name && (
               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                 <h2 className="text-lg font-bold text-gray-900 mb-4">👤 Contact Principal</h2>
                 <div className="flex items-center gap-4 mb-4">
                   <div className="h-12 w-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-lg">
                     {company.responsible_name.charAt(0)}
                   </div>
                   <div>
                     <p className="font-bold text-gray-900">{company.responsible_name}</p>
                     <p className="text-sm text-gray-500">{company.responsible_title || 'Responsable'}</p>
                   </div>
                 </div>
               </div>
             )}
             
             <div className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-xl p-6 text-white shadow-lg">
               <h3 className="font-bold text-lg mb-2">Intéressé par cette entreprise ?</h3>
               <p className="text-purple-100 text-sm mb-4">
                 Vous pouvez attendre une invitation ou vérifier les missions disponibles.
               </p>
               <button 
                 onClick={() => navigate('/missions')}
                 className="w-full bg-white text-purple-600 font-bold py-2 px-4 rounded-lg hover:bg-purple-50 transition-colors shadow-sm"
               >
                 Voir les Missions publiées par cette entreprise
               </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyPage;
