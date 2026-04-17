import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import { useLayout } from '../context/LayoutContext';
import api, { trainersAPI, BASE_URL } from '../services/api';
import TrainingModal from '../components/TrainingModal';
import TrainerProfileModal from '../components/TrainerProfileModal';
import Chat from '../components/Chat';

const OrganismeProfile = () => {
    const { user } = useAuth();
    const toast = useToast();
    const { layoutType } = useLayout();
    const isClassic = layoutType === 'classic';
    const [activeTab, setActiveTab] = useState('organisme');
    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState(false);

    const [organismeInfo, setOrganismeInfo] = useState({
        organismeName: '',
        fiscalId: '',
        email: user?.email || '',
        phone: '',
        logoUrl: '',
        domain: '',
        address: '',
        city: '',
        website: '',
        organismeType: [],
        credits: 0,
        responsibleName: '',
        responsibleTitle: '',
        responsibleEmail: '',
        responsiblePhone: ''
    });

    const [referralStats, setReferralStats] = useState({
        referral_code: '',
        total_referrals: 0,
        earned_credits: 0
    });

    const [favoriteTrainers, setFavoriteTrainers] = useState([]);
    const [favoriteTrainingsRequests, setFavoriteTrainingsRequests] = useState([]);
    const [submittedRequests, setSubmittedRequests] = useState([]);
    const [collaborations, setCollaborations] = useState([]);

    // Modals state
    const [selectedTraining, setSelectedTraining] = useState(null);
    const [showTrainingModal, setShowTrainingModal] = useState(false);
    const [showTrainerModal, setShowTrainerModal] = useState(false);
    const [selectedTrainer, setSelectedTrainer] = useState(null);

    const domainOptions = [
        'IT / Informatique',
        'Finance / Comptabilité',
        'Ressources Humaines',
        'Marketing / Communication',
        'Vente / Commerce',
        'Logistique / Transport',
        'Production / Industrie',
        'Santé',
        'Education',
        'Construction',
        'Autre'
    ];

    const organismeTypeOptions = [
        'Bureau de formation',
        'Université',
        'Ecole',
        'Autre'
    ];

    useEffect(() => {
        loadOrganismeData();
        loadOrganismeProfile();
    }, []);

    const loadOrganismeData = async () => {
        try {
            const trainersResponse = await api.get('/favorites/trainers');
            setFavoriteTrainers(trainersResponse.data.trainers || []);

            const trainingsResponse = await api.get('/favorites/trainings');
            setFavoriteTrainingsRequests(trainingsResponse.data.trainings || []);

            try {
                const referralResponse = await api.get('/organismes/referral-stats');
                setReferralStats(referralResponse.data);
            } catch (e) {
                console.error('Failed to load referral stats', e);
            }

            try {
                const collabsResponse = await api.get('/collaboration/training-requests');
                setCollaborations(collabsResponse.data.collaborations || []);
            } catch (e) {
                console.error('Failed to load collaborations', e);
            }
        } catch (error) {
            console.error('Failed to load organisme data:', error);
        }
    };

    const loadOrganismeProfile = async () => {
        try {
            const res = await api.get('/organismes/profile');
            const o = res.data.organisme || res.data;
            if (o) {
                setOrganismeInfo(prev => {
                    let logoUrl = o.logo_url || prev.logoUrl;
                    if (logoUrl && !logoUrl.startsWith('http')) {
                        logoUrl = `${BASE_URL}${logoUrl}`;
                    }

                    return {
                        ...prev,
                        organismeName: o.organisme_name || prev.organismeName,
                        fiscalId: o.fiscal_id || prev.fiscalId,
                        email: o.user_email || o.email || prev.email,
                        phone: o.phone || prev.phone,
                        logoUrl: logoUrl,
                        domain: o.domain || prev.domain,
                        address: o.address || prev.address,
                        city: o.city || prev.city,
                        website: o.website || prev.website,
                        organismeType: o.organisme_type || prev.organismeType,
                        credits: o.credits !== undefined ? o.credits : (prev.credits || 0),
                        responsibleName: o.responsible_name || prev.responsibleName,
                        responsibleTitle: o.responsible_title || prev.responsibleTitle,
                        responsibleEmail: o.responsible_email || prev.responsibleEmail,
                        responsiblePhone: o.responsible_phone || prev.responsiblePhone
                    };
                });
            }
        } catch (error) {
            console.error('Failed to load organisme profile:', error);
        }
    };

    const handleInfoChange = (field, value) => {
        setOrganismeInfo(prev => ({ ...prev, [field]: value }));
    };

    const handleSaveInfo = async () => {
        if (!organismeInfo.organismeName) {
            toast.show('Le nom de l\'organisme est obligatoire', 'error');
            return;
        }

        setLoading(true);
        try {
            await api.put('/organismes/profile', organismeInfo);
            toast.show('Profil organisme mis à jour avec succès', 'success');
            setEditMode(false);
            loadOrganismeProfile();
        } catch (error) {
            console.error('Failed to update organisme info:', error);
            toast.show('Erreur lors de la mise à jour', 'error');
        } finally {
            setLoading(false);
        }
    };

    const openTrainerProfile = async (trainerId) => {
        try {
            const response = await trainersAPI.getById(trainerId);
            const trainerData = {
                ...response.data.trainer,
                reviews: response.data.reviews || []
            };
            setSelectedTrainer(trainerData);
            setShowTrainerModal(true);
        } catch (error) {
            console.error('Failed to fetch trainer profile:', error);
            toast.show('Erreur lors du chargement du profil', 'error');
        }
    };

    // Theme colors based on layout
    const theme = isClassic
        ? { primary: '#6366f1', primaryHover: '#4f46e5', primaryLight: '#eef2ff', primaryLightBorder: '#c7d2fe', primaryText: '#4338ca', activeBg: 'bg-indigo-50', activeText: 'text-indigo-700', tagBg: 'bg-indigo-50', tagText: 'text-indigo-600', btnClass: '' }
        : { primary: '#2563eb', primaryHover: '#1d4ed8', primaryLight: '#eff6ff', primaryLightBorder: '#bfdbfe', primaryText: '#1d4ed8', activeBg: 'bg-blue-50', activeText: 'text-blue-700', tagBg: 'bg-blue-50', tagText: 'text-blue-600', btnClass: '' };

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Page Header */}
            <div className={isClassic ? 'bg-white border-b-2 border-indigo-100' : 'bg-white border-b border-gray-200'}>
                {isClassic && <div className="h-1" style={{ background: 'linear-gradient(90deg, #6366f1, #a78bfa, #6366f1)' }}></div>}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-6">
                            <div className={`w-24 h-24 rounded-full border-2 flex items-center justify-center overflow-hidden flex-shrink-0 ${isClassic ? 'border-indigo-200 bg-indigo-50' : 'border-gray-200 bg-gray-50'}`}>
                                {organismeInfo.logoUrl ? (
                                    <img src={organismeInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                    <span className={`text-3xl font-bold ${isClassic ? 'text-indigo-300' : 'text-gray-400'}`}>{organismeInfo.organismeName?.[0] || 'O'}</span>
                                )}
                            </div>
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">{organismeInfo.organismeName || 'Organisme de Formation'}</h1>
                                <p className={`text-sm ${isClassic ? 'text-indigo-400 font-medium' : 'text-gray-500'}`}>Espace Organisme de Formation</p>
                                <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-600 font-medium">
                                    <span className="flex items-center gap-1">
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                        {organismeInfo.email}
                                    </span>
                                    {organismeInfo.phone && (
                                        <span className="flex items-center gap-1">
                                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                            {organismeInfo.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col md:items-end gap-3 w-full md:w-auto mt-4 md:mt-0">
                            <div className={`px-4 py-2 rounded-lg border flex items-center justify-between gap-6 w-full md:w-auto`} style={{ backgroundColor: theme.primaryLight, color: theme.primaryText, borderColor: theme.primaryLightBorder }}>
                                <span className="text-sm font-semibold">Crédits</span>
                                <span className="text-xl font-bold">{organismeInfo.credits} pts</span>
                            </div>
                            <button
                                onClick={() => setEditMode(!editMode)}
                                className="px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-colors w-full md:w-auto text-center"
                                style={{ backgroundColor: theme.primary }}
                                onMouseEnter={e => e.target.style.backgroundColor = theme.primaryHover}
                                onMouseLeave={e => e.target.style.backgroundColor = theme.primary}
                            >
                                {editMode ? 'Annuler' : 'Modifier le profil'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar Tabs */}
                    <div className="lg:w-64 flex-shrink-0">
                        <div className="bg-white border border-gray-200 rounded-xl p-4 sticky top-24 shadow-sm">
                            <nav className="space-y-1">
                                {[
                                    { id: 'organisme', label: 'Informations', icon: '🏫' },
                                    { id: 'interactions', label: 'Messages', icon: '💬' },
                                    { id: 'trainers', label: 'Formateurs favoris', icon: '👨‍🏫' },
                                    { id: 'collaborations', label: 'Collaborations', icon: '🤝' }
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${activeTab === tab.id
                                            ? `${theme.activeBg} ${theme.activeText}`
                                            : 'text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        <span className="text-lg">{tab.icon}</span>
                                        <span>{tab.label}</span>
                                    </button>
                                ))}
                            </nav>

                            <div className="mt-8 pt-6 border-t border-gray-100">
                                <h3 className="text-xs font-bold text-gray-900 mb-2 uppercase tracking-wide px-2">💎 Parrainage</h3>
                                <p className="text-xs text-gray-500 mb-4 px-2">Gagnez des crédits en invitant vos collaborateurs.</p>
                                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs font-mono text-gray-600 break-all mb-4">
                                    {window.location.origin}/register?ref={referralStats.referral_code || '...'}
                                </div>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(`${window.location.origin}/register?ref=${referralStats.referral_code}`);
                                        toast.show('Lien copié !', 'success');
                                    }}
                                    className="w-full bg-white border border-gray-200 text-gray-700 py-2.5 rounded-lg text-xs font-bold hover:bg-gray-50 transition-colors"
                                >
                                    Copier le lien
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content Column */}
                    <div className="flex-1">
                        {activeTab === 'organisme' && !editMode && (
                            <div className="space-y-6 animate-fade-in-up">
                                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                                    <div className="bg-gray-50 px-6 py-5 border-b border-gray-200">
                                        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">🏢 Informations de l'Organisme</h2>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Nom</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.organismeName || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Matricule Fiscale</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.fiscalId || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Email</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.email}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Téléphone</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.phone || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Domaine</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.domain || 'Non défini'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Types d'organisme</p>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {organismeInfo.organismeType?.length > 0 ? (
                                                    organismeInfo.organismeType.map(t => (
                                                        <span key={t} className={`px-2.5 py-1 rounded text-xs font-semibold ${theme.tagBg} ${theme.tagText}`}>{t}</span>
                                                    ))
                                                ) : <p className="text-gray-400 text-sm font-medium">Non défini</p>}
                                            </div>
                                        </div>
                                        <div className="md:col-span-2">
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Site Web</p>
                                            {organismeInfo.website ? (
                                                <a href={organismeInfo.website} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline">{organismeInfo.website}</a>
                                            ) : <p className="text-gray-400 text-sm font-medium">Non renseigné</p>}
                                        </div>
                                        <div className="md:col-span-2">
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Adresse</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.address || '-'}, {organismeInfo.city || '-'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                                    <div className="bg-gray-50 px-6 py-5 border-b border-gray-200">
                                        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">👤 Responsable de l'Organisme</h2>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Nom</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.responsibleName || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Fonction</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.responsibleTitle || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Email</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.responsibleEmail || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Téléphone</p>
                                            <p className="font-semibold text-gray-900">{organismeInfo.responsiblePhone || '-'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'organisme' && editMode && (
                            <form onSubmit={(e) => { e.preventDefault(); handleSaveInfo(); }} className="space-y-8 animate-fade-in-up bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Modifier les informations</h2>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">Logo de l'organisme</label>
                                        <div className="flex items-center gap-6">
                                            <div className="w-20 h-20 rounded-full border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
                                                {organismeInfo.logoUrl ? <img src={organismeInfo.logoUrl} className="w-full h-full object-cover" /> : <span className="text-gray-400 text-sm">Aucun</span>}
                                            </div>
                                            <input type="file" accept="image/*" onChange={async (e) => {
                                                const file = e.target.files[0];
                                                if (!file) return;
                                                const fd = new FormData();
                                                fd.append('logo', file);
                                                try {
                                                    const res = await api.post('/organismes/upload-logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                                                    handleInfoChange('logoUrl', `${BASE_URL}${res.data.logoUrl}`);
                                                    toast.show('Logo mis à jour', 'success');
                                                } catch (err) { toast.show('Erreur upload', 'error'); }
                                            }} className="text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Nom de l'Organisme *</label>
                                        <input type="text" value={organismeInfo.organismeName} onChange={(e) => handleInfoChange('organismeName', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" required />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Matricule Fiscale</label>
                                        <input type="text" value={organismeInfo.fiscalId} disabled className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed outline-none" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Domaine principal</label>
                                        <select value={organismeInfo.domain} onChange={(e) => handleInfoChange('domain', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none">
                                            <option value="">Sélectionner</option>
                                            {domainOptions.map(d => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Site Internet</label>
                                        <input type="url" value={organismeInfo.website} onChange={(e) => handleInfoChange('website', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="https://..." />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Téléphone</label>
                                        <input type="tel" value={organismeInfo.phone} onChange={(e) => handleInfoChange('phone', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Ville</label>
                                        <input type="text" value={organismeInfo.city} onChange={(e) => handleInfoChange('city', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">Types d'organisme</label>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {organismeTypeOptions.map(option => (
                                                <label key={option} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors bg-white">
                                                    <input
                                                        type="checkbox"
                                                        checked={organismeInfo.organismeType?.includes(option)}
                                                        onChange={(e) => {
                                                            const types = [...(organismeInfo.organismeType || [])];
                                                            if (e.target.checked) types.push(option);
                                                            else {
                                                                const index = types.indexOf(option);
                                                                if (index > -1) types.splice(index, 1);
                                                            }
                                                            handleInfoChange('organismeType', types);
                                                        }}
                                                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm font-medium text-gray-700">{option}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Adresse complète</label>
                                        <textarea value={organismeInfo.address} onChange={(e) => handleInfoChange('address', e.target.value)} className="w-full px-4 py-3 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" rows="3"></textarea>
                                    </div>
                                </div>

                                <div className="mt-8 pt-8 border-t border-gray-100">
                                    <h3 className="text-lg font-bold text-gray-900 mb-6">👤 Informations du Responsable</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Nom du Responsable</label>
                                            <input type="text" value={organismeInfo.responsibleName} onChange={(e) => handleInfoChange('responsibleName', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Fonction / Titre</label>
                                            <input type="text" value={organismeInfo.responsibleTitle} onChange={(e) => handleInfoChange('responsibleTitle', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Email du Responsable</label>
                                            <input type="email" value={organismeInfo.responsibleEmail} onChange={(e) => handleInfoChange('responsibleEmail', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Téléphone du Responsable</label>
                                            <input type="tel" value={organismeInfo.responsiblePhone} onChange={(e) => handleInfoChange('responsiblePhone', e.target.value)} className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-8 border-t border-gray-100 flex gap-4">
                                    <button type="submit" disabled={loading} className="px-8 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50">
                                        {loading ? 'Enregistrement en cours...' : 'Enregistrer les modifications'}
                                    </button>
                                    <button type="button" onClick={() => setEditMode(false)} className="px-8 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors">
                                        Annuler
                                    </button>
                                </div>
                            </form>
                        )}

                        {activeTab === 'interactions' && (
                            <div className="h-[650px] border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
                                <Chat isEmbedded={true} viewMode="interactions" />
                            </div>
                        )}

                        {activeTab === 'trainers' && (
                            <div className="space-y-6">
                                <div className="mb-6">
                                    <h2 className="text-xl font-bold text-gray-900">Formateurs Favoris</h2>
                                    <p className="text-sm text-gray-500 mt-1">Gérez votre liste de formateurs sauvegardés pour de futures collaborations.</p>
                                </div>
                                
                                {favoriteTrainers.length === 0 ? (
                                    <div className="text-center py-20 border border-dashed border-gray-200 rounded-xl bg-white shadow-sm">
                                        <div className="text-4xl mb-4">👨‍🏫</div>
                                        <p className="text-gray-500 mb-4 font-medium">Vous n'avez pas encore de formateurs dans vos favoris.</p>
                                        <a href="/formateurs" className="inline-flex items-center px-5 py-2.5 bg-blue-50 text-blue-700 rounded-lg font-semibold text-sm hover:bg-blue-100 transition-colors">Découvrir les formateurs →</a>
                                    </div>
                                ) : (
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {favoriteTrainers.map(t => (
                                            <div key={t.id} className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group flex items-center justify-between" onClick={() => openTrainerProfile(t.id)}>
                                                <div className="flex items-center gap-4">
                                                    <div className="w-14 h-14 rounded-full border border-gray-100 bg-gray-50 flex items-center justify-center font-bold text-gray-400 overflow-hidden flex-shrink-0">
                                                        {t.photo_url ? <img src={t.photo_url} className="w-full h-full object-cover" /> : t.first_name?.[0]}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{t.first_name} {t.last_name}</h3>
                                                        <p className="text-xs font-medium text-gray-500 mt-1 bg-gray-50 inline-block px-2 py-0.5 rounded border border-gray-100">{t.specialties?.[0] || 'Formateur'}</p>
                                                    </div>
                                                </div>
                                                <div className="hidden group-hover:flex px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg transition-colors">
                                                    Voir le profil
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'collaborations' && (
                            <div className="space-y-6">
                                <div className="mb-6">
                                    <h2 className="text-xl font-bold text-gray-900">Demandes de Collaboration</h2>
                                    <p className="text-sm text-gray-500 mt-1">Suivez l'état des demandes de collaboration que vous avez envoyées.</p>
                                </div>

                                {collaborations.length === 0 ? (
                                    <div className="text-center py-20 border border-dashed border-gray-200 rounded-xl bg-white shadow-sm">
                                        <div className="text-4xl mb-4">🤝</div>
                                        <p className="text-gray-500 mb-4 font-medium">Vous n'avez envoyé aucune demande de collaboration.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {collaborations.map(c => (
                                            <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-3">
                                                        <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-widest border ${
                                                            c.status === 'accepted' ? 'bg-green-50 text-green-700 border-green-200' :
                                                            c.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                                                            'bg-yellow-50 text-yellow-700 border-yellow-200'
                                                        }`}>
                                                            {c.status === 'accepted' ? 'Acceptée' : c.status === 'rejected' ? 'Refusée' : 'En attente'}
                                                        </span>
                                                        <span className="text-xs text-gray-400 font-medium">Envoyée le {new Date(c.created_at).toLocaleDateString('fr-FR')}</span>
                                                    </div>
                                                    <h3 className="text-base font-bold text-gray-900 mb-1.5">{c.training_title}</h3>
                                                    <p className="text-sm text-gray-600 flex items-center gap-2 font-medium">
                                                        <span className="text-gray-400">👤 Formateur: </span>
                                                        <span className="text-gray-900">{c.trainer_first_name} {c.trainer_last_name}</span>
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-3 mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0 border-gray-100">
                                                    <button
                                                        onClick={() => window.location.href = `/chat?user=${c.trainer_id}`}
                                                        className="w-full md:w-auto px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                                                        Discuter
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {showTrainerModal && selectedTrainer && (
                <TrainerProfileModal
                    onClose={() => setShowTrainerModal(false)}
                    trainer={selectedTrainer}
                />
            )}
        </div>
    );
};

export default OrganismeProfile;
