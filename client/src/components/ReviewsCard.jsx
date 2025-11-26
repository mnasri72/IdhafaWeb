import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastContext';
import api from '../services/api';

const ReviewsCard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [fiveStarCount, setFiveStarCount] = useState(0);
  const [fourPlusCount, setFourPlusCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('📡 Fetching reviews from: /trainers-profile/reviews');
      const response = await api.get('/trainers-profile/reviews');
      
      console.log('✅ Reviews API Response:', response.data);
      
      if (response.data.success) {
        setReviews(response.data.reviews || []);
        setAverageRating(response.data.averageRating || 0);
        setTotalReviews(response.data.totalReviews || 0);
        setFiveStarCount(response.data.fiveStarCount || 0);
        setFourPlusCount(response.data.fourPlusCount || 0);
        toast.show('✅ Avis chargés avec succès', 'success');
      }
    } catch (error) {
      console.error('❌ Error loading reviews:', error);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);
      console.error('Error message:', error.message);
      
      setError({
        message: error.response?.data?.error || error.message || 'Erreur inconnue',
        status: error.response?.status || 'unknown',
        url: error.config?.url || 'unknown'
      });
      
      toast.show(`Erreur: ${error.response?.data?.error || error.message}`, 'error');
      
      // Fallback to sample data if API fails
      loadSampleReviews();
    } finally {
      setLoading(false);
    }
  };

  const loadSampleReviews = () => {
    const mockReviews = [
      {
        id: 1,
        rating: 5,
        comment: 'Excellent formateur! Très pédagogue et patient. Les cours sont bien structurés et faciles à comprendre.',
        company_name: 'Tech Solutions Tunisia',
        created_at: '2025-11-20',
        author_name: 'Ahmed Khalil'
      },
      {
        id: 2,
        rating: 4.5,
        comment: 'Formation de haute qualité. Le formateur explique bien les concepts complexes. Je recommande vivement!',
        company_name: 'Digital Innovations SARL',
        created_at: '2025-11-18',
        author_name: 'Fatima Ben Ahmed'
      },
      {
        id: 3,
        rating: 5,
        comment: 'Meilleur formateur que j\'ai jamais eu. Professionnel, dévoué et toujours disponible pour répondre aux questions.',
        company_name: 'Smart Business Group',
        created_at: '2025-11-15',
        author_name: 'Mohamed Saïd'
      },
      {
        id: 4,
        rating: 4,
        comment: 'Bonne formation avec des exemples pratiques. Pourrait ajouter plus de cas d\'étude en temps réel.',
        company_name: 'Web Development Co.',
        created_at: '2025-11-12',
        author_name: 'Layla Mansouri'
      },
      {
        id: 5,
        rating: 5,
        comment: 'Formation transformatrice! J\'ai appris énormément de choses utiles que j\'utilise maintenant au travail.',
        company_name: 'Enterprise Solutions LLC',
        created_at: '2025-11-10',
        author_name: 'Karim Belkhir'
      },
      {
        id: 6,
        rating: 4,
        comment: 'Très professionnels et compétents. Les supports de cours sont bien préparés et faciles à suivre.',
        company_name: 'Data Analytics Hub',
        created_at: '2025-11-08',
        author_name: 'Nadia Rouissi'
      }
    ];

    setReviews(mockReviews);
    const avg = mockReviews.reduce((sum, review) => sum + review.rating, 0) / mockReviews.length;
    setAverageRating(parseFloat(avg.toFixed(1)));
    setTotalReviews(mockReviews.length);
    setFiveStarCount(mockReviews.filter(r => r.rating === 5).length);
    setFourPlusCount(mockReviews.filter(r => r.rating >= 4).length);
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map(star => (
          <span key={star} className="text-lg">
            {star <= rating ? '⭐' : '☆'}
          </span>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-gray-600">Chargement des avis...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 mb-4">
          <p className="text-sm font-bold text-red-800 mb-2">⚠️ Erreur lors du chargement:</p>
          <p className="text-sm text-red-700 mb-1"><strong>Message:</strong> {error.message}</p>
          <p className="text-sm text-red-700 mb-1"><strong>Status:</strong> {error.status}</p>
          <p className="text-sm text-red-700"><strong>Endpoint:</strong> {error.url}</p>
          <button
            onClick={loadReviews}
            className="mt-2 text-sm bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded transition"
          >
            🔄 Réessayer
          </button>
        </div>
      )}
      {/* Average Rating Card */}
      <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-purple-200 text-sm font-semibold uppercase tracking-wider mb-2">
              Note Moyenne
            </p>
            <div className="flex items-baseline gap-3">
              <p className="text-5xl font-black">{averageRating}</p>
              <p className="text-xl text-purple-100">/5</p>
            </div>
          </div>
          <div className="text-5xl">⭐</div>
        </div>

        {/* Stars Display */}
        <div className="flex gap-2 mb-6">
          {[1, 2, 3, 4, 5].map(star => (
            <span key={star} className="text-3xl">
              {star <= Math.round(averageRating) ? '⭐' : '☆'}
            </span>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/20 backdrop-blur-md rounded-lg p-4 border border-white/30 text-center">
            <p className="text-purple-100 text-xs font-medium mb-1">Total d'avis</p>
            <p className="text-2xl font-bold">{totalReviews}</p>
          </div>
          <div className="bg-white/20 backdrop-blur-md rounded-lg p-4 border border-white/30 text-center">
            <p className="text-purple-100 text-xs font-medium mb-1">5 étoiles</p>
            <p className="text-2xl font-bold">{fiveStarCount}</p>
          </div>
          <div className="bg-white/20 backdrop-blur-md rounded-lg p-4 border border-white/30 text-center">
            <p className="text-purple-100 text-xs font-medium mb-1">4+ étoiles</p>
            <p className="text-2xl font-bold">{fourPlusCount}</p>
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div>
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <span>💬</span> Tous les avis ({totalReviews})
        </h3>

        {reviews.length === 0 ? (
          <div className="bg-gray-50 rounded-lg p-8 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-gray-600 font-medium">Aucun avis pour le moment</p>
            <p className="text-sm text-gray-500 mt-2">Les avis apparaîtront ici dès que vos clients laisseront des commentaires</p>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {reviews.map(review => (
              <div
                key={review.id}
                className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 p-4 border-l-4 border-purple-500 hover:translate-y-[-2px]"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 text-sm">{review.author_name}</p>
                    <p className="text-xs text-gray-600">{review.company_name}</p>
                  </div>
                  <p className="text-xs text-gray-500 whitespace-nowrap ml-2">
                    {new Date(review.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>

                {/* Rating Stars */}
                <div className="flex items-center gap-2 mb-3">
                  {renderStars(review.rating)}
                  <span className="text-xs font-semibold text-gray-700 ml-1">
                    {review.rating}/5
                  </span>
                </div>

                {/* Comment */}
                <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                  {review.comment}
                </p>

                {/* Company Badge */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                  <span className="text-sm">🏢</span>
                  <p className="text-xs font-semibold text-purple-600">{review.company_name}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsCard;
