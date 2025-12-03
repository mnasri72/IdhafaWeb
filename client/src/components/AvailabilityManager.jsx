import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastContext';
import api from '../services/api';
import MonthlyCalendar from './MonthlyCalendar';

const AvailabilityManager = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [availabilities, setAvailabilities] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAvailabilities();
  }, []);

  const loadAvailabilities = async () => {
    try {
      setLoading(true);
      console.log('📥 Loading availabilities...');
      const response = await api.get('/trainers-profile/availabilities');

      console.log('📡 API Response:', response.data);
      console.log('📡 API Response availabilities count:', response.data.availabilities?.length);

      if (response.data.success) {
        // Convert array to object with date as key
        const availMap = {};
        response.data.availabilities.forEach((avail, index) => {
          // Parse date string directly (assumes YYYY-MM-DD format from server)
          const dateKey = avail.date.split('T')[0]; // Handle both date-only and datetime formats
          console.log(`  [${index}] Server date: "${avail.date}" -> Key: "${dateKey}" -> Available: ${avail.available}`);
          // Store boolean value (true = available, false = unavailable)
          availMap[dateKey] = avail.available;
        });
        console.log('🗓️ Parsed availabilities MAP:', availMap);
        console.log('🗓️ Total keys in map:', Object.keys(availMap).length);
        console.log('🗓️ Sample keys:', Object.keys(availMap).slice(0, 5));
        setAvailabilities(availMap);
      }
    } catch (error) {
      console.error('❌ Error loading availabilities:', error);
      toast.show('Erreur lors du chargement des disponibilités', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (date) => {
    // Format date using local components to avoid timezone issues
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;
    const currentStatus = availabilities[dateKey];

    console.log('🔄 Toggling date:', dateKey, 'Current status:', currentStatus);

    // Toggle cycle: undefined -> true (available/green) -> false (unavailable/red) -> undefined (gray/cleared)
    let newStatus;
    if (currentStatus === undefined || currentStatus === null) {
      newStatus = true; // First click: Mark as available (green)
    } else if (currentStatus === true) {
      newStatus = false; // Second click: Mark as unavailable (red)
    } else {
      newStatus = undefined; // Third click: Clear the status (gray)
    }

    console.log('✅ New status:', newStatus);

    // Update local state
    setAvailabilities(prev => {
      const updated = { ...prev };
      if (newStatus === undefined) {
        delete updated[dateKey];
      } else {
        updated[dateKey] = newStatus;
      }
      console.log('📊 Updated availabilities:', updated);
      return updated;
    });

    // Auto-save to database
    try {
      if (newStatus === undefined) {
        await api.delete(`/trainers-profile/availabilities/${dateKey}`);
        console.log('🗑️ Deleted availability from database:', dateKey);
        toast.show('✅ Date effacée du calendrier', 'success');
      } else {
        await api.post('/trainers-profile/availabilities', {
          availabilities: [{ date: dateKey, available: newStatus }]
        });
        console.log('💾 Saved availability to database:', dateKey, newStatus);

        const statusText = newStatus ? 'disponible' : 'indisponible';
        toast.show(`✅ Date marquée comme ${statusText}`, 'success');
      }
    } catch (error) {
      console.error('❌ Error saving availability:', error);
      toast.show('Erreur lors de la sauvegarde', 'error');
      // Revert local state on error
      setAvailabilities(prev => {
        const reverted = { ...prev };
        if (currentStatus === undefined) {
          delete reverted[dateKey];
        } else {
          reverted[dateKey] = currentStatus;
        }
        return reverted;
      });
    }
  };

  const saveAvailabilities = async () => {
    try {
      setSaving(true);

      console.log('💾 Saving availabilities:', availabilities);

      // Convert object back to array format for API
      const availabilitiesArray = Object.entries(availabilities)
        .filter(([date, available]) => available !== undefined && available !== null)
        .map(([date, available]) => ({
          date,
          available: available === true
        }));

      console.log('📤 Sending to API:', availabilitiesArray);

      const response = await api.post('/trainers-profile/availabilities', {
        availabilities: availabilitiesArray
      });

      console.log('✅ API Response:', response.data);

      if (response.data.success) {
        toast.show('✅ Disponibilités sauvegardées avec succès', 'success');
      }
    } catch (error) {
      console.error('❌ Error saving availabilities:', error);
      toast.show('Erreur lors de la sauvegarde des disponibilités', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">📅 Mes Disponibilités</h2>
        <p className="text-gray-600">Gérez votre calendrier de disponibilités pour les formations</p>
      </div>

      {/* Calendar Section */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-600">Chargement du calendrier...</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="mb-6 flex items-center justify-between">
            <button
              onClick={handlePrevMonth}
              className="px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition"
            >
              ← Mois précédent
            </button>
            <h3 className="text-xl font-bold text-gray-900">
              {currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              onClick={handleNextMonth}
              className="px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition"
            >
              Mois suivant →
            </button>
          </div>

          {/* Calendar Component */}
          <MonthlyCalendar
            currentDate={currentDate}
            availabilities={availabilities}
            onDateClick={toggleAvailability}
          />

          {/* Legend */}
          <div className="mt-6 flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-500 rounded-md"></div>
              <span className="text-sm text-gray-700">Disponible</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-red-500 rounded-md"></div>
              <span className="text-sm text-gray-700">Indisponible</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gray-200 rounded-md"></div>
              <span className="text-sm text-gray-700">Non défini</span>
            </div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          💡 <strong>Conseil:</strong> Cliquez sur une date pour marquer votre disponibilité.
          Cliquez 1x pour vert (disponible), 2x pour rouge (indisponible), 3x pour effacer.
          Les changements sont automatiquement sauvegardés.
        </p>
      </div>

      {/* Save Button */}
      <div className="flex gap-3">
        <button
          onClick={saveAvailabilities}
          disabled={saving || loading}
          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-8 py-3 rounded-lg font-semibold transition"
        >
          {saving ? 'Enregistrement...' : '💾 Enregistrer les disponibilités'}
        </button>
        <button
          onClick={loadAvailabilities}
          disabled={loading}
          className="bg-gray-200 hover:bg-gray-300 disabled:opacity-50 text-gray-900 px-8 py-3 rounded-lg font-semibold transition"
        >
          🔄 Recharger
        </button>
      </div>
    </div>
  );
};

export default AvailabilityManager;
