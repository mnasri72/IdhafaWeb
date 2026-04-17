import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { heroBannersAPI, contentAPI, eventsAPI, BASE_URL } from '../../services/api';

const ClassicHome = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ trainers: 0, formations: 0, opportunities: 0, tenders: 0, missions: 0, projects: 0, companies: 0 });
    const [displayStats, setDisplayStats] = useState({ trainers: 0, formations: 0, opportunities: 0, tenders: 0, missions: 0, projects: 0, companies: 0 });
    const [banners, setBanners] = useState([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const slideInterval = useRef(null);
    const [contentSections, setContentSections] = useState({});
    const [homeEvents, setHomeEvents] = useState([]);
    const [countdowns, setCountdowns] = useState({});
    const [newestTrainers, setNewestTrainers] = useState([]);
    const [selectedTrainer, setSelectedTrainer] = useState(null);

    // Fetch banners
    useEffect(() => {
        heroBannersAPI.getActive().then(res => {
            setBanners(res.data.banners || []);
        }).catch(() => {});

        contentAPI.getLandingPage().then(res => {
            const sections = {};
            (res.data.sections || []).forEach(s => {
                sections[s.section_key] = s;
            });
            setContentSections(sections);
        }).catch(() => {});

        contentAPI.getStats().then(res => {
            const s = res.data.stats || {};
            setStats({
                trainers: s.trainers || 0,
                formations: s.formations || 0,
                opportunities: s.opportunities || 0,
                tenders: s.tenders || 0,
                missions: s.missions || 0,
                projects: s.projects || 0,
                companies: s.companies || 0
            });
        }).catch(() => {});

        eventsAPI.getActive().then(res => {
            setHomeEvents(res.data.events || []);
        }).catch(() => {});

        contentAPI.getNewestTrainers().then(res => {
            setNewestTrainers(res.data.trainers || []);
        }).catch(() => {});
    }, []);

    // Auto-slide
    const nextSlide = useCallback(() => {
        if (banners.length <= 1) return;
        setIsTransitioning(true);
        setCurrentSlide(prev => (prev + 1) % banners.length);
        setTimeout(() => setIsTransitioning(false), 700);
    }, [banners.length]);

    const prevSlide = useCallback(() => {
        if (banners.length <= 1) return;
        setIsTransitioning(true);
        setCurrentSlide(prev => (prev - 1 + banners.length) % banners.length);
        setTimeout(() => setIsTransitioning(false), 700);
    }, [banners.length]);

    const goToSlide = useCallback((index) => {
        setIsTransitioning(true);
        setCurrentSlide(index);
        setTimeout(() => setIsTransitioning(false), 700);
    }, []);

    useEffect(() => {
        if (banners.length <= 1) return;
        slideInterval.current = setInterval(nextSlide, 5000);
        return () => clearInterval(slideInterval.current);
    }, [banners.length, nextSlide]);

    const resetAutoSlide = () => {
        clearInterval(slideInterval.current);
        if (banners.length > 1) {
            slideInterval.current = setInterval(nextSlide, 5000);
        }
    };

    // Countdown timer logic
    useEffect(() => {
        if (homeEvents.length === 0) return;
        const timer = setInterval(() => {
            const now = new Date().getTime();
            const newCountdowns = {};
            homeEvents.forEach(evt => {
                if (evt.end_date) {
                    const target = new Date(evt.end_date).getTime();
                    const diff = target - now;
                    if (diff > 0) {
                        newCountdowns[evt.id] = {
                            days: Math.floor(diff / (1000 * 60 * 60 * 24)),
                            hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
                            minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
                            seconds: Math.floor((diff % (1000 * 60)) / 1000)
                        };
                    } else {
                        newCountdowns[evt.id] = null; // expired
                    }
                }
            });
            setCountdowns(newCountdowns);
        }, 1000);
        return () => clearInterval(timer);
    }, [homeEvents]);

    // Animated counting effect for stats
    useEffect(() => {
        const duration = 1500;
        const steps = 40;
        const interval = duration / steps;
        let step = 0;
        const timer = setInterval(() => {
            step++;
            const progress = step / steps;
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplayStats({
                trainers: Math.round(stats.trainers * eased),
                formations: Math.round(stats.formations * eased),
                opportunities: Math.round(stats.opportunities * eased),
                tenders: Math.round(stats.tenders * eased),
                missions: Math.round(stats.missions * eased),
                projects: Math.round(stats.projects * eased),
                companies: Math.round(stats.companies * eased),
            });
            if (step >= steps) clearInterval(timer);
        }, interval);
        return () => clearInterval(timer);
    }, [stats]);

    // Scroll reveal with Intersection Observer
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('revealed');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );

        const timer = setTimeout(() => {
            document.querySelectorAll('.scroll-reveal, .scroll-reveal-stagger').forEach(el => {
                observer.observe(el);
            });
        }, 100);

        return () => {
            clearTimeout(timer);
            observer.disconnect();
        };
    }, []);

    const getImageUrl = (url) => {
        if (!url) return null;
        return url.startsWith('http') ? url : `${BASE_URL}${url}`;
    };

    // Default gradient banners when no image is uploaded
    const defaultGradients = [
        'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #a855f7 100%)',
        'linear-gradient(135deg, #0ea5e9 0%, #6366f1 50%, #8b5cf6 100%)',
        'linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #6366f1 100%)',
    ];

    return (
        <div className="classic-home bg-white">
            {/* ═══════════════════ HERO BANNER CAROUSEL ═══════════════════ */}
            <section className="classic-carousel-wrapper" style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
                <div
                    className="classic-carousel-track"
                    style={{
                        display: 'flex',
                        width: `${Math.max(banners.length, 1) * 100}%`,
                        transform: `translateX(-${currentSlide * (100 / Math.max(banners.length, 1))}%)`,
                        transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                >
                    {(banners.length > 0 ? banners : [
                        { id: 0, title: "L'annuaire intelligent des formateurs professionnels", subtitle: 'Connectez-vous aux meilleurs experts et développez vos compétences', button_text: 'Explorer les formations', button_link: '/formations', image_url: '' }
                    ]).map((banner, index) => (
                        <div
                            key={banner.id || index}
                            className="classic-carousel-slide"
                            style={{
                                width: `${100 / Math.max(banners.length, 1)}%`,
                                minHeight: '480px',
                                position: 'relative',
                                flexShrink: 0,
                            }}
                        >
                            {/* Background */}
                            {banner.image_url ? (
                                <img
                                    src={getImageUrl(banner.image_url)}
                                    alt={banner.title || `Banner ${index + 1}`}
                                    style={{
                                        position: 'absolute',
                                        inset: 0,
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                    }}
                                />
                            ) : (
                                <div
                                    style={{
                                        position: 'absolute',
                                        inset: 0,
                                        background: defaultGradients[index % defaultGradients.length],
                                    }}
                                />
                            )}
                            {/* Overlay */}
                            <div
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: banner.image_url
                                        ? 'linear-gradient(to right, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.1) 100%)'
                                        : 'linear-gradient(to right, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.05) 100%)',
                                }}
                            />
                            {/* Content */}
                            <div
                                style={{
                                    position: 'relative',
                                    zIndex: 10,
                                    display: 'flex',
                                    alignItems: 'center',
                                    height: '100%',
                                    padding: '0 clamp(1.5rem, 5vw, 6rem)',
                                }}
                            >
                                <div style={{ maxWidth: '680px' }}>
                                    {banner.title && (
                                        <h1
                                            style={{
                                                fontSize: 'clamp(1.75rem, 4vw, 3rem)',
                                                fontWeight: 800,
                                                color: '#fff',
                                                lineHeight: 1.15,
                                                marginBottom: '1rem',
                                                textShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                            }}
                                        >
                                            {banner.title}
                                        </h1>
                                    )}
                                    {banner.subtitle && (
                                        <p
                                            style={{
                                                fontSize: 'clamp(0.95rem, 1.5vw, 1.25rem)',
                                                color: 'rgba(255,255,255,0.9)',
                                                lineHeight: 1.6,
                                                marginBottom: '2rem',
                                                maxWidth: '520px',
                                            }}
                                        >
                                            {banner.subtitle}
                                        </p>
                                    )}
                                    {banner.button_text && banner.button_link && (
                                        <Link
                                            to={banner.button_link}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                padding: '14px 32px',
                                                background: '#6366f1',
                                                color: '#fff',
                                                fontWeight: 700,
                                                fontSize: '0.95rem',
                                                borderRadius: '12px',
                                                textDecoration: 'none',
                                                boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                                                transition: 'all 0.3s ease',
                                            }}
                                            onMouseOver={(e) => {
                                                e.currentTarget.style.background = '#4f46e5';
                                                e.currentTarget.style.transform = 'translateY(-2px)';
                                                e.currentTarget.style.boxShadow = '0 6px 20px rgba(99,102,241,0.5)';
                                            }}
                                            onMouseOut={(e) => {
                                                e.currentTarget.style.background = '#6366f1';
                                                e.currentTarget.style.transform = 'translateY(0)';
                                                e.currentTarget.style.boxShadow = '0 4px 14px rgba(99,102,241,0.4)';
                                            }}
                                        >
                                            {banner.button_text}
                                            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Arrow Controls */}
                {banners.length > 1 && (
                    <>
                        <button
                            onClick={() => { prevSlide(); resetAutoSlide(); }}
                            className="classic-carousel-arrow classic-carousel-arrow-left"
                            aria-label="Previous slide"
                        >
                            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <button
                            onClick={() => { nextSlide(); resetAutoSlide(); }}
                            className="classic-carousel-arrow classic-carousel-arrow-right"
                            aria-label="Next slide"
                        >
                            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </>
                )}

                {/* Dot Indicators */}
                {banners.length > 1 && (
                    <div className="classic-carousel-dots">
                        {banners.map((_, index) => (
                            <button
                                key={index}
                                onClick={() => { goToSlide(index); resetAutoSlide(); }}
                                className={`classic-carousel-dot ${currentSlide === index ? 'active' : ''}`}
                                aria-label={`Go to slide ${index + 1}`}
                            />
                        ))}
                    </div>
                )}
            </section>

            {/* ═══════════════════ STATS BAR ═══════════════════ */}
            <section style={{ borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-8 scroll-reveal-stagger">
                        {[
                            { icon: '👥', value: displayStats.trainers, label: 'Formateurs' },
                            { icon: '📚', value: displayStats.formations, label: 'Formations' },
                            { icon: '💼', value: displayStats.opportunities, label: 'Opportunités' },
                            { icon: '📋', value: displayStats.tenders, label: 'Appels d\'Offres' },
                            { icon: '🎯', value: displayStats.missions, label: 'Missions' },
                        ].map((stat, i) => (
                            <div key={i} className="flex items-center gap-3 group cursor-default">
                                <div
                                    className="w-12 h-12 rounded-xl flex items-center justify-center text-lg transition-transform duration-300 group-hover:scale-110"
                                    style={{ backgroundColor: '#ede9fe', color: '#6366f1' }}
                                >
                                    {stat.icon}
                                </div>
                                <div>
                                    <div className="text-xl font-bold text-gray-900">{stat.value.toLocaleString('fr-FR')}+</div>
                                    <div className="text-xs text-gray-500 font-medium">{stat.label}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ═══════════════════ NEWEST TRAINERS ═══════════════════ */}
            {newestTrainers.length > 0 && (
                <section style={{ backgroundColor: '#f8fafc' }}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
                        <div className="flex items-center justify-between mb-10">
                            <div>
                                <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Nos Nouveaux Formateurs</h2>
                                <p className="text-gray-500 text-sm mt-1">Découvrez les derniers formateurs qui ont rejoint notre plateforme</p>
                            </div>
                            <Link
                                to="/formateurs"
                                className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border-2 transition-all duration-300 hover:-translate-y-0.5"
                                style={{ borderColor: '#6366f1', color: '#6366f1' }}
                            >
                                Voir tous
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {newestTrainers.map(trainer => (
                                <div
                                    key={trainer.id}
                                    className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100"
                                >
                                    {/* Top color accent */}
                                    <div style={{ height: '4px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #a78bfa)' }} />
                                    <div className="p-6">
                                        <div className="flex items-start gap-4">
                                            {/* Avatar */}
                                            <div className="flex-shrink-0">
                                                {trainer.photo_url ? (
                                                    <img
                                                        src={trainer.photo_url.startsWith('http') ? trainer.photo_url : `${BASE_URL}${trainer.photo_url}`}
                                                        alt={`${trainer.first_name} ${trainer.last_name}`}
                                                        className="w-16 h-16 rounded-full object-cover border-2"
                                                        style={{ borderColor: '#e0e7ff' }}
                                                    />
                                                ) : (
                                                    <div
                                                        className="w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold text-white"
                                                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                                                    >
                                                        {(trainer.first_name?.[0] || '')}{(trainer.last_name?.[0] || '')}
                                                    </div>
                                                )}
                                            </div>
                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-base font-bold text-gray-900 truncate">
                                                    {trainer.first_name} {trainer.last_name}
                                                </h3>
                                                {trainer.city && (
                                                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                                        {trainer.city}
                                                    </p>
                                                )}
                                            </div>
                                            {/* NEW badge */}
                                            <span
                                                className="flex-shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                                                style={{ background: '#dcfce7', color: '#16a34a' }}
                                            >
                                                Nouveau
                                            </span>
                                        </div>
                                        {/* Bio / Specialties */}
                                        <div className="mt-4">
                                            {trainer.bio ? (
                                                <p className="text-sm text-gray-600 line-clamp-2" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                    {trainer.bio}
                                                </p>
                                            ) : trainer.specialties && trainer.specialties.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {(Array.isArray(trainer.specialties) ? trainer.specialties : []).slice(0, 3).map((s, i) => (
                                                        <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-medium" style={{ background: '#f0f0ff', color: '#6366f1' }}>
                                                            {s}
                                                        </span>
                                                    ))}
                                                    {(Array.isArray(trainer.specialties) ? trainer.specialties : []).length > 3 && (
                                                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500">
                                                            +{trainer.specialties.length - 3}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-400 italic">Formateur professionnel</p>
                                            )}
                                        </div>
                                        {/* CTA */}
                                        <button
                                            onClick={() => setSelectedTrainer(trainer)}
                                            className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 hover:shadow-md"
                                            style={{ background: '#f0f0ff', color: '#6366f1' }}
                                        >
                                            Voir le profil
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* Mobile view all */}
                        <div className="mt-6 text-center sm:hidden">
                            <Link
                                to="/formateurs"
                                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border-2 transition-all"
                                style={{ borderColor: '#6366f1', color: '#6366f1' }}
                            >
                                Voir tous les formateurs
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            {/* ═══════════════════ ECOSYSTEM SECTION ═══════════════════ */}
            <section className="bg-white py-20 px-4 overflow-hidden relative">
                {/* Background decorative elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-32 -mt-32 opacity-50 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-50 rounded-full -ml-32 -mb-32 opacity-50 blur-3xl"></div>

                <div className="max-w-7xl mx-auto relative">
                    {/* Header */}
                    <div className="text-center mb-20 scroll-reveal">
                        <span className="inline-block py-1 px-4 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold uppercase tracking-widest mb-4">
                            Notre Écosystème
                        </span>
                        <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-6 tracking-tight">
                            Optimisez vos Formations avec <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Idhafa</span>
                        </h2>
                        <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
                            Une synergie intelligente qui connecte les meilleurs formateurs, les entreprises en quête d'excellence et les organismes de formation innovants.
                        </p>
                    </div>

                    {/* Hierarchical Structure */}
                    <div className="relative">
                        {/* Central Hub with Logo */}
                        <div className="flex justify-center mb-16 relative z-10 transition-transform duration-500 hover:scale-105">
                            <div className="w-28 h-28 rounded-full bg-white border-8 border-indigo-50 shadow-[0_20px_50px_rgba(99,102,241,0.2)] flex items-center justify-center relative">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-black text-3xl shadow-lg transform rotate-12 transition-transform group-hover:rotate-0">
                                    i
                                </div>
                                {/* Ripple effect animation */}
                                <div className="absolute inset-0 rounded-full border border-indigo-200 animate-ping opacity-20"></div>
                                
                                {/* Connecting Lines (Desktop only) */}
                                <div className="hidden lg:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[500px] -z-10 opacity-40">
                                    <svg width="100%" height="100%" viewBox="0 0 1000 500" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ strokeDasharray: '8 8' }}>
                                        <path d="M500 80 L500 120 Q500 180 200 180 L200 240" stroke="#6366f1" strokeWidth="2" />
                                        <path d="M500 80 L500 240" stroke="#8b5cf6" strokeWidth="2" />
                                        <path d="M500 80 L500 180 Q500 180 800 180 L800 240" stroke="#4f46e5" strokeWidth="2" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* Pillars Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 relative z-10">
                            {/* Pillar 1: Formateurs */}
                            <div className="scroll-reveal from-left group">
                                <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-2xl p-6 text-center shadow-xl mb-6 transform transition-all group-hover:-translate-y-2">
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                    </div>
                                    <h3 className="text-xl font-bold uppercase tracking-wider">Formateurs</h3>
                                    <p className="text-indigo-100 text-xs mt-1">Plateforme de Gestion & Opportunités</p>
                                </div>
                                <div className="space-y-4 px-2">
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-indigo-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-indigo-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Trouvez des Missions Directes</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-indigo-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-indigo-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Profil Premium & Visibilité</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-indigo-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-indigo-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Networking & Collaboration</p>
                                    </div>
                                </div>
                            </div>

                            {/* Pillar 2: Entreprises */}
                            <div className="scroll-reveal delay-2 group">
                                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl p-6 text-center shadow-xl mb-6 transform transition-all group-hover:-translate-y-2">
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                    </div>
                                    <h3 className="text-xl font-bold uppercase tracking-wider">Entreprises</h3>
                                    <p className="text-purple-100 text-xs mt-1">Sourcing d'Experts & Recrutement</p>
                                </div>
                                <div className="space-y-4 px-2">
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-purple-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-purple-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Accès aux Meilleurs Experts</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-purple-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-purple-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Gain de Temps (Sourcing Simple)</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-purple-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-purple-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Gestion Centralisée des Besoins</p>
                                    </div>
                                </div>
                            </div>

                            {/* Pillar 3: Organismes */}
                            <div className="scroll-reveal from-right delay-4 group">
                                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl p-6 text-center shadow-xl mb-6 transform transition-all group-hover:-translate-y-2">
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                                    </div>
                                    <h3 className="text-xl font-bold uppercase tracking-wider">Organismes</h3>
                                    <p className="text-blue-100 text-xs mt-1">Experts Certifiés CNFCPP</p>
                                </div>
                                <div className="space-y-4 px-2">
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-blue-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-blue-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Collaboration Experts CNFCPP</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-blue-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-blue-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Déploiement National Facile</p>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 hover:border-blue-200 transition-all hover:shadow-md flex items-center gap-4 group/card">
                                        <div className="w-2 h-2 rounded-full bg-blue-400 group-hover/card:scale-150 transition-transform"></div>
                                        <p className="text-gray-700 font-bold text-sm">Gestion des Missions d'Offres</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ ORGANISME SECTION ═══════════════════ */}
            <section className="bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <div className="order-2 md:order-1 scroll-reveal from-left">
                            <div className="w-full h-80 rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)' }}>
                                {contentSections.organisme?.image_url ? (
                                    <img
                                        src={getImageUrl(contentSections.organisme.image_url)}
                                        alt="Organisme de Formation"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                                            <svg className="w-10 h-10" style={{ color: '#6366f1' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                        </div>
                                        <span className="text-sm text-gray-400 font-medium">Organisme de Formation</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="order-1 md:order-2 scroll-reveal from-right delay-2">
                            <div style={{ display: 'inline-block', padding: '6px 16px', background: '#ede9fe', borderRadius: '50px', fontSize: '0.8rem', fontWeight: 600, color: '#6366f1', marginBottom: '16px' }}>
                                Pour les Organismes
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
                                Vous êtes un Organisme de Formation ?
                            </h2>
                            <p style={{ color: '#6366f1', fontWeight: 600, marginBottom: '16px', fontSize: '1rem' }}>
                                Trouvez et collaborez avec des Formateurs & Experts certifiés CNFCPP
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-6">
                                Développez vos actions de formation en toute simplicité grâce à une
                                plateforme nationale dédiée à la collaboration entre organismes,
                                formateurs et experts.
                            </p>
                            <ul className="space-y-3 mb-8">
                                {[
                                    'Accédez à des formateurs CNFCPP',
                                    'Proposez des missions et des opportunités de formation',
                                    'Collaborez efficacement avec des experts qualifiés',
                                    'Gérez gratuitement vos actions de formation',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                                        <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                                            <svg className="w-3.5 h-3.5" style={{ color: '#6366f1' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                        </div>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                to="/formateurs"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                                style={{ backgroundColor: '#6366f1' }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                Rechercher des formateurs
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ FORMATEUR SECTION ═══════════════════ */}
            <section style={{ backgroundColor: '#f8fafc' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <div className="scroll-reveal from-right">
                            <div style={{ display: 'inline-block', padding: '6px 16px', background: '#dcfce7', borderRadius: '50px', fontSize: '0.8rem', fontWeight: 600, color: '#16a34a', marginBottom: '16px' }}>
                                Pour les Formateurs
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
                                Vous êtes Formateur ou Expert ?
                            </h2>
                            <p style={{ color: '#16a34a', fontWeight: 600, marginBottom: '16px', fontSize: '1rem' }}>
                                Rejoignez un réseau national de formateurs et d'experts qualifiés
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-6">
                                Des entreprises et organismes de formation recherchent activement des
                                formateurs pour des missions ponctuelles, continues ou sur-mesure,
                                partout sur le territoire.
                            </p>
                            <ul className="space-y-3 mb-8">
                                {[
                                    'Mettez en avant vos compétences professionnelles',
                                    'Proposez vos thèmes et programmes de formation',
                                    'Accédez aux opportunités proposées par les organismes',
                                    'Collaborez directement avec des entreprises',
                                    'Recevez des invitations pour des missions de formation',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                                        <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                                            <svg className="w-3.5 h-3.5" style={{ color: '#16a34a' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                        </div>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                to="/missions"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                                style={{ backgroundColor: '#16a34a' }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                Rechercher des missions
                            </Link>
                        </div>
                        <div className="hidden md:block scroll-reveal from-left delay-2">
                            <div className="w-full h-80 rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' }}>
                                {contentSections.trainer?.image_url ? (
                                    <img
                                        src={getImageUrl(contentSections.trainer.image_url)}
                                        alt="Formateur Expert"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                                            <svg className="w-10 h-10" style={{ color: '#16a34a' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                        </div>
                                        <span className="text-sm text-gray-400 font-medium">Formateur Expert</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ FORMATION SECTION ═══════════════════ */}
            <section className="bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <div className="order-2 md:order-1 scroll-reveal from-left">
                            <div className="w-full h-80 rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' }}>
                                {contentSections.formation?.image_url ? (
                                    <img
                                        src={getImageUrl(contentSections.formation.image_url)}
                                        alt="Catalogue de Formations"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                                            <svg className="w-10 h-10" style={{ color: '#d97706' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                                        </div>
                                        <span className="text-sm text-gray-500 font-medium">Catalogue de Formations</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="order-1 md:order-2 scroll-reveal from-right delay-2">
                            <div style={{ display: 'inline-block', padding: '6px 16px', background: '#fef3c7', borderRadius: '50px', fontSize: '0.8rem', fontWeight: 600, color: '#d97706', marginBottom: '16px' }}>
                                Formations
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                                Vous recherchez une formation adaptée à vos besoins ?
                            </h2>
                            <p className="text-gray-600 text-sm leading-relaxed mb-4">
                                Accédez à un large catalogue de formations continues et à la carte,
                                conçues et publiées par des organismes de formation qualifiés.
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-8">
                                Que vous soyez un particulier, une entreprise, une institution publique ou
                                privée, ou un indépendant, vous pouvez rechercher, comparer et parcourir
                                des formations adaptées à vos objectifs professionnels.
                            </p>
                            <Link
                                to="/formations"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                                style={{ backgroundColor: '#d97706' }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                Explorer les formations disponibles
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ APPEL D'OFFRES SECTION ═══════════════════ */}
            <section style={{ backgroundColor: '#f8fafc' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <div className="scroll-reveal from-right">
                            <div style={{ display: 'inline-block', padding: '6px 16px', background: '#fee2e2', borderRadius: '50px', fontSize: '0.8rem', fontWeight: 600, color: '#dc2626', marginBottom: '16px' }}>
                                Appels d'Offres
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                                Appel d'Offres
                            </h2>
                            <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '16px', fontSize: '0.95rem' }}>
                                Centralisez vos appels d'offres - consultez, publiez, collaborez.
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-3">
                                Accédez à une large base d'appels d'offres et de consultations, et publiez
                                gratuitement vos propres besoins en formation, services ou projets.
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-8">
                                Un service complet pour entreprises et organismes, rapide et entièrement
                                dématérialisé.
                            </p>
                            <Link
                                to="/appels-offres"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                                style={{ backgroundColor: '#dc2626' }}
                            >
                                Consulter les appels d'offres
                            </Link>
                        </div>
                        <div className="hidden md:block scroll-reveal from-left delay-2">
                            <div className="w-full h-80 rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)' }}>
                                {contentSections.tenders?.image_url ? (
                                    <img
                                        src={getImageUrl(contentSections.tenders.image_url)}
                                        alt="Appels d'offres"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                                            <svg className="w-10 h-10" style={{ color: '#dc2626' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                        </div>
                                        <span className="text-sm text-gray-400 font-medium">Appels d'Offres</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ MISSIONS SECTION ═══════════════════ */}
            <section className="bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <div className="order-2 md:order-1 scroll-reveal from-left">
                            <div className="w-full h-80 rounded-2xl overflow-hidden shadow-lg" style={{ background: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)' }}>
                                {contentSections.missions?.image_url ? (
                                    <img
                                        src={getImageUrl(contentSections.missions.image_url)}
                                        alt="Missions de Formation"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#a5f3fc', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                                            <svg className="w-10 h-10" style={{ color: '#0891b2' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                        </div>
                                        <span className="text-sm text-gray-400 font-medium">Missions de Formation</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="order-1 md:order-2 scroll-reveal from-right delay-2">
                            <div style={{ display: 'inline-block', padding: '6px 16px', background: '#ecfeff', borderRadius: '50px', fontSize: '0.8rem', fontWeight: 600, color: '#0891b2', marginBottom: '16px' }}>
                                Missions
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
                                Missions de Formation
                            </h2>
                            <p style={{ color: '#0891b2', fontWeight: 600, marginBottom: '16px', fontSize: '1rem' }}>
                                Trouvez ou proposez des missions adaptées à vos compétences
                            </p>
                            <p className="text-gray-600 text-sm leading-relaxed mb-4">
                                Les organismes de formation publient des missions pour des formateurs
                                qualifiés. Que vous soyez un formateur expérimenté ou un organisme à la
                                recherche de talents, notre plateforme facilite la mise en relation.
                            </p>
                            <ul className="space-y-3 mb-8">
                                {[
                                    'Publiez et gérez vos missions de formation',
                                    'Trouvez des formateurs qualifiés pour vos besoins',
                                    'Postulez directement aux missions disponibles',
                                    'Collaborez efficacement avec des organismes',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                                        <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#ecfeff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                                            <svg className="w-3.5 h-3.5" style={{ color: '#0891b2' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                        </div>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                to="/missions"
                                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                                style={{ backgroundColor: '#0891b2' }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                Explorer les missions
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ COMMENT ÇA MARCHE ═══════════════════ */}
            <section style={{ background: '#ffffff', position: 'relative', overflow: 'hidden' }}>
                {/* Decorative glow */}
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '800px', height: '800px', background: 'radial-gradient(circle, rgba(238,242,255,0.7) 0%, transparent 70%)', pointerEvents: 'none' }}></div>

                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8" style={{ paddingTop: '5rem', paddingBottom: '5rem', position: 'relative', zIndex: 1 }}>
                    {/* Header */}
                    <div className="text-center" style={{ marginBottom: '3.5rem' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 20px', borderRadius: '50px', background: '#eef2ff', color: '#4338ca', fontWeight: 700, fontSize: '0.85rem', marginBottom: '20px' }}>
                            <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            Simple & Rapide
                        </div>
                        <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800, color: '#111827', marginBottom: '16px', lineHeight: 1.15 }}>
                            Comment ça marche sur <span style={{ color: '#6366f1' }}>Idhafa</span> ?
                        </h2>
                        <div style={{ width: '64px', height: '4px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', borderRadius: '100px', margin: '0 auto 16px' }}></div>
                        <p style={{ color: '#6b7280', maxWidth: '580px', margin: '0 auto', fontSize: '1rem', lineHeight: 1.7 }}>
                            En 4 étapes simples, accédez à un réseau de formateurs qualifiés et développez vos projets de formation.
                        </p>
                    </div>

                    {/* Steps Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', position: 'relative' }}>
                        {/* Connecting line (visual) */}
                        <div className="hidden md:block" style={{ position: 'absolute', top: '56px', left: '12.5%', right: '12.5%', height: '2px', background: 'linear-gradient(90deg, #e0e7ff, #a5b4fc, #818cf8, #a5b4fc, #e0e7ff)' }}></div>

                        {[
                            { step: '01', title: 'Inscrivez-vous', desc: "Créez votre compte gratuitement en tant que formateur, entreprise ou organisme.", color: '#6366f1', bg: '#eef2ff', iconPath: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z' },
                            { step: '02', title: 'Trouvez un Expert', desc: "Parcourez notre annuaire de formateurs qualifiés et trouvez l'expert idéal.", color: '#8b5cf6', bg: '#f5f3ff', iconPath: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
                            { step: '03', title: 'Collaborez', desc: "Envoyez des demandes de collaboration, échangez via le chat et planifiez vos projets.", color: '#0ea5e9', bg: '#f0f9ff', iconPath: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
                            { step: '04', title: 'Réussissez', desc: "Développez vos compétences, publiez vos formations et faites grandir votre réseau.", color: '#10b981', bg: '#ecfdf5', iconPath: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z' },
                        ].map((item, i) => (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                                {/* Icon */}
                                <div style={{
                                    position: 'relative',
                                    width: '80px', height: '80px',
                                    borderRadius: '20px',
                                    background: item.bg,
                                    border: `2px solid ${item.color}25`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginBottom: '20px',
                                    transition: 'transform 0.3s, box-shadow 0.3s',
                                }}>
                                    <svg style={{ width: '32px', height: '32px', color: item.color }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.iconPath} />
                                    </svg>
                                    {/* Step badge */}
                                    <div style={{
                                        position: 'absolute', top: '-8px', right: '-8px',
                                        width: '26px', height: '26px', borderRadius: '50%',
                                        background: item.color, color: '#fff',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '0.65rem', fontWeight: 900,
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                    }}>
                                        {item.step}
                                    </div>
                                </div>
                                {/* Title */}
                                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', marginBottom: '6px' }}>{item.title}</h3>
                                {/* Desc */}
                                <p style={{ fontSize: '0.85rem', color: '#6b7280', lineHeight: 1.6, maxWidth: '220px' }}>{item.desc}</p>
                            </div>
                        ))}
                    </div>

                    {/* CTA */}
                    <div className="text-center" style={{ marginTop: '3.5rem' }}>
                        <Link
                            to="/register"
                            className="inline-flex items-center gap-2"
                            style={{
                                padding: '14px 32px',
                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                color: '#fff', fontSize: '0.9rem', fontWeight: 700,
                                borderRadius: '12px',
                                boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
                                transition: 'all 0.3s',
                            }}
                        >
                            Commencer Gratuitement
                            <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                        </Link>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ EVENTS SECTION ═══════════════════ */}
            {homeEvents.length > 0 && (
                <section style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 50%, #f5f3ff 100%)', position: 'relative', overflow: 'hidden' }}>
                    {/* Subtle grid pattern overlay */}
                    <div style={{
                        position: 'absolute', inset: 0, opacity: 0.4,
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c7d2fe' fill-opacity='0.3'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }} />
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20" style={{ position: 'relative', zIndex: 1 }}>
                        {homeEvents.map(evt => (
                            <div key={evt.id} style={{
                                display: 'grid',
                                gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)',
                                gap: '3rem',
                                alignItems: 'center',
                                marginBottom: homeEvents.length > 1 ? '3rem' : 0,
                            }}>
                                {/* Left: Event Content */}
                                <div>
                                    {evt.label && (
                                        <div style={{
                                            display: 'inline-block',
                                            padding: '5px 14px',
                                            borderRadius: '50px',
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            textTransform: 'uppercase',
                                            letterSpacing: '1.5px',
                                            color: evt.badge_color || '#6366f1',
                                            background: `${evt.badge_color || '#6366f1'}15`,
                                            border: `1px solid ${evt.badge_color || '#6366f1'}30`,
                                            marginBottom: '16px',
                                        }}>
                                            {evt.label}
                                        </div>
                                    )}
                                    <h2 style={{
                                        fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                                        fontWeight: 800,
                                        color: '#111827',
                                        lineHeight: 1.2,
                                        marginBottom: '12px',
                                    }}>
                                        {evt.title}
                                    </h2>
                                    {evt.description && (
                                        <p style={{
                                            fontSize: '0.95rem',
                                            color: '#6b7280',
                                            lineHeight: 1.7,
                                            marginBottom: '24px',
                                            maxWidth: '540px',
                                        }}>
                                            {evt.description}
                                        </p>
                                    )}

                                    {/* Countdown Timer */}
                                    {evt.end_date && countdowns[evt.id] && (
                                        <div style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0',
                                            background: '#ffffff',
                                            borderRadius: '16px',
                                            padding: '14px 20px',
                                            boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(99,102,241,0.08)',
                                            border: '1px solid #e5e7eb',
                                        }}>
                                            {evt.end_date && (
                                                <div style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    paddingRight: '16px',
                                                    borderRight: '1px solid #e5e7eb',
                                                    marginRight: '16px',
                                                }}>
                                                    <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</span>
                                                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#374151', marginTop: '2px' }}>
                                                        {new Date(evt.end_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                                    </span>
                                                </div>
                                            )}
                                            {[
                                                { val: countdowns[evt.id].days, label: 'Jours' },
                                                { val: countdowns[evt.id].hours, label: 'H' },
                                                { val: countdowns[evt.id].minutes, label: 'Min' },
                                                { val: countdowns[evt.id].seconds, label: 'Sec' },
                                            ].map((unit, i) => (
                                                <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                                                    <div style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                        minWidth: '42px',
                                                    }}>
                                                        <span style={{
                                                            fontSize: '1.5rem',
                                                            fontWeight: 800,
                                                            color: '#111827',
                                                            fontVariantNumeric: 'tabular-nums',
                                                            lineHeight: 1,
                                                        }}>
                                                            {String(unit.val).padStart(2, '0')}
                                                        </span>
                                                        <span style={{ fontSize: '0.55rem', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>
                                                            {unit.label}
                                                        </span>
                                                    </div>
                                                    {i < 3 && (
                                                        <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#d1d5db', margin: '0 4px', marginBottom: '12px' }}>:</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Expired message */}
                                    {evt.end_date && countdowns[evt.id] === null && (
                                        <div style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            padding: '10px 20px',
                                            background: '#fef2f2',
                                            border: '1px solid #fecaca',
                                            borderRadius: '12px',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#dc2626',
                                        }}>
                                            ⏰ Cet événement est terminé
                                        </div>
                                    )}
                                </div>

                                {/* Right: CTA Card */}
                                <div style={{
                                    background: '#ffffff',
                                    borderRadius: '20px',
                                    padding: '32px',
                                    boxShadow: '0 4px 24px rgba(99,102,241,0.08), 0 1px 4px rgba(0,0,0,0.04)',
                                    border: '1px solid #e0e7ff',
                                    textAlign: 'center',
                                }}>
                                    {evt.badge_text && (
                                        <div style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            marginBottom: '16px',
                                            fontSize: '0.85rem',
                                            color: '#6b7280',
                                        }}>
                                            <span>✨</span>
                                            <span>{evt.badge_text}</span>
                                        </div>
                                    )}
                                    {evt.button_text && evt.button_link && (
                                        <Link
                                            to={evt.button_link}
                                            style={{
                                                display: 'block',
                                                width: '100%',
                                                padding: '16px 24px',
                                                background: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
                                                color: '#fff',
                                                fontWeight: 700,
                                                fontSize: '0.95rem',
                                                borderRadius: '14px',
                                                textDecoration: 'none',
                                                textAlign: 'center',
                                                boxShadow: '0 4px 14px rgba(99,102,241,0.35)',
                                                transition: 'all 0.3s ease',
                                            }}
                                            onMouseOver={(e) => {
                                                e.currentTarget.style.transform = 'translateY(-2px)';
                                                e.currentTarget.style.boxShadow = '0 6px 20px rgba(99,102,241,0.45)';
                                            }}
                                            onMouseOut={(e) => {
                                                e.currentTarget.style.transform = 'translateY(0)';
                                                e.currentTarget.style.boxShadow = '0 4px 14px rgba(99,102,241,0.35)';
                                            }}
                                        >
                                            {evt.button_text}
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ═══════════════════ REJOIGNEZ-NOUS SECTION ═══════════════════ */}
            <section style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e5e7eb' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div className="pr-0 md:pr-8 scroll-reveal from-left">
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
                                Rejoignez-nous
                            </div>
                            <h2 className="text-3xl md:text-3xl font-extrabold text-gray-900 mb-4">
                                Rejoignez l'espace national de formation
                            </h2>
                            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
                                Que vous soyez une entreprise de formation, formateur, entreprise ou participant -
                                votre place est ici. Inscription gratuite et immédiate.
                            </p>
                            <div className="flex flex-wrap gap-4">
                                <Link
                                    to="/register"
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg text-white transition-all duration-300 hover:opacity-90"
                                    style={{ backgroundColor: '#111827' }}
                                >
                                    Créer un compte gratuit
                                    <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                                </Link>
                                <Link
                                    to="/qui-sommes-nous"
                                    className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold rounded-lg text-gray-700 bg-transparent border border-gray-200 transition-all duration-300 hover:bg-gray-50"
                                >
                                    Nous contacter
                                </Link>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 scroll-reveal from-right delay-2">
                            {/* Card 1 */}
                            <Link to="/formations" className="bg-gray-50/50 border border-gray-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-sm hover:bg-gray-50 transition-all">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-100 text-blue-600 flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 mb-1">Formations</h3>
                                    <p className="text-xs text-gray-500">Programmes & sessions</p>
                                </div>
                            </Link>

                            {/* Card 2 */}
                            <Link to="/formateurs" className="bg-gray-50/50 border border-gray-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-sm hover:bg-gray-50 transition-all">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-orange-100 text-orange-600 flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 mb-1">Formateurs</h3>
                                    <p className="text-xs text-gray-500">Profil + missions</p>
                                </div>
                            </Link>

                            {/* Card 3 */}
                            <Link to="/missions" className="bg-gray-50/50 border border-gray-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-sm hover:bg-gray-50 transition-all">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-100 text-emerald-600 flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 mb-1">Missions</h3>
                                    <p className="text-xs text-gray-500">Demandes & suivi</p>
                                </div>
                            </Link>

                            {/* Card 4 */}
                            <Link to="/appels-offres" className="bg-gray-50/50 border border-gray-100 rounded-xl p-5 flex items-start gap-4 hover:shadow-sm hover:bg-gray-50 transition-all">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-purple-100 text-purple-700 flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 mb-1">Appel d'Offre</h3>
                                    <p className="text-xs text-gray-500">Formations + certs</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════════════════ TRAINER MODAL ═══════════════════ */}
            {selectedTrainer && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                        onClick={() => setSelectedTrainer(null)}
                    ></div>
                    
                    {/* Modal Content */}
                    <div className="relative bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        {/* Header Gradient Accent */}
                        <div style={{ height: '6px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #a78bfa)' }} />
                        
                        {/* Close button */}
                        <button 
                            onClick={() => setSelectedTrainer(null)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors z-10"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>

                        <div className="p-6 md:p-8">
                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-6">
                                {/* Avatar */}
                                <div className="flex-shrink-0">
                                    {selectedTrainer.photo_url ? (
                                        <img
                                            src={selectedTrainer.photo_url.startsWith('http') ? selectedTrainer.photo_url : `${BASE_URL}${selectedTrainer.photo_url}`}
                                            alt={`${selectedTrainer.first_name} ${selectedTrainer.last_name}`}
                                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 shadow-sm"
                                            style={{ borderColor: '#e0e7ff' }}
                                        />
                                    ) : (
                                        <div
                                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-sm ring-4 ring-indigo-50"
                                            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                                        >
                                            {(selectedTrainer.first_name?.[0] || '')}{(selectedTrainer.last_name?.[0] || '')}
                                        </div>
                                    )}
                                </div>
                                
                                {/* Info */}
                                <div className="text-center sm:text-left flex-1 mt-2 sm:mt-0">
                                    <div className="inline-block px-3 py-1 mb-2 rounded-full text-[10px] font-bold uppercase tracking-wider" style={{ background: '#dcfce7', color: '#16a34a' }}>
                                        Nouveau Formateur
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">
                                        {selectedTrainer.first_name} {selectedTrainer.last_name}
                                    </h3>
                                    {selectedTrainer.city && (
                                        <p className="text-sm font-medium text-gray-500 flex items-center justify-center sm:justify-start gap-1.5 mt-2">
                                            <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                            {selectedTrainer.city}
                                        </p>
                                    )}
                                </div>
                            </div>
                            
                            <hr className="my-6 border-gray-100" />

                            {/* Details */}
                            <div className="space-y-6">
                                {selectedTrainer.specialties && selectedTrainer.specialties.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">Domaines d'expertise</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {(Array.isArray(selectedTrainer.specialties) ? selectedTrainer.specialties : []).map((s, i) => (
                                                <span key={i} className="px-3 py-1.5 rounded-lg text-xs font-semibold border" style={{ background: '#f8fafc', borderColor: '#e0e7ff', color: '#6366f1' }}>
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                
                                {selectedTrainer.bio ? (
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">À propos</h4>
                                        <p className="text-gray-600 text-sm leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
                                            {selectedTrainer.bio}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-gray-400 text-sm italic py-2">Ce formateur n'a pas encore ajouté de description.</p>
                                )}
                            </div>
                            
                            {/* Actions */}
                            <div className="mt-8 flex gap-3">
                                <button 
                                    onClick={() => {
                                        navigate('/login'); 
                                    }}
                                    className="flex-1 py-3 px-4 rounded-xl text-white font-semibold text-sm transition-all hover:shadow-lg active:scale-[0.98] flex justify-center items-center gap-2"
                                    style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}
                                >
                                    Se connecter pour contacter
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClassicHome;
