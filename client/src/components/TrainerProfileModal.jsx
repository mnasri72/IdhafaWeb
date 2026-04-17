import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { trainersAPI, BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import { useToast } from './ToastContext';
import ProjectDetailModal from './ProjectDetailModal';
import ShareProfileModal from './ShareProfileModal';

// Reusable Privacy Lock Overlay Component
const PrivacyLockOverlay = ({ title, message }) => (
  <div className="absolute inset-0 backdrop-blur-md bg-white/40 z-10 flex items-center justify-center rounded-2xl">
    <div className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl shadow-2xl text-center max-w-sm border-2 border-violet-200">
      <div className="w-16 h-16 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xl">
        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      <h4 className="font-black text-xl mb-2 text-slate-900">{title}</h4>
      <p className="text-slate-600 text-sm leading-relaxed">{message}</p>
    </div>
  </div>
);

const TrainerProfileModal = ({ trainer, documents, reviews, onClose, privacySettings = {} }) => {
  const { user } = useAuth();
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';
  const toast = useToast();
  const navigate = useNavigate();
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [loading, setLoading] = useState(false);
  const [currentReviews, setCurrentReviews] = useState(reviews || []);
  const [trainerData, setTrainerData] = useState(trainer);
  const [isClosing, setIsClosing] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Fetch portfolio projects when trainer changes or modal opens
  useEffect(() => {
    if (trainer && trainer.id) {
      loadPortfolio(trainer.id);
      if (user?.role === 'company') {
        checkInvitationStatus(trainer.id);
      }
    }
  }, [trainer, user]);

  const [invitationStatus, setInvitationStatus] = useState(null);
  const [showWarningModal, setShowWarningModal] = useState(false);

  const checkInvitationStatus = async (trainerId) => {
    try {
      const response = await trainersAPI.getSentInvitations({ trainer_id: trainerId });
      if (response.data.invitations && response.data.invitations.length > 0) {
        // An invitation exists
        const inv = response.data.invitations[0];
        setInvitationStatus(inv.status);
        setShowWarningModal(true);
      }
    } catch (error) {
      console.error('Failed to check invitation status:', error);
    }
  };

  const loadPortfolio = async (trainerId) => {
    try {
      // Assuming there is a public endpoint or we use the existing one but for a specific trainer 
      // Actually, the existing /profile/portfolio is for the logged-in trainer. 
      // We might need a public endpoint: /trainers/:id/portfolio.
      // Let's check api.js or backend routes.
      // Looking at previous context, we only saw /trainers-profile/profile/portfolio which is for "me".
      // We likely need to create or use a public route.
      // If it doesn't exist, I need to create it.

      // Let's assume for now we can fetch it, or I'll add the route in the next step if I fail.
      // But looking at 'trainersAPI', there is 'getById'. Maybe that includes portfolio?
      // Let's check getById response in next step if needed, but for now I'll try to fetch from a hypothetic endpoint or just assume getById might have it?
      // No, usually it's separate.

      // Use a new endpoint I will create/verify: /trainers/:id/portfolio
      const response = await api.get(`/trainers/${trainerId}/portfolio`);
      if (response.data.success) {
        setPortfolioProjects(response.data.projects);
      }
    } catch (error) {
      console.error('Failed to load portfolio:', error);
    }
  };

  const [portfolioProjects, setPortfolioProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);

  const openProjectModal = (project) => {
    setSelectedProject(project);
    setIsPortfolioModalOpen(true);
  };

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
        <span key={i} className={i <= rating ? 'text-amber-400 text-xl' : 'text-gray-200 text-xl'}>
          ★
        </span>
      );
    }
    return stars;
  };

  const handleSendInvitation = async () => {
    console.log('═══════════════════════════════════════════════════════');
    console.log('[Frontend] 📨 SEND INVITATION BUTTON CLICKED');
    console.log('═══════════════════════════════════════════════════════');
    console.log('[Frontend] Trainer ID:', trainer.id);
    console.log('[Frontend] Trainer Name:', trainer.first_name, trainer.last_name);
    console.log('[Frontend] Message:', inviteMessage);
    console.log('[Frontend] Message length:', inviteMessage?.length || 0);

    if (!inviteMessage || !inviteMessage.trim()) {
      console.warn('[Frontend] ⚠️  Empty message detected!');
      toast.show('Veuillez écrire un message', 'error');
      return;
    }

    setLoading(true);
    try {
      console.log('[Frontend] 🚀 Calling trainersAPI.invite()...');
      console.log('[Frontend] API Call: POST /trainers/' + trainer.id + '/invite');

      const response = await trainersAPI.invite(trainer.id, inviteMessage);

      console.log('[Frontend] ✅ API Response received:', response);
      console.log('[Frontend] Response data:', response.data);

      const successMessage = response.data.message || 'Invitation envoyée avec succès!';
      console.log('[Frontend] Success message:', successMessage);
      console.log('═══════════════════════════════════════════════════════\n');

      toast.show(successMessage, 'success');
      setShowInviteForm(false);
      setInviteMessage('');
    } catch (error) {
      console.error('[Frontend] ❌ INVITATION SEND FAILED');
      console.error('[Frontend] Error object:', error);
      console.error('[Frontend] Error response:', error.response);
      console.error('[Frontend] Error message:', error.message);

      if (error.response) {
        console.error('[Frontend] Status code:', error.response.status);
        console.error('[Frontend] Error data:', error.response.data);
        console.error('[Frontend] Error text:', error.response.data?.error);
      }
      console.log('═══════════════════════════════════════════════════════\n');

      toast.show(error.response?.data?.error || 'Échec de l\'envoi de l\'invitation', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCVDownload = (cvType) => {
    // Fire and forget tracking but dispatch update on success
    const type = typeof cvType === 'string' ? cvType : 'cv_standard';
    trainersAPI.recordDownload(trainer.id, type)
      .then(() => {
        console.log('CV download recorded, refreshing dashboard...');
        window.dispatchEvent(new Event('interactions:updated'));
      })
      .catch(err => {
        console.warn('Failed to track CV download:', err);
      });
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

  const calculateCompletion = () => {
    let percentage = 0;
    if (trainerData.photo_url) percentage += 20;
    if (trainerData.bio && trainerData.bio.trim() !== '') percentage += 10;
    if (trainerData.domaine && trainerData.specialties?.length > 0) percentage += 20;
    if (trainerData.phone && trainerData.city) percentage += 20;
    if (trainerData.hourly_rate && trainerData.availability_status) percentage += 10;
    if (documents?.length > 0) percentage += 20;
    if (percentage > 100) return 100;
    return percentage;
  };

  if (!trainerData) return null;

  return (
    <>
      {/* Backdrop with Blur */}
      <div
        className={`fixed inset-0 transition-all duration-300 z-[60] ${isClosing ? 'opacity-0' : (isClassic ? 'opacity-50' : 'opacity-100 backdrop-blur-sm')} ${isClassic ? 'bg-gray-900' : 'bg-slate-900/60'}`}
        onClick={handleClose}
      />

      <ShareProfileModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        profileUrl={`${window.location.origin}${isClassic ? '/classic' : ''}/formateurs?id=${trainerData.id}`}
        trainerName={`${trainerData.first_name} ${trainerData.last_name}`}
      />

      {/* Modal Container */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-[70] p-4 pointer-events-none transition-all duration-300 ${isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
      >
        <div className={`pointer-events-auto bg-white max-h-[90vh] overflow-hidden flex flex-col ${isClassic ? 'rounded-xl max-w-4xl shadow-xl ring-1 ring-gray-200 w-full' : 'rounded-3xl max-w-5xl shadow-2xl ring-1 ring-black/5 w-full'}`}>

          {/* Hero Header Banner */}
          {isClassic ? (
            <div className="relative border-b border-gray-100 flex-shrink-0 bg-white p-6 md:p-8 shrink-0">
              <div className="absolute top-4 right-4 z-50 flex gap-2">
                <button
                  onClick={() => setShowShareModal(true)}
                  className="rounded-md p-2 hover:bg-gray-50 transition-colors text-gray-400 hover:text-indigo-600 focus:outline-none"
                  title="Partager le profil"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
                <button
                  onClick={handleClose}
                  className="rounded-md p-2 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="flex items-center gap-6 mt-2">
                <div className="w-24 h-24 rounded-lg bg-white shadow-sm border border-gray-200 flex-shrink-0 overflow-hidden">
                  {(privacySettings.showPhoto !== false && trainerData.photo_url) ? (
                    <img
                      src={trainerData.photo_url}
                      alt={`${trainerData.first_name} ${trainerData.last_name}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-bold bg-blue-50 text-blue-600">
                      {trainerData.first_name?.[0]}{trainerData.last_name?.[0]}
                    </div>
                  )}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-3">
                    {trainerData.first_name} {trainerData.last_name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                    {privacySettings.showRating !== false && (
                      <div className="flex items-center gap-1.5 bg-gray-50 text-gray-700 px-3 py-1 rounded-md border border-gray-200/50">
                        <span className="text-amber-400">★</span>
                        <span>{trainerData.rating ? Number(trainerData.rating).toFixed(1) : '0.0'}</span>
                        <span className="text-gray-500 font-normal">({trainerData.total_reviews || 0} avis)</span>
                      </div>
                    )}
                    {(privacySettings.showAvailability !== false && trainerData.availability_status) && (
                      <span className={`px-3 py-1 rounded-md border text-xs font-semibold flex items-center gap-1.5 ${trainerData.availability_status === 'Disponible' || trainerData.availability_status === 'available'
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : trainerData.availability_status === 'Indéfini' || trainerData.availability_status === 'undefined'
                          ? 'bg-gray-50 border-gray-200 text-gray-700'
                          : trainerData.availability_status === 'Partiellement défini' || trainerData.availability_status === 'busy'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-red-50 border-red-200 text-red-700'
                        }`}>
                        {
                          trainerData.availability_status === 'Disponible' || trainerData.availability_status === 'available' ? '● Disponible' :
                            trainerData.availability_status === 'Indéfini' || trainerData.availability_status === 'undefined' ? '○ Non défini' :
                              trainerData.availability_status === 'Partiellement défini' || trainerData.availability_status === 'busy' ? '◍ Partiellement disponible' :
                                '○ Non disponible'
                        }
                      </span>
                    )}
                  </div>
                  
                  {/* Classic Profile Completion Bar */}
                  <div className="mt-4 bg-white border border-gray-100 rounded-lg p-3 shadow-sm w-full max-w-sm">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-gray-600">Complétion du profil</span>
                      <span className="text-xs font-bold text-blue-600">{calculateCompletion()}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${calculateCompletion() === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`} style={{ width: `${calculateCompletion()}%` }}></div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          ) : (
            <div className="relative shrink-0 h-64 bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 w-full">
              {/* Abstract Background Pattern */}
              <div className="absolute inset-0 opacity-20" style={{
                backgroundImage: 'radial-gradient(circle at 20% 150%, rgba(255,255,255,0.5) 0%, transparent 50%), radial-gradient(circle at 80% -50%, rgba(255,255,255,0.3) 0%, transparent 50%)'
              }}></div>

              {/* Background Image with Overlay */}
              {(privacySettings.showPhoto !== false && trainerData.photo_url) && (
                <div
                  className="absolute inset-0 opacity-20 mix-blend-overlay"
                  style={{
                    backgroundImage: `url(${trainerData.photo_url})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
              )}

              {/* Close Button & Share */}
              <div className="absolute top-6 right-6 z-50 flex gap-3">
                <button
                  onClick={() => setShowShareModal(true)}
                  className="text-white rounded-full p-2.5 transition-all duration-200 ring-1 ring-white/20 bg-white/10 hover:bg-white/20 backdrop-blur-md hover:scale-110"
                  title="Partager le profil"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
                <button
                  onClick={handleClose}
                  className="text-white rounded-full p-2.5 transition-all duration-200 ring-1 ring-white/20 bg-white/10 hover:bg-white/20 backdrop-blur-md hover:rotate-90"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Profile Info Overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/60 to-transparent">
                <div className="flex items-end gap-6">
                  {/* Profile Picture Container - Overlaps Banner */}
                  <div className="relative -mb-12 shrink-0">
                    <div className="w-32 h-32 rounded-2xl bg-white p-1 shadow-xl rotate-3 hover:rotate-0 transition-transform duration-300">
                      <div className="w-full h-full rounded-xl overflow-hidden bg-slate-100 relative group">
                        {(privacySettings.showPhoto !== false && trainerData.photo_url) ? (
                          <img
                            src={trainerData.photo_url}
                            alt={`${trainerData.first_name} ${trainerData.last_name}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-4xl font-bold bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-600">
                            {trainerData.first_name?.[0]}{trainerData.last_name?.[0]}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Name and Basic Stats */}
                  <div className="text-white pb-2 flex-1">
                    <h1 className="text-4xl font-bold mb-2 tracking-tight text-shadow-sm">
                      {trainerData.first_name} {trainerData.last_name}
                    </h1>
                    <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-white/90">
                      {privacySettings.showRating !== false && (
                        <div className="flex items-center gap-1.5 bg-black/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                          <span className="text-amber-400">★</span>
                          <span>{trainerData.rating ? Number(trainerData.rating).toFixed(1) : '0.0'}</span>
                          <span className="text-white/60">({trainerData.total_reviews || 0} avis)</span>
                        </div>
                      )}
                      {(privacySettings.showAvailability !== false && trainerData.availability_status) && (
                        <span className={`px-3 py-1 rounded-full border ${trainerData.availability_status === 'Disponible' || trainerData.availability_status === 'available'
                          ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-100'
                          : trainerData.availability_status === 'Indéfini' || trainerData.availability_status === 'undefined'
                            ? 'bg-slate-500/20 border-slate-400/30 text-slate-100'
                            : trainerData.availability_status === 'Partiellement défini' || trainerData.availability_status === 'busy'
                              ? 'bg-amber-500/20 border-amber-400/30 text-amber-100'
                              : 'bg-rose-500/20 border-rose-400/30 text-rose-100'
                          }`}>
                          {
                            trainerData.availability_status === 'Disponible' || trainerData.availability_status === 'available' ? '● Disponible' :
                              trainerData.availability_status === 'Indéfini' || trainerData.availability_status === 'undefined' ? '○ Non défini' :
                                trainerData.availability_status === 'Partiellement défini' || trainerData.availability_status === 'busy' ? '◍ Partiellement disponible' :
                                  '○ Non disponible'
                          }
                        </span>
                      )}
                    </div>

                    {/* Modern Profile Completion Bar */}
                    <div className="mt-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-3 max-w-sm shadow-sm">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-medium text-white/90">Profil complété</span>
                        <span className="text-xs font-bold text-white">{calculateCompletion()}%</span>
                      </div>
                      <div className="w-full bg-black/30 rounded-full h-1.5 backdrop-blur-sm shadow-inner">
                        <div className={`h-1.5 rounded-full shadow-sm ${calculateCompletion() === 100 ? 'bg-emerald-400' : 'bg-indigo-300'}`} style={{ width: `${calculateCompletion()}%` }}></div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Area */}
          <div className={`overflow-y-auto flex-1 ${isClassic ? 'bg-white' : 'bg-slate-50/50'}`}>
            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 md:p-8 ${isClassic ? '' : 'pt-16'}`}>

              {/* Left Column - Main Info */}
              <div className="lg:col-span-8 space-y-8">

                {/* Bio Section */}
                {trainerData.bio && (
                  <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                      <span className="p-2 rounded-lg bg-amber-100 text-amber-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </span>
                      À propos
                    </h3>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
                      {trainerData.bio}
                    </p>
                  </div>
                )}

                {/* Professional Details Grid */}
                {(
                  trainerData.years_experience != null ||
                  trainerData.professional_status ||
                  trainerData.city ||
                  trainerData.domain_focus
                ) && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative">
                      {/* Privacy overlay for entire Professional Details section */}
                      {(privacySettings.showYearsExperience === false && privacySettings.showProfessionalStatus === false && privacySettings.showCity === false && privacySettings.showDomainFocus === false) && (
                        <div className="absolute inset-0 backdrop-blur-sm bg-white/60 z-10 flex items-center justify-center rounded-xl" style={{ margin: '-1rem', padding: '1rem' }}>
                          <div className="bg-white/95 p-4 rounded-xl shadow-xl text-center border-2 border-violet-200">
                            <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-2 shadow-lg">
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            </div>
                            <p className="font-bold text-sm text-slate-900 mb-1">🔒 Informations Privées</p>
                            <p className="text-xs text-slate-600">Détails professionnels confidentiels</p>
                          </div>
                        </div>
                      )}
                      {trainerData.years_experience != null && (
                        <div className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3 ${privacySettings.showYearsExperience === false ? 'opacity-50' : ''}`}>
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium uppercase">Expérience</p>
                            <p className="font-semibold text-slate-900">{privacySettings.showYearsExperience !== false ? trainerData.years_experience : '••'} ans</p>
                          </div>
                        </div>
                      )}
                      {trainerData.professional_status && (
                        <div className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3 ${privacySettings.showProfessionalStatus === false ? 'opacity-50' : ''}`}>
                          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium uppercase">Statut</p>
                            <p className="font-semibold text-slate-900">{privacySettings.showProfessionalStatus !== false ? trainerData.professional_status : '•••••'}</p>
                          </div>
                        </div>
                      )}
                      {trainerData.city && (
                        <div className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3 ${privacySettings.showCity === false ? 'opacity-50' : ''}`}>
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium uppercase">Ville</p>
                            <p className="font-semibold text-slate-900">{privacySettings.showCity !== false ? trainerData.city : '•••••'}</p>
                          </div>
                        </div>
                      )}
                      {trainerData.domain_focus && (
                        <div className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3 ${privacySettings.showDomainFocus === false ? 'opacity-50' : ''}`}>
                          <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium uppercase">Spécialisation</p>
                            <p className="font-semibold text-slate-900">{privacySettings.showDomainFocus !== false ? (trainerData.domain_focus || trainerData.domaine) : '•••••'}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                {/* Specialties */}
                {trainerData.specialties && trainerData.specialties.length > 0 && (
                  <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 relative">
                    <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                      <span className="p-2 rounded-lg bg-violet-100 text-violet-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      </span>
                      Expertise
                      {privacySettings.showDomainFocus === false && (
                        <span className="ml-2 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                          🔒 Privé
                        </span>
                      )}
                    </h3>
                    {privacySettings.showDomainFocus === false && (
                      <PrivacyLockOverlay title="Expertise Privée" message="Les spécialités de ce formateur sont confidentielles." />
                    )}
                    <div className={`flex flex-wrap gap-3 ${privacySettings.showDomainFocus === false ? 'pointer-events-none' : ''}`}>
                      {trainerData.specialties.map((specialty, index) => (
                        <span
                          key={index}
                          className="px-4 py-2 bg-slate-50 text-slate-700 rounded-xl text-sm font-semibold border border-slate-200 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-default"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Documents Section */}
                {((documents && documents.filter(d => d.is_visible).length > 0) || trainerData.cv_url || trainerData.cv_malek_url) && (
                  <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                      <span className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </span>
                      Documents & Certifications
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {trainerData.cv_url && (
                        <div className="group flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all duration-200">
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-xl shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
                              📝
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">CV</p>
                              <p className="text-xs text-slate-500 capitalize">Curriculum Vitae</p>
                            </div>
                          </div>
                          <a
                            href={trainerData.cv_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors"
                            title="Télécharger"
                            onClick={() => handleCVDownload('cv_standard')}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                          </a>
                        </div>
                      )}
                      {trainerData.cv_malek_url && (
                        <div className="group flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all duration-200">
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-xl shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
                              📝
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">CV MALEK</p>
                              <p className="text-xs text-slate-500 capitalize">Curriculum Vitae</p>
                            </div>
                          </div>
                          <a
                            href={trainerData.cv_malek_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors"
                            title="Télécharger"
                            onClick={() => handleCVDownload('cv_malek')}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                          </a>
                        </div>
                      )}
                      {documents && documents.filter(d => d.is_visible).map((doc) => (
                        <div key={doc.id} className="group flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all duration-200">
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-xl shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
                              {doc.type.includes('cv') ? '📝' : doc.type.includes('badge') ? '🏅' : '🎓'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{doc.title || doc.type.replace(/_/g, ' ').toUpperCase()}</p>
                              <p className="text-xs text-slate-500 capitalize">{doc.type.replace(/_/g, ' ')}</p>
                            </div>
                          </div>
                          {doc.is_downloadable ? (
                            <a
                              href={doc.file_url.startsWith('http') ? doc.file_url : `${BASE_URL}${doc.file_url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors"
                              title="Télécharger"
                              onClick={() => {
                                if (doc.type && doc.type.toLowerCase().includes('cv')) {
                                  handleCVDownload(doc.type);
                                }
                              }}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                            </a>
                          ) : (
                            <span className="p-2 text-slate-300 cursor-not-allowed" title="Consultation sur place uniquement">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Portfolio Section */}
                {(portfolioProjects && portfolioProjects.length > 0) && (
                  <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 relative">
                    <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                      <span className="p-2 rounded-lg bg-violet-100 text-violet-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      </span>
                      Portfolio
                      {privacySettings.showPortfolio === false && (
                        <span className="ml-2 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                          🔒 Privé
                        </span>
                      )}
                    </h3>

                    {/* Blur overlay when portfolio is private */}
                    {privacySettings.showPortfolio === false && (
                      <div className="absolute inset-0 backdrop-blur-md bg-white/40 z-10 flex items-center justify-center rounded-2xl">
                        <div className="bg-white/95 backdrop-blur-sm p-8 rounded-2xl shadow-2xl text-center max-w-md border-2 border-violet-200">
                          <div className="w-20 h-20 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                          <h4 className="font-black text-2xl mb-3 text-slate-900">Portfolio Privé</h4>
                          <p className="text-slate-600 leading-relaxed">
                            Ce formateur a choisi de garder son portfolio confidentiel.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${privacySettings.showPortfolio === false ? 'pointer-events-none' : ''}`}>
                      {portfolioProjects.map(project => (
                        <div
                          key={project.id}
                          onClick={() => privacySettings.showPortfolio !== false && openProjectModal(project)}
                          className="group cursor-pointer bg-slate-50 rounded-xl overflow-hidden border border-slate-200 hover:shadow-md transition-all duration-300 hover:border-violet-200"
                        >
                          <div className="h-40 bg-slate-200 relative overflow-hidden">
                            {project.image_url ? (
                              <img
                                src={project.image_url.startsWith('http') ? project.image_url : `${BASE_URL}${project.image_url}`}
                                alt={project.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-3xl">📁</div>
                            )}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                              <span className="bg-white/90 backdrop-blur text-slate-900 px-4 py-2 rounded-full font-bold text-sm transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                                Voir le projet
                              </span>
                            </div>
                          </div>
                          <div className="p-4">
                            <h4 className="font-bold text-slate-900 mb-1 group-hover:text-violet-700 transition-colors">{project.title}</h4>
                            <p className="text-sm text-slate-500 line-clamp-2">{project.description}</p>
                            <div className="flex flex-wrap gap-1 mt-3">
                              {project.tags && project.tags.slice(0, 3).map(tag => (
                                <span key={tag} className="text-[10px] px-2 py-1 bg-white border border-slate-200 rounded-md text-slate-600 font-medium">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reviews Section */}
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
                  <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                    <span className="p-2 rounded-lg bg-amber-100 text-amber-600">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                    </span>
                    Avis & Témoignages
                    <span className="ml-2 text-sm font-normal text-slate-500">({currentReviews.length})</span>
                  </h3>

                  {currentReviews && currentReviews.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {currentReviews.map(review => (
                        <div
                          key={review.id}
                          className="bg-slate-50 p-5 rounded-xl border border-slate-200 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">
                                {review.first_name?.[0]}{review.last_name?.[0]}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900 text-sm">
                                  {review.first_name} {review.last_name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {new Date(review.created_at).toLocaleDateString('fr-FR', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-0.5">
                              {renderStars(review.rating)}
                            </div>
                          </div>
                          <p className="text-slate-600 text-sm leading-relaxed italic">"{review.comment}"</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <div className="text-4xl mb-3">💬</div>
                      <p className="text-slate-500 font-medium">Aucun avis pour le moment</p>
                      <p className="text-slate-400 text-sm">Soyez le premier à partager votre expérience !</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column - Sticky Actions & Contact */}
              <div className="lg:col-span-4 space-y-6">

                {/* Contact Card */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 relative">
                  <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                    <span className="p-2 rounded-lg bg-blue-100 text-blue-600">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </span>
                    Contact
                    {(privacySettings.showEmail === false && privacySettings.showPhone === false) && (
                      <span className="ml-2 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                        🔒 Privé
                      </span>
                    )}
                  </h3>
                  {(privacySettings.showEmail === false && privacySettings.showPhone === false) && (
                    <PrivacyLockOverlay title="Contact Privé" message="Les informations de contact sont confidentielles." />
                  )}
                  <div className={`space-y-4 ${(privacySettings.showEmail === false && privacySettings.showPhone === false) ? 'pointer-events-none' : ''}`}>
                    {trainerData.email && (
                      <div className={`flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-100 ${privacySettings.showEmail === false ? 'opacity-50' : ''}`}>
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shadow-sm">📧</div>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Email</p>
                          <p className="text-slate-900 font-medium break-all">{privacySettings.showEmail !== false ? trainerData.email : '••••@••••.••'}</p>
                        </div>
                      </div>
                    )}
                    {trainerData.phone && (
                      <div className={`flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-100 ${privacySettings.showPhone === false ? 'opacity-50' : ''}`}>
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shadow-sm">📱</div>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Téléphone</p>
                          <p className="text-slate-900 font-medium">{privacySettings.showPhone !== false ? trainerData.phone : '•• •• •• •• ••'}</p>
                        </div>
                      </div>
                    )}
                    {trainerData.hourly_rate && trainerData.show_pricing_publicly !== false && privacySettings.showHourlyRate !== false && (
                      <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shadow-sm">💰</div>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Tarif</p>
                          <p className="text-slate-900 font-medium">{trainerData.hourly_rate} DT/heure</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Social Links */}
                  {(trainerData.linkedin || trainerData.facebook || trainerData.instagram || trainerData.whatsapp) && (
                    <div className="mt-6 pt-6 border-t border-slate-100 relative">
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-4">Réseaux Sociaux</p>
                      {(privacySettings.showLinkedin === false && privacySettings.showFacebook === false && privacySettings.showInstagram === false && privacySettings.showWhatsapp === false) && (
                        <div className="absolute inset-0 backdrop-blur-sm bg-white/60 z-10 flex items-center justify-center rounded-xl" style={{ margin: '-1.5rem 0 -1rem 0', padding: '1.5rem 0 1rem 0' }}>
                          <div className="bg-white/95 p-3 rounded-xl shadow-lg text-center border border-violet-200">
                            <p className="font-bold text-xs text-slate-900">🔒 Réseaux Privés</p>
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {trainerData.linkedin && (
                          <a href={trainerData.linkedin} target="_blank" rel="noopener noreferrer" className={`p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors ${privacySettings.showLinkedin === false ? 'opacity-50 pointer-events-none' : ''}`}>
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                          </a>
                        )}
                        {trainerData.facebook && (
                          <a href={trainerData.facebook} target="_blank" rel="noopener noreferrer" className={`p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors ${privacySettings.showFacebook === false ? 'opacity-50 pointer-events-none' : ''}`}>
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.954 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                          </a>
                        )}
                        {trainerData.instagram && (
                          <a href={trainerData.instagram.startsWith('http') ? trainerData.instagram : `https://instagram.com/${trainerData.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className={`p-2 bg-pink-50 text-pink-600 rounded-lg hover:bg-pink-100 transition-colors ${privacySettings.showInstagram === false ? 'opacity-50 pointer-events-none' : ''}`}>
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0m5.894 3.75c.891 0 1.62.73 1.62 1.62s-.73 1.62-1.62 1.62c-.89 0-1.62-.73-1.62-1.62s.73-1.62 1.62-1.62M12 3.75c4.57 0 8.25 3.68 8.25 8.25S16.57 20.25 12 20.25 3.75 16.57 3.75 12 7.43 3.75 12 3.75m0 1.5c-3.68 0-6.75 3.07-6.75 6.75S8.32 18.75 12 18.75s6.75-3.07 6.75-6.75-3.07-6.75-6.75-6.75" /></svg>
                          </a>
                        )}
                        {trainerData.whatsapp && (
                          <a href={`https://wa.me/${trainerData.whatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer" className={`p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors ${privacySettings.showWhatsapp === false ? 'opacity-50 pointer-events-none' : ''}`}>
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* View Full Profile Button */}
                <button
                  onClick={() => { handleClose(); navigate(`/formateurs/${trainerData.id}`); }}
                  className={`w-full font-bold py-3.5 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${isClassic ? 'bg-gray-900 hover:bg-gray-800 text-white shadow-md' : 'bg-gradient-to-r from-gray-900 to-gray-800 hover:from-gray-800 hover:to-gray-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'}`}
                >
                  📄 Voir le profil complet →
                </button>

                {/* Action Buttons */}
                {user && user.role === 'company' && (
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 sticky top-8">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Actions</h3>
                    <div className="space-y-3">
                      <button
                        onClick={() => setShowInviteForm(!showInviteForm)}
                        disabled={!!invitationStatus}
                        className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${invitationStatus
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : isClassic
                            ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg'
                            : 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:shadow-lg hover:shadow-indigo-200 transform hover:-translate-y-0.5'
                          }`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        {invitationStatus === 'accepted' ? 'Déjà connecté' : invitationStatus ? 'Invitation envoyée' : 'Envoyer une invitation'}
                      </button>
                      <button
                        onClick={() => setShowReviewForm(!showReviewForm)}
                        className="w-full bg-white text-slate-700 border border-slate-200 py-3.5 px-4 rounded-xl font-semibold hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 flex items-center justify-center gap-2"
                      >
                        <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                        Laisser un avis
                      </button>
                    </div>
                  </div>
                )}

                {showInviteForm && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
                      <h5 className="font-bold text-slate-900 text-xl mb-4">Envoyer une invitation</h5>
                      <textarea
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 bg-slate-50 mb-2"
                        rows={4}
                        placeholder="Bonjour, je souhaiterais vous inviter pour une mission..."
                        value={inviteMessage}
                        onChange={(e) => setInviteMessage(e.target.value)}
                        maxLength={500}
                      />
                      <p className="text-xs text-slate-500 mb-4 text-right">{inviteMessage.length}/500</p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowInviteForm(false)}
                          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={handleSendInvitation}
                          disabled={loading || !inviteMessage.trim()}
                          className="flex-1 bg-violet-600 text-white py-2.5 px-4 rounded-xl font-medium hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {loading ? 'Envoi...' : 'Envoyer'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Warning Modal for Existing Invitation */}
                {showWarningModal && (
                  <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200 border border-slate-100">
                      <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100">
                        <span className="text-3xl text-amber-500">⚠️</span>
                      </div>
                      <h5 className="font-bold text-slate-900 text-xl mb-3 text-center">Invitation existante</h5>
                      <p className="text-slate-600 text-center mb-8 leading-relaxed">
                        Vous avez déjà envoyé une invitation à ce formateur.
                      </p>
                      <button
                        onClick={() => setShowWarningModal(false)}
                        className="w-full bg-slate-900 text-white py-3.5 px-4 rounded-xl font-semibold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
                      >
                        Compris
                      </button>
                    </div>
                  </div>
                )}

                {/* Review Form Overlay */}
                {showReviewForm && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
                      <h5 className="font-bold text-slate-900 text-xl mb-6">Laisser un avis</h5>

                      <div className="mb-6">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Votre note</label>
                        <div className="flex gap-2 justify-center">
                          {[1, 2, 3, 4, 5].map(rating => (
                            <button
                              key={rating}
                              onClick={() => setReviewData({ ...reviewData, rating })}
                              className={`w-10 h-10 rounded-full text-lg font-bold transition-all ${reviewData.rating >= rating
                                ? 'bg-amber-400 text-white scale-110 shadow-md'
                                : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                }`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mb-6">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Commentaire</label>
                        <textarea
                          className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 bg-slate-50"
                          rows={4}
                          placeholder="Partagez votre expérience..."
                          value={reviewData.comment}
                          onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                          maxLength={500}
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowReviewForm(false)}
                          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={handleSubmitReview}
                          disabled={loading || !reviewData.comment.trim() || !reviewData.rating}
                          className="flex-1 bg-violet-600 text-white py-2.5 px-4 rounded-xl font-medium hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {loading ? 'Publication...' : 'Publier'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Project Detail Modal */}
        <ProjectDetailModal
          isOpen={isPortfolioModalOpen}
          onClose={() => setIsPortfolioModalOpen(false)}
          project={selectedProject}
          editMode={false}
        />
      </div>
    </>
  );
};

export default TrainerProfileModal;