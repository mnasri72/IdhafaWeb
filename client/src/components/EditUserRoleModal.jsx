import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const EditUserRoleModal = ({ user, onClose, onSuccess }) => {
  const [selectedRole, setSelectedRole] = useState(user?.role || 'student');
  const [fiscalId, setFiscalId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roles = [
    { value: 'student', label: 'Étudiant', description: 'Accès aux formations et formateurs' },
    { value: 'trainer', label: 'Formateur', description: 'Peut offrir des services de formation' },
    { value: 'company', label: 'Entreprise', description: 'Accès complet aux appels d\'offres' },
    { value: 'admin', label: 'Administrateur', description: 'Accès complet au système' }
  ];

  const handleRoleChange = (newRole) => {
    setSelectedRole(newRole);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation: Company requires fiscal ID
    if (selectedRole === 'company' && !fiscalId.trim()) {
      setError('Le Matricule Fiscale est requis pour les entreprises');
      return;
    }

    setLoading(true);
    try {
      const updateData = { role: selectedRole };
      
      // If changing to company, include fiscal_id
      if (selectedRole === 'company') {
        updateData.fiscal_id = fiscalId;
      }

      await adminAPI.updateUser(user.id, updateData);
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error updating user role:', err);
      setError(err.response?.data?.error || 'Erreur lors de la mise à jour du rôle');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-md w-full mx-4">
        <div className="border-b px-6 py-4">
          <h2 className="text-xl font-bold">Modifier le rôle</h2>
          <p className="text-sm text-gray-600 mt-1">
            {user?.first_name} {user?.last_name} ({user?.email})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-3">Sélectionner le nouveau rôle</label>
            <div className="space-y-2">
              {roles.map(role => (
                <label key={role.value} className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50" style={{
                  backgroundColor: selectedRole === role.value ? '#f0f9ff' : 'transparent',
                  borderColor: selectedRole === role.value ? '#0284c7' : '#e5e7eb'
                }}>
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={selectedRole === role.value}
                    onChange={() => handleRoleChange(role.value)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{role.label}</p>
                    <p className="text-sm text-gray-600">{role.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {selectedRole === 'company' && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Matricule Fiscale *
              </label>
              <input
                type="text"
                value={fiscalId}
                onChange={(e) => setFiscalId(e.target.value)}
                placeholder="Ex: 1234567"
                className="input-field"
              />
              <p className="text-xs text-gray-500 mt-1">
                Requis pour les entreprises
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary disabled:opacity-50"
            >
              {loading ? 'Mise à jour...' : 'Mettre à jour'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditUserRoleModal;
