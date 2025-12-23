import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getProfilePath } from '../utils/roleHelpers';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('Attempting login with:', formData.email);
      const user = await login(formData.email, formData.password);
      console.log('Login successful:', user);
      navigate(getProfilePath(user));
    } catch (err) {
      console.error('Login error full object:', err);

      let errorMessage = 'Échec de la connexion';

      if (err.response) {
        console.error('Server Error Data:', err.response.data);
        console.error('Server Status:', err.response.status);

        // Handle specific "Invalid credentials"
        if (err.response.data?.error === 'Invalid credentials') {
          errorMessage = 'Email ou mot de passe incorrect';
        }
        // Handle explicit error message
        else if (err.response.data?.error) {
          errorMessage = err.response.data.error;
        }
        // Handle validation errors array (express-validator)
        else if (err.response.data?.errors && Array.isArray(err.response.data.errors)) {
          errorMessage = err.response.data.errors[0].msg || 'Données invalides';
        }
      } else if (err.request) {
        const targetUrl = err.config?.url ? `${err.config.baseURL || ''}${err.config.url}` : 'Unknown URL';
        errorMessage = `Impossible de contacter le serveur (${targetUrl}). Vérifiez que le backend tourne sur le port 5000.`;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="card">
          <h2 className="text-3xl font-bold text-center mb-8">Connexion</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                required
                className="input-field"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mot de passe
              </label>
              <PasswordInput
                required
                className="input-field"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
              <div className="flex justify-end mt-2">
                <Link to="/forgot-password" size="sm" className="text-sm text-primary-600 hover:text-primary-700">
                  Mot de passe oublié ?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <p className="mt-6 text-center text-gray-600">
            Pas encore de compte?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-700 font-medium">
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;