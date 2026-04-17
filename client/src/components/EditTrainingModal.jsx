import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

const EditTrainingModal = ({ training, onClose, onSave }) => {
    const isEditMode = !!training;
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [aiGenerating, setAiGenerating] = useState(false);
    const [aiError, setAiError] = useState('');
    const [aiAutoFilling, setAiAutoFilling] = useState(false);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category_id: '',
        level: 'beginner',
        type: 'continue',
        duration_days: 0,
        duration_hours: 0,
        price: 0,
        price_per_day: 0,
        status: 'scheduled',
        scheduled_date: '',
        objectives: '',
        pedagogical_objectives: '',
        content: '',
        methods: '',
        methodology: '',
        image_data: null // For base64 image
    });

    useEffect(() => {
        fetchCategories();
        if (training) {
            setFormData({
                title: training.title || '',
                description: training.description || '',
                category_id: training.category_id || '',
                level: training.level || 'beginner',
                type: training.type || 'continue',
                duration_days: training.duration_days || 0,
                duration_hours: training.duration_hours || 0,
                price: training.price || 0,
                price_per_day: training.price_per_day || 0,
                status: training.status || 'scheduled',
                scheduled_date: training.scheduled_date ? training.scheduled_date.split('T')[0] : '',
                objectives: training.objectives || '',
                pedagogical_objectives: training.pedagogical_objectives || '',
                content: training.content || '',
                methods: training.methods || '',
                methodology: training.methodology || '',
                image_data: training.image_url || null
            });
        }
    }, [training]);

    const fetchCategories = async () => {
        try {
            const response = await api.get('/trainings/categories/all');
            const uniqueCategories = Array.from(
                new Map(response.data.categories.map(item => [item.name, item])).values()
            );
            setCategories(uniqueCategories);
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        if (name === 'category_id' && value === '__add_new__') {
            setIsAddingCategory(true);
            return;
        }
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleAddCustomCategory = async () => {
        if (!newCategoryName.trim()) {
            toast.show('Veuillez entrer un nom de catégorie', 'error');
            return;
        }
        // Check if category already exists locally
        const existing = categories.find(c => c.name.toLowerCase() === newCategoryName.trim().toLowerCase());
        if (existing) {
            setFormData(prev => ({ ...prev, category_id: existing.id }));
            setNewCategoryName('');
            setIsAddingCategory(false);
            toast.show('Cette catégorie existe déjà, elle a été sélectionnée', 'info');
            return;
        }
        try {
            const response = await api.post('/trainings/categories', { name: newCategoryName.trim() });
            const newCat = response.data.category;
            // Deduplicate by id before adding
            setCategories(prev => {
                const filtered = prev.filter(c => c.id !== newCat.id);
                return [...filtered, newCat].sort((a, b) => a.name.localeCompare(b.name));
            });
            setFormData(prev => ({ ...prev, category_id: newCat.id }));
            setNewCategoryName('');
            setIsAddingCategory(false);
            toast.show('Catégorie ajoutée avec succès !', 'success');
        } catch (error) {
            console.error('Error adding category:', error);
            toast.show(error.response?.data?.error || 'Erreur lors de l\'ajout', 'error');
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    image_data: reader.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAiGenerate = async () => {
        if (!formData.title) return;
        setAiGenerating(true);
        setAiError('');

        try {
            const selectedCategory = categories.find(c => String(c.id) === String(formData.category_id));
            
            const response = await api.post('/trainings/generate-image', {
                title: formData.title,
                description: formData.description || '',
                category: selectedCategory?.name || '',
                level: formData.level || '',
            });

            if (response.data?.image_data) {
                setFormData(prev => ({
                    ...prev,
                    image_data: response.data.image_data
                }));
                toast.show('🎨 Image générée avec succès par IA !', 'success');
            } else {
                setAiError("L'IA n'a pas retourné d'image. Réessayez.");
            }
        } catch (error) {
            console.error('AI generation error:', error);
            const msg = error.response?.data?.error || "Erreur lors de la génération.";
            setAiError(msg);
        } finally {
            setAiGenerating(false);
        }
    };

    const handleAiAutoFill = async () => {
        if (!formData.title) return;
        setAiAutoFilling(true);
        setAiError('');

        try {
            const response = await api.post('/trainings/ai-autofill', {
                title: formData.title,
                categories: categories,
            });

            if (response.data?.data) {
                const ai = response.data.data;
                const matchedCategory = categories.find(c => 
                    c.name.toLowerCase() === (ai.category_name || '').toLowerCase()
                );

                setFormData(prev => ({
                    ...prev,
                    title: ai.improved_title || prev.title,
                    description: ai.description || prev.description,
                    category_id: matchedCategory ? matchedCategory.id : prev.category_id,
                    level: ai.level || prev.level,
                    duration_days: ai.duration_days || prev.duration_days,
                    duration_hours: ai.duration_hours || prev.duration_hours,
                    price: ai.price || prev.price,
                    price_per_day: ai.price_per_day || prev.price_per_day,
                    objectives: ai.objectives || prev.objectives,
                    methodology: ai.methodology || prev.methodology,
                }));
                toast.show('🤖 Formulaire rempli automatiquement par IA !', 'success');
            } else {
                setAiError("L'IA n'a pas pu remplir le formulaire. Réessayez.");
            }
        } catch (error) {
            console.error('AI auto-fill error:', error);
            const msg = error.response?.data?.error || "Erreur lors du remplissage automatique.";
            setAiError(msg);
        } finally {
            setAiAutoFilling(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isEditMode) {
                await api.put(`/trainings/${training.id}`, formData);
                toast.show('Formation mise à jour avec succès', 'success');
            } else {
                await api.post('/trainings', formData);
                toast.show('Formation créée avec succès', 'success');
            }
            onSave();
        } catch (error) {
            console.error('Error saving training:', error);
            toast.show('Erreur lors de l\'enregistrement', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
                    <h2 className="text-2xl font-bold text-gray-900">
                        {isEditMode ? '✏️ Modifier la formation' : '✨ Nouvelle formation'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-8 space-y-8">

                    {/* Basic Info Section */}
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-purple-900 border-b border-purple-100 pb-2">
                            Informations Générales
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Titre de la formation *</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleInputChange}
                                        required
                                        className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                        placeholder="Ex: Maîtriser React.js en 30 jours"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAiAutoFill}
                                        disabled={!formData.title || aiAutoFilling}
                                        className="px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-medium text-sm hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md flex items-center gap-2 whitespace-nowrap"
                                        title="Remplir automatiquement tous les champs avec l'IA"
                                    >
                                        {aiAutoFilling ? (
                                            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Remplissage...</>
                                        ) : (
                                            <>🤖 Remplir avec l'IA</>
                                        )}
                                    </button>
                                </div>
                                {formData.title && !aiAutoFilling && (
                                    <p className="text-[10px] text-teal-600 mt-1 italic">💡 Cliquez sur "Remplir avec l'IA" pour auto-compléter tous les champs</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie *</label>
                                {!isAddingCategory ? (
                                    <select
                                        name="category_id"
                                        value={formData.category_id}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                                    >
                                        <option value="">Sélectionner une catégorie</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                        <option value="__add_new__" className="font-semibold text-purple-600">+ Autre (Ajouter une catégorie)</option>
                                    </select>
                                ) : (
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomCategory())}
                                            placeholder="Nom de la nouvelle catégorie"
                                            autoFocus
                                            className="flex-1 px-4 py-3 border border-purple-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddCustomCategory}
                                            disabled={!newCategoryName.trim()}
                                            className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 text-sm font-semibold transition-colors"
                                        >
                                            ✓ Ajouter
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }}
                                            className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 text-sm font-medium transition-colors"
                                        >
                                            Annuler
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Niveau</label>
                                <select
                                    name="level"
                                    value={formData.level}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                                >
                                    <option value="beginner">Débutant</option>
                                    <option value="intermediate">Intermédiaire</option>
                                    <option value="advanced">Avancé</option>
                                    <option value="expert">Expert</option>
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Description courte</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                                    placeholder="Une brève présentation de votre formation..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Details Section */}
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-purple-900 border-b border-purple-100 pb-2">
                            Détails & Tarification
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Prix (DT)</label>
                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleInputChange}
                                    min="0"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Prix Intra-Entreprise (DT/Jour)</label>
                                <input
                                    type="number"
                                    name="price_per_day"
                                    value={formData.price_per_day}
                                    onChange={handleInputChange}
                                    min="0"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Durée (Heures)</label>
                                <input
                                    type="number"
                                    name="duration_hours"
                                    value={formData.duration_hours}
                                    onChange={handleInputChange}
                                    min="0"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Durée (Jours)</label>
                                <input
                                    type="number"
                                    name="duration_days"
                                    value={formData.duration_days}
                                    onChange={handleInputChange}
                                    min="0"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Date prévue</label>
                                <input
                                    type="date"
                                    name="scheduled_date"
                                    value={formData.scheduled_date}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                                >
                                    <option value="scheduled">Planifié</option>
                                    <option value="published">Publié</option>
                                    <option value="draft">Brouillon</option>
                                    <option value="completed">Terminé</option>
                                    <option value="cancelled">Annulé</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-purple-900 border-b border-purple-100 pb-2">
                            Contenu Pédagogique
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Objectifs (un par ligne)</label>
                                <textarea
                                    name="objectives"
                                    value={formData.objectives}
                                    onChange={handleInputChange}
                                    rows={4}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                                    placeholder="- Comprendre les bases..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Méthodologie</label>
                                <textarea
                                    name="methodology"
                                    value={formData.methodology}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                                    placeholder="Approche pratique, études de cas..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Image Upload + AI Generation */}
                    <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-purple-900 border-b border-purple-100 pb-2">
                            Média
                        </h3>

                        <div className="flex items-start gap-6">
                            <div className="w-40 h-32 bg-gray-100 rounded-xl overflow-hidden border-2 border-dashed border-gray-300 flex items-center justify-center relative group flex-shrink-0">
                                {formData.image_data ? (
                                    <img src={formData.image_data} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-gray-400 text-2xl">📷</span>
                                )}
                                {aiGenerating && (
                                    <div className="absolute inset-0 bg-gradient-to-br from-purple-600/80 to-indigo-600/80 flex flex-col items-center justify-center">
                                        <div className="relative">
                                            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            <span className="absolute inset-0 flex items-center justify-center text-white text-sm">✨</span>
                                        </div>
                                        <span className="text-white text-[10px] font-medium mt-1.5">Génération...</span>
                                    </div>
                                )}
                                {!aiGenerating && formData.image_data && (
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <span className="text-white text-xs font-medium">Changer</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 space-y-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Image de couverture</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-purple-50 file:text-purple-700
                    hover:file:bg-purple-100
                  "
                                    />
                                    <p className="mt-1 text-xs text-gray-500">PNG, JPG jusqu'à 5MB — Dimensions recommandées : <strong>1024 × 576 px</strong> (16:9)</p>
                                </div>

                                {/* AI Generation */}
                                <div className="pt-2 border-t border-gray-100">
                                    <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                                        <span>✨</span> Ou générer automatiquement avec l'IA
                                    </p>
                                    <button
                                        type="button"
                                        onClick={handleAiGenerate}
                                        disabled={aiGenerating || !formData.title}
                                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                                            aiGenerating
                                                ? 'bg-purple-100 text-purple-400 cursor-wait'
                                                : !formData.title
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-md hover:shadow-lg hover:-translate-y-0.5'
                                        }`}
                                    >
                                        {aiGenerating ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin"></div>
                                                Génération en cours...
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                                </svg>
                                                🎨 Générer avec l'IA
                                            </>
                                        )}
                                    </button>
                                    {!formData.title && (
                                        <p className="text-[10px] text-amber-500 mt-1.5">⚠️ Veuillez d'abord saisir le titre de la formation</p>
                                    )}
                                    {aiError && (
                                        <p className="text-xs text-red-500 mt-1.5 bg-red-50 px-3 py-1.5 rounded-lg">❌ {aiError}</p>
                                    )}
                                    <p className="text-[11px] text-gray-400 mt-2 italic leading-relaxed">💡 Note : L'IA ne donne pas toujours un résultat optimal. N'hésitez pas à utiliser votre propre design si possible.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-4 pt-6 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-bold rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all shadow-lg hover:shadow-purple-200 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Enregistrement...' : (isEditMode ? 'Mettre à jour' : 'Créer la formation')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditTrainingModal;
