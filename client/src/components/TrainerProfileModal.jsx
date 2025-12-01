import { useState } from 'react';
import { trainersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastContext';

const TrainerProfileModal = ({ trainer, documents, reviews, onClose, privacySettings = {} }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [loading, setLoading] = useState(false);
  const [currentReviews, setCurrentReviews] = useState(reviews || []);
  const [trainerData, setTrainerData] = useState(trainer);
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

  const handleSendInvitation = async () => {
    setLoading(true);
    try {
      await trainersAPI.invite(trainer.id, inviteMessage);
      toast.show('Invitation envoyée avec succès!', 'success');
      setShowInviteForm(false);
      setInviteMessage('');
    } catch (error) {
      toast.show(error.response?.data?.error || 'Échec de l\'envoi de l\'invitation', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewData.comment.trim()) {
      toast.show('Veuillez écrire un commentaire', 'error');
      return;
    }

    if (!reviewData.rating) {
      toast.show('Veuillez sélectionner une note', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await trainersAPI.addReview(trainer.id, reviewData.rating, reviewData.comment);

      const newReview = {
        id: response.data.review.id,
        reviewer_id: user.id,
        reviewee_id: trainer.id,
        rating: reviewData.rating,
        comment: reviewData.comment,
        created_at: response.data.review.created_at,
        first_name: user.first_name,
        last_name: user.last_name
      };

      setCurrentReviews([newReview, ...currentReviews]);

      if (response.data.review.trainerRating !== undefined) {
        setTrainerData({
          ...trainerData,
          rating: response.data.review.trainerRating,
          total_reviews: response.data.review.trainerTotalReviews
        });
      }

      toast.show('Avis ajouté avec succès!', 'success');
      setShowReviewForm(false);
      setReviewData({ rating: 5, comment: '' });
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Échec de l\'ajout de l\'avis';
      toast.show(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black transition-opacity duration-300 z-40 ${isClosing ? 'opacity-0' : 'opacity-50'}`}
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none transition-all duration-300 ${isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
      >
        <div className="pointer-events-auto bg-white rounded-2xl max-w-4xl w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">

          {/* Hero Header Banner */}
          <div className="relative h-56 bg-gradient-to-br from-purple-600 via-purple-500 to-pink-600 overflow-hidden">
            {/* Background Image with Blur */}
            {(privacySettings.showPhoto !== false && trainerData.photo_url) && (
              <div
                className="absolute inset-0 opacity-30 blur-lg"
                style={{
                  backgroundImage: `url(${trainerData.photo_url})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              />
            )}

            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-black bg-opacity-25" />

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
            <div className="relative h-full flex items-end p-8">
              <div className="text-white">
                <h1 className="text-4xl md:text-5xl font-bold mb-3">
                  {trainerData.first_name} {trainerData.last_name}
                </h1>
                <div className="flex flex-wrap items-center gap-4">
                  {privacySettings.showRating !== false && (
                    <div className="flex items-center gap-2">
                      <div className="flex">{renderStars(Math.round(trainerData.rating || 0))}</div>
                      <span className="text-lg font-semibold">
                        {trainerData.rating ? Number(trainerData.rating).toFixed(1) : '0.0'} ({trainerData.total_reviews || 0})
                      </span>
                    </div>
                  )}
                  {(privacySettings.showAvailability !== false && trainerData.availability_status) && (
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${trainerData.availability_status === 'available'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                      }`}>
                      {trainerData.availability_status === 'available' ? '✓ Disponible' : '✗ Non disponible'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="overflow-y-auto flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-8">

              {/* Left Column - Trainer Info */}
              <div className="lg:col-span-2 space-y-6">

                {/* Basic Info Card */}
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <span className="w-1 h-6 bg-purple-600 rounded"></span>
                    Informations de contact
                  </h3>
                  <div className="space-y-3">
                    {privacySettings.showEmail !== false && (
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📧</span>
                        <div>
                          <p className="text-sm text-gray-600">Email</p>
                          <p className="text-gray-900 font-medium">{trainerData.email}</p>
                        </div>
                      </div>
                    )}
                    {(privacySettings.showPhone !== false && trainerData.phone) && (
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📱</span>
                        <div>
                          <p className="text-sm text-gray-600">Téléphone</p>
                          <p className="text-gray-900 font-medium">{trainerData.phone}</p>
                        </div>
                      </div>
                    )}
                    {trainerData.hourly_rate && (
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">💰</span>
                        <div>
                          <p className="text-sm text-gray-600">Tarif horaire</p>
                          <p className="text-gray-900 font-medium">{trainerData.hourly_rate} DT/heure</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Documents Section */}
                {documents && documents.filter(d => d.is_visible).length > 0 && (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                    <h3 className="text-xl font-bold text-green-900 mb-4 flex items-center gap-2">
                      <span className="text-2xl">📄</span>
                      Documents
                    </h3>
                    <div className="space-y-3">
                      {documents.filter(d => d.is_visible).map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-green-100">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">
                              {doc.type.includes('cv') ? '📝' : doc.type.includes('badge') ? '🏅' : '🎓'}
                            </span>
                            <div>
                              <p className="font-semibold text-gray-800">{doc.title || doc.type.replace(/_/g, ' ').toUpperCase()}</p>
                            </div>
                          </div>
                          {doc.is_downloadable ? (
                            <a
                              href={doc.file_url.startsWith('http') ? doc.file_url : `http://localhost:5000${doc.file_url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors flex items-center gap-1"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                              Télécharger
                            </a>
                          ) : (
                            <span className="px-3 py-1 bg-gray-100 text-gray-500 text-sm rounded-md cursor-not-allowed flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                              Consultation sur place
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Specialties */}
                {trainerData.specialties && trainerData.specialties.length > 0 && (
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                    <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                      🎯 Domaines d'expertise
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {trainerData.specialties.map((specialty, index) => (
                        <span
                          key={index}
                          className="px-4 py-2 bg-white text-blue-700 rounded-full text-sm font-medium border border-blue-200 hover:bg-blue-50 transition-colors"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Socials */}
                {(trainerData.linkedin || trainerData.facebook || trainerData.instagram || trainerData.whatsapp) && (
                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200">
                    <h3 className="text-xl font-bold text-indigo-900 mb-4">🔗 Réseaux sociaux</h3>
                    <div className="flex flex-wrap gap-3">
                      {(privacySettings.showLinkedin !== false && trainerData.linkedin) && (
                        <a
                          href={trainerData.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-white text-blue-600 rounded-lg font-medium border border-blue-300 hover:bg-blue-50 transition-colors flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                          </svg>
                          LinkedIn
                        </a>
                      )}
                      {(privacySettings.showFacebook !== false && trainerData.facebook) && (
                        <a
                          href={trainerData.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-white text-blue-700 rounded-lg font-medium border border-blue-300 hover:bg-blue-50 transition-colors flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.954 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                          </svg>
                          Facebook
                        </a>
                      )}
                      {(privacySettings.showInstagram !== false && trainerData.instagram) && (
                        <a
                          href={trainerData.instagram.startsWith('http') ? trainerData.instagram : `https://instagram.com/${trainerData.instagram.replace('@', '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-white text-pink-600 rounded-lg font-medium border border-pink-300 hover:bg-pink-50 transition-colors flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0m5.894 3.75c.891 0 1.62.73 1.62 1.62s-.73 1.62-1.62 1.62c-.89 0-1.62-.73-1.62-1.62s.73-1.62 1.62-1.62M12 3.75c4.57 0 8.25 3.68 8.25 8.25S16.57 20.25 12 20.25 3.75 16.57 3.75 12 7.43 3.75 12 3.75m0 1.5c-3.68 0-6.75 3.07-6.75 6.75S8.32 18.75 12 18.75s6.75-3.07 6.75-6.75-3.07-6.75-6.75-6.75" />
                          </svg>
                          Instagram
                        </a>
                      )}
                      {(privacySettings.showWhatsapp !== false && trainerData.whatsapp) && (
                        <a
                          href={`https://wa.me/${trainerData.whatsapp.replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-white text-green-600 rounded-lg font-medium border border-green-300 hover:bg-green-50 transition-colors flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                          </svg>
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Bio / Bibliographie */}
                {trainerData.bio && (
                  <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-6 border border-amber-200">
                    <h3 className="text-xl font-bold text-amber-900 mb-4 flex items-center gap-2">
                      ✍️ Biographie Professionnelle
                    </h3>
                    <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                      {trainerData.bio}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column - Actions */}
              <div className="lg:col-span-1 space-y-6">

                {/* Profile Card */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-300 sticky top-8">
                  <div className="text-center mb-4">
                    <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center text-white text-4xl font-bold overflow-hidden shadow-lg">
                      {(privacySettings.showPhoto !== false && trainerData.photo_url) ? (
                        <img
                          src={trainerData.photo_url}
                          alt={`${trainerData.first_name} ${trainerData.last_name}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{trainerData.first_name?.[0]}{trainerData.last_name?.[0]}</span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-purple-900 mb-2">
                      {trainerData.intervention_count || 0}
                    </h3>
                    <p className="text-sm text-purple-700">Interventions</p>
                  </div>

                  {/* Action Buttons */}
                  {user && user.role === 'company' && (
                    <div className="space-y-3 pt-4 border-t border-purple-200">
                      <button
                        onClick={() => setShowInviteForm(!showInviteForm)}
                        className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-purple-700 transition-all duration-200 transform hover:scale-105 flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        Inviter
                      </button>
                      <button
                        onClick={() => setShowReviewForm(!showReviewForm)}
                        className="w-full bg-yellow-500 text-white py-3 px-4 rounded-lg font-semibold hover:bg-yellow-600 transition-all duration-200 transform hover:scale-105 flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                        Avis
                      </button>
                    </div>
                  )}
                </div>

                {/* Invite Form */}
                {showInviteForm && (
                  <div className="bg-purple-50 rounded-xl p-5 border-2 border-purple-200 space-y-4">
                    <h5 className="font-bold text-purple-900 text-lg">Envoyer une invitation</h5>
                    <textarea
                      className="w-full px-4 py-3 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                      rows={4}
                      placeholder="Votre message..."
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                      maxLength={500}
                    />
                    <p className="text-xs text-purple-600">{inviteMessage.length}/500 caractères</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSendInvitation}
                        disabled={loading || !inviteMessage.trim()}
                        className="flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                      >
                        {loading ? 'Envoi...' : 'Envoyer'}
                      </button>
                      <button
                        onClick={() => {
                          setShowInviteForm(false);
                          setInviteMessage('');
                        }}
                        className="px-4 py-2 rounded-lg border border-purple-300 text-purple-700 hover:bg-purple-100 transition-colors"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}

                {/* Review Form */}
                {showReviewForm && (
                  <div className="bg-blue-50 rounded-xl p-5 border-2 border-blue-200 space-y-4">
                    <h5 className="font-bold text-blue-900 text-lg">Laisser un avis</h5>

                    <div>
                      <label className="block text-sm font-medium text-blue-900 mb-2">Votre note *</label>
                      <div className="flex gap-2">
                        {[5, 4, 3, 2, 1].map(rating => (
                          <button
                            key={rating}
                            onClick={() => setReviewData({ ...reviewData, rating })}
                            className={`flex-1 py-2 px-2 rounded-lg font-bold transition-all text-sm ${reviewData.rating === rating
                              ? 'bg-yellow-400 text-white shadow-lg scale-110'
                              : 'bg-white border border-yellow-300 text-yellow-600 hover:border-yellow-400'
                              }`}
                          >
                            {rating}★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-blue-900 mb-2">Commentaire *</label>
                      <textarea
                        className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        rows={4}
                        placeholder="Partagez votre expérience..."
                        value={reviewData.comment}
                        onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                        maxLength={500}
                      />
                      <p className="text-xs text-blue-600 mt-1">{reviewData.comment.length}/500</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleSubmitReview}
                        disabled={loading || !reviewData.comment.trim() || !reviewData.rating}
                        className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                      >
                        {loading ? 'Publication...' : 'Publier'}
                      </button>
                      <button
                        onClick={() => {
                          setShowReviewForm(false);
                          setReviewData({ rating: 5, comment: '' });
                        }}
                        className="px-4 py-2 rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-100 transition-colors"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Reviews Section */}
            {currentReviews && currentReviews.length > 0 && (
              <div className="px-8 pb-8">
                <h4 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <span className="w-1 h-8 bg-purple-600 rounded"></span>
                  Avis ({currentReviews.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentReviews.map(review => (
                    <div
                      key={review.id}
                      className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 p-5 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 transform hover:scale-105"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {review.first_name} {review.last_name}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(review.created_at).toLocaleDateString('fr-FR', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {renderStars(review.rating)}
                        </div>
                      </div>
                      <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(!currentReviews || currentReviews.length === 0) && (
              <div className="px-8 pb-8 text-center py-12">
                <p className="text-gray-500 text-lg">Aucun avis pour le moment. Soyez le premier!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default TrainerProfileModal;