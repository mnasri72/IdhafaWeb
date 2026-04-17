import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { isAdmin, isAdminOrModerator, getProfilePath } from '../utils/roleHelpers';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BASE_URL } from '../services/api';
import { useLayout } from '../context/LayoutContext';
import '../classic.css';
import CopyrightBar from './CopyrightBar';
import NotificationBell from './NotificationBell';
import AnnouncementBanner from './AnnouncementBanner';

// Classic page components
import ClassicHome from '../pages/classic/ClassicHome';
import ClassicFormations from '../pages/classic/ClassicFormations';
import ClassicTenders from '../pages/classic/ClassicTenders';
import ClassicTrainers from '../pages/classic/ClassicTrainers';
import ClassicOpportunities from '../pages/classic/ClassicOpportunities';
import ClassicMissions from '../pages/classic/ClassicMissions';

const ClassicLayout = () => {
    const { user, logout, logo } = useAuth();
    const { unreadMessages } = useSocket() || { unreadMessages: {} };
    const { updateLayout } = useLayout();
    const navigate = useNavigate();
    const location = useLocation();
    const { t, i18n } = useTranslation();
    const [cartCount, setCartCount] = useState(0);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Route interception: render classic page components for public pages
    const classicPages = {
        '/': <ClassicHome />,
        '/formations': <ClassicFormations />,
        '/appels-offres': <ClassicTenders />,
        '/formateurs': <ClassicTrainers />,
        '/opportunites': <ClassicOpportunities />,
        '/missions': <ClassicMissions />,
    };

    const currentPage = classicPages[location.pathname] || null;

    useEffect(() => {
        document.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
        document.body.classList.add('classic-mode');
        return () => document.body.classList.remove('classic-mode');
    }, [i18n.language]);

    const updateCartCount = () => {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        setCartCount(cart.length);
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const totalUnread = Object.values(unreadMessages).reduce((a, b) => a + b, 0);

    const navLinks = [
        { to: '/', label: t('nav.home') },
        { to: '/formations', label: t('nav.trainings') },
        { to: '/formateurs', label: t('nav.trainers') },
        { to: '/missions', label: t('nav.missions') },
        { to: '/appels-offres', label: "Appel d'Offre" },
    ];

    return (
        <div className="classic-mode min-h-screen flex flex-col bg-white text-gray-900">
            <AnnouncementBanner />
            {/* Clean Professional Header */}
            <nav className="sticky top-0 z-50 bg-white border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2.5">
                            {logo ? (
                                <img
                                    src={logo.startsWith('http') ? logo : `${BASE_URL}${logo}`}
                                    alt="IDHAFA"
                                    className="h-9 w-auto object-contain"
                                />
                            ) : (
                                <>
                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#6366f1' }}>
                                        <span className="text-white font-bold text-sm">ID</span>
                                    </div>
                                    <span className="text-base font-semibold text-gray-900">IDHAFA</span>
                                </>
                            )}
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden lg:flex items-center gap-1">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg flex items-center gap-1.5"
                                >
                                    {link.to === '/' && (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                                    )}
                                    {link.label}
                                </Link>
                            ))}
                            {isAdminOrModerator(user) && (
                                <Link to="/admin" className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg ml-1">
                                    {t('nav.admin_dashboard')}
                                </Link>
                            )}
                        </div>

                        {/* Right Actions */}
                        <div className="flex items-center gap-3">
                            {user ? (
                                <>
                                    {!isAdmin(user) && (
                                        <Link to="/cart" onClick={updateCartCount} className="relative p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-50">
                                            🛒
                                            {cartCount > 0 && (
                                                <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                                                    {cartCount}
                                                </span>
                                            )}
                                        </Link>
                                    )}

                                    {(user?.role === 'company' || user?.role === 'trainer') && (
                                        <Link to="/chat" className="relative p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-50">
                                            💬
                                            {totalUnread > 0 && (
                                                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                                                    {totalUnread}
                                                </span>
                                            )}
                                        </Link>
                                    )}

                                    {/* Notification Bell */}
                                    <NotificationBell />

                                    <Link to={getProfilePath(user)} className="hidden md:flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-50">
                                        <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs">👤</div>
                                        <span className="text-sm font-medium text-gray-700">{user.name || user.email?.split('@')[0]}</span>
                                    </Link>

                                    <button onClick={handleLogout} className="hidden md:block text-sm font-medium text-gray-500 hover:text-red-600 px-2 py-1">
                                        {t('nav.logout')}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link to="/register" className="text-sm font-medium text-white px-4 py-2 rounded-lg" style={{ backgroundColor: '#6366f1' }}>
                                        S'inscrire
                                    </Link>
                                    <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2">Se connecter</Link>
                                </>
                            )}

                            <button
                                onClick={() => updateLayout('modern')}
                                className="hidden lg:block text-xs font-medium text-gray-400 hover:text-blue-600 border border-gray-200 hover:border-blue-300 px-2.5 py-1.5 rounded-lg"
                            >
                                ✨ Moderne
                            </button>

                            <button
                                onClick={() => setMobileMenuOpen(true)}
                                className="lg:hidden p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                                aria-label="Menu"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-[100]">
                    <div className="absolute inset-0 bg-black/20" onClick={() => setMobileMenuOpen(false)} />
                    <div className="absolute top-0 right-0 h-full w-72 bg-white shadow-xl flex flex-col">
                        <div className="p-4 flex justify-between items-center border-b border-gray-100">
                            <span className="text-sm font-semibold text-gray-500">Menu</span>
                            <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto py-2">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    {link.label}
                                </Link>
                            ))}
                            {isAdminOrModerator(user) && (
                                <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-blue-600">
                                    {t('nav.admin_dashboard')}
                                </Link>
                            )}
                        </div>
                        <div className="p-4 border-t border-gray-100 space-y-2">
                            <button onClick={() => { updateLayout('modern'); setMobileMenuOpen(false); }} className="w-full py-2.5 text-sm font-medium text-gray-500 bg-gray-50 rounded-lg">
                                ✨ Version Moderne
                            </button>
                            {user ? (
                                <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="w-full py-2.5 text-sm font-medium text-red-600 bg-red-50 rounded-lg">
                                    {t('nav.logout')}
                                </button>
                            ) : (
                                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="block w-full py-2.5 text-center text-sm font-medium text-white bg-blue-600 rounded-lg">
                                    {t('nav.login')}
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content - render classic pages or fallback to Outlet */}
            <main className="flex-1">
                {currentPage || <Outlet />}
            </main>

            {/* Footer */}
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

                        {/* Column 4: Contact & Espace */}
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

                            <h4 style={{ color: '#f1f5f9', fontSize: '15px', fontWeight: 700, marginTop: '24px', marginBottom: '16px', textTransform: 'uppercase' }}>Suivez-nous</h4>
                            <div className="flex items-center gap-3">
                                {/* LinkedIn */}
                                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="LinkedIn">
                                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                    </svg>
                                </a>
                                {/* Facebook */}
                                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="Facebook">
                                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                                    </svg>
                                </a>
                                {/* X (Twitter) */}
                                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="X (Twitter)">
                                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                    </svg>
                                </a>
                                {/* Instagram */}
                                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="Instagram">
                                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                                    </svg>
                                </a>
                                {/* YouTube */}
                                <a href="#" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-[10px] bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center text-white" aria-label="YouTube">
                                    <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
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

export default ClassicLayout;
