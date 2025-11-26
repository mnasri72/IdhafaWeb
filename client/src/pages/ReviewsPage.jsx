import { useState, useEffect } from 'react';
import Layout from '../components/Layout';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = () => {
    // Mock data - in production this would come from API
    const mockReviews = [
      {
        id: 1,
        rating: 5,
        comment: 'Excellent formateur! Très pédagogue et patient. Les cours sont bien structurés et faciles à comprendre.',
        company: 'Tech Solutions Tunisia',
        date: '2025-11-20',
        author: 'Ahmed Khalil'
      },
      {
        id: 2,
        rating: 4.5,
        comment: 'Formation de haute qualité. Le formateur explique bien les concepts complexes. Je recommande vivement!',
        company: 'Digital Innovations SARL',
        date: '2025-11-18',
        author: 'Fatima Ben Ahmed'
      },
      {
        id: 3,
        rating: 5,
        comment: 'Meilleur formateur que j\'ai jamais eu. Professionnel, dévoué et toujours disponible pour répondre aux questions.',
        company: 'Smart Business Group',
        date: '2025-11-15',
        author: 'Mohamed Saïd'
      },
      {
        id: 4,
        rating: 4,
        comment: 'Bonne formation avec des exemples pratiques. Pourrait ajouter plus de cas d\'étude en temps réel.',
        company: 'Web Development Co.',
        date: '2025-11-12',
        author: 'Layla Mansouri'
      },
      {
        id: 5,
        rating: 5,
        comment: 'Formation transformatrice! J\'ai appris énormément de choses utiles que j\'utilise maintenant au travail.',
        company: 'Enterprise Solutions LLC',
        date: '2025-11-10',
        author: 'Karim Belkhir'
      },
      {
        id: 6,
        rating: 4,
        comment: 'Très professionnels et compétents. Les supports de cours sont bien préparés et faciles à suivre.',
        company: 'Data Analytics Hub',
        date: '2025-11-08',
        author: 'Nadia Rouissi'
      }
    ];

    setReviews(mockReviews);
    
    // Calculate average rating
    const avg = mockReviews.reduce((sum, review) => sum + review.rating, 0) / mockReviews.length;
    setAverageRating(avg.toFixed(1));
    setLoading(false);
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map(star => (
          <span
            key={star}
            className={`text-xl ${star <= rating ? '⭐' : '☆'}`}
          >
            {star <= rating ? '⭐' : '☆'}
          </span>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-2xl text-gray-600">Chargement des avis...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Avis & Notes</h1>
            <p className="text-gray-600 text-lg">Les retours de nos clients satisfaits</p>
          </div>

          {/* Average Rating Card */}
          <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-3xl shadow-2xl p-8 mb-8 text-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-purple-200 text-lg font-semibold uppercase tracking-wider mb-2">
                  Note Moyenne
                </p>
                <div className="flex items-baseline gap-3">
                  <p className="text-7xl font-black">{averageRating}</p>
                  <p className="text-2xl text-purple-100">/5</p>
                </div>
              </div>
              <div className="text-6xl">⭐</div>
            </div>

            {/* Stars Display */}
            <div className="flex gap-2 mb-6">
              {[1, 2, 3, 4, 5].map(star => (
                <span key={star} className="text-4xl">
                  {star <= Math.round(averageRating) ? '⭐' : '☆'}
                </span>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30">
                <p className="text-purple-100 text-sm font-medium mb-1">Total d'avis</p>
                <p className="text-3xl font-bold">{reviews.length}</p>
              </div>
              <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30">
                <p className="text-purple-100 text-sm font-medium mb-1">5 étoiles</p>
                <p className="text-3xl font-bold">{reviews.filter(r => r.rating === 5).length}</p>
              </div>
              <div className="bg-white/20 backdrop-blur-md rounded-xl p-4 border border-white/30">
                <p className="text-purple-100 text-sm font-medium mb-1">4+ étoiles</p>
                <p className="text-3xl font-bold">{reviews.filter(r => r.rating >= 4).length}</p>
              </div>
            </div>
          </div>

          {/* Reviews List */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <span>💬</span> Tous les avis
            </h2>

            {reviews.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-md p-12 text-center">
                <p className="text-4xl mb-4">📭</p>
                <p className="text-gray-600 font-medium">Aucun avis pour le moment</p>
              </div>
            ) : (
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
                {reviews.map(review => (
                  <div
                    key={review.id}
                    className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 p-6 border-l-4 border-purple-500 hover:translate-y-[-2px]"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <p className="font-bold text-gray-900">{review.author}</p>
                        <p className="text-sm text-gray-600">{review.company}</p>
                      </div>
                      <p className="text-xs text-gray-500 whitespace-nowrap ml-4">
                        {new Date(review.date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>

                    {/* Rating Stars */}
                    <div className="flex items-center gap-2 mb-4">
                      {renderStars(review.rating)}
                      <span className="text-sm font-semibold text-gray-700 ml-2">
                        {review.rating}/5
                      </span>
                    </div>

                    {/* Comment */}
                    <p className="text-gray-700 leading-relaxed line-clamp-4">
                      {review.comment}
                    </p>

                    {/* Divider */}
                    <div className="h-px bg-gray-100 my-4" />

                    {/* Company Badge */}
                    <div className="flex items-center gap-2 pt-2">
                      <span className="text-lg">🏢</span>
                      <p className="text-sm font-semibold text-purple-600">{review.company}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Empty State Message (if no reviews) */}
          {reviews.length === 0 && (
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6 mt-8">
              <p className="text-blue-900 font-medium">
                💡 Les avis apparaîtront ici dès que vos clients commenceront à laisser des commentaires.
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default ReviewsPage;
