import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import { BASE_URL } from '../services/api';

const PortfolioModal = ({ isOpen, onClose, onSave, project = null }) => {
  const toast = useToast();
  
  // Initialize form data
  const [formData, setFormData] = useState({
    title: '',
    year: new Date().getFullYear(),
    description: '',
    tags: [],
    image: null,
    imagePreview: null
  });

  // Update form data when project prop changes or modal opens
  useEffect(() => {
    if (project) {
      setFormData({
        ...project,
        tags: project.tags || [],
        image: null, // Reset file input
        imagePreview: project.image_url ? (project.image_url.startsWith('http') ? project.image_url : `${BASE_URL}${project.image_url}`) : null
      });
    } else {
      setFormData({
        title: '',
        year: new Date().getFullYear(),
        description: '',
        tags: [],
        image: null,
        imagePreview: null
      });
    }
  }, [project, isOpen]);

  const [tagInput, setTagInput] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
        toast.show('Veuillez sélectionner une image ou un PDF', 'error');
        return;
      }
      if (file.size > 10000000) {
        toast.show('Le fichier doit être inférieur à 10MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          image: file,
          imagePreview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
        toast.show('Veuillez sélectionner une image ou un PDF', 'error');
        return;
      }
      if (file.size > 10000000) {
        toast.show('Le fichier doit être inférieur à 10MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          image: file,
          imagePreview: reader.result
        }));
        toast.show('Image ajoutée avec succès', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.show('Le titre est requis', 'error');
      return;
    }
    onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">
            {project ? 'Modifier le projet' : 'Ajouter un projet'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Titre du projet *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Ex: Application de gestion des stocks"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Year */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Année
            </label>
            <input
              type="number"
              value={formData.year}
              onChange={(e) => handleChange('year', parseInt(e.target.value))}
              min="2000"
              max={new Date().getFullYear()}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Décrivez votre projet, les défis et les résultats..."
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Compétences / Tags
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                placeholder="Ajoutez une compétence (React, Node.js, etc.)"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium transition"
              >
                Ajouter
              </button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map(tag => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-purple-900"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Image Upload */}
          <div>
             <label className="block text-sm font-medium text-gray-700 mb-2">
              Image du projet (Optionnel)
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:bg-gray-50 transition-colors relative">
               <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if(file) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                       setFormData(prev => ({...prev, image: file, imagePreview: reader.result}));
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {formData.imagePreview ? (
                <div className="relative w-full h-48">
                  <img src={formData.imagePreview} alt="Preview" className="w-full h-full object-cover rounded-lg" />
                   <button 
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setFormData(prev => ({...prev, image: null, imagePreview: null}));
                    }}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 z-10"
                   >
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                   </button>
                </div>
              ) : (
                <>
                  <svg className="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-gray-600">Glissez une image ou cliquez pour upload</p>
                </>
              )}
            </div>
          </div>

          {/* README Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier README (Optionnel)
            </label>
             <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors shadow-sm">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Choisir un fichier...</span>
                <input
                  type="file"
                  accept=".md,.txt,.pdf"
                  onChange={(e) => setFormData(prev => ({ ...prev, readme: e.target.files[0] }))}
                  className="hidden"
                />
              </label>
              {formData.readme && (
                <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-md">
                   <span>{formData.readme.name || 'Fichier sélectionné'}</span>
                   <button 
                    type="button" 
                    onClick={() => setFormData(prev => ({...prev, readme: null}))}
                    className="text-red-500 hover:text-red-700"
                   >
                     ✕
                   </button>
                </div>
              )}
              {/* Show existing readme indicator if editing and no new file selected */}
              {!formData.readme && formData.readme_url && (
                 <span className="text-xs text-green-600 font-medium">Fichier existant (sera conservé)</span>
              )}
            </div>
             <p className="text-xs text-gray-500 mt-1">Formats acceptés: .md, .txt, .pdf</p>
          </div>

          {/* Video Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vidéo de démonstration (Optionnel)
            </label>
            <div className="flex items-center gap-4">
               <label className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors shadow-sm">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Choisir une vidéo...</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => setFormData(prev => ({ ...prev, video: e.target.files[0] }))}
                  className="hidden"
                />
              </label>
               {formData.video && (
                <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-md">
                   <span>{formData.video.name || 'Vidéo sélectionnée'}</span>
                    <button 
                    type="button" 
                    onClick={() => setFormData(prev => ({...prev, video: null}))}
                    className="text-red-500 hover:text-red-700"
                   >
                     ✕
                   </button>
                </div>
              )}
               {/* Show existing video indicator if editing and no new file selected */}
              {!formData.video && formData.video_url && (
                 <span className="text-xs text-green-600 font-medium">Vidéo existante (sera conservée)</span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Formats acceptés: MP4, WebM (Max 50MB)</p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition"
            >
              {project ? 'Modifier' : 'Ajouter'} le projet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PortfolioModal;
