import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import { useToast } from './ToastContext';
import QuotationModal from './QuotationModal';
import TrainerProfileModal from './TrainerProfileModal';
import api from '../services/api';

const TrainingModal = ({ training, trainers, onClose }) => {
    const { user } = useAuth();
    const { layoutType } = useLayout();
    const isClassic = layoutType === 'classic';
    const toast = useToast();
    const navigate = useNavigate();
    const [isClosing, setIsClosing] = useState(false);
    const [showQuotationModal, setShowQuotationModal] = useState(false);
    const [selectedTrainer, setSelectedTrainer] = useState(null);
    const [pricingMode, setPricingMode] = useState('inter'); // 'inter' or 'intra'
    const [isCollaborating, setIsCollaborating] = useState(false);
    const [collaborationStatus, setCollaborationStatus] = useState(null);
    const [sponsoringOrganisme, setSponsoringOrganisme] = useState(null);
    const [discount, setDiscount] = useState({ percentage: 0, is_active: false });

    useEffect(() => {
        if (training.id) {
            fetchCollaborationInfo();
        }
        api.get('/content/discount').then(res => {
            if (res.data?.is_active && res.data?.percentage > 0) {
                if (res.data.expires_at && new Date(res.data.expires_at) < new Date()) return;
                setDiscount(res.data);
            }
        }).catch(() => {});
    }, [training.id]);

    const fetchCollaborationInfo = async () => {
        try {
            const response = await api.get(`/trainings/${training.id}`);
            if (response.data.sponsoring_organisme) {
                setSponsoringOrganisme(response.data.sponsoring_organisme);
            }

            if (user?.role === 'organisme') {
                const collabsRes = await api.get('/collaboration/training-requests');
                const myCollab = collabsRes.data.collaborations.find(c => c.training_id === training.id);
                if (myCollab) {
                    setCollaborationStatus(myCollab.status);
                }
            }
        } catch (error) {
            console.error('Error fetching collaboration info:', error);
        }
    };

    const handleCollaborate = async () => {
        if (!user) {
            toast.show('Veuillez vous connecter pour collaborer', 'error');
            return;
        }

        if (trainers.length === 0) {
            toast.show('Aucun formateur associé à cette formation', 'error');
            return;
        }

        try {
            setIsCollaborating(true);
            await api.post('/collaboration/training-requests', {
                training_id: training.id,
                trainer_id: trainers[0].id,
                message: `L'organisme ${user.name || 'Formation'} souhaite collaborer sur cette formation.`
            });
            setCollaborationStatus('pending');
            toast.show('Demande de collaboration envoyée', 'success');
        } catch (error) {
            console.error('Collaboration error:', error);
            toast.show(error.response?.data?.error || 'Erreur lors de l\'envoi de la demande', 'error');
        } finally {
            setIsCollaborating(false);
        }
    };

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
        }, 300);
    };

    const handleAddToCart = () => {
        if (!user) {
            toast.show('Veuillez vous connecter pour ajouter au panier', 'error');
            return;
        }

        const cart = JSON.parse(localStorage.getItem('cart') || '[]');

        if (cart.some(item => item.id === training.id)) {
            toast.show('Cette formation est déjà dans votre panier', 'info');
            return;
        }

        cart.push({
            id: training.id,
            title: training.title,
            price: training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice(),
            duration_days: training.duration_days,
            duration_hours: training.duration_hours,
            category_name: training.category_name,
            type: training.type,
            mode: training.type === 'a_la_carte' ? 'single' : pricingMode
        });

        localStorage.setItem('cart', JSON.stringify(cart));
        toast.show('Formation ajoutée au panier', 'success');
    };

    const handlePayNow = () => {
        if (!user) {
            toast.show('Veuillez vous connecter pour payer', 'error');
            return;
        }

        let cart = JSON.parse(localStorage.getItem('cart') || '[]');

        // Remove existing item if present to ensure we save the latest details
        cart = cart.filter(item => item.id !== training.id);

        cart.push({
            id: training.id,
            title: training.title,
            price: training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice(),
            duration_days: training.duration_days,
            duration_hours: training.duration_hours,
            category_name: training.category_name,
            type: training.type,
            mode: training.type === 'a_la_carte' ? 'single' : pricingMode
        });

        localStorage.setItem('cart', JSON.stringify(cart));
        window.location.href = '/checkout';
    };

    const getLevelLabel = (level) => {
        const labels = {
            beginner: 'Débutant',
            intermediate: 'Intermédiaire',
            advanced: 'Avancé',
            expert: 'Expert'
        };
        return labels[level] || level;
    };

    const getLevelBgColor = (level) => {
        const colors = {
            beginner: 'bg-green-100 text-green-800',
            intermediate: 'bg-blue-100 text-blue-800',
            advanced: 'bg-orange-100 text-orange-800',
            expert: 'bg-red-100 text-red-800'
        };
        return colors[level] || 'bg-gray-100 text-gray-800';
    };

    const getFormatLabel = (format) => {
        const labels = {
            online: 'En ligne',
            onsite: 'Présentiel',
            hybrid: 'Hybride'
        };
        return labels[format] || format;
    };

    const getTypeLabel = (type) => {
        const labels = {
            continue: 'Formation Continue',
            a_la_carte: 'Formation à la carte'
        };
        return labels[type] || type;
    };

    // Calculate hours per day
    const hoursPerDay = training.hours_per_day || (training.duration_days > 0
        ? Math.round(training.duration_hours / training.duration_days)
        : training.duration_hours);

    const durationText = training.duration_days
        ? `${training.duration_days} jour${training.duration_days > 1 ? 's' : ''}`
        : `${training.duration_hours}h`;

    // Calculate price based on mode
    const calculatePrice = () => {
        if (pricingMode === 'inter') {
            return training.price || 0;
        } else {
            return training.price_per_day || 0;
        }
    };

    const objectives = training.objectives
        ? training.objectives.split('\n').filter(o => o.trim()).map(o => o.trim().replace(/^[•\-\*]\s*/, ''))
        : [];

    const pedagogicalObjectives = training.pedagogical_objectives
        ? training.pedagogical_objectives.split('\n').filter(o => o.trim()).map(o => o.trim().replace(/^[•\-\*]\s*/, ''))
        : [];

    const methodology = training.methodology
        ? training.methodology.split('\n').filter(m => m.trim()).map(m => m.trim().replace(/^[•\-\*]\s*/, ''))
        : [];

    const content = training.content
        ? training.content.split('\n').filter(c => c.trim()).map(c => c.trim().replace(/^[•\-\*]\s*/, ''))
        : [];

    const methods = training.methods
        ? training.methods.split('\n').filter(m => m.trim()).map(m => m.trim().replace(/^[•\-\*]\s*/, ''))
        : [];

    return (
        <>
            {showQuotationModal && (
                <QuotationModal
                    training={training}
                    onClose={() => {
                        setShowQuotationModal(false);
                        handleClose();
                    }}
                />
            )}
            {selectedTrainer && (
                <TrainerProfileModal
                    trainer={selectedTrainer}
                    onClose={() => setSelectedTrainer(null)}
                />
            )}
            {/* Backdrop */}
            <div
                className={`fixed inset-0 bg-gray-900 transition-opacity duration-300 z-40 ${isClosing ? 'opacity-0' : (isClassic ? 'opacity-50' : 'opacity-60 backdrop-blur-sm')}`}
                onClick={handleClose}
            />

            {/* Modal */}
            <div
                className={`fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none transition-all duration-300 ${isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
                    }`}
            >
                <div className={`pointer-events-auto bg-white max-h-[95vh] overflow-hidden flex flex-col ${isClassic ? 'rounded-xl max-w-5xl shadow-xl border border-gray-200' : 'rounded-2xl max-w-6xl shadow-2xl w-full'}`}>
                    {/* Header Section */}
                    {isClassic ? (
                        <div className="relative border-b border-gray-100 flex-shrink-0 bg-white p-6 md:p-8 flex flex-col justify-end">
                            <button
                                onClick={handleClose}
                                className="absolute top-4 right-4 z-50 rounded-md p-2 hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-600 focus:outline-none"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                            
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 pr-8">{training.title}</h1>

                            <div className="flex flex-wrap items-center gap-3">
                                <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 border border-gray-200/50">
                                    ⏱️ {hoursPerDay}h/jour • {durationText}
                                </span>
                                <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 border border-gray-200/50">
                                    📊 {getLevelLabel(training.level)}
                                </span>
                                {training.format && (
                                    <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 border border-gray-200/50">
                                        💻 {getFormatLabel(training.format)}
                                    </span>
                                )}
                                {training.type && (
                                    <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 border border-gray-200/50">
                                        🎓 {getTypeLabel(training.type)}
                                    </span>
                                )}
                                {sponsoringOrganisme && (
                                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-gray-200 ml-auto shadow-sm">
                                        <div className="flex flex-col items-end">
                                            <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-tight">Sponsorisé par</span>
                                            <span className="text-xs font-bold text-gray-900 leading-none">{sponsoringOrganisme.organisme_name}</span>
                                        </div>
                                        {sponsoringOrganisme.logo_url && (
                                            <img src={sponsoringOrganisme.logo_url} alt="Logo" className="w-6 h-6 rounded object-contain" />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="relative h-64 bg-gradient-to-br from-primary-600 via-primary-500 to-purple-600 overflow-hidden flex-shrink-0 w-full">
                            {/* Background Image with Blur */}
                            {training.image_url && (
                                <div
                                    className="absolute inset-0 opacity-40 blur-lg"
                                    style={{
                                        backgroundImage: `url(${training.image_url})`,
                                        backgroundSize: 'cover',
                                        backgroundPosition: 'center'
                                    }}
                                />
                            )}

                            {/* Dark Overlay */}
                            <div className="absolute inset-0 bg-black bg-opacity-30" />

                            {/* Content */}
                            <div className="relative h-full flex flex-col justify-end p-8 text-white">
                                <h1 className="text-4xl md:text-5xl font-bold mb-4">{training.title}</h1>

                                {/* Badges and Info */}
                                <div className="flex flex-wrap items-center gap-4 mb-2">
                                    <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-semibold flex items-center gap-2 border border-white/30">
                                        ⏱️ {hoursPerDay}h/jour • {durationText}
                                    </span>
                                    <span className={`px-3 py-1 rounded-lg text-sm font-semibold border border-white/30 ${getLevelBgColor(training.level)} bg-opacity-90`}>
                                        📊 {getLevelLabel(training.level)}
                                    </span>
                                    {training.format && (
                                        <span className="bg-blue-500/80 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-semibold text-white border border-white/30 flex items-center gap-2">
                                            💻 {getFormatLabel(training.format)}
                                        </span>
                                    )}
                                    {training.type && (
                                        <span className="bg-purple-500/80 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-semibold text-white border border-white/30 flex items-center gap-2">
                                            🎓 {getTypeLabel(training.type)}
                                        </span>
                                    )}
                                    {sponsoringOrganisme && (
                                        <div className="flex items-center gap-2 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-teal-200 ml-auto animate-in zoom-in duration-500">
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] text-teal-600 font-bold uppercase tracking-tight">Sponsorisé par</span>
                                                <span className="text-sm font-black text-gray-900 leading-none">{sponsoringOrganisme.organisme_name}</span>
                                            </div>
                                            {sponsoringOrganisme.logo_url && (
                                                <img src={sponsoringOrganisme.logo_url} alt="Logo" className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-gray-100" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Close Button */}
                            <button
                                onClick={handleClose}
                                className="absolute top-4 right-4 z-50 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors duration-200 hover:scale-110"
                            >
                                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {/* Main Content Area - Two Columns */}
                    <div className="overflow-y-auto flex-1">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-8">

                            {/* Left Column - Description & Objectives */}
                            <div className="lg:col-span-2 space-y-6">

                                {/* Description Section */}
                                {training.description && (
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                            <span className="w-1 h-8 bg-primary-600 rounded"></span>
                                            Description
                                        </h2>
                                        <p className="text-gray-700 leading-relaxed text-base whitespace-pre-line">
                                            {training.description}
                                        </p>
                                    </div>
                                )}

                                {/* Formateurs Section */}
                                {trainers && trainers.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-6 border-2 border-emerald-300 shadow-lg'}`}>
                                        <h3 className="text-2xl font-bold text-emerald-900 mb-4 flex items-center gap-2">
                                            👨‍🏫 Formateur(s) de cette formation
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {trainers.map(trainer => (
                                                <div
                                                    key={trainer.id}
                                                    className="relative bg-white rounded-lg p-4 flex items-center gap-4 shadow-md border border-gray-100 overflow-hidden"
                                                >
                                                    {/* Blurry Content */}
                                                    <div className="flex items-center gap-4 filter blur-sm opacity-50 select-none pointer-events-none w-full">
                                                        <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                                                            <div className="w-full h-full bg-gray-300" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="font-bold text-lg text-gray-900">Formateur Qualifié</p>
                                                            <p className="text-sm text-emerald-700 font-medium">Expert en la matière</p>
                                                            <div className="flex items-center gap-1 mt-1">
                                                                <span className="text-yellow-400">⭐⭐⭐⭐⭐</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Locked Overlay */}
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-white/10 backdrop-blur-[2px]">
                                                        <div className="bg-white/90 px-3 py-1.5 rounded-full shadow-sm border border-gray-200 flex items-center gap-2">
                                                            <span className="text-gray-500">🔒</span>
                                                            <span className="text-xs font-semibold text-gray-600">Identité protégée</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-4 text-center">
                                            <p className="text-sm text-emerald-800 bg-white/50 py-2 px-4 rounded-lg inline-block border border-emerald-200">
                                                Pour plus d'informations sur nos formateurs, veuillez nous contacter directement.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Objectives Card */}
                                {objectives.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200'}`}>
                                        <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                                            🎯 Objectifs de formation
                                        </h3>
                                        <ul className="space-y-3">
                                            {objectives.map((objective, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-blue-600 font-bold mt-1">✓</span>
                                                    <span className="text-gray-800">{objective}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Pedagogical Objectives Card */}
                                {pedagogicalObjectives.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl p-6 border border-cyan-200'}`}>
                                        <h3 className="text-xl font-bold text-cyan-900 mb-4 flex items-center gap-2">
                                            🧠 Objectifs pédagogiques
                                        </h3>
                                        <ul className="space-y-3">
                                            {pedagogicalObjectives.map((objective, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-cyan-600 font-bold mt-1">✓</span>
                                                    <span className="text-gray-800">{objective}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Content / Concepts clés Card */}
                                {content.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200'}`}>
                                        <h3 className="text-xl font-bold text-indigo-900 mb-4 flex items-center gap-2">
                                            📚 Contenus / Concepts clés à aborder
                                        </h3>
                                        <ul className="space-y-3">
                                            {content.map((item, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-indigo-600 font-bold mt-1">•</span>
                                                    <span className="text-gray-800">{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Methods Card */}
                                {methods.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200'}`}>
                                        <h3 className="text-xl font-bold text-purple-900 mb-4 flex items-center gap-2">
                                            🛠️ Méthodes et Moyens Pédagogiques
                                        </h3>
                                        <ul className="space-y-3">
                                            {methods.map((method, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-purple-600 font-bold mt-1">•</span>
                                                    <span className="text-gray-800">{method}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Methodology Card */}
                                {methodology.length > 0 && (
                                    <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200' : 'bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200'}`}>
                                        <h3 className="text-xl font-bold text-green-900 mb-4 flex items-center gap-2">
                                            ✓ Méthodologie
                                        </h3>
                                        <ul className="space-y-3">
                                            {methodology.map((method, idx) => (
                                                <li key={idx} className="flex items-start gap-3">
                                                    <span className="text-green-600 font-bold text-lg">✔</span>
                                                    <span className="text-gray-800">{method}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            {/* Right Column - Price & Pricing Mode */}
                            <div className="lg:col-span-1 space-y-6">

                                {/* Price Card with Inter/Intra Toggle */}
                                <div className={`${isClassic ? 'bg-gray-50 rounded-lg p-6 border border-gray-200 sticky top-8' : 'bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-6 border-2 border-primary-300 sticky top-8'}`}>
                                    {/* Pricing Mode Toggle - Hide if A la carte */}
                                    {training.type !== 'a_la_carte' && (
                                        <div className="flex gap-2 mb-4">
                                            <button
                                                onClick={() => setPricingMode('inter')}
                                                className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${pricingMode === 'inter'
                                                    ? 'bg-primary-600 text-white shadow-md'
                                                    : 'bg-white text-gray-700 hover:bg-gray-100'
                                                    }`}
                                            >
                                                Inter-entreprise
                                            </button>
                                            <button
                                                onClick={() => setPricingMode('intra')}
                                                className={`flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all ${pricingMode === 'intra'
                                                    ? 'bg-primary-600 text-white shadow-md'
                                                    : 'bg-white text-gray-700 hover:bg-gray-100'
                                                    }`}
                                            >
                                                Intra-entreprise
                                            </button>
                                        </div>
                                    )}

                                    <div className="text-center mb-4">
                                        {training.type !== 'a_la_carte' && (
                                            <p className="text-gray-600 text-sm font-medium mb-2">
                                                {pricingMode === 'inter' ? 'Prix par personne' : 'Prix par jour'}
                                            </p>
                                        )}
                                        {discount.is_active && discount.percentage > 0 && (training.type === 'a_la_carte' ? training.price : calculatePrice()) > 0 ? (
                                            <>
                                                <p className="text-lg text-gray-400 line-through mb-1">
                                                    {training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice()} DT
                                                </p>
                                                <p className="text-4xl font-bold text-red-500 mb-1">
                                                    {Math.round((training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice()) * (1 - discount.percentage / 100))} DT
                                                </p>
                                                <span className="inline-block px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full">-{discount.percentage}% Promotion</span>
                                            </>
                                        ) : (
                                            <p className="text-4xl font-bold text-primary-600 mb-1">
                                                {training.type === 'a_la_carte' ? (training.price || 0) : calculatePrice()} DT
                                            </p>
                                        )}
                                        {training.type === 'a_la_carte' && (
                                            <p className="text-green-600 text-sm font-semibold mt-1">
                                                Prix net (TVA 0%)
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-3 py-4 border-y border-primary-200">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-gray-700">Durée:</span>
                                            <span className="font-semibold text-gray-900">{durationText}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-gray-700">Heures/jour:</span>
                                            <span className="font-semibold text-gray-900">{hoursPerDay}h</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-gray-700">Catégorie:</span>
                                            <span className="font-semibold text-gray-900">{training.category_name}</span>
                                        </div>
                                    </div>

                                    <div className="mt-4 mb-6">
                                        <span className="inline-block px-4 py-2 bg-green-100 text-green-800 text-sm font-bold rounded-full">
                                            ✓ En cours
                                        </span>
                                    </div>

                                    <button
                                        onClick={() => setShowQuotationModal(true)}
                                        className="w-full bg-white text-primary-600 font-bold py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors duration-200 border-2 border-primary-300 mb-3">
                                        📋 Demander un devis
                                    </button>

                                    {user?.role === 'organisme' && (
                                        <button
                                            onClick={handleCollaborate}
                                            disabled={isCollaborating || collaborationStatus}
                                            className={`w-full mb-3 font-bold py-3 px-4 rounded-lg transition-all duration-200 border-2 flex items-center justify-center gap-2 ${collaborationStatus === 'accepted'
                                                ? 'bg-teal-50 border-teal-200 text-teal-700 cursor-default'
                                                : collaborationStatus === 'pending'
                                                    ? 'bg-amber-50 border-amber-200 text-amber-700 cursor-default'
                                                    : 'bg-white border-teal-600 text-teal-600 hover:bg-teal-50'
                                                }`}
                                        >
                                            {collaborationStatus === 'accepted' ? (
                                                <><span>✅</span> Partenaire Officiel</>
                                            ) : collaborationStatus === 'pending' ? (
                                                <><span>⏳</span> Demande en attente</>
                                            ) : (
                                                <>
                                                    {isCollaborating ? (
                                                        <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                                                    ) : (
                                                        <><span>🤝</span> Proposer une Collaboration</>
                                                    )}
                                                </>
                                            )}
                                        </button>
                                    )}

                                    {/* View Full Details Button */}
                                    <button
                                        onClick={() => { handleClose(); navigate(`/formations/${training.id}`); }}
                                        className={`w-full font-bold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 mb-3 ${isClassic ? 'bg-gray-900 hover:bg-gray-800 text-white' : 'bg-gradient-to-r from-gray-900 to-gray-800 hover:from-gray-800 hover:to-gray-700 text-white transform hover:scale-105 shadow-md'}`}
                                    >
                                        📄 Voir tous les détails →
                                    </button>

                                    {/* Action Buttons */}
                                    <div className="space-y-2">
                                        <button
                                            onClick={handlePayNow}
                                            className={`w-full text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 ${isClassic ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 transform hover:scale-105 shadow-md hover:shadow-lg'}`}>
                                            📅 Réserver maintenant
                                        </button>
                                        <button
                                            onClick={handleAddToCart}
                                            className="w-full bg-slate-100 hover:bg-slate-200 text-gray-900 font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105">
                                            🛒 Ajouter au panier
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default TrainingModal;
