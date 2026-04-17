import { useState, useEffect } from 'react';
import { adminAPI, trainingsAPI, tendersAPI } from '../services/api';
import { useToast } from './ToastContext';
import { Trash2, Edit2, Plus, Save, X } from 'lucide-react';

const CategoriesTab = () => {
    const [activeSubTab, setActiveSubTab] = useState('training');
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editingName, setEditingName] = useState('');
    const toast = useToast();

    useEffect(() => {
        fetchCategories();
    }, [activeSubTab]);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            if (activeSubTab === 'training') {
                const { data } = await trainingsAPI.getCategories();
                setCategories(data.categories || []);
            } else {
                const { data } = await tendersAPI.getCategories();
                setCategories(data.categories || []);
            }
        } catch (error) {
            console.error('Failed to fetch categories:', error);
            toast.show('Échec du chargement des catégories', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;

        try {
            setLoading(true);
            if (activeSubTab === 'training') {
                await adminAPI.createTrainingCategory({ name: newCategoryName });
            } else {
                await adminAPI.createTenderCategory({ name: newCategoryName });
            }
            toast.show('Catégorie ajoutée avec succès', 'success');
            setNewCategoryName('');
            fetchCategories();
        } catch (error) {
            console.error('Failed to add category:', error);
            toast.show('Échec de l\'ajout', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateCategory = async (id) => {
        if (!editingName.trim()) return;

        try {
            setLoading(true);
            if (activeSubTab === 'training') {
                await adminAPI.updateTrainingCategory(id, { name: editingName });
            } else {
                await adminAPI.updateTenderCategory(id, { name: editingName });
            }
            toast.show('Catégorie mise à jour', 'success');
            setEditingId(null);
            fetchCategories();
        } catch (error) {
            console.error('Failed to update category:', error);
            toast.show('Échec de la mise à jour', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!confirm('Supprimer cette catégorie ? Les éléments associés pourraient être affectés.')) return;

        try {
            setLoading(true);
            if (activeSubTab === 'training') {
                await adminAPI.deleteTrainingCategory(id);
            } else {
                await adminAPI.deleteTenderCategory(id);
            }
            toast.show('Catégorie supprimée', 'success');
            fetchCategories();
        } catch (error) {
            console.error('Failed to delete category:', error);
            toast.show('Échec de la suppression', 'error');
        } finally {
            setLoading(false);
        }
    };

    const startEditing = (category) => {
        setEditingId(category.id);
        setEditingName(category.name);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold">Gestion des Catégories</h2>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                    <button
                        onClick={() => setActiveSubTab('training')}
                        className={`px-4 py-2 rounded-md transition-all ${activeSubTab === 'training' ? 'bg-white shadow text-slate-800 font-bold' : 'text-slate-500'}`}
                    >
                        Formations
                    </button>
                    <button
                        onClick={() => setActiveSubTab('tender')}
                        className={`px-4 py-2 rounded-md transition-all ${activeSubTab === 'tender' ? 'bg-white shadow text-slate-800 font-bold' : 'text-slate-500'}`}
                    >
                        Appels d'Offres
                    </button>
                </div>
            </div>

            {/* Add New Category Form */}
            <form onSubmit={handleAddCategory} className="flex gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder={`Nouvelle catégorie ${activeSubTab === 'training' ? 'formation' : "d'appel d'offres"}...`}
                    className="input-field flex-1"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={loading || !newCategoryName.trim()}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus size={18} /> Ajouter
                </button>
            </form>

            {/* Categories List */}
            <div className="overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 text-sm font-semibold text-slate-700">Nom</th>
                            <th className="px-6 py-4 text-sm font-semibold text-slate-700">Slug</th>
                            <th className="px-6 py-4 text-sm font-semibold text-slate-700 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading && categories.length === 0 ? (
                            <tr>
                                <td colSpan="3" className="px-6 py-8 text-center text-slate-500">Chargement...</td>
                            </tr>
                        ) : categories.length === 0 ? (
                            <tr>
                                <td colSpan="3" className="px-6 py-8 text-center text-slate-500">Aucune catégorie trouvée</td>
                            </tr>
                        ) : (
                            categories.map((category) => (
                                <tr key={category.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        {editingId === category.id ? (
                                            <input
                                                type="text"
                                                value={editingName}
                                                onChange={(e) => setEditingName(e.target.value)}
                                                className="input-field py-1"
                                                autoFocus
                                            />
                                        ) : (
                                            <span className="font-medium text-slate-900">{category.name}</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-mono">
                                            {category.slug}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            {editingId === category.id ? (
                                                <>
                                                    <button
                                                        onClick={() => handleUpdateCategory(category.id)}
                                                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                        title="Sauvegarder"
                                                    >
                                                        <Save size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => setEditingId(null)}
                                                        className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg transition-colors"
                                                        title="Annuler"
                                                    >
                                                        <X size={18} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => startEditing(category)}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Modifier"
                                                    >
                                                        <Edit2 size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteCategory(category.id)}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Supprimer"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default CategoriesTab;
