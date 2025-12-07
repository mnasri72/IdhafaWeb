import { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from '../components/ToastContext';

const LogoManager = () => {
    const toast = useToast();
    const [logo, setLogo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        fetchLogo();
    }, []);

    const fetchLogo = async () => {
        try {
            setLoading(true);
            const res = await api.get('/content/logo');
            if (res.data.url) {
                setLogo(res.data.url);
            }
        } catch (error) {
            console.error('Error fetching logo:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.show('Veuillez sélectionner une image valide', 'error');
            return;
        }

        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            toast.show('L\'image ne doit pas dépasser 2MB', 'error');
            return;
        }

        // Convert to base64
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            const base64 = reader.result;
            await uploadLogo(base64);
        };
    };

    const uploadLogo = async (base64) => {
        try {
            setUploading(true);
            const res = await api.post('/content/logo', { image: base64 });
            setLogo(res.data.url);
            toast.show('Logo mis à jour avec succès', 'success');
            // Force reload to update logo everywhere (simple solution)
            // window.location.reload(); 
            // Better: dispatch event or use context. For now, simple state update is fine for this component.
        } catch (error) {
            console.error('Error uploading logo:', error);
            toast.show('Erreur lors de la mise à jour du logo', 'error');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                <span className="text-3xl">🎨</span>
                Gestion du Logo
            </h2>

            <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="flex-1">
                    <p className="text-gray-600 mb-4">
                        Modifiez le logo du site web. Ce logo apparaîtra dans la barre de navigation et le pied de page.
                        Format recommandé : PNG transparent, max 2MB.
                    </p>

                    <div className="relative">
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                            id="logo-upload"
                            disabled={uploading}
                        />
                        <label
                            htmlFor="logo-upload"
                            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition-all transform hover:scale-105 cursor-pointer shadow-lg ${uploading
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                                }`}
                        >
                            {uploading ? (
                                <>
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Téléchargement...
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    Choisir un nouveau logo
                                </>
                            )}
                        </label>
                    </div>
                </div>

                <div className="flex-shrink-0">
                    <div className="w-48 h-48 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative group">
                        {loading ? (
                            <div className="animate-pulse w-full h-full bg-gray-200"></div>
                        ) : logo ? (
                            <div className="relative w-full h-full p-4 flex items-center justify-center">
                                <img
                                    src={logo.startsWith('http') ? logo : `${import.meta.env.VITE_API_URL}${logo}`}
                                    alt="Logo actuel"
                                    className="max-w-full max-h-full object-contain"
                                />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium">
                                    Logo Actuel
                                </div>
                            </div>
                        ) : (
                            <div className="text-center p-4">
                                <span className="text-4xl mb-2 block">🖼️</span>
                                <span className="text-sm text-gray-400 font-medium">Aucun logo défini</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LogoManager;
