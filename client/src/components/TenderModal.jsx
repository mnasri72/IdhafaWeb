import { useState } from 'react';
import { useToast } from './ToastContext';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';

const TenderModal = ({ tender, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);
  const toast = useToast();
  const { user } = useAuth();
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDaysRemaining = () => {
    const days = Math.ceil((new Date(tender.deadline) - new Date()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const daysRemaining = getDaysRemaining();
  const isUrgent = daysRemaining <= 7;
  const isClosed = daysRemaining < 0;

  const handleApply = () => {
    if (!user) {
      toast.show('Veuillez vous connecter pour postuler', 'error');
      return;
    }
    toast.show('Votre candidature a été enregistrée', 'success');
  };

  const handleAddToFavorites = () => {
    if (!user) {
      toast.show('Veuillez vous connecter', 'error');
      return;
    }
    toast.show('Ajouté aux favoris', 'success');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-gray-900 transition-opacity duration-300 z-40 ${
          isClosing ? 'opacity-0' : (isClassic ? 'opacity-50' : 'opacity-60 backdrop-blur-sm')
        }`}
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none transition-all duration-300 ${
          isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className={`pointer-events-auto bg-white max-h-[95vh] overflow-hidden flex flex-col ${isClassic ? 'rounded-xl max-w-4xl shadow-xl border border-gray-200' : 'rounded-2xl max-w-5xl shadow-2xl w-full'}`}>
          
          {/* Hero Header Banner */}
          {isClassic ? (
            <div className="relative border-b border-gray-100 flex-shrink-0 bg-white p-6 md:p-8 flex flex-col justify-end">
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-50 rounded-md p-2 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 pr-8">{tender.title}</h1>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold flex items-center gap-2 text-gray-700 bg-gray-100 px-3 py-1.5 rounded-md">
                  📍 {tender.location || 'Tunisie'}
                </span>
                {isUrgent && !isClosed && (
                  <span className="px-3 py-1.5 rounded-md text-xs font-semibold border border-red-200 bg-red-50 text-red-700 animate-pulse">
                    ⚠️ Urgent ({daysRemaining} jours)
                  </span>
                )}
                {isClosed && (
                  <span className="px-3 py-1.5 rounded-md text-xs font-semibold border border-gray-200 bg-gray-50 text-gray-700">
                    ✓ Fermé
                  </span>
                )}
                {!isClosed && !isUrgent && (
                  <span className="px-3 py-1.5 rounded-md text-xs font-semibold border border-green-200 bg-green-50 text-green-700">
                    ✓ En cours
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="relative h-56 bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-600 overflow-hidden">
              {/* Decorative circles */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white opacity-10 rounded-full"></div>
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-white opacity-5 rounded-full"></div>

              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-50 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors duration-200 hover:scale-110"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Content */}
              <div className="relative h-full flex flex-col justify-end p-8 text-white">
                <h1 className="text-4xl md:text-5xl font-bold mb-4">{tender.title}</h1>
                
                {/* Badges and Info */}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-lg font-semibold flex items-center gap-2">
                    📍 {tender.location || 'Tunisie'}
                  </span>
                  {isUrgent && !isClosed && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-800 animate-pulse">
                      ⚠️ Urgent ({daysRemaining} jours)
                    </span>
                  )}
                  {isClosed && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-800">
                      ✓ Fermé
                    </span>
                  )}
                  {!isClosed && !isUrgent && (
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">
                      ✓ En cours
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Main Content Area - Two Columns */}
          <div className="overflow-y-auto flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-8">
              
              {/* Left Column - Description & Details */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Description Section */}
                {tender.description && (
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      Description de l'appel d'offre
                    </h2>
                    <p className={`text-gray-700 leading-relaxed text-base whitespace-pre-line p-6 ${isClassic ? 'bg-gray-50 border border-gray-200 rounded-lg' : 'bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200'}`}>
                      {tender.description}
                    </p>
                  </div>
                )}

                {/* Company Info Card */}
                {tender.company_name && (
                  <div className={`${isClassic ? 'bg-gray-50 border border-gray-200 rounded-lg' : 'bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl'} p-6`}>
                    <h3 className={`text-xl font-bold mb-4 flex items-center gap-2 ${isClassic ? 'text-gray-900' : 'text-blue-900'}`}>
                      🏢 Informations de l'entreprise
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">🏭</span>
                        <div>
                          <p className={`text-sm ${isClassic ? 'text-gray-500' : 'text-blue-700'}`}>Entreprise</p>
                          <p className="text-gray-900 font-semibold">{tender.company_name}</p>
                        </div>
                      </div>
                      {tender.email_2 && (
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">📧</span>
                          <div>
                            <p className={`text-sm ${isClassic ? 'text-gray-500' : 'text-blue-700'}`}>Email</p>
                            <a href={`mailto:${tender.email_2}`} className={`${isClassic ? 'text-indigo-600' : 'text-blue-600'} font-medium hover:underline`}>
                              {tender.email_2}
                            </a>
                          </div>
                        </div>
                      )}
                      {tender.phone_2 && (
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">📞</span>
                          <div>
                            <p className={`text-sm ${isClassic ? 'text-gray-500' : 'text-blue-700'}`}>Téléphone</p>
                            <a href={`tel:${tender.phone_2}`} className={`${isClassic ? 'text-indigo-600' : 'text-blue-600'} font-medium hover:underline`}>
                              {tender.phone_2}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Submission Instructions */}
                <div className={`${isClassic ? 'bg-gray-50 border border-gray-200 rounded-lg' : 'bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-xl'} p-6`}>
                  <h3 className={`text-xl font-bold mb-4 flex items-center gap-2 ${isClassic ? 'text-gray-900' : 'text-amber-900'}`}>
                    📤 Comment postuler
                  </h3>
                  <p className={`${isClassic ? 'text-gray-700' : 'text-amber-900'} leading-relaxed`}>
                    Pour envoyer vos documents, spécifications ou fichiers complémentaires, 
                    veuillez les envoyer par email à{' '}
                    <a href="mailto:tenders@idhafa.com" className={`font-bold hover:underline ${isClassic ? 'text-indigo-600' : 'text-amber-700'}`}>
                      tenders@idhafa.com
                    </a>
                  </p>
                </div>
              </div>

              {/* Right Column - Deadline & Actions */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* Deadline Card */}
                <div className={`p-6 sticky top-8 shadow-sm ${
                  isClassic 
                  ? 'bg-gray-50 border border-gray-200 rounded-lg'
                  : `rounded-xl border-2 shadow-lg ${isClosed
                    ? 'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-300'
                    : isUrgent
                    ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-300'
                    : 'bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-300'}`
                }`}>
                  <div className="text-center mb-4">
                    <p className={`text-sm font-medium mb-2 ${
                      isClassic ? 'text-gray-500' : (isClosed ? 'text-gray-700' : isUrgent ? 'text-red-700' : 'text-emerald-700')
                    }`}>
                      Délai restant
                    </p>
                    <p className={`text-4xl font-bold ${
                      isClosed ? 'text-gray-600' : isUrgent ? 'text-red-600' : (isClassic ? 'text-indigo-600' : 'text-emerald-600')
                    }`}>
                      {isClosed ? '-' : daysRemaining}
                    </p>
                    <p className={`text-sm mt-1 ${
                      isClassic ? 'text-gray-500' : (isClosed ? 'text-gray-600' : isUrgent ? 'text-red-600' : 'text-emerald-600')
                    }`}>
                      {isClosed ? 'Appel fermé' : daysRemaining === 1 ? 'jour' : 'jours'}
                    </p>
                  </div>

                  <div className={`space-y-3 py-4 border-y ${
                    isClassic ? 'border-gray-200' : (isClosed ? 'border-gray-200' : isUrgent ? 'border-red-200' : 'border-emerald-200')
                  }`}>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">Date limite:</span>
                      <span className="font-semibold text-gray-900">{formatDate(tender.deadline)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">Localisation:</span>
                      <span className="font-semibold text-gray-900">{tender.location || 'Tunisie'}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">Statut:</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        isClosed ? 'bg-gray-200 text-gray-800' : isUrgent ? 'bg-red-200 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {isClosed ? 'Fermée' : isUrgent ? 'Urgente' : 'Ouverte'}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {!isClosed && (
                    <div className="mt-4 space-y-3">
                      <button
                        onClick={handleApply}
                        className={`w-full text-white py-3 px-4 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                            isClassic ? 'bg-indigo-600 hover:bg-indigo-700 shadow-sm' : 'bg-emerald-600 hover:bg-emerald-700 transform hover:scale-105 shadow-lg'
                        }`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Postuler
                      </button>
                      <button
                        onClick={handleAddToFavorites}
                        className={`w-full py-3 px-4 rounded-lg font-semibold border-2 transition-all duration-200 flex items-center justify-center gap-2 ${
                            isClassic ? 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50' : 'bg-white text-emerald-600 border-emerald-300 hover:bg-emerald-50 transform hover:scale-105'
                        }`}
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                        Favoris
                      </button>
                    </div>
                  )}

                  {isClosed && (
                    <div className="mt-4">
                      <p className="text-sm text-center text-gray-600 py-3 bg-gray-200 rounded-lg font-medium">
                        Cet appel d'offre est fermé
                      </p>
                    </div>
                  )}
                </div>

                {/* Info Card */}
                <div className={`${isClassic ? 'bg-gray-50 border border-gray-200 rounded-lg' : 'bg-gradient-to-br from-indigo-50 to-indigo-100 border border-indigo-200 rounded-xl'} p-6`}>
                  <h4 className={`font-bold mb-3 flex items-center gap-2 ${isClassic ? 'text-gray-900' : 'text-indigo-900'}`}>
                    💡 Conseil
                  </h4>
                  <p className={`text-sm leading-relaxed ${isClassic ? 'text-gray-600' : 'text-indigo-800'}`}>
                    Assurez-vous que votre candidature inclut tous les documents requis avant la date limite.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TenderModal;