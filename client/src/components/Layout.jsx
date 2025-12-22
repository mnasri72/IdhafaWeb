import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { isAdmin, isAdminOrModerator, getProfilePath } from '../utils/roleHelpers';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import api, { BASE_URL } from '../services/api';

const Layout = () => {
  const { user, logout } = useAuth();
  const { unreadMessages } = useSocket() || { unreadMessages: {} };
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [cartCount, setCartCount] = useState(0);
  const [logo, setLogo] = useState(null);
  useEffect(() => {
    document.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
  }, [i18n.language]);

  const fetchLogo = async () => {
    try {
      const res = await api.get('/content/logo');
      if (res.data.url) {
        setLogo(res.data.url);
      }
    } catch (error) {
      console.error('Error fetching logo:', error);
    }
  };

  const updateCartCount = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCartCount(cart.length);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-50 bg-white shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              {logo ? (
                <img
                  src={logo.startsWith('http') ? logo : `${BASE_URL}${logo}`}
                  alt="AL-IDHAFA"
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">A</span>
                </div>
              )}
              <span className="text-xl font-bold text-gray-800">AL-IDHAFA</span>
            </Link>

            {/* Admin/Moderator Navigation */}
            {isAdminOrModerator(user) ? (
              <div className="hidden md:flex space-x-6">
                <Link to="/admin" className="text-gray-700 hover:text-primary-600 transition-colors font-medium">
                  {t('nav.admin_dashboard')}
                </Link>
                <Link to="/" className="text-gray-700 hover:text-primary-600 transition-colors flex items-center">
                  <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  {t('nav.home')}
                </Link>
                <Link to="/formations" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainings')}
                </Link>
                <Link to="/appels-offres" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.tenders')}
                </Link>
                <Link to="/formateurs" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainers')}
                </Link>
                <Link to="/missions" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.missions')}
                </Link>
                <Link to="/opportunites" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.opportunities')}
                </Link>
              </div>
            ) : (
              /* Regular User Navigation */
              <div className="hidden md:flex space-x-6">
                <Link to="/" className="text-gray-700 hover:text-primary-600 transition-colors flex items-center">
                  <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  {t('nav.home')}
                </Link>
                <Link to="/formations" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainings')}
                </Link>
                <Link to="/appels-offres" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.tenders')}
                </Link>
                <Link to="/formateurs" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainers')}
                </Link>
                {/* Show Missions link for everyone */}
                <Link to="/missions" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.missions')}
                </Link>
                <Link to="/opportunites" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.opportunities')}
                </Link>
              </div>
            )}

            <div className="flex items-center space-x-4">

              {user ? (
                <>
                  {/* Show cart only for non-admin users */}
                  {!isAdmin(user) && (
                    <Link
                      to="/cart"
                      className="relative text-gray-700 hover:text-primary-600 transition-colors"
                      onClick={updateCartCount}
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                      {cartCount > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* Messages/Interactions Link for Company and Trainer */}
                  {(user?.role === 'company' || user?.role === 'trainer') && (
                    <Link
                      to="/chat"
                      className="text-gray-700 hover:text-primary-600 transition-colors flex items-center relative"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span className="ml-1 hidden lg:inline">
                        {user.role === 'company' ? t('nav.interactions') : t('nav.messages')}
                      </span>
                      {Object.values(unreadMessages).reduce((a, b) => a + b, 0) > 0 && (
                        <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                          {Object.values(unreadMessages).reduce((a, b) => a + b, 0)}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* Profile Link */}
                  <Link
                    to={getProfilePath(user)}
                    className="text-gray-700 hover:text-primary-600 transition-colors"
                  >
                    {isAdminOrModerator(user) ? t('nav.admin_profile') : t('nav.my_profile')}
                  </Link>

                  {/* Logout Button */}
                  <button onClick={handleLogout} className="btn-secondary">
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-gray-700 hover:text-primary-600 transition-colors">
                    {t('nav.login')}
                  </Link>
                  <Link to="/register" className="btn-primary">
                    {t('nav.register')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gray-800 text-white py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">AL-IDHAFA</h3>
              <p className="text-gray-400">
                Formation, développement IT et accompagnement professionnel
              </p>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Contact</h3>
              <p className="text-gray-400">Avenue Habib Bourguiba, Kasserine 1200</p>
              <p className="text-gray-400">idhafa@idhafa.com</p>
              <p className="text-gray-400">+216 40 40 99 66</p>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Liens Rapides</h3>
              <ul className="space-y-2">
                <li><Link to="/formations" className="text-gray-400 hover:text-white">{t('nav.trainings')}</Link></li>
                <li><Link to="/appels-offres" className="text-gray-400 hover:text-white">{t('nav.tenders')}</Link></li>
                <li><Link to="/formateurs" className="text-gray-400 hover:text-white">{t('nav.trainers')}</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-700 text-center text-gray-400">
            <p>&copy; 2025 AL-IDHAFA. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
