import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { isAdmin, isAdminOrModerator, getProfilePath } from '../utils/roleHelpers';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import api, { BASE_URL } from '../services/api';
import { useLayout } from '../context/LayoutContext';
import CopyrightBar from './CopyrightBar';
import NotificationBell from './NotificationBell';
import AnnouncementBanner from './AnnouncementBanner';

const Layout = () => {
  const { user, logout, logo } = useAuth();
  const { unreadMessages } = useSocket() || { unreadMessages: {} };
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { updateLayout } = useLayout();
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [i18n.language, mobileMenuOpen]);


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
      <AnnouncementBanner />
      <nav className="sticky top-0 z-50 bg-white shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              {logo ? (
                <img
                  src={logo.startsWith('http') ? logo : `${BASE_URL}${logo}`}
                  alt="IDHAFA"
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#6366f1' }}>
                    <span className="text-white font-bold text-base">ID</span>
                  </div>
                  <span className="text-xl font-bold text-gray-800">IDHAFA</span>
                </>
              )}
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
                <Link to="/formateurs" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainers')}
                </Link>
                <Link to="/missions" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.missions')}
                </Link>
                <Link to="/appels-offres" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.tenders')}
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
                <Link to="/formateurs" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.trainers')}
                </Link>
                <Link to="/missions" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.missions')}
                </Link>
                <Link to="/appels-offres" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.tenders')}
                </Link>
                <Link to="/opportunites" className="text-gray-700 hover:text-primary-600 transition-colors">
                  {t('nav.opportunities')}
                </Link>
              </div>
            )}

            <div className="flex items-center space-x-4">
              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 text-gray-600 hover:text-primary-600 transition-colors"
                aria-label="Open Menu"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                </svg>
              </button>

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

                  {/* Notification Bell */}
                  <NotificationBell />

                  {/* Profile Link - Hide on mobile, it will be in the hamburger menu */}
                  <Link
                    to={getProfilePath(user)}
                    className="hidden md:block text-gray-700 hover:text-primary-600 transition-colors"
                  >
                    {isAdminOrModerator(user) ? t('nav.admin_profile') : t('nav.my_profile')}
                  </Link>

                  {/* Layout Toggle - Desktop */}
                  <button
                    onClick={() => updateLayout('classic')}
                    className="hidden lg:flex items-center gap-1 text-[11px] font-medium text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    🖥️ Simple
                  </button>

                  {/* Logout Button - Hide on mobile */}
                  <button onClick={handleLogout} className="hidden md:block btn-secondary">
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

      {/* Mobile Menu Sidebar */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 ${mobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
      >
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
        <div
          className={`absolute top-0 right-0 h-full w-4/5 max-w-sm bg-white shadow-2xl transition-transform duration-300 transform ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
        >
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xl font-black text-gray-900">Menu</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                updateLayout('classic');
              }}
              className="w-full flex items-center gap-4 p-4 rounded-xl bg-slate-100 text-slate-800 font-bold border border-slate-200"
            >
              <span className="text-xl">📊</span>
              Interface Standard
            </button>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">🏠</span>
                {t('nav.home')}
              </Link>
              <Link
                to="/formations"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">📚</span>
                {t('nav.trainings')}
              </Link>
              <Link
                to="/formateurs"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">👨‍🏫</span>
                {t('nav.trainers')}
              </Link>
              <Link
                to="/missions"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">🎯</span>
                {t('nav.missions')}
              </Link>
              <Link
                to="/appels-offres"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">📋</span>
                {t('nav.tenders')}
              </Link>
              <Link
                to="/opportunites"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 text-gray-700 font-bold"
              >
                <span className="text-xl">🚀</span>
                {t('nav.opportunities')}
              </Link>

              {isAdminOrModerator(user) && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-indigo-50 text-indigo-700 font-bold"
                >
                  <span className="text-xl">⚙️</span>
                  {t('nav.admin_dashboard')}
                </Link>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 space-y-4">
              {user ? (
                <>
                  <Link
                    to={getProfilePath(user)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-blue-50 text-blue-700 font-bold"
                  >
                    <span className="text-xl">👤</span>
                    {isAdminOrModerator(user) ? t('nav.admin_profile') : t('nav.my_profile')}
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl bg-red-50 text-red-600 font-bold"
                  >
                    <span className="text-xl">🚪</span>
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-4 text-center bg-gray-100 text-gray-900 rounded-2xl font-bold"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-4 text-center bg-primary-600 text-white rounded-2xl font-bold"
                  >
                    {t('nav.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer style={{ backgroundColor: '#0f172a', color: '#fff', paddingTop: '48px', paddingBottom: '32px' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Column 1: Logo & Description */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                {logo ? (
                  <img
                    src={logo.startsWith('http') ? logo : `${BASE_URL}${logo}`}
                    alt="IDHAFA"
                    className="h-10 w-auto object-contain"
                  />
                ) : (
                  <>
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#6366f1' }}>
                      <span className="text-white font-bold text-sm">ID</span>
                    </div>
                    <span className="text-lg font-bold text-white">IDHAFA</span>
                  </>
                )}
              </div>
              <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.7', marginBottom: '20px' }}>
                La plateforme intelligente qui connecte formateurs, organismes et entreprises pour une formation professionnelle d'excellence.
              </p>
              <div className="flex gap-3">
                <a href="mailto:idhafa.com@gmail.com" style={{ color: '#94a3b8', fontSize: '13px' }} className="hover:text-white transition-colors">
                  📧 idhafa.com@gmail.com
                </a>
              </div>
            </div>

            {/* Column 2: Plan du site */}
            <div>
              <h4 style={{ color: '#f1f5f9', fontSize: '15px', fontWeight: 700, marginBottom: '16px' }}>Plan du site</h4>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { to: '/', label: 'Accueil' },
                  { to: '/qui-sommes-nous', label: 'Qui sommes-nous' },
                  { to: '/formations', label: 'Formations' },
                  { to: '/formateurs', label: 'Formateurs' },
                  { to: '/missions', label: 'Missions' },
                  { to: '/appels-offres', label: "Appels d'Offres" },
                  { to: '/opportunites', label: 'Opportunités' },
                  { to: '/conditions-generales', label: 'Conditions Générales' },
                ].map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px', textDecoration: 'none', transition: 'color 0.2s' }}
                    className="hover:text-white"
                  >
                    <span style={{ color: '#eab308', fontSize: '10px' }}>❯</span>
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Column 3: Nos Services */}
            <div>
              <h4 style={{ color: '#f1f5f9', fontSize: '15px', fontWeight: 700, marginBottom: '16px' }}>Nos Services</h4>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { label: 'Délégation de Formateurs' },
                  { label: 'Catalogue de Formations' },
                  { label: 'Appels d\'Offres & Consultations' },
                  { label: 'Missions de Formation' },
                  { label: 'Opportunités de Stage & Emploi' },
                  { label: 'Gestion de Profils Experts' },
                ].map((item, i) => (
                  <div
                    key={i}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: '#94a3b8', fontSize: '13px' }}
                  >
                    <span style={{ color: '#eab308', fontSize: '10px', marginTop: '3px' }}>❯</span>
                    <span>{item.label}</span>
                  </div>
                ))}
              </nav>
            </div>

            {/* Column 4: Espace & Contact */}
            <div>
              <h4 style={{ color: '#f1f5f9', fontSize: '15px', fontWeight: 700, marginBottom: '16px' }}>Espace</h4>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { to: '/login', label: 'Se connecter' },
                  { to: '/register', label: 'Créer un compte' },
                ].map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px', textDecoration: 'none', transition: 'color 0.2s' }}
                    className="hover:text-white"
                  >
                    <span style={{ color: '#eab308', fontSize: '10px' }}>❯</span>
                    {link.label}
                  </Link>
                ))}
              </nav>

              <h4 style={{ color: '#f1f5f9', fontSize: '15px', fontWeight: 700, marginTop: '24px', marginBottom: '16px', textTransform: 'uppercase' }}>Follow Us</h4>
              <div className="flex items-center gap-3">
                {/* LinkedIn */}
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="LinkedIn">
                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                    </svg>
                </a>
                {/* Facebook */}
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="Facebook">
                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                    </svg>
                </a>
                {/* X (Twitter) */}
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="X (Twitter)">
                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                </a>
                {/* Instagram */}
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="Instagram">
                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                </a>
                {/* YouTube */}
                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="YouTube">
                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <CopyrightBar />
    </div>
  );
};

export default Layout;
