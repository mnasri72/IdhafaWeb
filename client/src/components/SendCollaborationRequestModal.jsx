import { useState } from 'react';
import { collaborationAPI } from '../services/api';
import { useToast } from './ToastContext';
import { useLayout } from '../context/LayoutContext';

const SendCollaborationRequestModal = ({ trainer, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await collaborationAPI.sendRequest({
        trainer_id: trainer.id,
        title: formData.title,
        message: formData.message
      });
      toast.show('Demande de collaboration envoyée avec succès', 'success');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error sending request:', error);
      toast.show(error.response?.data?.error || 'Erreur lors de l\'envoi de la demande', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`fixed inset-0 flex items-center justify-center z-50 p-4 transition-all duration-300 ${isClassic ? 'bg-gray-900/50' : 'bg-black/50'}`}>
      <div className={`bg-white w-full max-h-[90vh] overflow-y-auto relative ${isClassic ? 'rounded-xl shadow-xl border border-gray-200 max-w-2xl' : 'rounded-lg max-w-2xl'}`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Envoyer une Demande de Collaboration</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Formateur:</strong> {trainer.first_name} {trainer.last_name}
            </p>
            {trainer.specialties && trainer.specialties.length > 0 && (
              <p className="text-sm text-blue-700 mt-1">
                <strong>Spécialités:</strong> {trainer.specialties.join(', ')}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">
                Titre de la mission <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="Ex: Formation React pour équipe de 10 personnes"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">
                Message / Description <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows="6"
                className="input-field"
                placeholder="Décrivez votre projet, vos besoins, les dates souhaitées, etc."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              ></textarea>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Le formateur recevra votre demande et pourra l'accepter ou la refuser. 
                S'il l'accepte avec visibilité, vous aurez accès à ses coordonnées complètes et à ses documents.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className={isClassic ? "flex-1 py-2 px-4 rounded font-bold text-white bg-blue-600 hover:bg-blue-700 transition" : "btn-primary flex-1"}
              >
                {loading ? 'Envoi en cours...' : 'Envoyer la Demande'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className={isClassic ? "py-2 px-4 rounded font-bold bg-gray-200 hover:bg-gray-300 text-gray-800 transition" : "btn-secondary"}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SendCollaborationRequestModal;
