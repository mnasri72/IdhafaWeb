import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import { useToast } from '../components/ToastContext';
import QuotationModal from '../components/QuotationModal';
import api from '../services/api';

const FormationDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { layoutType } = useLayout();
    const isClassic = layoutType === 'classic';
    const toast = useToast();

    const [training, setTraining] = useState(null);
    const [trainers, setTrainers] = useState([]);
    const [sponsoringOrganisme, setSponsoringOrganisme] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [pricingMode, setPricingMode] = useState('inter');
    const [showQuotationModal, setShowQuotationModal] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [discount, setDiscount] = useState({ percentage: 0, is_active: false });

    // Scroll animation refs
    const sectionRefs = useRef([]);

    useEffect(() => {
        fetchTraining();
        api.get('/content/discount').then(res => {
            if (res.data?.is_active && res.data?.percentage > 0) {
                if (res.data.expires_at && new Date(res.data.expires_at) < new Date()) return;
                setDiscount(res.data);
            }
        }).catch(() => {});
    }, [id]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animate-in');
                    }
                });
            },
            { threshold: 0.1 }
        );

        sectionRefs.current.forEach((ref) => {
            if (ref) observer.observe(ref);
        });

        return () => observer.disconnect();
    }, [training]);

    const fetchTraining = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/trainings/${id}`);
            setTraining(response.data.training || response.data);
            setTrainers(response.data.trainers || []);
            setSponsoringOrganisme(response.data.sponsoring_organisme || null);
        } catch (err) {
            console.error('Error fetching training:', err);
            setError('Formation introuvable');
        } finally {
            setLoading(false);
        }
    };

    const addSectionRef = (el) => {
        if (el && !sectionRefs.current.includes(el)) {
            sectionRefs.current.push(el);
        }
    };

    // Helpers
    const getLevelLabel = (level) => ({ beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé', expert: 'Expert' }[level] || level);
    const getLevelColor = (level) => ({ beginner: 'bg-green-500', intermediate: 'bg-blue-500', advanced: 'bg-orange-500', expert: 'bg-red-500' }[level] || 'bg-gray-500');
    const getFormatLabel = (format) => ({ online: 'En ligne', onsite: 'Présentiel', hybrid: 'Hybride' }[format] || format);
    const getTypeLabel = (type) => ({ continue: 'Formation Continue', a_la_carte: 'Formation à la carte' }[type] || type);

    const parseList = (text) => {
        if (!text) return [];
        return text.split('\n').filter(l => l.trim()).map(l => l.trim().replace(/^[•\-\*]\s*/, ''));
    };

    const parseProgramDays = (contentText, methodsText) => {
        const lines = parseList(contentText);
        if (lines.length === 0) return [];

        // Try to auto-group into days (every 3-4 items = 1 day)
        const itemsPerDay = Math.max(2, Math.ceil(lines.length / Math.max(1, training?.duration_days || 2)));
        const days = [];
        for (let i = 0; i < lines.length; i += itemsPerDay) {
            days.push({
                title: `Journée ${days.length + 1}`,
                items: lines.slice(i, i + itemsPerDay)
            });
        }
        return days;
    };

    const calculatePrice = () => {
        if (!training) return 0;
        return pricingMode === 'inter' ? (training.price || 0) : (training.price_per_day || 0);
    };

    const handleAddToCart = () => {
        if (!user) { toast.show('Veuillez vous connecter', 'error'); return; }
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        if (cart.some(item => item.id === training.id)) { toast.show('Déjà dans le panier', 'info'); return; }
        cart.push({
            id: training.id, title: training.title,
            price: training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice(),
            duration_days: training.duration_days, duration_hours: training.duration_hours,
            category_name: training.category_name, type: training.type,
            mode: training.type === 'a_la_carte' ? 'single' : pricingMode
        });
        localStorage.setItem('cart', JSON.stringify(cart));
        toast.show('Formation ajoutée au panier', 'success');
    };

    const handlePayNow = () => {
        if (!user) { toast.show('Veuillez vous connecter', 'error'); return; }
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        cart = cart.filter(item => item.id !== training.id);
        cart.push({
            id: training.id, title: training.title,
            price: training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice(),
            duration_days: training.duration_days, duration_hours: training.duration_hours,
            category_name: training.category_name, type: training.type,
            mode: training.type === 'a_la_carte' ? 'single' : pricingMode
        });
        localStorage.setItem('cart', JSON.stringify(cart));
        navigate('/checkout');
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500 font-medium">Chargement de la formation...</p>
                </div>
            </div>
        );
    }

    // Error state
    if (error || !training) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="text-6xl mb-4">📚</div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">{error || 'Formation introuvable'}</h2>
                    <Link to="/formations" className="text-indigo-600 hover:underline font-medium">← Retour au catalogue</Link>
                </div>
            </div>
        );
    }

    const hoursPerDay = training.hours_per_day || (training.duration_days > 0 ? Math.round(training.duration_hours / training.duration_days) : training.duration_hours);
    const durationText = training.duration_days ? `${training.duration_days} jour${training.duration_days > 1 ? 's' : ''}` : `${training.duration_hours}h`;
    const objectives = parseList(training.objectives);
    const pedagogicalObjectives = parseList(training.pedagogical_objectives);
    const content = parseList(training.content);
    const methods = parseList(training.methods);
    const methodology = parseList(training.methodology);
    const programDays = parseProgramDays(training.content, training.methods);
    const scheduledDate = training.scheduled_date ? new Date(training.scheduled_date) : null;

    return (
        <>
            {showQuotationModal && (
                <QuotationModal training={training} onClose={() => setShowQuotationModal(false)} />
            )}

            <style>{`
                .fade-up {
                    opacity: 0;
                    transform: translateY(30px);
                    transition: all 0.7s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fade-up.animate-in {
                    opacity: 1;
                    transform: translateY(0);
                }
                .fade-left {
                    opacity: 0;
                    transform: translateX(-30px);
                    transition: all 0.7s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fade-left.animate-in {
                    opacity: 1;
                    transform: translateX(0);
                }
                .fade-right {
                    opacity: 0;
                    transform: translateX(30px);
                    transition: all 0.7s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .fade-right.animate-in {
                    opacity: 1;
                    transform: translateX(0);
                }
                .timeline-dot {
                    position: relative;
                }
                .timeline-dot::before {
                    content: '';
                    position: absolute;
                    left: -29px;
                    top: 8px;
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    background: #6366f1;
                    border: 3px solid #e0e7ff;
                    z-index: 1;
                }
                .timeline-dot:nth-child(even)::before {
                    background: #8b5cf6;
                }
            `}</style>

            <div className="min-h-screen bg-gray-50">

                {/* ══════════ HERO SECTION ══════════ */}
                <section className="relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-indigo-950 to-purple-950"></div>
                    {training.image_url && (
                        <div className="absolute inset-0 opacity-15" style={{ backgroundImage: `url(${training.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }}></div>
                    )}
                    {/* Decorative circles */}
                    <div className="absolute top-10 right-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>

                    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20">
                        {/* Breadcrumb */}
                        <nav className="flex items-center gap-2 text-sm mb-8">
                            <Link to="/" className="text-gray-400 hover:text-white transition-colors">Accueil</Link>
                            <span className="text-gray-600">/</span>
                            <Link to="/formations" className="text-gray-400 hover:text-white transition-colors">Formations</Link>
                            <span className="text-gray-600">/</span>
                            <span className="text-indigo-300 font-medium truncate max-w-xs">{training.title}</span>
                        </nav>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
                            {/* Left: Title & Badges */}
                            <div className="lg:col-span-2">
                                {/* Tags */}
                                <div className="flex flex-wrap gap-2 mb-5">
                                    {training.category_name && (
                                        <span className="bg-indigo-500/30 backdrop-blur-sm text-indigo-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-indigo-400/30">
                                            {training.category_name}
                                        </span>
                                    )}
                                    {training.type && (
                                        <span className="bg-purple-500/30 backdrop-blur-sm text-purple-200 px-3 py-1 rounded-full text-xs font-bold border border-purple-400/30">
                                            🎓 {getTypeLabel(training.type)}
                                        </span>
                                    )}
                                    {training.format && (
                                        <span className="bg-blue-500/30 backdrop-blur-sm text-blue-200 px-3 py-1 rounded-full text-xs font-bold border border-blue-400/30">
                                            💻 {getFormatLabel(training.format)}
                                        </span>
                                    )}
                                </div>

                                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-6 leading-tight tracking-tight">
                                    {training.title}
                                </h1>

                                {training.description && (
                                    <p className="text-gray-300 text-lg leading-relaxed max-w-2xl mb-8 line-clamp-3">
                                        {training.description}
                                    </p>
                                )}

                                {/* Meta badges */}
                                <div className="flex flex-wrap gap-3">
                                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                        <span className="text-lg">⏱️</span>
                                        <div>
                                            <p className="text-white font-bold text-sm">{durationText}</p>
                                            <p className="text-gray-400 text-xs">{hoursPerDay}h/jour</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                        <span className="text-lg">📊</span>
                                        <div>
                                            <p className="text-white font-bold text-sm">{getLevelLabel(training.level)}</p>
                                            <p className="text-gray-400 text-xs">Niveau</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10">
                                        <span className="text-lg">👁️</span>
                                        <div>
                                            <p className="text-white font-bold text-sm">{training.views || 0}</p>
                                            <p className="text-gray-400 text-xs">Vues</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Calendar + Price Card */}
                            <div className="space-y-4">
                                {/* Calendar Mini */}
                                {scheduledDate && (
                                    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
                                        <div className="bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3">
                                            <p className="text-white font-black text-center text-sm uppercase tracking-wider">
                                                {scheduledDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                                            </p>
                                        </div>
                                        <div className="p-6 text-center">
                                            <p className="text-5xl font-black text-gray-900 mb-1">{scheduledDate.getDate()}</p>
                                            <p className="text-gray-500 text-sm font-medium">
                                                {scheduledDate.toLocaleDateString('fr-FR', { weekday: 'long' })}
                                            </p>
                                            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-gray-400">
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                {hoursPerDay}h/jour • {durationText}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Price Card */}
                                <div className="bg-white rounded-2xl shadow-2xl p-6">
                                    {training.type !== 'a_la_carte' && (
                                        <div className="flex gap-1 mb-4 bg-gray-100 rounded-xl p-1">
                                            <button onClick={() => setPricingMode('inter')} className={`flex-1 py-2 px-3 rounded-lg font-semibold text-xs transition-all ${pricingMode === 'inter' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-200'}`}>
                                                Inter-entreprise
                                            </button>
                                            <button onClick={() => setPricingMode('intra')} className={`flex-1 py-2 px-3 rounded-lg font-semibold text-xs transition-all ${pricingMode === 'intra' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-200'}`}>
                                                Intra-entreprise
                                            </button>
                                        </div>
                                    )}
                                    <div className="text-center mb-4">
                                        {discount.is_active && discount.percentage > 0 && (training.type === 'a_la_carte' ? training.price : calculatePrice()) > 0 ? (
                                            <>
                                                <p className="text-lg text-gray-400 line-through">
                                                    {training.type === 'a_la_carte' ? training.price : calculatePrice()} DT
                                                </p>
                                                <p className="text-4xl font-black text-red-500">
                                                    {Math.round((training.type === 'a_la_carte' ? training.price : calculatePrice()) * (1 - discount.percentage / 100))} <span className="text-lg font-bold">DT</span>
                                                </p>
                                                <span className="inline-block px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full mt-1">-{discount.percentage}% Promotion</span>
                                            </>
                                        ) : (
                                            <p className="text-4xl font-black text-gray-900">
                                                {training.type === 'a_la_carte' ? training.price : calculatePrice()} <span className="text-lg font-bold text-gray-500">DT</span>
                                            </p>
                                        )}
                                        {training.type !== 'a_la_carte' && (
                                            <p className="text-xs text-gray-500 mt-1">{pricingMode === 'inter' ? 'Par personne' : 'Par jour'}</p>
                                        )}
                                    </div>
                                    <button onClick={handlePayNow} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 mb-2">
                                        📅 Réserver maintenant
                                    </button>
                                    <button onClick={() => setShowQuotationModal(true)} className="w-full bg-white text-indigo-600 font-bold py-3 px-4 rounded-xl border-2 border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all duration-200 mb-2">
                                        📋 Demander un devis
                                    </button>
                                    <button onClick={handleAddToCart} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-3 px-4 rounded-xl transition-all duration-200">
                                        🛒 Ajouter au panier
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ══════════ TABS NAVIGATION ══════════ */}
                <div className="sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex gap-1 overflow-x-auto py-1 scrollbar-hide">
                            {[
                                { key: 'overview', label: 'Aperçu & Objectifs', icon: '📋' },
                                { key: 'program', label: 'Programme', icon: '📖' },
                                { key: 'team', label: 'Équipe', icon: '👨‍🏫' },
                            ].map(tab => (
                                <button
                                    key={tab.key}
                                    onClick={() => {
                                        setActiveTab(tab.key);
                                        document.getElementById(`section-${tab.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }}
                                    className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === tab.key
                                        ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600'
                                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    <span>{tab.icon}</span> {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ══════════ OVERVIEW & OBJECTIVES ══════════ */}
                <section id="section-overview" className="py-16 bg-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div ref={addSectionRef} className="fade-up mb-10">
                            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-2">
                                Aperçu & Objectifs
                            </h2>
                            <div className="w-20 h-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full"></div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            {/* Left: Description + Objectives */}
                            <div className="lg:col-span-2 space-y-8">
                                {/* Description */}
                                {training.description && (
                                    <div ref={addSectionRef} className="fade-up">
                                        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                            <span className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 text-lg">📝</span>
                                            Description
                                        </h3>
                                        <div className="prose prose-gray max-w-none">
                                            <p className="text-gray-700 leading-relaxed whitespace-pre-line text-base">{training.description}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Objectives */}
                                {objectives.length > 0 && (
                                    <div ref={addSectionRef} className="fade-up bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-8 border border-indigo-100">
                                        <h3 className="text-xl font-bold text-indigo-900 mb-5 flex items-center gap-3">
                                            <span className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-lg">🎯</span>
                                            Objectifs de la formation
                                        </h3>
                                        <ul className="space-y-4">
                                            {objectives.map((obj, idx) => (
                                                <li key={idx} className="flex items-start gap-3 bg-white/70 p-4 rounded-xl border border-indigo-100/50" style={{ animationDelay: `${idx * 0.1}s` }}>
                                                    <span className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5">{idx + 1}</span>
                                                    <span className="text-gray-800 font-medium">{obj}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Pedagogical Objectives */}
                                {pedagogicalObjectives.length > 0 && (
                                    <div ref={addSectionRef} className="fade-up bg-gradient-to-br from-cyan-50 to-teal-50 rounded-2xl p-8 border border-cyan-100">
                                        <h3 className="text-xl font-bold text-cyan-900 mb-5 flex items-center gap-3">
                                            <span className="w-10 h-10 bg-cyan-600 rounded-xl flex items-center justify-center text-white text-lg">🧠</span>
                                            Objectifs pédagogiques
                                        </h3>
                                        <ul className="space-y-3">
                                            {pedagogicalObjectives.map((obj, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-cyan-600 font-bold mt-1 text-lg">✓</span>
                                                    <span className="text-gray-800">{obj}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            {/* Right Sidebar Cards */}
                            <div className="space-y-6">
                                {/* Prerequisites / Key Info */}
                                <div ref={addSectionRef} className="fade-right bg-gradient-to-br from-amber-50 to-yellow-50 rounded-2xl p-6 border border-amber-200 shadow-sm">
                                    <h4 className="text-lg font-bold text-amber-900 mb-4 flex items-center gap-2">
                                        <span className="text-xl">⚡</span> Prérequis
                                    </h4>
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3 bg-white/80 p-3 rounded-xl">
                                            <span className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 text-sm">📊</span>
                                            <div>
                                                <p className="text-xs text-gray-500">Niveau requis</p>
                                                <p className="text-sm font-bold text-gray-900">{getLevelLabel(training.level)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 bg-white/80 p-3 rounded-xl">
                                            <span className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 text-sm">🏷️</span>
                                            <div>
                                                <p className="text-xs text-gray-500">Catégorie</p>
                                                <p className="text-sm font-bold text-gray-900">{training.category_name || 'Général'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Target Audience */}
                                <div ref={addSectionRef} className="fade-right bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl p-6 border border-emerald-200 shadow-sm" style={{ transitionDelay: '0.15s' }}>
                                    <h4 className="text-lg font-bold text-emerald-900 mb-4 flex items-center gap-2">
                                        <span className="text-xl">🎯</span> Public Cible
                                    </h4>
                                    <ul className="space-y-2 text-sm text-gray-700">
                                        <li className="flex items-center gap-2"><span className="text-emerald-500">•</span> Entreprises en quête d'excellence</li>
                                        <li className="flex items-center gap-2"><span className="text-emerald-500">•</span> Professionnels du marketing digital</li>
                                        <li className="flex items-center gap-2"><span className="text-emerald-500">•</span> Formateurs et consultants</li>
                                        <li className="flex items-center gap-2"><span className="text-emerald-500">•</span> Organismes de formation</li>
                                    </ul>
                                </div>

                                {/* Sponsoring Organisme */}
                                {sponsoringOrganisme && (
                                    <div ref={addSectionRef} className="fade-right bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl p-6 border-2 border-teal-200 shadow-sm" style={{ transitionDelay: '0.3s' }}>
                                        <p className="text-[10px] text-teal-600 font-bold uppercase tracking-wider mb-2">Sponsorisé par</p>
                                        <div className="flex items-center gap-3">
                                            {sponsoringOrganisme.logo_url && (
                                                <img src={sponsoringOrganisme.logo_url} alt="" className="w-10 h-10 rounded-xl object-contain bg-white p-1 border" />
                                            )}
                                            <span className="text-lg font-black text-gray-900">{sponsoringOrganisme.organisme_name}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ══════════ PROGRAMME TIMELINE ══════════ */}
                {programDays.length > 0 && (
                    <section id="section-program" className="py-20 bg-gradient-to-b from-gray-50 to-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50 rounded-full -mr-48 -mt-48 blur-3xl opacity-50"></div>

                        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                            <div ref={addSectionRef} className="fade-up text-center mb-16">
                                <span className="inline-block py-1 px-4 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold uppercase tracking-widest mb-4">Le Programme</span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">Le Programme</h2>
                                <p className="text-gray-600 max-w-xl mx-auto">Découvrez le déroulement détaillé de notre formation.</p>
                            </div>

                            {/* Timeline */}
                            <div className="relative">
                                {/* Vertical line */}
                                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-indigo-300 via-purple-300 to-indigo-300 hidden md:block"></div>

                                <div className="space-y-12">
                                    {programDays.map((day, dayIdx) => (
                                        <div key={dayIdx} ref={addSectionRef} className={`fade-up relative`} style={{ transitionDelay: `${dayIdx * 0.15}s` }}>
                                            <div className={`md:ml-20 ${dayIdx % 2 === 0 ? '' : 'md:mr-0'}`}>
                                                {/* Day number badge */}
                                                <div className="hidden md:flex absolute left-0 top-0 w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 items-center justify-center text-white shadow-lg shadow-indigo-200">
                                                    <span className="font-black text-xl">{dayIdx + 1}</span>
                                                </div>

                                                {/* Card */}
                                                <div className="bg-white rounded-2xl p-8 shadow-[0_4px_30px_rgba(0,0,0,0.04)] border border-gray-100 hover:shadow-lg hover:border-indigo-100 transition-all duration-300">
                                                    <div className="flex items-center gap-3 mb-5">
                                                        <span className="md:hidden w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center text-white font-black">{dayIdx + 1}</span>
                                                        <h3 className="text-xl font-extrabold text-gray-900">{day.title}</h3>
                                                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">{day.items.length} modules</span>
                                                    </div>
                                                    <ul className="space-y-3">
                                                        {day.items.map((item, itemIdx) => (
                                                            <li key={itemIdx} className="flex items-start gap-3 group">
                                                                <div className="w-2 h-2 rounded-full bg-indigo-400 mt-2 flex-shrink-0 group-hover:scale-150 transition-transform"></div>
                                                                <p className="text-gray-700 leading-relaxed">{item}</p>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Methods & Methodology below timeline */}
                            {(methods.length > 0 || methodology.length > 0) && (
                                <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {methods.length > 0 && (
                                        <div ref={addSectionRef} className="fade-left bg-white rounded-2xl p-8 shadow-md border border-gray-100">
                                            <h3 className="text-lg font-bold text-purple-900 mb-4 flex items-center gap-2">
                                                <span className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">🛠️</span>
                                                Méthodes Pédagogiques
                                            </h3>
                                            <ul className="space-y-2">
                                                {methods.map((m, i) => (
                                                    <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                                                        <span className="text-purple-500 mt-0.5">•</span> {m}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {methodology.length > 0 && (
                                        <div ref={addSectionRef} className="fade-right bg-white rounded-2xl p-8 shadow-md border border-gray-100">
                                            <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center gap-2">
                                                <span className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">✅</span>
                                                Méthodologie
                                            </h3>
                                            <ul className="space-y-2">
                                                {methodology.map((m, i) => (
                                                    <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                                                        <span className="text-green-500 mt-0.5">✔</span> {m}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {/* ══════════ TEAM SECTION ══════════ */}
                {trainers.length > 0 && (
                    <section id="section-team" className="py-20 bg-gradient-to-b from-indigo-950 to-gray-900 text-white relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

                        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                            <div ref={addSectionRef} className="fade-up text-center mb-14">
                                <span className="inline-block py-1 px-4 rounded-full bg-white/10 text-indigo-300 text-xs font-bold uppercase tracking-widest mb-4">Les Experts</span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold mb-3">Équipe Pédagogique</h2>
                                <p className="text-gray-400 max-w-lg mx-auto">Les meilleurs experts sélectionnés pour cette formation.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                                {trainers.map((trainer, idx) => (
                                    <div key={trainer.id} ref={addSectionRef} className="fade-up" style={{ transitionDelay: `${idx * 0.1}s` }}>
                                        <div className="relative bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 overflow-hidden group hover:bg-white/10 transition-all duration-300">
                                            {/* Blurred content */}
                                            <div className="flex items-center gap-4 filter blur-sm opacity-50 select-none pointer-events-none">
                                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-xl font-black flex-shrink-0">
                                                    {(trainer.first_name?.[0] || '') + (trainer.last_name?.[0] || '')}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-lg text-white">Formateur Expert</p>
                                                    <p className="text-indigo-300 text-sm">Spécialiste en la matière</p>
                                                    <div className="flex gap-0.5 mt-1">
                                                        {[...Array(5)].map((_, i) => (
                                                            <span key={i} className="text-yellow-400 text-sm">⭐</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Lock overlay */}
                                            <div className="absolute inset-0 flex items-center justify-center z-10">
                                                <div className="bg-black/40 backdrop-blur-[2px] absolute inset-0"></div>
                                                <div className="relative bg-white/90 px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
                                                    <span className="text-gray-500">🔒</span>
                                                    <span className="text-xs font-bold text-gray-700">Identité protégée</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div ref={addSectionRef} className="fade-up text-center mt-10">
                                <p className="text-sm text-gray-400 bg-white/5 py-3 px-6 rounded-xl inline-block border border-white/10">
                                    Pour plus d'informations sur nos formateurs, veuillez nous contacter directement.
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {/* ══════════ CTA SECTION ══════════ */}
                <section className="py-20 bg-white">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                        <div ref={addSectionRef} className="fade-up">
                            <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200 rotate-12">
                                <span className="text-white text-2xl font-black -rotate-12">i</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">Prêt à commencer ?</h2>
                            <p className="text-gray-600 max-w-xl mx-auto mb-8 leading-relaxed">
                                Suivez cette formation et développez vos compétences avec nos experts. Contactez-nous pour en savoir plus.
                            </p>
                            <div className="flex flex-col sm:flex-row justify-center gap-4">
                                <button onClick={handlePayNow} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                                    📅 Réserver maintenant — {discount.is_active && discount.percentage > 0 ? `${Math.round((training.type === 'a_la_carte' ? training.price : calculatePrice()) * (1 - discount.percentage / 100))} DT` : `${training.type === 'a_la_carte' ? training.price : calculatePrice()} DT`}
                                </button>
                                <a href="mailto:idhafa.com@gmail.com" className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-4 px-8 rounded-xl transition-all duration-200 inline-flex items-center justify-center gap-2">
                                    📧 Nous contacter
                                </a>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Admin floating edit button */}
                {user?.role === 'admin' && (
                    <button
                        onClick={() => navigate('/admin')}
                        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform z-50"
                        title="Modifier cette formation"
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

export default FormationDetail;
