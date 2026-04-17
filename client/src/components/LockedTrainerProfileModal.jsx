import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLayout } from '../context/LayoutContext';

const LockedTrainerProfileModal = ({ trainer, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';
  const navigate = useNavigate();

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={i <= rating ? 'text-yellow-400 text-xl' : 'text-gray-300 text-xl'}>
          ★
        </span>
      );
    }
    return stars;
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 transition-opacity duration-300 z-40 ${
          isClosing ? 'opacity-0' : (isClassic ? 'opacity-50' : 'opacity-70 backdrop-blur-sm')
        } ${isClassic ? 'bg-gray-900' : 'bg-slate-900'}`}
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none transition-all duration-300 ${
          isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className={`pointer-events-auto bg-white max-h-[95vh] overflow-hidden flex flex-col ${isClassic ? 'rounded-xl max-w-2xl shadow-xl w-full border border-gray-200' : 'rounded-3xl max-w-2xl w-full shadow-2xl'}`}>
          
          {/* Header */}
          {isClassic ? (
            <div className="relative border-b border-gray-100 flex-shrink-0 bg-white p-6 md:p-8 shrink-0 text-center">
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-50 rounded-md p-2 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              
              <div className="flex justify-center mb-4">
                <div className="w-32 h-32 rounded-lg bg-white shadow-sm border border-gray-200 flex-shrink-0 overflow-hidden text-gray-900 flex items-center justify-center">
                  {!trainer.photo_url ? (
                    <div className="w-full h-full bg-blue-50 flex items-center justify-center">
                      <span className="text-4xl font-bold text-blue-600">
                        {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={trainer.photo_url}
                      alt={`${trainer.first_name} ${trainer.last_name}`}
                      className="w-full h-full object-cover object-center grayscale"
                    />
                  )}
                </div>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                {trainer.first_name} {trainer.last_name}
              </h1>
              
              {/* Rating */}
              <div className="flex justify-center items-center gap-2 mb-3">
                <div className="flex gap-1 bg-gray-50 text-gray-700 px-3 py-1 rounded-md border border-gray-200/50 text-sm">
                  <span className="text-amber-400">★</span>
                  <span className="font-semibold">{trainer.rating ? trainer.rating.toFixed(1) : '0.0'}</span>
                  <span className="text-gray-500 font-normal">({trainer.total_reviews || 0} avis)</span>
                </div>
              </div>

              {/* Specialties Tags */}
              {trainer.specialties && trainer.specialties.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {trainer.specialties.slice(0, 3).map((specialty, idx) => (
                    <span key={idx} className="px-3 py-1 bg-gray-50 border border-gray-200 text-gray-700 rounded-md text-xs font-semibold">
                      {specialty}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden pt-8 pb-24">
              {/* Decorative background pattern */}
              <div className="absolute inset-0 opacity-5">
                <div className="absolute top-0 right-0 w-96 h-96 bg-purple-400 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-400 rounded-full blur-3xl"></div>
              </div>

              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-6 right-6 z-50 bg-white bg-opacity-10 hover:bg-opacity-20 text-white rounded-full p-2 transition-all duration-200 backdrop-blur-sm"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Profile Image - Large and Centered */}
              <div className="relative px-6">
                <div className="flex justify-center">
                  <div className="relative group">
                    {/* Image Container with Shadow */}
                    <div className="w-52 h-52 rounded-2xl overflow-hidden shadow-2xl ring-4 ring-white ring-opacity-10 flex-shrink-0 mx-auto">
                      {trainer.photo_url ? (
                        <img
                          src={trainer.photo_url}
                          alt={`${trainer.first_name} ${trainer.last_name}`}
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      {!trainer.photo_url && (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                          <span className="text-7xl font-bold text-white">
                            {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Gradient Overlay on Hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-0 group-hover:opacity-30 rounded-2xl transition-opacity duration-300"></div>
                  </div>
                </div>

                {/* Name and Rating - Centered Below Image */}
                <div className="text-center mt-8">
                  <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
                    {trainer.first_name} {trainer.last_name}
                  </h1>
                  
                  {/* Rating */}
                  <div className="flex justify-center items-center gap-2 mb-4">
                    <div className="flex gap-1">{renderStars(Math.round(trainer.rating || 0))}</div>
                    <span className="text-base font-semibold text-gray-300">
                      {trainer.rating ? trainer.rating.toFixed(1) : '0.0'} 
                      <span className="text-gray-400">({trainer.total_reviews || 0} avis)</span>
                    </span>
                  </div>

                  {/* Specialties Tags */}
                  {trainer.specialties && trainer.specialties.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                      {trainer.specialties.slice(0, 3).map((specialty, idx) => (
                        <span key={idx} className="px-3 py-1 bg-white bg-opacity-10 text-gray-200 rounded-full text-xs font-medium backdrop-blur-sm">
                          {specialty}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Main Content Area */}
          <div className={`overflow-y-auto flex-1 p-6 md:p-8 ${isClassic ? 'bg-white' : 'bg-gradient-to-b from-white to-gray-50'}`}>
            <div className="space-y-5">

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 gap-4">
                {trainer.intervention_count && (
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">💼</span>
                      <div className="min-w-0">
                        <p className="text-xs text-gray-600 font-medium">Expérience</p>
                        <p className="text-lg font-bold text-gray-900">{trainer.intervention_count}</p>
                        <p className="text-xs text-gray-500">interventions</p>
                      </div>
                    </div>
                  </div>
                )}
                {trainer.hourly_rate && (
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">💰</span>
                      <div className="min-w-0">
                        <p className="text-xs text-gray-600 font-medium">Tarif</p>
                        <p className="text-lg font-bold text-gray-900">{trainer.hourly_rate}</p>
                        <p className="text-xs text-gray-500">DT/heure</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Specialties */}
              {trainer.specialties && trainer.specialties.length > 0 && (
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide flex items-center gap-2">
                    <span className="w-1 h-5 bg-gradient-to-b from-blue-500 to-purple-500 rounded-full"></span>
                    Domaines d'expertise
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {trainer.specialties.map((specialty, index) => (
                      <span 
                        key={index} 
                        className="px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 text-gray-700 rounded-full text-xs font-semibold border border-blue-100 hover:border-blue-300 transition-colors"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* View Full Profile Button */}
              <button
                onClick={() => { handleClose(); navigate(`/formateurs/${trainer.id}`); }}
                className={`w-full font-bold py-3.5 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 mb-5 ${isClassic ? 'bg-gray-900 hover:bg-gray-800 text-white shadow-md' : 'bg-gradient-to-r from-gray-900 to-gray-800 hover:from-gray-800 hover:to-gray-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'}`}
              >
                📄 Voir le profil complet →
              </button>

              {/* Restricted Access Warning */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 border-2 border-amber-200 shadow-sm">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 pt-1">
                    <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-amber-900 mb-2">Profil Limité</h4>
                    <p className="text-sm text-amber-800 mb-4 leading-relaxed">
                      Pour accéder aux coordonnées complètes (email, téléphone), documents et conversations, veuillez vous connecter ou vous abonner.
                    </p>
                    <div className="flex gap-3 flex-wrap">
                      <a href="/register" className="inline-flex px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-bold rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-sm hover:shadow-md">
                        S'inscrire
                      </a>
                      <a href="/login" className="inline-flex px-4 py-2 bg-white text-blue-600 text-sm font-bold rounded-xl border-2 border-blue-600 hover:bg-blue-50 transition-all">
                        Se connecter
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Premium Benefits */}
              <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-2xl p-5 border border-indigo-100 shadow-sm">
                <h3 className="text-sm font-bold text-indigo-900 mb-4 uppercase tracking-wide flex items-center gap-2">
                  <span className="text-lg">✨</span>
                  Débloquez l'accès premium
                </h3>
                <ul className="space-y-2.5">
                  <li className="flex items-start gap-3 text-sm">
                    <span className="text-indigo-600 font-bold text-lg leading-none mt-0.5">✓</span>
                    <span className="text-gray-700">Email et téléphone du formateur</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <span className="text-indigo-600 font-bold text-lg leading-none mt-0.5">✓</span>
                    <span className="text-gray-700">Curriculum vitae (CV) et documents</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <span className="text-indigo-600 font-bold text-lg leading-none mt-0.5">✓</span>
                    <span className="text-gray-700">Réseaux sociaux et portfolios</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <span className="text-indigo-600 font-bold text-lg leading-none mt-0.5">✓</span>
                    <span className="text-gray-700">Envoi de messages et invitations</span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <span className="text-indigo-600 font-bold text-lg leading-none mt-0.5">✓</span>
                    <span className="text-gray-700">Accès à tous les avis et commentaires</span>
                  </li>
                </ul>
                <div className="mt-5">
                  <a 
                    href="/pricing" 
                    className="inline-flex px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
                  >
                    Voir les plans premium →
                  </a>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LockedTrainerProfileModal;
