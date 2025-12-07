import { useState, useEffect } from 'react';
import { BASE_URL } from '../services/api';

const ProjectDetailModal = ({ isOpen, onClose, project, onEdit, editMode }) => {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAnimate(true);
    }
  }, [isOpen]);

  if (!isOpen || !project) return null;

  return (
    <>
      {/* Backdrop with blur */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-md z-40 transition-all duration-300 ${
          animate ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className={`bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[95vh] overflow-y-auto pointer-events-auto transform transition-all duration-500 ${
            animate ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
        >
          {/* Header with Image and Overlay */}
          <div className="relative h-96 bg-gradient-to-br from-purple-600 to-purple-900 overflow-hidden group">
            {project.imagePreview ? (
              <>
                <img
                  src={project.imagePreview}
                  alt={project.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                {/* Dark overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600 to-purple-900">
                <p className="text-8xl opacity-30">📁</p>
              </div>
            )}

            {/* Close Button with animation */}
            <button
              onClick={onClose}
              className="absolute top-6 right-6 bg-white/95 hover:bg-white text-gray-900 p-2.5 rounded-full transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-110 z-10"
              title="Fermer"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Title Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-white/80 text-sm font-semibold mb-2 uppercase tracking-wide">
                    Projet
                  </p>
                  <h2 className="text-4xl font-bold text-white drop-shadow-lg">
                    {project.title}
                  </h2>
                </div>
                <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/30">
                  <p className="text-white font-bold text-xl">📅 {project.year}</p>
                </div>
              </div>
            </div>

            {/* Edit Button on Image */}
            {editMode && (
              <button
                onClick={() => {
                  onEdit(project);
                  onClose();
                }}
                className="absolute top-6 left-6 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-6 py-3 rounded-full font-semibold transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105 flex items-center gap-2 backdrop-blur-sm"
              >
                <span>✏️</span> Modifier
              </button>
            )}
          </div>

          {/* Content */}
          <div className="p-8 md:p-10">
            {/* Description Section */}
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
                  <span className="text-lg">📝</span>
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest">
                  Description du Projet
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed text-lg ml-13 bg-gradient-to-r from-gray-50 to-transparent p-6 rounded-2xl border-l-4 border-purple-500">
                {project.description}
              </p>
            </div>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-purple-200 via-purple-300 to-transparent mb-10" />

            {/* Technologies Section */}
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
                  <span className="text-lg">⚙️</span>
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest">
                  Technologies & Compétences
                </h3>
              </div>
              <div className="flex flex-wrap gap-3 ml-13">
                {project.tags.map((tag, index) => (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white px-5 py-3 rounded-full font-semibold transition-all duration-300 hover:shadow-lg hover:scale-105 transform hover:translate-y-[-2px] cursor-default"
                    style={{
                      animation: `slideIn 0.5s ease-out ${index * 0.1}s both`,
                    }}
                  >
                    <span className="text-lg">🔧</span>
                    {tag}
                  </div>
                ))}
              </div>
            </div>

            {/* Media Section */}
            {(project.video_url || project.readme_url) && (
              <div className="mb-10">
                 <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
                    <span className="text-lg">🎬</span>
                  </div>
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest">
                    Médias & Documentation
                  </h3>
                </div>
                <div className="ml-13 space-y-6">
                   {project.video_url && (
                      <div className="rounded-2xl overflow-hidden shadow-lg border-2 border-slate-100">
                        <video controls className="w-full aspect-video bg-black" src={project.video_url.startsWith('http') ? project.video_url : `${BASE_URL}${project.video_url}`}>
                            Votre navigateur ne supporte pas la lecture de vidéos.
                        </video>
                      </div>
                   )}
                   {project.readme_url && (
                      <a 
                        href={project.readme_url.startsWith('http') ? project.readme_url : `${BASE_URL}${project.readme_url}`}
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-purple-200 transition-all group"
                      >
                         <div className="p-3 bg-white rounded-lg shadow-sm group-hover:scale-110 transition-transform">
                           📄
                         </div>
                         <div>
                           <h4 className="font-bold text-slate-800">Documentation (README)</h4>
                           <p className="text-sm text-slate-500">Cliquez pour voir le fichier complet</p>
                         </div>
                         <div className="ml-auto text-slate-400 group-hover:text-purple-600">
                            →
                         </div>
                      </a>
                   )}
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-purple-200 via-purple-300 to-transparent mb-10" />

            {/* Stats Section */}
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
                  <span className="text-lg">📊</span>
                </div>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest">
                  Détails
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-4 ml-13">
                {/* Year Card */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg transform hover:scale-105">
                  <p className="text-blue-600 text-sm font-bold uppercase tracking-wider mb-2">
                    Année
                  </p>
                  <p className="text-4xl font-black text-blue-700">{project.year}</p>
                </div>

                {/* Technologies Count Card */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 border-2 border-purple-200 hover:border-purple-400 transition-all duration-300 hover:shadow-lg transform hover:scale-105">
                  <p className="text-purple-600 text-sm font-bold uppercase tracking-wider mb-2">
                    Technologies
                  </p>
                  <p className="text-4xl font-black text-purple-700">{project.tags.length}</p>
                </div>

                {/* Status Card */}
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border-2 border-green-200 hover:border-green-400 transition-all duration-300 hover:shadow-lg transform hover:scale-105">
                  <p className="text-green-600 text-sm font-bold uppercase tracking-wider mb-2">
                    Statut
                  </p>
                  <p className="text-4xl font-black">✅</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              {editMode && (
                <button
                  onClick={() => {
                    onEdit(project);
                    onClose();
                  }}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-lg hover:shadow-2xl transform hover:scale-105 flex items-center justify-center gap-2"
                >
                  <span>✏️</span> Modifier le Projet
                </button>
              )}
              <button
                onClick={onClose}
                className={`${
                  editMode ? 'flex-1' : 'w-full'
                } bg-gray-100 hover:bg-gray-200 text-gray-900 px-6 py-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-md hover:shadow-lg`}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
};

export default ProjectDetailModal;
