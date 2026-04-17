import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import { useToast } from '../components/ToastContext';
import api, { trainersAPI, collaborationAPI, BASE_URL } from '../services/api';

const FormateurDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { layoutType } = useLayout();
    const isClassic = layoutType === 'classic';
    const toast = useToast();

    const [trainer, setTrainer] = useState(null);
    const [trainings, setTrainings] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [availability, setAvailability] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeSection, setActiveSection] = useState('bio');

    const sectionRefs = useRef([]);

    useEffect(() => {
        fetchTrainer();
    }, [id]);

    useEffect(() => {
        if (!trainer) return;
        
        let observer = null;
        
        // Set up observer after a short delay to ensure DOM is ready
        const setupTimer = setTimeout(() => {
            observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('fd-visible');
                        }
                    });
                },
                { threshold: 0.05, rootMargin: '100px 0px' }
            );
            sectionRefs.current.forEach((ref) => { if (ref) observer.observe(ref); });
        }, 50);

        // Fallback: force all sections visible after 500ms regardless
        const fallbackTimer = setTimeout(() => {
            sectionRefs.current.forEach((ref) => {
                if (ref) ref.classList.add('fd-visible');
            });
        }, 500);

        return () => {
            clearTimeout(setupTimer);
            clearTimeout(fallbackTimer);
            if (observer) observer.disconnect();
        };
    }, [trainer]);

    const fetchTrainer = async () => {
        try {
            setLoading(true);
            const res = await trainersAPI.getById(id);
            const t = res.data.trainer || res.data;
            setTrainer(t);

            // Fetch public reviews
            try {
                const revRes = await api.get(`/trainers-profile/reviews/public/${id}`);
                setReviews(revRes.data.reviews || []);
            } catch (e) { console.error('Reviews fetch error:', e); }

            // Fetch trainings by this trainer
            try {
                const trRes = await api.get(`/trainings?publishedByTrainer=${id}`);
                setTrainings(trRes.data.trainings || []);
            } catch (e) { console.error('Trainings fetch error:', e); }

            // Fetch availability
            try {
                const avRes = await collaborationAPI.getTrainerAvailability(id);
                setAvailability(avRes.data.availability || []);
            } catch (e) { console.error('Availability fetch error:', e); }

        } catch (err) {
            console.error('Error fetching trainer:', err);
            setError('Formateur introuvable');
        } finally {
            setLoading(false);
        }
    };

    // Reset refs when trainer changes to avoid stale references
    useEffect(() => {
        sectionRefs.current = [];
    }, [trainer]);

    const addRef = (el) => {
        if (el && !sectionRefs.current.includes(el)) sectionRefs.current.push(el);
    };

    const renderStars = (rating) => {
        const stars = [];
        const r = Math.round(rating || 0);
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <span key={i} className={i <= r ? 'text-amber-400' : 'text-gray-300'}>★</span>
            );
        }
        return stars;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500 font-medium">Chargement du profil...</p>
                </div>
            </div>
        );
    }

    if (error || !trainer) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="text-6xl mb-4">👨‍🏫</div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">{error || 'Formateur introuvable'}</h2>
                    <Link to="/formateurs" className="text-indigo-600 hover:underline font-medium">← Retour aux formateurs</Link>
                </div>
            </div>
        );
    }

    const specialties = trainer.specialties || [];
    const bio = trainer.bio || '';
    const completionPercentage = (() => {
        let p = 0;
        if (trainer.photo_url) p += 20;
        if (trainer.bio?.trim()) p += 15;
        if (specialties.length > 0) p += 20;
        if (trainer.phone && trainer.city) p += 20;
        if (trainer.hourly_rate) p += 10;
        if (trainer.years_experience) p += 15;
        return Math.min(p, 100);
    })();

    const sections = [
        { key: 'bio', label: 'Biographie', icon: '📝' },
        { key: 'experience', label: 'Parcours', icon: '🎓' },
        { key: 'formations', label: 'Formations', icon: '📚' },
        { key: 'reviews', label: 'Avis', icon: '⭐' },
        { key: 'availability', label: 'Disponibilités', icon: '📅' },
        { key: 'contact', label: 'Contact', icon: '📞' },
    ];

    return (
        <>
            <style>{`
                .fd-anim {
                    opacity: 0;
                    transform: translateY(24px);
                    transition: all 0.65s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fd-anim.fd-visible {
                    opacity: 1;
                    transform: translateY(0);
                }
                .fd-anim-left {
                    opacity: 0;
                    transform: translateX(-24px);
                    transition: all 0.65s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fd-anim-left.fd-visible {
                    opacity: 1;
                    transform: translateX(0);
                }
                .fd-anim-right {
                    opacity: 0;
                    transform: translateX(24px);
                    transition: all 0.65s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fd-anim-right.fd-visible {
                    opacity: 1;
                    transform: translateX(0);
                }
                .fd-anim-scale {
                    opacity: 0;
                    transform: scale(0.9);
                    transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fd-anim-scale.fd-visible {
                    opacity: 1;
                    transform: scale(1);
                }
            `}</style>

            <div className="min-h-screen bg-gray-50">
                {/* ═══════ HERO ═══════ */}
                <section className="relative overflow-hidden">
                    {/* Background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-violet-950 to-indigo-950"></div>
                    {trainer.photo_url && (
                        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url(${trainer.photo_url})`, backgroundSize: 'cover', backgroundPosition: 'top center' }}></div>
                    )}
                    {/* Decorative */}
                    <div className="absolute top-20 right-20 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 via-violet-500 to-indigo-500"></div>

                    <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24">
                        {/* Breadcrumb */}
                        <nav className="flex items-center gap-2 text-sm mb-8">
                            <Link to="/" className="text-gray-400 hover:text-white transition-colors">Accueil</Link>
                            <span className="text-gray-600">/</span>
                            <Link to="/formateurs" className="text-gray-400 hover:text-white transition-colors">Formateurs</Link>
                            <span className="text-gray-600">/</span>
                            <span className="text-violet-300 font-medium">{trainer.first_name} {trainer.last_name}</span>
                        </nav>

                        <div className="flex flex-col md:flex-row items-center md:items-end gap-8">
                            {/* Photo */}
                            <div className="relative group">
                                <div className="w-40 h-40 md:w-48 md:h-48 rounded-2xl bg-white p-1.5 shadow-2xl ring-2 ring-white/20 transform rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                    <div className="w-full h-full rounded-xl overflow-hidden">
                                        {trainer.photo_url ? (
                                            <img src={trainer.photo_url} alt={`${trainer.first_name} ${trainer.last_name}`} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-gradient-to-br from-violet-200 to-indigo-300 flex items-center justify-center">
                                                <span className="text-6xl font-black text-violet-600">
                                                    {trainer.first_name?.[0]}{trainer.last_name?.[0]}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {/* Status badge */}
                                {trainer.availability_status && (
                                    <div className={`absolute -bottom-2 -right-2 px-3 py-1 rounded-full text-xs font-bold shadow-lg border-2 border-white ${
                                        trainer.availability_status === 'available' || trainer.availability_status === 'Disponible'
                                            ? 'bg-emerald-500 text-white'
                                            : trainer.availability_status === 'busy' || trainer.availability_status === 'Partiellement défini'
                                                ? 'bg-amber-500 text-white'
                                                : 'bg-gray-500 text-white'
                                    }`}>
                                        {trainer.availability_status === 'available' || trainer.availability_status === 'Disponible' ? '● Disponible' :
                                         trainer.availability_status === 'busy' || trainer.availability_status === 'Partiellement défini' ? '◍ Occupé' : '○ Indisponible'}
                                    </div>
                                )}
                            </div>

                            {/* Info */}
                            <div className="text-center md:text-left flex-1 pb-2">
                                {trainer.domaine && (
                                    <p className="text-violet-300 text-xs font-bold uppercase tracking-widest mb-2">
                                        {trainer.domaine}
                                    </p>
                                )}
                                <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
                                    {trainer.first_name} <span className="text-violet-300">{trainer.last_name}</span>
                                </h1>

                                {/* Rating + Stats */}
                                <div className="flex flex-wrap justify-center md:justify-start gap-3 mb-5">
                                    <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                        <div className="flex text-lg">{renderStars(trainer.rating)}</div>
                                        <span className="text-white font-bold">{trainer.rating ? Number(trainer.rating).toFixed(1) : '0.0'}</span>
                                        <span className="text-gray-400 text-sm">({trainer.total_reviews || 0} avis)</span>
                                    </div>
                                    {trainer.intervention_count > 0 && (
                                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                            <span className="text-lg">💼</span>
                                            <span className="text-white font-bold">{trainer.intervention_count}</span>
                                            <span className="text-gray-400 text-sm">interventions</span>
                                        </div>
                                    )}
                                    {trainer.years_experience > 0 && (
                                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                            <span className="text-lg">⏳</span>
                                            <span className="text-white font-bold">{trainer.years_experience}</span>
                                            <span className="text-gray-400 text-sm">ans d'exp.</span>
                                        </div>
                                    )}
                                </div>

                                {/* Specialties */}
                                {specialties.length > 0 && (
                                    <div className="flex flex-wrap justify-center md:justify-start gap-2">
                                        {specialties.slice(0, 5).map((s, i) => (
                                            <span key={i} className="px-3 py-1 bg-white/10 backdrop-blur-sm text-white/90 rounded-full text-xs font-semibold border border-white/10 hover:bg-white/20 transition-colors">
                                                {s}
                                            </span>
                                        ))}
                                        {specialties.length > 5 && (
                                            <span className="px-3 py-1 bg-violet-500/30 text-violet-200 rounded-full text-xs font-bold">
                                                +{specialties.length - 5}
                                            </span>
                                        )}
                                    </div>
                                )}

                                {/* Profile Completion */}
                                <div className="mt-5 bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-3 max-w-xs mx-auto md:mx-0">
                                    <div className="flex justify-between items-center mb-1.5">
                                        <span className="text-xs font-medium text-white/80">Profil complété</span>
                                        <span className="text-xs font-bold text-white">{completionPercentage}%</span>
                                    </div>
                                    <div className="w-full bg-black/30 rounded-full h-1.5">
                                        <div className={`h-1.5 rounded-full transition-all duration-700 ${completionPercentage === 100 ? 'bg-emerald-400' : 'bg-violet-400'}`} style={{ width: `${completionPercentage}%` }}></div>
                                    </div>
                                </div>
                            </div>

                            {/* CTA Sidebar in Hero */}
                            <div className="hidden lg:flex flex-col gap-3">
                                <button
                                    onClick={() => {
                                        if (!user) { toast.show('Veuillez vous connecter', 'error'); return; }
                                        document.getElementById('section-contact')?.scrollIntoView({ behavior: 'smooth' });
                                    }}
                                    className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                                >
                                    📧 Contacter
                                </button>
                                <button
                                    onClick={() => document.getElementById('section-availability')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-bold py-3 px-6 rounded-xl transition-all border border-white/20 flex items-center gap-2"
                                >
                                    📅 Disponibilités
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═══════ TABS ═══════ */}
                <div className="sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex gap-1 overflow-x-auto py-1 scrollbar-hide">
                            {sections.map(s => (
                                <button
                                    key={s.key}
                                    onClick={() => {
                                        setActiveSection(s.key);
                                        document.getElementById(`section-${s.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }}
                                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                                        activeSection === s.key
                                            ? 'bg-violet-50 text-violet-700 border-b-2 border-violet-600'
                                            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    <span>{s.icon}</span> {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ═══════ BIOGRAPHY ═══════ */}
                <section id="section-bio" className="py-16 bg-white">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addRef} className="fd-anim mb-8">
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center gap-3">
                                <span className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 text-xl">📝</span>
                                Biographie Détaillée
                            </h2>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"></div>
                        </div>

                        <div ref={addRef} className="fd-anim bg-gradient-to-br from-amber-50/50 to-orange-50/30 rounded-2xl p-8 border border-amber-100 shadow-sm" style={{ transitionDelay: '0.1s' }}>
                            {bio ? (
                                <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-line">{bio}</p>
                            ) : (
                                <div className="text-center py-10">
                                    <p className="text-gray-400 text-lg">Aucune biographie fournie pour le moment.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* ═══════ ACADEMIC & EXPERIENCE ═══════ */}
                <section id="section-experience" className="py-16 bg-gray-50">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addRef} className="fd-anim mb-10">
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center gap-3">
                                <span className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600 text-xl">🎓</span>
                                Parcours Académique & Professionnel
                            </h2>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-violet-500 to-purple-500 rounded-full"></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Academic */}
                            <div ref={addRef} className="fd-anim-left bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">🏛️</span>
                                    Parcours Académique
                                </h3>
                                {trainer.academic_background ? (
                                    <p className="text-gray-700 whitespace-pre-line leading-relaxed">{trainer.academic_background}</p>
                                ) : (
                                    <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                        <div className="text-3xl mb-2">🎓</div>
                                        <p className="text-gray-400">Aucune information académique fournie.</p>
                                    </div>
                                )}
                            </div>

                            {/* Professional */}
                            <div ref={addRef} className="fd-anim-right bg-white rounded-2xl p-8 shadow-sm border border-gray-100" style={{ transitionDelay: '0.15s' }}>
                                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">💼</span>
                                    Expérience Professionnelle
                                </h3>
                                {trainer.professional_experience ? (
                                    <p className="text-gray-700 whitespace-pre-line leading-relaxed">{trainer.professional_experience}</p>
                                ) : (
                                    <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                        <div className="text-3xl mb-2">💼</div>
                                        <p className="text-gray-400">Aucune expérience professionnelle listée.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Professional Stats Grid */}
                        {(trainer.years_experience || trainer.professional_status || trainer.city || trainer.domain_focus) && (
                            <div ref={addRef} className="fd-anim grid grid-cols-2 md:grid-cols-4 gap-4 mt-8" style={{ transitionDelay: '0.25s' }}>
                                {trainer.years_experience != null && (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                            <span className="text-xl">⏱️</span>
                                        </div>
                                        <p className="text-2xl font-black text-gray-900">{trainer.years_experience}</p>
                                        <p className="text-xs text-gray-500 font-medium">Années d'expérience</p>
                                    </div>
                                )}
                                {trainer.professional_status && (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                            <span className="text-xl">🏷️</span>
                                        </div>
                                        <p className="text-sm font-black text-gray-900">{trainer.professional_status}</p>
                                        <p className="text-xs text-gray-500 font-medium">Statut professionnel</p>
                                    </div>
                                )}
                                {trainer.city && (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                            <span className="text-xl">📍</span>
                                        </div>
                                        <p className="text-sm font-black text-gray-900">{trainer.city}</p>
                                        <p className="text-xs text-gray-500 font-medium">Localisation</p>
                                    </div>
                                )}
                                {trainer.domain_focus && (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center hover:shadow-md transition-shadow">
                                        <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                                            <span className="text-xl">⚡</span>
                                        </div>
                                        <p className="text-sm font-black text-gray-900">{trainer.domain_focus || trainer.domaine}</p>
                                        <p className="text-xs text-gray-500 font-medium">Spécialisation</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                {/* ═══════ FORMATIONS OFFERED ═══════ */}
                <section id="section-formations" className="py-16 bg-white">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addRef} className="fd-anim mb-10">
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center gap-3">
                                <span className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 text-xl">📚</span>
                                Propositions de Formation
                            </h2>
                            <p className="text-gray-600 mt-2">Découvrez les formations proposées par ce formateur expert.</p>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full mt-3"></div>
                        </div>

                        {trainings.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {trainings.map((t, idx) => (
                                    <div
                                        ref={addRef}
                                        key={t.id}
                                        className="fd-anim-scale group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all duration-300 overflow-hidden cursor-pointer"
                                        style={{ transitionDelay: `${idx * 0.1}s` }}
                                        onClick={() => navigate(`/formations/${t.id}`)}
                                    >
                                        {/* Color Bar */}
                                        <div className="h-2 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 group-hover:h-3 transition-all"></div>
                                        <div className="p-6">
                                            <div className="flex items-start justify-between mb-3">
                                                <h4 className="text-lg font-bold text-gray-900 group-hover:text-indigo-700 transition-colors line-clamp-2 flex-1">{t.title}</h4>
                                                {t.price > 0 && (
                                                    <span className="text-indigo-600 font-black text-lg ml-2 whitespace-nowrap">{t.price} DT</span>
                                                )}
                                            </div>
                                            <p className="text-gray-500 text-sm line-clamp-2 mb-4">{t.description}</p>
                                            <div className="flex flex-wrap gap-2">
                                                {t.duration_days > 0 && (
                                                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium">⏱ {t.duration_days} jour{t.duration_days > 1 ? 's' : ''}</span>
                                                )}
                                                {t.level && (
                                                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium">📊 {t.level}</span>
                                                )}
                                                {t.category_name && (
                                                    <span className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-lg font-medium">{t.category_name}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div ref={addRef} className="fd-anim text-center py-16 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                <div className="text-5xl mb-4">📚</div>
                                <p className="text-gray-500 font-medium text-lg">Aucune proposition de formation pour le moment.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* ═══════ REVIEWS ═══════ */}
                <section id="section-reviews" className="py-20 bg-gradient-to-b from-violet-950 to-gray-900 text-white relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 via-violet-500 to-indigo-500"></div>
                    <div className="absolute top-20 right-10 w-80 h-80 bg-violet-500/5 rounded-full blur-3xl"></div>

                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                        <div ref={addRef} className="fd-anim text-center mb-14">
                            <span className="inline-block py-1 px-4 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-widest mb-4">Témoignages</span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold mb-3">Avis des Participants</h2>
                            <p className="text-gray-400 max-w-lg mx-auto">Ce que les participants disent de ce formateur.</p>
                        </div>

                        {reviews.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                                {reviews.map((review, idx) => (
                                    <div ref={addRef} key={review.id} className="fd-anim bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:bg-white/10 transition-all" style={{ transitionDelay: `${idx * 0.1}s` }}>
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-violet-500/30 flex items-center justify-center text-white font-bold text-sm">
                                                    {review.first_name?.[0]}{review.last_name?.[0]}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-white text-sm">{review.first_name} {review.last_name}</p>
                                                    <p className="text-xs text-gray-400">
                                                        {new Date(review.created_at).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex text-sm">{renderStars(review.rating)}</div>
                                        </div>
                                        <p className="text-gray-300 text-sm leading-relaxed italic">"{review.comment}"</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div ref={addRef} className="fd-anim text-center py-12 bg-white/5 rounded-2xl border border-white/10 max-w-md mx-auto">
                                <div className="text-5xl mb-4">💬</div>
                                <p className="text-gray-400 font-medium">Aucun avis pour le moment.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* ═══════ AVAILABILITY ═══════ */}
                <section id="section-availability" className="py-16 bg-white">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addRef} className="fd-anim mb-10">
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center gap-3">
                                <span className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 text-xl">📅</span>
                                Disponibilités
                            </h2>
                            <p className="text-gray-600 mt-2">Consultez le planning et réservez votre créneau.</p>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full mt-3"></div>
                        </div>

                        {availability.length > 0 ? (
                            <div ref={addRef} className="fd-anim grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                                {availability.slice(0, 10).map((slot, idx) => {
                                    const date = new Date(slot.date);
                                    return (
                                        <div key={idx} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center hover:shadow-md hover:border-emerald-200 transition-all">
                                            <p className="text-xs text-gray-500 font-medium uppercase">{date.toLocaleDateString('fr-FR', { weekday: 'short' })}</p>
                                            <p className="text-2xl font-black text-gray-900 my-1">{date.getDate()}</p>
                                            <p className="text-xs text-gray-500">{date.toLocaleDateString('fr-FR', { month: 'short' })}</p>
                                            <div className="mt-2 flex flex-wrap gap-1 justify-center">
                                                {slot.time_slot === 'morning' && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Matin</span>}
                                                {slot.time_slot === 'afternoon' && <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Après-midi</span>}
                                                {slot.time_slot === 'evening' && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">Soir</span>}
                                                {slot.time_slot === 'full_day' && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Journée</span>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div ref={addRef} className="fd-anim text-center py-16 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                <div className="text-5xl mb-4">📅</div>
                                <p className="text-gray-500 font-medium text-lg">Aucune disponibilité renseignée.</p>
                                <p className="text-gray-400 text-sm mt-1">Contactez le formateur pour convenir d'un créneau.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* ═══════ CONTACT & CTA ═══════ */}
                <section id="section-contact" className="py-16 bg-gray-50">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addRef} className="fd-anim mb-10 text-center">
                            <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Coordonnées & Contact</h2>
                            <p className="text-gray-600">Vous souhaitez collaborer ou discuter ?</p>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full mt-3 mx-auto"></div>
                        </div>

                        {/* Contact Cards */}
                        <div ref={addRef} className="fd-anim grid grid-cols-1 md:grid-cols-3 gap-4 mb-8" style={{ transitionDelay: '0.1s' }}>
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center group hover:shadow-md transition-shadow">
                                <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                    <span className="text-2xl">📞</span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium uppercase mb-1">Téléphone</p>
                                {user && trainer.phone ? (
                                    <a href={`tel:${trainer.phone}`} className="text-gray-900 font-bold hover:text-violet-600 transition-colors">{trainer.phone}</a>
                                ) : (
                                    <p className="text-gray-400 text-sm">🔒 Connectez-vous</p>
                                )}
                            </div>
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center group hover:shadow-md transition-shadow">
                                <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                    <span className="text-2xl">📧</span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium uppercase mb-1">Email</p>
                                {user && trainer.email ? (
                                    <a href={`mailto:${trainer.email}`} className="text-gray-900 font-bold hover:text-violet-600 transition-colors text-sm">{trainer.email}</a>
                                ) : (
                                    <p className="text-gray-400 text-sm">🔒 Connectez-vous</p>
                                )}
                            </div>
                            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center group hover:shadow-md transition-shadow">
                                <div className="w-14 h-14 bg-violet-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                    <span className="text-2xl">📍</span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium uppercase mb-1">Adresse</p>
                                <p className="text-gray-900 font-bold">{trainer.city || trainer.address || 'Tunisie'}</p>
                            </div>
                        </div>

                        {/* Locked banner for non-logged-in users */}
                        {!user && (
                            <div ref={addRef} className="fd-anim bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg" style={{ transitionDelay: '0.2s' }}>
                                <div className="flex items-center gap-3 text-white">
                                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">🔒</div>
                                    <div>
                                        <p className="font-bold">Coordonnées protégées</p>
                                        <p className="text-sm text-white/80">Connectez-vous pour voir les coordonnées.</p>
                                    </div>
                                </div>
                                <Link to="/login" className="bg-white text-rose-600 font-bold py-3 px-6 rounded-xl hover:bg-gray-100 transition-all shadow-md flex items-center gap-2">
                                    🔓 Se connecter
                                </Link>
                            </div>
                        )}
                    </div>
                </section>

                {/* Admin floating edit */}
                {user?.role === 'admin' && (
                    <button
                        onClick={() => navigate('/admin')}
                        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform z-50"
                        title="Gérer les formateurs"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                    </button>
                )}
            </div>
        </>
    );
};

export default FormateurDetail;
