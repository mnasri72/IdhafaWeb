import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';
import EditTrainingModal from './EditTrainingModal';

const TrainerTrainings = ({ canCreateTrainings }) => {
    const [trainings, setTrainings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTraining, setSelectedTraining] = useState(null);
    const toast = useToast();

    useEffect(() => {
        fetchTrainings();
    }, []);

    const fetchTrainings = async () => {
        try {
            const response = await api.get('/trainings/my-trainings');
            setTrainings(response.data.trainings);
        } catch (error) {
            console.error('Error fetching trainings:', error);
            toast.show('Erreur lors du chargement des formations', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleAddClick = () => {
        if (canCreateTrainings === false) return;
        setSelectedTraining(null);
        setIsModalOpen(true);
    };

    const handleEditClick = (training) => {
        setSelectedTraining(training);
        setIsModalOpen(true);
    };

    const handleDeleteClick = async (id) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette formation ?')) {
            try {
                await api.delete(`/trainings/${id}`);
                toast.show('Formation supprimée avec succès', 'success');
                fetchTrainings();
            } catch (error) {
                console.error('Error deleting training:', error);
                toast.show('Erreur lors de la suppression', 'error');
            }
        }
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setSelectedTraining(null);
    };

    const handleTrainingSaved = () => {
        fetchTrainings();
        setIsModalOpen(false);
        setSelectedTraining(null);
    };

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Chargement des formations...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Mes Formations</h2>
                {canCreateTrainings !== false && (
                    <button
                        onClick={handleAddClick}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                        <span>+</span> Ajouter une formation
                    </button>
                )}
            </div>

            {canCreateTrainings === false && (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <span className="text-yellow-400 text-xl">⚠️</span>
                        </div>
                        <div className="ml-3">
                            <h3 className="text-sm font-medium text-yellow-800">Action requise</h3>
                            <p className="text-sm text-yellow-700 mt-1">
                                Vous n'avez pas la permission de créer de nouvelles formations. Veuillez contacter l'administrateur pour activer cette fonctionnalité sur votre compte.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {trainings.length === 0 ? (
                <div className="bg-gray-50 rounded-xl p-12 text-center border border-gray-200">
                    <div className="text-6xl mb-4">🎓</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune formation</h3>
                    <p className="text-gray-600 mb-6">Vous n'avez pas encore ajouté de formation.</p>
                    {canCreateTrainings !== false && (
                        <button
                            onClick={handleAddClick}
                            className="bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 px-6 py-3 rounded-lg font-semibold transition-colors"
                        >
                            Créer ma première formation
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {trainings.map((training) => (
                        <div key={training.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
                            <div className="h-48 bg-gray-200 relative">
                                {training.image_url ? (
                                    <img
                                        src={training.image_url}
                                        alt={training.title}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
                                        <span className="text-4xl">📚</span>
                                    </div>
                                )}
                                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-semibold text-gray-700">
                                    {training.status === 'published' ? '🟢 Publié' : '🟠 Brouillon'}
                                </div>
                            </div>

                            <div className="p-5 flex-1 flex flex-col">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                                        {training.category_name || 'Non classé'}
                                    </span>
                                    <span className="text-sm font-bold text-gray-900">
                                        {training.price > 0 ? `${training.price} DT` : 'Gratuit'}
                                    </span>
                                </div>

                                <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">{training.title}</h3>
                                <p className="text-sm text-gray-600 mb-4 line-clamp-3 flex-1">
                                    {training.description}
                                </p>

                                <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditClick(training)}
                                            className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1.5 rounded hover:bg-blue-50 transition-colors"
                                        >
                                            Modifier
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClick(training.id)}
                                            className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1.5 rounded hover:bg-red-50 transition-colors"
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {training.duration_hours}h
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {isModalOpen && (
                <EditTrainingModal
                    training={selectedTraining}
                    onClose={handleModalClose}
                    onSave={handleTrainingSaved}
                />
            )}
        </div>
    );
};

export default TrainerTrainings;
