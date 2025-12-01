import { useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import PortfolioModal from './PortfolioModal';
import ProjectDetailModal from './ProjectDetailModal';

const Portfolio = ({ editMode = false }) => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [loading, setLoading] = useState(false);

  // Initialize with sample data for demo
  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = () => {
    // Mock data - in production this would come from API
    const mockProjects = [
      {
        id: 1,
        title: 'Application de Gestion des Stocks',
        year: 2024,
        description: 'Plateforme web complète pour la gestion en temps réel des stocks. Inclut le suivi des inventaires, les alertes de rupture et les rapports analytiques.',
        tags: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
        image: null,
        imagePreview: 'https://images.unsplash.com/photo-1633356122544-f134324ef6db?w=600&h=400&fit=crop'
      },
      {
        id: 2,
        title: 'Système de Gestion de Projets',
        year: 2023,
        description: 'Outil collaboratif pour les équipes avec gestion des tâches, calendrier, et communications intégrées.',
        tags: ['Vue.js', 'Firebase', 'Material Design'],
        image: null,
        imagePreview: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=400&fit=crop'
      },
      {
        id: 3,
        title: 'Application Mobile de Livraison',
        year: 2023,
        description: 'Application mobile native pour le suivi des commandes en temps réel avec notifications push et paiement intégré.',
        tags: ['React Native', 'Firebase', 'Stripe'],
        image: null,
        imagePreview: 'https://images.unsplash.com/photo-1512941691920-25e2de04e25e?w=600&h=400&fit=crop'
      }
    ];
    setProjects(mockProjects);
  };

  const handleAddProject = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleViewProject = (project) => {
    setSelectedProject(project);
    setDetailModalOpen(true);
  };

  const handleEditProject = (project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleDeleteProject = (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) {
      setProjects(prev => prev.filter(p => p.id !== id));
      toast.show('Projet supprimé', 'success');
    }
  };

  const handleSaveProject = async (projectData) => {
    setLoading(true);
    try {
      // In production, this would be an API call
      if (editingProject) {
        setProjects(prev => prev.map(p => 
          p.id === editingProject.id 
            ? { ...p, ...projectData, id: p.id }
            : p
        ));
        toast.show('Projet modifié avec succès', 'success');
      } else {
        const newProject = {
          ...projectData,
          id: Date.now()
        };
        setProjects(prev => [newProject, ...prev]);
        toast.show('Projet ajouté avec succès', 'success');
      }
      setModalOpen(false);
    } catch (error) {
      toast.show('Erreur lors de la sauvegarde', 'error');
      console.error('Error saving project:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Portfolio</h2>
        {editMode && (
          <button
            onClick={handleAddProject}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 flex items-center gap-2"
          >
            <span className="text-lg">+</span> Ajouter un projet
          </button>
        )}
      </div>

      {/* Empty State */}
      {projects.length === 0 && (
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-12 text-center">
          <p className="text-4xl mb-4">🎯</p>
          <p className="text-gray-600 font-medium">Aucun projet pour le moment</p>
          {editMode && (
            <p className="text-gray-500 text-sm mt-2">Cliquez sur "Ajouter un projet" pour commencer</p>
          )}
        </div>
      )}

      {/* Projects Grid */}
      {projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => (
            <div
              key={project.id}
              onClick={() => handleViewProject(project)}
              className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all overflow-hidden flex flex-col group cursor-pointer"
            >
              {/* Image/PDF Preview */}
              <div className="relative h-48 bg-gradient-to-br from-purple-100 to-purple-50 overflow-hidden">
                {project.imagePreview ? (
                  <>
                    <img
                      src={project.imagePreview}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-5xl opacity-20">📁</p>
                  </div>
                )}
                
                {/* Edit/Delete buttons on hover */}
                {editMode && (
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      onClick={() => handleEditProject(project)}
                      className="bg-purple-600 hover:bg-purple-700 text-white p-2 rounded-lg transition"
                      title="Modifier"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDeleteProject(project.id)}
                      className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition"
                      title="Supprimer"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 p-4 flex flex-col">
                {/* Title and Year */}
                <div className="mb-2">
                  <h3 className="text-lg font-bold text-gray-900 line-clamp-2 group-hover:text-purple-600 transition">
                    {project.title}
                  </h3>
                  <p className="text-sm text-gray-500 font-medium">{project.year}</p>
                </div>

                {/* Description */}
                <p className="text-sm text-gray-600 mb-4 line-clamp-3 flex-grow">
                  {project.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t">
                  {project.tags.slice(0, 3).map(tag => (
                    <span
                      key={tag}
                      className="inline-block bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                  {project.tags.length > 3 && (
                    <span className="inline-block text-gray-500 text-xs font-medium px-2 py-1">
                      +{project.tags.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Portfolio Modal */}
      <PortfolioModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProject}
        project={editingProject}
      />

      {/* Project Detail Modal */}
      <ProjectDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        project={selectedProject}
        onEdit={handleEditProject}
        editMode={editMode}
      />
    </div>
  );
};

export default Portfolio;
