import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api, { trainersAPI, BASE_URL } from '../services/api';
import TrainingModal from '../components/TrainingModal';
import TrainerProfileModal from '../components/TrainerProfileModal';
import Chat from '../components/Chat';

const OrganismeProfile = () => {
    const { user } = useAuth();
    const toast = useToast();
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
            // Re-using common endpoints for favorites
            const trainersResponse = await api.get('/favorites/trainers');
            setFavoriteTrainers(trainersResponse.data.trainers || []);

            const trainingsResponse = await api.get('/favorites/trainings');
            setFavoriteTrainingsRequests(trainingsResponse.data.trainings || []);

            // Specialized endpoints for organisme
            try {
                const referralResponse = await api.get('/organismes/referral-stats');
                setReferralStats(referralResponse.data);
            } catch (e) {
                console.error('Failed to load referral stats', e);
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

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-teal-600 to-emerald-500 text-white py-12">
                <div className="container mx-auto px-4 flex flex-col md:flex-row items-center gap-8">
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/20 backdrop-blur-md border-4 border-white shadow-xl flex items-center justify-center overflow-hidden">
                        {organismeInfo.logoUrl ? (
                            <img src={organismeInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-5xl font-bold">{organismeInfo.organismeName?.[0] || 'O'}</span>
                        )}
                    </div>
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-4xl font-bold mb-2">{organismeInfo.organismeName || 'Organisme de Formation'}</h1>
                        <p className="text-teal-50 text-lg">Espace Organisme de Formation</p>
                        <div className="flex flex-wrap gap-4 mt-4 justify-center md:justify-start">
                            <span className="flex items-center gap-2 text-sm bg-white/10 px-3 py-1 rounded-full">
                                📧 {organismeInfo.email}
                            </span>
                            {organismeInfo.phone && (
                                <span className="flex items-center gap-2 text-sm bg-white/10 px-3 py-1 rounded-full">
                                    📞 {organismeInfo.phone}
                                </span>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => setEditMode(!editMode)}
                        className="bg-white text-teal-600 px-6 py-2 rounded-lg font-semibold hover:bg-teal-50 transition-colors shadow-lg"
                    >
                        {editMode ? 'Annuler' : 'Modifier le profil'}
                    </button>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar */}
                    <aside className="w-full lg:w-64 space-y-6">
                        <div className="bg-white rounded-xl shadow-sm p-4 overflow-hidden border border-gray-100">
                            <nav className="space-y-1">
                                {[
                                    { id: 'organisme', label: 'Informations', icon: '🏫' },
                                    { id: 'interactions', label: 'Messages', icon: '💬' },
                                    { id: 'trainers', label: 'Formateurs', icon: '👨‍🏫' },
                                    { id: 'trainings', label: 'Formations', icon: '📚' }
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === tab.id
                                            ? 'bg-teal-50 text-teal-700 font-bold border-l-4 border-teal-500'
                                            : 'text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        <span>{tab.icon}</span>
                                        <span>{tab.label}</span>
                                    </button>
                                ))}
                            </nav>
                        </div>

                        <div className="bg-teal-700 text-white rounded-xl p-5 shadow-lg relative overflow-hidden">
                            <div className="relative z-10">
                                <h3 className="font-bold mb-2">💎 Parrainage</h3>
                                <p className="text-xs text-teal-100 mb-4">Gagnez des crédits en invitant vos collaborateurs.</p>
                                <div className="bg-white/10 p-2 rounded text-xs break-all font-mono border border-white/20">
                                    {window.location.origin}/register?ref={referralStats.referral_code || '...'}
                                </div>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(`${window.location.origin}/register?ref=${referralStats.referral_code}`);
                                        toast.show('Lien copié !', 'success');
                                    }}
                                    className="w-full mt-3 bg-white text-teal-700 py-2 rounded font-bold text-xs hover:bg-teal-50 transition-colors"
                                >
                                    Copier le lien
                                </button>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 flex items-center justify-between">
                            <div>
                                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Vos Crédits</p>
                                <p className="text-2xl font-black text-teal-600">{organismeInfo.credits}</p>
                            </div>
                            <span className="text-3xl">🪙</span>
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                        {activeTab === 'organisme' && (
                            <div className="space-y-8">
                                {editMode ? (
                                    <form onSubmit={(e) => { e.preventDefault(); handleSaveInfo(); }} className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="md:col-span-2 space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Logo de l'organisme</label>
                                                <div className="flex items-center gap-4">
                                                    <div className="w-16 h-16 rounded-full border bg-gray-50 flex items-center justify-center overflow-hidden">
                                                        {organismeInfo.logoUrl ? <img src={organismeInfo.logoUrl} className="w-full h-full object-cover" /> : '?'}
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
                                                    }} className="text-sm border p-1 rounded" />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Nom de l'Organisme *</label>
                                                <input type="text" value={organismeInfo.organismeName} onChange={(e) => handleInfoChange('organismeName', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" required />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Matricule Fiscale</label>
                                                <input type="text" value={organismeInfo.fiscalId} disabled className="w-full px-4 py-2 border rounded-lg bg-gray-50 text-gray-500" />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Domaine principal</label>
                                                <select value={organismeInfo.domain} onChange={(e) => handleInfoChange('domain', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500">
                                                    {domainOptions.map(d => <option key={d} value={d}>{d}</option>)}
                                                </select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Site Internet</label>
                                                <input type="url" value={organismeInfo.website} onChange={(e) => handleInfoChange('website', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" placeholder="https://..." />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Téléphone de contact</label>
                                                <input type="tel" value={organismeInfo.phone} onChange={(e) => handleInfoChange('phone', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Ville</label>
                                                <input type="text" value={organismeInfo.city} onChange={(e) => handleInfoChange('city', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                            </div>

                                            <div className="md:col-span-2 space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Types d'organisme</label>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                    {organismeTypeOptions.map(option => (
                                                        <label key={option} className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer">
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
                                                                className="w-4 h-4 text-teal-600 rounded"
                                                            />
                                                            <span className="text-sm">{option}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="md:col-span-2 space-y-2">
                                                <label className="text-sm font-bold text-gray-700">Adresse complète</label>
                                                <textarea value={organismeInfo.address} onChange={(e) => handleInfoChange('address', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" rows="2"></textarea>
                                            </div>

                                            <div className="md:col-span-2 mt-4">
                                                <h3 className="text-lg font-bold text-teal-800 border-b pb-2 mb-4 flex items-center gap-2">👤 Informations du Responsable</h3>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-2">
                                                        <label className="text-sm font-bold text-gray-700">Nom du Responsable</label>
                                                        <input type="text" value={organismeInfo.responsibleName} onChange={(e) => handleInfoChange('responsibleName', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="text-sm font-bold text-gray-700">Fonction / Titre</label>
                                                        <input type="text" value={organismeInfo.responsibleTitle} onChange={(e) => handleInfoChange('responsibleTitle', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="text-sm font-bold text-gray-700">Email du Responsable</label>
                                                        <input type="email" value={organismeInfo.responsibleEmail} onChange={(e) => handleInfoChange('responsibleEmail', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="text-sm font-bold text-gray-700">Téléphone du Responsable</label>
                                                        <input type="tel" value={organismeInfo.responsiblePhone} onChange={(e) => handleInfoChange('responsiblePhone', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-4 flex gap-3">
                                            <button type="submit" disabled={loading} className="bg-teal-600 text-white px-8 py-2 rounded-lg font-bold hover:bg-teal-700 transition-colors disabled:opacity-50">
                                                {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
                                            </button>
                                            <button type="button" onClick={() => setEditMode(false)} className="bg-gray-100 text-gray-700 px-8 py-2 rounded-lg font-bold hover:bg-gray-200 transition-colors">
                                                Annuler
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="bg-teal-50/50 p-6 rounded-2xl">
                                            <h3 className="text-teal-800 font-bold mb-4 flex items-center gap-2">🏢 Informations de l'Organisme</h3>
                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Nom</p>
                                                    <p className="font-semibold text-gray-800 text-lg">{organismeInfo.organismeName}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Matricule Fiscale</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.fiscalId || '—'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Domaine</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.domain || 'Non défini'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Types d'organisme</p>
                                                    <div className="flex flex-wrap gap-2 mt-1">
                                                        {organismeInfo.organismeType?.length > 0 ? (
                                                            organismeInfo.organismeType.map(t => (
                                                                <span key={t} className="px-2 py-1 bg-teal-100 text-teal-700 rounded-md text-xs font-bold">{t}</span>
                                                            ))
                                                        ) : <p className="text-gray-400 text-sm">Non défini</p>}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Site Web</p>
                                                    {organismeInfo.website ? (
                                                        <a href={organismeInfo.website} target="_blank" rel="noreferrer" className="text-teal-600 font-bold hover:underline">{organismeInfo.website}</a>
                                                    ) : <p className="text-gray-400">Non renseigné</p>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-teal-50/50 p-6 rounded-2xl">
                                            <h3 className="text-teal-800 font-bold mb-4 flex items-center gap-2">📍 Localisation & Contact</h3>
                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Email</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.email}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Téléphone</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.phone || 'Non défini'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-teal-600 font-bold uppercase tracking-widest">Adresse</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.address || '—'}, {organismeInfo.city}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="md:col-span-2 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                            <h3 className="text-slate-800 font-bold mb-4 flex items-center gap-2">👤 Responsable de l'Organisme</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                                <div>
                                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Nom</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.responsibleName || '—'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Fonction</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.responsibleTitle || '—'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Email</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.responsibleEmail || '—'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Téléphone</p>
                                                    <p className="font-semibold text-gray-800">{organismeInfo.responsiblePhone || '—'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'interactions' && (
                            <div className="h-[600px] -m-8 rounded-xl overflow-hidden shadow-inner">
                                <Chat isEmbedded={true} viewMode="interactions" />
                            </div>
                        )}

                        {activeTab === 'trainers' && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold flex items-center gap-2">👨‍🏫 Formateurs Favoris</h2>
                                {favoriteTrainers.length === 0 ? (
                                    <div className="py-12 text-center border-2 border-dashed rounded-2xl border-gray-100">
                                        <p className="text-gray-400 mb-4 font-medium">Aucun formateur enregistré dans vos favoris pour le moment.</p>
                                        <a href="/formateurs" className="text-teal-600 font-bold hover:underline">Découvrir nos formateurs →</a>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {favoriteTrainers.map(t => (
                                            <div key={t.id} className="p-4 border rounded-xl hover:shadow-md transition-shadow flex justify-between items-center">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center font-bold text-teal-700">
                                                        {t.photo_url ? <img src={t.photo_url} className="w-full h-full object-cover rounded-full" /> : t.first_name?.[0]}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold">{t.first_name} {t.last_name}</p>
                                                        <p className="text-xs text-gray-500">{t.specialties?.slice(0, 2).join(', ')}</p>
                                                    </div>
                                                </div>
                                                <button onClick={() => openTrainerProfile(t.id)} className="text-teal-600 font-bold text-sm">Profil</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'trainings' && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold flex items-center gap-2">📚 Formations Favorites</h2>
                                {favoriteTrainingsRequests.length === 0 ? (
                                    <div className="py-12 text-center border-2 border-dashed rounded-2xl border-gray-100">
                                        <p className="text-gray-400 mb-4 font-medium">Aucune formation enregistrée dans vos favoris.</p>
                                        <a href="/formations" className="text-teal-600 font-bold hover:underline">Découvrir nos formations →</a>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {favoriteTrainingsRequests.map(tr => (
                                            <div key={tr.id} className="p-4 border rounded-xl hover:bg-gray-50 cursor-pointer">
                                                <h3 className="font-bold text-gray-900">{tr.title}</h3>
                                                <p className="text-sm text-gray-500 mt-1 line-clamp-1">{tr.description}</p>
                                                <div className="flex gap-4 mt-3 text-xs font-bold text-teal-700 uppercase tracking-widest">
                                                    <span>⏳ {tr.duration}h</span>
                                                    <span>📊 {tr.level}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </main>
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
