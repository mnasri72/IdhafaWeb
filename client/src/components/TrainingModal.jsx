import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastContext';
import QuotationModal from './QuotationModal';

const TrainingModal = ({ training, trainers, onClose }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [isClosing, setIsClosing] = useState(false);
  const [showQuotationModal, setShowQuotationModal] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const handleAddToCart = () => {
    if (!user) {
      toast.show('Veuillez vous connecter pour ajouter au panier', 'error');
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (cart.some(item => item.id === training.id)) {
      toast.show('Cette formation est déjà dans votre panier', 'info');
      return;
    }

    cart.push({
      id: training.id,
      title: training.title,
      price: training.price || 0,
      duration_days: training.duration_days,
      duration_hours: training.duration_hours,
      category_name: training.category_name
    });

    localStorage.setItem('cart', JSON.stringify(cart));
    toast.show('Formation ajoutée au panier', 'success');
  };

  const handlePayNow = () => {
    if (!user) {
      toast.show('Veuillez vous connecter pour payer', 'error');
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (!cart.some(item => item.id === training.id)) {
      cart.push({
        id: training.id,
        title: training.title,
        price: training.price || 0,
        duration_days: training.duration_days,
        duration_hours: training.duration_hours,
        category_name: training.category_name
      });
      localStorage.setItem('cart', JSON.stringify(cart));
    }

    window.location.href = '/checkout';
  };

  const getLevelLabel = (level) => {
    const labels = {
      beginner: 'Débutant',
      intermediate: 'Intermédiaire',
      advanced: 'Avancé',
      expert: 'Expert'
    };
    return labels[level] || level;
  };

  const getLevelBgColor = (level) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-blue-100 text-blue-800',
      advanced: 'bg-orange-100 text-orange-800',
      expert: 'bg-red-100 text-red-800'
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  const durationText = training.duration_days 
    ? `${training.duration_days}h (${training.duration_days} jours)`
    : `${training.duration_hours}h`;

  const objectives = training.objectives 
    ? training.objectives.split('\n').filter(o => o.trim()).map(o => o.trim().replace(/^[•\-\*]\s*/, ''))
    : [];

  const methodology = training.methodology
    ? training.methodology.split('\n').filter(m => m.trim()).map(m => m.trim().replace(/^[•\-\*]\s*/, ''))
    : [];

  return (
    <>
      {showQuotationModal && (
        <QuotationModal 
          training={training} 
          onClose={() => {
            setShowQuotationModal(false);
            handleClose();
          }} 
        />
      )}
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
        <div className="pointer-events-auto bg-white rounded-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">
          {/* Header Section with Banner */}
          <div className="relative h-64 bg-gradient-to-br from-primary-600 via-primary-500 to-purple-600 overflow-hidden">
            {/* Background Image with Blur */}
            {training.image_url && (
              <div
                className="absolute inset-0 opacity-40 blur-lg"
                style={{
                  backgroundImage: `url(${training.image_url})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              />
            )}

            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-black bg-opacity-30" />

            {/* Content */}
            <div className="relative h-full flex flex-col justify-end p-8 text-white">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">{training.title}</h1>
              
              {/* Badges and Info */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-lg font-semibold flex items-center gap-2">
                  ⏱️ {durationText}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getLevelBgColor(training.level)}`}>
                  {getLevelLabel(training.level)}
                </span>
                <span className="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">
                  📱 Online
                </span>
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 z-50 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors duration-200 hover:scale-110"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Main Content Area - Two Columns */}
          <div className="overflow-y-auto flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-8">
              
              {/* Left Column - Description & Objectives */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Description Section */}
                {training.description && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1 h-8 bg-primary-600 rounded"></span>
                      Description
                    </h2>
                    <p className="text-gray-700 leading-relaxed text-base whitespace-pre-line">
                      {training.description}
                    </p>
                  </div>
                )}

                {/* Objectives Card */}
                {objectives.length > 0 && (
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                    <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                      🎯 Objectifs pédagogiques
                    </h3>
                    <ul className="space-y-3">
                      {objectives.map((objective, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="text-blue-600 font-bold mt-1">✓</span>
                          <span className="text-gray-800">{objective}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Methodology Card */}
                {methodology.length > 0 && (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                    <h3 className="text-xl font-bold text-green-900 mb-4 flex items-center gap-2">
                      ✓ Méthodologie
                    </h3>
                    <ul className="space-y-3">
                      {methodology.map((method, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="text-green-600 font-bold text-lg">✔</span>
                          <span className="text-gray-800">{method}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Additional Content Sections */}
                {training.pedagogical_objectives && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Contenu de la formation</h3>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {training.pedagogical_objectives}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column - Price & Trainer */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* Price Card */}
                <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-6 border-2 border-primary-300 sticky top-8">
                  <div className="text-center mb-4">
                    <p className="text-gray-600 text-sm font-medium mb-2">Prix de la formation</p>
                    <p className="text-4xl font-bold text-primary-600 mb-1">
                      {training.price ? `${training.price} DT` : 'Gratuit'}
                    </p>
                  </div>

                  <div className="space-y-3 py-4 border-y border-primary-200">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">Durée:</span>
                      <span className="font-semibold text-gray-900">{durationText}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-700">Catégorie:</span>
                      <span className="font-semibold text-gray-900">{training.category_name}</span>
                    </div>
                  </div>

                  <div className="mt-4 mb-6">
                    <span className="inline-block px-4 py-2 bg-green-100 text-green-800 text-sm font-bold rounded-full">
                      ✓ En cours
                    </span>
                  </div>

                  <button 
                    onClick={() => setShowQuotationModal(true)}
                    className="w-full bg-white text-primary-600 font-bold py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors duration-200 border-2 border-primary-300 mb-3">
                    📋 Demander un devis
                  </button>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button 
                      onClick={handlePayNow}
                      className="w-full bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg"
                    >
                      📅 Reserver maintenant
                    </button>
                    <button 
                      onClick={handleAddToCart}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-gray-900 font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105"
                    >
                      🛒 Ajouter au panier
                    </button>
                  </div>
                </div>

                {/* Trainer Card */}
                {trainers && trainers.length > 0 && (
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-300">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">FORMATEUR</h3>
                    
                    {trainers.map(trainer => (
                      <div key={trainer.id} className="text-center">
                        {/* Trainer Avatar */}
                        <div className="w-24 h-24 mx-auto mb-4 rounded-full overflow-hidden bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white font-bold text-3xl shadow-lg">
                          {trainer.photo_url ? (
                            <img src={trainer.photo_url} alt={`${trainer.first_name} ${trainer.last_name}`} className="w-full h-full object-cover" />
                          ) : (
                            <span>{trainer.first_name?.[0]}{trainer.last_name?.[0]}</span>
                          )}
                        </div>

                        {/* Trainer Info */}
                        <p className="text-lg font-bold text-gray-900 mb-1">
                          {trainer.first_name} {trainer.last_name}
                        </p>
                        <p className="text-sm text-gray-600 mb-3 font-medium">Consultant Expert</p>

                        {/* Rating */}
                        {trainer.rating > 0 && (
                          <div className="flex items-center justify-center gap-1 mb-4">
                            <span className="text-yellow-400 text-lg">⭐</span>
                            <span className="font-bold text-gray-900">{trainer.rating.toFixed(1)}</span>
                          </div>
                        )}

                        {/* Note */}
                        <p className="text-xs text-gray-600 italic">
                          Accessible uniquement aux inscrits
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TrainingModal;