import { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

const TrainerCollaborations = () => {
    const [collaborations, setCollaborations] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        fetchCollaborations();
    }, []);

    const fetchCollaborations = async () => {
        try {
            setLoading(true);
            const response = await api.get('/collaboration/training-requests');
            setCollaborations(response.data.collaborations || []);
        } catch (error) {
            console.error('Failed to fetch collaborations:', error);
            toast.show('Erreur lors du chargement des collaborations', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id, status) => {
        try {
            await api.patch(`/collaboration/training-requests/${id}/status`, { status });
            toast.show(`Collaboration ${status === 'accepted' ? 'acceptée' : 'refusée'}`, 'success');

            // Update local state
            setCollaborations(prev => prev.map(c =>
                c.id === id ? { ...c, status } : c
            ));
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.show('Erreur lors de la mise à jour du statut', 'error');
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Chargement des collaborations...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Demandes de Collaboration</h2>
            </div>

            {collaborations.length === 0 ? (
                <div className="bg-white border rounded-xl p-12 text-center text-gray-500 shadow-sm">
                    <div className="text-4xl mb-4">🤝</div>
                    <p className="text-lg">Aucune demande de collaboration pour le moment.</p>
                    <p className="text-sm">Les Organismes de Formation pourront vous proposer de collaborer sur vos formations publiées.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {collaborations.map((collab) => (
                        <div key={collab.id} className="bg-white border rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex flex-col md:flex-row gap-6">
                                {/* Organisme Info */}
                                <div className="flex-shrink-0 flex flex-col items-center">
                                    <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200">
                                        {collab.organisme_logo ? (
                                            <img src={collab.organisme_logo} alt={collab.organisme_name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-2xl font-bold text-purple-600">{collab.organisme_name[0]}</span>
                                        )}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="flex-1">
                                    <div className="flex flex-wrap justify-between items-start gap-4 mb-2">
                                        <div>
                                            <h3 className="font-bold text-lg text-gray-900">{collab.organisme_name}</h3>
                                            <div className="text-purple-600 font-medium text-sm flex items-center gap-1">
                                                <span>📚 Formation:</span>
                                                <span>{collab.training_title}</span>
                                            </div>
                                        </div>
                                        <div className="text-xs text-gray-400">
                                            {new Date(collab.created_at).toLocaleDateString('fr-FR', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </div>
                                    </div>

                                    {collab.message && (
                                        <div className="bg-gray-50 p-4 rounded-lg mt-3 text-gray-700 text-sm italic">
                                            "{collab.message}"
                                        </div>
                                    )}

                                    <div className="flex flex-wrap justify-between items-center mt-6 gap-4">
                                        <div className={`px-3 py-1 rounded-full text-xs font-semibold ${collab.status === 'accepted' ? 'bg-green-100 text-green-700' :
                                                collab.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                                    'bg-amber-100 text-amber-700'
                                            }`}>
                                            {collab.status === 'accepted' ? '✓ Acceptée' :
                                                collab.status === 'rejected' ? '✗ Refusée' :
                                                    '⏳ En attente'}
                                        </div>

                                        {collab.status === 'pending' && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleStatusUpdate(collab.id, 'accepted')}
                                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-semibold"
                                                >
                                                    Accepter
                                                </button>
                                                <button
                                                    onClick={() => handleStatusUpdate(collab.id, 'rejected')}
                                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-semibold"
                                                >
                                                    Refuser
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TrainerCollaborations;
