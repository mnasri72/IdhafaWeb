import { useState } from 'react';

const LockedTrainerProfileModal = ({ trainer, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);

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
        <span key={i} className={i <= rating ? 'text-yellow-400 text-2xl' : 'text-gray-300 text-2xl'}>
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
        className={`fixed inset-0 bg-black transition-opacity duration-300 z-40 ${
          isClosing ? 'opacity-0' : 'opacity-50'
        }`}
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none transition-all duration-300 ${
          isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="pointer-events-auto bg-white rounded-2xl max-w-2xl w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">
          
          {/* Hero Header Banner */}
          <div className="relative h-56 bg-gradient-to-br from-purple-600 via-purple-500 to-pink-600 overflow-hidden">
            {/* Background Image with Blur */}
            {trainer.photo_url && (
              <div
                className="absolute inset-0 opacity-30 blur-lg"
                style={{
                  backgroundImage: `url(${trainer.photo_url})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              />
            )}

            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-black bg-opacity-35" />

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

            {/* Content Overlay */}
            <div className="relative h-full flex items-center justify-center">
              <div className="text-center text-white">
              {/* Avatar */}
                <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden bg-white bg-opacity-20 flex items-center justify-center border-4 border-white shadow-lg">
                  {trainer.photo_url ? (
                    <img
                      src={trainer.photo_url}
                      alt={`${trainer.first_name} ${trainer.last_name}`}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <span className="text-5xl font-bold text-white">
                      {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                    </span>
                  )}
                </div>

                <h1 className="text-3xl md:text-4xl font-bold mb-2">
                  {trainer.first_name} {trainer.last_name}
                </h1>
                
                <div className="flex justify-center items-center gap-2 mb-4">
                  <div className="flex">{renderStars(Math.round(trainer.rating || 0))}</div>
                  <span className="text-lg font-semibold">
                    {trainer.rating ? trainer.rating.toFixed(1) : '0.0'} ({trainer.total_reviews || 0})
                  </span>
                </div>

                {trainer.specialties && trainer.specialties.length > 0 && (
                  <p className="text-sm text-blue-100">
                    {trainer.specialties.slice(0, 3).join(' • ')}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="overflow-y-auto flex-1 p-8">
            <div className="space-y-6">

              {/* Basic Info Card */}
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-purple-600 rounded"></span>
                  Informations
                </h3>
                <div className="space-y-3">
                  {trainer.intervention_count && (
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">💼</span>
                      <div>
                        <p className="text-sm text-gray-600">Expérience</p>
                        <p className="text-gray-900 font-medium">{trainer.intervention_count} interventions</p>
                      </div>
                    </div>
                  )}
                  {trainer.hourly_rate && (
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">💰</span>
                      <div>
                        <p className="text-sm text-gray-600">Tarif horaire</p>
                        <p className="text-gray-900 font-medium">{trainer.hourly_rate} DT/heure</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Specialties */}
              {trainer.specialties && trainer.specialties.length > 0 && (
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                  <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                    🎯 Domaines d'expertise
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {trainer.specialties.map((specialty, index) => (
                      <span 
                        key={index} 
                        className="px-4 py-2 bg-white text-blue-700 rounded-full text-sm font-medium border border-blue-200"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Restricted Info Notice */}
              <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-6 border-2 border-amber-300">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4v2m0 0v2m0-6v-2m0 0V7a2 2 0 012-2h2.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2m0-6V9a2 2 0 00-2-2H9a2 2 0 00-2 2v2m0 0V7a2 2 0 012-2h2.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2h-2a2 2 0 01-2-2" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-amber-900 mb-2">📧 Informations complètes limitées</h4>
                    <p className="text-amber-800 mb-4">
                      Vous voyez un aperçu du profil du formateur. Pour accéder aux détails complets (email, téléphone, documents, communications), veuillez vous connecter ou vous abonner.
                    </p>
                    <div className="flex gap-3 flex-wrap">
                      <a href="/register" className="px-4 py-2 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-bold rounded-lg hover:from-primary-700 hover:to-primary-800 transition-all">
                        S'inscrire gratuitement
                      </a>
                      <a href="/login" className="px-4 py-2 bg-white text-primary-600 font-bold rounded-lg border-2 border-primary-600 hover:bg-primary-50 transition-all">
                        Se connecter
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Premium Features */}
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200">
                <h3 className="text-xl font-bold text-indigo-900 mb-4">✨ Accès Premium</h3>
                <ul className="space-y-3 text-indigo-900">
                  <li className="flex items-start gap-3">
                    <span className="text-indigo-600 font-bold">✓</span>
                    <span>Email et téléphone du formateur</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-indigo-600 font-bold">✓</span>
                    <span>Curriculum vitae (CV) et documents</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-indigo-600 font-bold">✓</span>
                    <span>Réseaux sociaux et portfolios</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-indigo-600 font-bold">✓</span>
                    <span>Envoi de messages et invitations</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-indigo-600 font-bold">✓</span>
                    <span>Accès à tous les avis et commentaires</span>
                  </li>
                </ul>
                <div className="mt-4">
                  <a 
                    href="/pricing" 
                    className="inline-block px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all"
                  >
                    Découvrir les plans premium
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
