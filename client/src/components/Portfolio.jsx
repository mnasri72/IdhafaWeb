import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import PortfolioModal from './PortfolioModal';
import api, { BASE_URL } from '../services/api';

const Portfolio = ({ editMode = false }) => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const response = await api.get('/trainers-profile/profile/portfolio');
      if (response.data.success) {
        setProjects(response.data.projects);
        if (response.data.projects.length > 0) {
          setSelectedProject(response.data.projects[0]);
        } else {
          setSelectedProject(null);
        }
      }
    } catch (error) {
      console.error('Error loading portfolio:', error);
      toast.show('Erreur lors du chargement du portfolio', 'error');
    }
  };

  const handleAddProject = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleEditProject = (project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleDeleteProject = async (id, e) => {
    e.stopPropagation();
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) {
      try {
        await api.delete(`/trainers-profile/profile/portfolio/${id}`);
        const newProjects = projects.filter(p => p.id !== id);
        setProjects(newProjects);
        if (selectedProject?.id === id) {
          setSelectedProject(newProjects[0] || null);
        }
        toast.show('Projet supprimé', 'success');
      } catch (error) {
        console.error('Error deleting project:', error);
        toast.show('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleSaveProject = async (projectData) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', projectData.title);
      formData.append('year', projectData.year);
      formData.append('description', projectData.description);
      
      // Handle tags array
      if (Array.isArray(projectData.tags)) {
        formData.append('tags', projectData.tags.join(','));
      }
      
      // Handle image file
      if (projectData.image instanceof File) {
        formData.append('image', projectData.image);
      }
      
      // Handle readme file
      if (projectData.readme instanceof File) {
        formData.append('readme', projectData.readme);
      }

      // Handle video file
      if (projectData.video instanceof File) {
        formData.append('video', projectData.video);
      }

      let response;
      if (editingProject) {
        response = await api.put(`/trainers-profile/profile/portfolio/${editingProject.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await api.post('/trainers-profile/profile/portfolio', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (response.data.success) {
        await loadProjects(); // Reload to get fresh data with correct URLs
        // If editing currently selected project, update selection logic is handled by loadProjects or we can explicit set it
        // Ideally we keep selectedProject if possible or default to first
        toast.show(editingProject ? 'Projet modifié avec succès' : 'Projet ajouté avec succès', 'success');
        setModalOpen(false);
      }
    } catch (error) {
      console.error('Error saving project:', error);
      const errorMessage = error.response?.data?.error || 'Erreur lors de la sauvegarde';
      toast.show(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Helper to get full image URL
  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${BASE_URL}${url}`;
  };

  return (
    <div className="h-full flex flex-col min-h-[600px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Portfolio</h2>
          <p className="text-gray-500 mt-1">Gérez et présentez vos meilleurs projets</p>
        </div>
        <button
            onClick={handleAddProject}
            disabled={loading}
            className="group flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
          >
            <span className="bg-white/20 p-1 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
              </svg>
            </span>
            Ajouter un projet
          </button>
      </div>

      {projects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12">
          <div className="w-20 h-20 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mb-6 text-4xl shadow-inner">
            ✨
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Votre portfolio est vide</h3>
          <p className="text-gray-500 text-center max-w-md mb-8">
            Commencez par ajouter vos réalisations pour mettre en valeur votre expertise auprès des visiteurs.
          </p>
          <button
            onClick={handleAddProject}
            className="text-purple-600 font-semibold hover:text-purple-700 hover:underline"
          >
            Créer votre premier projet &rarr;
          </button>
        </div>
      ) : (
        /* Two Column Layout */
        <div className="flex flex-col lg:flex-row gap-8 flex-1">
          {/* Left Column: List */}
          <div className="lg:w-1/3 flex flex-col gap-4 overflow-y-auto pr-2 max-h-[800px] custom-scrollbar">
            {projects.map(project => (
              <div
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className={`group relative p-4 rounded-2xl transition-all duration-300 cursor-pointer border ${
                  selectedProject?.id === project.id
                    ? 'bg-white border-purple-500 shadow-lg ring-2 ring-purple-500/10'
                    : 'bg-white border-gray-100 hover:border-purple-200 hover:shadow-md'
                }`}
              >
                <div className="flex gap-4">
                  {/* Thumbnail */}
                  <div className="w-20 h-20 flex-shrink-0 rounded-xl bg-gray-100 overflow-hidden relative">
                    {project.image_url ? (
                      <img 
                        src={getImageUrl(project.image_url)} 
                        alt={project.title} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">📁</div>
                    )}
                  </div>
                  
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-bold truncate text-base mb-1 ${
                      selectedProject?.id === project.id ? 'text-purple-700' : 'text-gray-900 group-hover:text-purple-600'
                    }`}>
                      {project.title}
                    </h3>
                    <p className="text-xs text-gray-500 mb-2 font-medium">{project.year}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags && project.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-[10px] uppercase tracking-wide px-2 py-1 rounded-md bg-gray-50 text-gray-600 font-bold border border-gray-200">
                          {tag}
                        </span>
                      ))}
                      {project.tags && project.tags.length > 2 && (
                        <span className="text-[10px] px-1.5 py-1 text-gray-400 font-semibold">
                          +{project.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Arrow Indicator */}
                {selectedProject?.id === project.id && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-8 h-8 bg-purple-500 rotate-45 transform hidden lg:block rounded-sm -z-10 shadow-lg"></div>
                )}
              </div>
            ))}
          </div>

          {/* Right Column: Detailed Preview */}
          <div className="lg:w-2/3 flex-1 bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden relative flex flex-col h-[800px]">
            {selectedProject ? (
              <>
                 {/* Preview Header / Image */}
                <div className="h-64 relative w-full flex-shrink-0 bg-gray-900">
                  {selectedProject.image_url && (
                    <>
                      <img 
                        src={getImageUrl(selectedProject.image_url)} 
                        alt={selectedProject.title} 
                        className="w-full h-full object-cover opacity-80"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent"></div>
                    </>
                  )}
                  
                  <div className="absolute bottom-0 left-0 p-8 w-full">
                     <span className="inline-block px-3 py-1 mb-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-bold uppercase tracking-wider">
                      {selectedProject.year}
                     </span>
                     <h1 className="text-3xl md:text-4xl font-black text-white leading-tight mb-2 drop-shadow-lg">
                      {selectedProject.title}
                     </h1>
                  </div>

                  {/* Edit Controls */}
                  <div className="absolute top-6 right-6 flex gap-2">
                       <button
                        onClick={(e) => { e.stopPropagation(); handleEditProject(selectedProject); }}
                        className="bg-white/10 backdrop-blur-md hover:bg-white text-white hover:text-purple-600 p-2.5 rounded-xl transition-all border border-white/20 shadow-lg"
                        title="Modifier"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button
                        onClick={(e) => handleDeleteProject(selectedProject.id, e)}
                        className="bg-red-500/80 backdrop-blur-md hover:bg-red-600 text-white p-2.5 rounded-xl transition-all border border-red-400/30 shadow-lg"
                        title="Supprimer"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                </div>

                {/* Preview Content */}
                <div className="p-8 overflow-y-auto custom-scrollbar flex-1 bg-gradient-to-b from-white to-gray-50/50">
                  <div className="mb-8">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Technologies</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedProject.tags && selectedProject.tags.map(tag => (
                        <span key={tag} className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 text-sm font-bold border border-purple-100 shadow-sm">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Video Section */}
                  {selectedProject.video_url && (
                    <div className="mb-8">
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Démonstration Vidéo</h4>
                      <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-black">
                        <video 
                          controls 
                          className="w-full aspect-video"
                          src={getImageUrl(selectedProject.video_url)}
                        >
                          Votre navigateur ne supporte pas la lecture de vidéos.
                        </video>
                      </div>
                    </div>
                  )}

                  <div className="prose prose-lg text-gray-600 mb-8">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">À propos du projet</h4>
                    <p className="leading-relaxed whitespace-pre-line text-lg">
                      {selectedProject.description}
                    </p>
                  </div>

                  {/* Links Section */}
                  {selectedProject.readme_url && (
                    <div className="flex gap-4">
                      <a 
                        href={getImageUrl(selectedProject.readme_url)} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold transition-all shadow-md hover:shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Voir le README
                      </a>
                    </div>
                  )}
                </div>
              </>
            ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-gray-50/50">
                 <div className="w-24 h-24 mb-6 rounded-full bg-gray-100 flex items-center justify-center">
                   <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                   </svg>
                 </div>
                 <h3 className="text-xl font-bold text-gray-600 mb-2">Sélectionnez un projet</h3>
                 <p className="max-w-xs">Cliquez sur un projet dans la liste de gauche pour en voir les détails complets.</p>
               </div>
            )}
          </div>
        </div>
      )}

      {/* Modal for Add/Edit */}
      <PortfolioModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProject}
        project={editingProject}
      />
    </div>
  );
};

export default Portfolio;
