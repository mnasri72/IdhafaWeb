import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { trainingsAPI, trainersAPI } from '../services/api';

const LeaveReview = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviewType, setReviewType] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [items, setItems] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      navigate('/register');
    }
  }, [user, navigate]);

  // Load items based on user role
  useEffect(() => {
    const loadItems = async () => {
      setLoading(true);
      try {
        if (user?.role === 'student') {
          // Students can review formations and trainers
          const formationsRes = await trainingsAPI.getAll({ page: 1, limit: 100 });
          const trainersRes = await trainersAPI.getAll({ page: 1, limit: 100 });
          setItems({
            formations: formationsRes.data?.trainings || [],
            trainers: trainersRes.data?.trainers || []
          });
        } else if (user?.role === 'trainer') {
          // Trainers review formations they teach
          const formationsRes = await trainingsAPI.getAll({ page: 1, limit: 100 });
          setItems({
            formations: formationsRes.data?.trainings || []
          });
        } else if (user?.role === 'company') {
          // Companies review trainers they hired
          const trainersRes = await trainersAPI.getAll({ page: 1, limit: 100 });
          setItems({
            trainers: trainersRes.data?.trainers || []
          });
        }
      } catch (err) {
        console.error('Error loading items:', err);
        setError('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadItems();
    }
  }, [user]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    
    if (!selectedItem) {
      setError('Veuillez sélectionner un élément à évaluer');
      return;
    }

    if (!comment.trim()) {
      setError('Veuillez ajouter un commentaire');
      return;
    }

    setLoading(true);
    try {
      if (reviewType === 'formation') {
        // Submit training review
        await trainingsAPI.addReview(selectedItem.id, rating, comment);
      } else if (reviewType === 'trainer') {
        // Submit trainer review
        await trainersAPI.addReview(selectedItem.id, rating, comment);
      }

      setSubmitted(true);
      setComment('');
      setRating(5);
      setSelectedItem(null);
      setReviewType('');

      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.response?.data?.error || 'Erreur lors de la soumission de l\'avis');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center max-w-md">
          <div className="text-4xl mb-4">✓</div>
          <h2 className="text-2xl font-bold text-green-600 mb-2">Merci!</h2>
          <p className="text-gray-600 mb-4">Votre avis a été soumis avec succès.</p>
          <p className="text-sm text-gray-500">Redirection en cours...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Laisser un avis</h1>
        <p className="text-gray-600 mb-8">Partagez votre expérience avec d'autres utilisateurs</p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Review Type Selection (for students who can review multiple types) */}
          {user.role === 'student' && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Que souhaitez-vous évaluer?</h2>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setReviewType('formation');
                    setSelectedItem(null);
                  }}
                  className={`p-4 rounded-lg border-2 transition-colors ${
                    reviewType === 'formation'
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl mb-2">📚</div>
                  <div className="font-semibold">Une formation</div>
                </button>
                <button
                  onClick={() => {
                    setReviewType('trainer');
                    setSelectedItem(null);
                  }}
                  className={`p-4 rounded-lg border-2 transition-colors ${
                    reviewType === 'trainer'
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl mb-2">👨‍🏫</div>
                  <div className="font-semibold">Un formateur</div>
                </button>
              </div>
            </div>
          )}

          {/* Auto-selected review type for other roles */}
          {user.role === 'trainer' && (
            <div className="mb-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-700">Vous pouvez évaluer les formations que vous enseignez.</p>
            </div>
          )}

          {user.role === 'company' && (
            <div className="mb-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-700">Vous pouvez évaluer les formateurs que vous avez engagés.</p>
            </div>
          )}

          {/* Item Selection */}
          {(reviewType || user.role !== 'student') && (
            <div className="mb-8">
              <label className="block text-lg font-semibold text-gray-800 mb-4">
                {user.role === 'student' && reviewType === 'formation' && 'Sélectionnez une formation'}
                {user.role === 'student' && reviewType === 'trainer' && 'Sélectionnez un formateur'}
                {user.role === 'trainer' && 'Sélectionnez une formation'}
                {user.role === 'company' && 'Sélectionnez un formateur'}
              </label>

              {loading ? (
                <div className="text-center text-gray-500">Chargement...</div>
              ) : (
                <select
                  value={selectedItem?.id || ''}
                  onChange={(e) => {
                    const id = parseInt(e.target.value);
                    if (reviewType === 'formation' || user.role === 'trainer') {
                      setSelectedItem(items.formations?.find(f => f.id === id) || null);
                    } else if (reviewType === 'trainer' || user.role === 'company') {
                      setSelectedItem(items.trainers?.find(t => t.id === id) || null);
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Sélectionnez --</option>
                  {reviewType === 'formation' || user.role === 'trainer'
                    ? items.formations?.map(f => (
                        <option key={f.id} value={f.id}>
                          {f.title}
                        </option>
                      ))
                    : items.trainers?.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.first_name} {t.last_name}
                        </option>
                      ))}
                </select>
              )}
            </div>
          )}

          {/* Rating Selection */}
          {selectedItem && (
            <>
              <form onSubmit={handleSubmitReview}>
                <div className="mb-8">
                  <label className="block text-lg font-semibold text-gray-800 mb-4">
                    Note (1-5 étoiles)
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`text-4xl transition-colors ${
                          star <= rating ? 'text-yellow-400' : 'text-gray-300'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{rating} étoile{rating > 1 ? 's' : ''}</p>
                </div>

                {/* Comment */}
                <div className="mb-8">
                  <label className="block text-lg font-semibold text-gray-800 mb-4">
                    Votre avis
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Partagez votre expérience..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    rows="5"
                  />
                  <p className="text-sm text-gray-500 mt-2">
                    {comment.length} caractères
                  </p>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || !comment.trim()}
                  className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  {loading ? 'Envoi en cours...' : 'Soumettre mon avis'}
                </button>
              </form>
            </>
          )}

          {/* Message when no item selected */}
          {!selectedItem && (reviewType || user.role !== 'student') && !loading && (
            <div className="text-center text-gray-500 py-8">
              Sélectionnez un élément ci-dessus pour commencer
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveReview;
