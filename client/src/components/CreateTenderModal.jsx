import { useState } from 'react';
import api, { tendersAPI } from '../services/api';
import { useLayout } from '../context/LayoutContext';
import { useToast } from './ToastContext';

const CreateTenderModal = ({ categories, onClose, onSuccess }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    location: '',
    deadline: ''
  });
  const [localCategories, setLocalCategories] = useState(categories || []);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';

  const handleCategoryChange = (e) => {
    const value = e.target.value;
    if (value === '__add_new__') {
      setIsAddingCategory(true);
      return;
    }
    setFormData({ ...formData, category_id: value });
  };

  const handleAddCustomCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.show('Veuillez entrer un nom de catégorie', 'error');
      return;
    }
    // Check locally first
    const existing = localCategories.find(c => c.name.toLowerCase() === newCategoryName.trim().toLowerCase());
    if (existing) {
      setFormData({ ...formData, category_id: existing.id });
      setNewCategoryName('');
      setIsAddingCategory(false);
      toast.show('Cette catégorie existe déjà, elle a été sélectionnée', 'info');
      return;
    }
    try {
      const response = await api.post('/tenders/categories', { name: newCategoryName.trim() });
      const newCat = response.data.category;
      setLocalCategories(prev => {
        const filtered = prev.filter(c => c.id !== newCat.id);
        return [...filtered, newCat].sort((a, b) => a.name.localeCompare(b.name));
      });
      setFormData({ ...formData, category_id: newCat.id });
      setNewCategoryName('');
      setIsAddingCategory(false);
      toast.show('Catégorie ajoutée avec succès !', 'success');
    } catch (err) {
      console.error('Error adding category:', err);
      toast.show(err.response?.data?.error || "Erreur lors de l'ajout", 'error');
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    const maxFiles = 5;
    const maxSize = 15 * 1024 * 1024; // 15MB
    
    // Validate
    const combined = [...files, ...selectedFiles].slice(0, maxFiles);
    const oversized = combined.filter(f => f.size > maxSize);
    if (oversized.length > 0) {
      setError(`Certains fichiers dépassent la limite de 15 MB`);
      return;
    }
    setFiles(combined);
    setError('');
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (name) => {
    const ext = name.split('.').pop().toLowerCase();
    if (['pdf'].includes(ext)) return '📄';
    if (['doc', 'docx'].includes(ext)) return '📝';
    if (['xls', 'xlsx'].includes(ext)) return '📊';
    if (['ppt', 'pptx'].includes(ext)) return '📑';
    if (['jpg', 'jpeg', 'png'].includes(ext)) return '🖼️';
    if (['zip', 'rar'].includes(ext)) return '📦';
    return '📎';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await tendersAPI.create(formData, files);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Échec de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`fixed inset-0 flex items-center justify-center z-50 p-4 ${isClassic ? 'bg-gray-900/50' : 'bg-black/50'}`}>
      <div className={`bg-white w-full max-h-[90vh] overflow-y-auto ${isClassic ? 'rounded-xl max-w-2xl shadow-xl border border-gray-200' : 'rounded-lg max-w-2xl'}`}>
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold">Déposer un Appel d'Offre</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-green-800">
              <strong>Gratuit!</strong> Le dépôt d'appels d'offres est entièrement gratuit sur notre plateforme.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Titre *</label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Description *</label>
              <textarea
                required
                rows={6}
                className="input-field"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Catégorie *</label>
                {!isAddingCategory ? (
                  <select
                    required
                    className="input-field"
                    value={formData.category_id}
                    onChange={handleCategoryChange}
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {localCategories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                    <option value="__add_new__" style={{fontWeight: 'bold', color: '#2563eb'}}>+ Autre (Ajouter une catégorie)</option>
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
                      className="input-field flex-1" style={{borderColor: '#3b82f6'}}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCategory}
                      disabled={!newCategoryName.trim()}
                      className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-semibold transition-colors"
                    >
                      ✓ Ajouter
                    </button>
                    <button
                      type="button"
                      onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }}
                      className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Localisation</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ville, Région"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Date limite *</label>
              <input
                type="date"
                required
                className="input-field"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* File Attachments Section */}
            <div>
              <label className="block text-sm font-medium mb-2">📎 Pièces jointes</label>
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-blue-400 transition-colors">
                <div className="flex flex-col items-center text-center">
                  <div className="text-3xl mb-2">📁</div>
                  <p className="text-sm text-gray-600 mb-1">
                    Glissez vos fichiers ici ou
                  </p>
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Parcourir les fichiers
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.zip,.rar"
                    />
                  </label>
                  <p className="text-xs text-gray-400 mt-2">
                    PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, JPG, PNG, ZIP, RAR — Max 15 MB par fichier — Max 5 fichiers
                  </p>
                </div>
              </div>

              {/* File List */}
              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 group hover:bg-blue-50 hover:border-blue-200 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-lg flex-shrink-0">{getFileIcon(file.name)}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{file.name}</p>
                          <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50 flex-shrink-0"
                        title="Supprimer"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <p className="text-xs text-gray-500 text-right">{files.length}/5 fichier{files.length > 1 ? 's' : ''}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {loading ? 'Publication...' : 'Publier l\'Appel d\'Offre'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTenderModal;