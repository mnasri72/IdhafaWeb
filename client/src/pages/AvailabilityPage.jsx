import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import MonthlyCalendar from '../components/MonthlyCalendar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import api from '../services/api';

const AvailabilityPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.role === 'trainer') {
      loadAvailabilities();
    }
  }, [user]);

  const loadAvailabilities = async () => {
    try {
      setLoading(true);
      const response = await api.get('/trainers-profile/availabilities');
      
      if (response.data.success) {
        console.log('📅 Loaded availabilities:', response.data.availabilities);
        setAvailabilities(response.data.availabilities || []);
      }
    } catch (error) {
      console.error('Error loading availabilities:', error);
      // Fallback - start with empty state
      setAvailabilities([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (day) => {
    const dateStr = new Date(currentYear, currentMonth, day).toISOString().split('T')[0];
    const existing = availabilities.find(a => a.date === dateStr);

    if (!existing) {
      // Mark as available
      setAvailabilities([...availabilities, { date: dateStr, available: true }]);
    } else if (existing.available === true) {
      // Toggle to unavailable
      setAvailabilities(
        availabilities.map(a =>
          a.date === dateStr ? { ...a, available: false } : a
        )
      );
    } else {
      // Remove (back to undefined)
      setAvailabilities(availabilities.filter(a => a.date !== dateStr));
    }
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      console.log('💾 Saving availabilities:', availabilities);
      
      const response = await api.post('/trainers-profile/availabilities', {
        availabilities
      });

      if (response.data.success) {
        toast.show('✅ Disponibilités sauvegardées avec succès', 'success');
      }
    } catch (error) {
      console.error('Error saving availabilities:', error);
      toast.show(error.response?.data?.error || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== 'trainer') {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-2xl text-gray-600">Accès réservé aux formateurs</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">📅 Mes Disponibilités</h1>
            <p className="text-gray-600 text-lg">
              Indiquez vos jours disponibles et indisponibles pour que les clients sachent quand vous contacter
            </p>
          </div>

          {/* Controls */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={handlePrevMonth}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition"
                >
                  ← Précédent
                </button>
                <span className="text-lg font-semibold text-gray-900 min-w-48 text-center">
                  Mois courant: {new Date(currentYear, currentMonth).toLocaleDateString('fr-FR', {
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
                <button
                  onClick={handleNextMonth}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition"
                >
                  Suivant →
                </button>
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2"
              >
                <span>{saving ? '💾 Enregistrement...' : '✅ Enregistrer'}</span>
              </button>
            </div>
          </div>

          {/* Calendar */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Chargement des données...</p>
            </div>
          ) : (
            <MonthlyCalendar
              year={currentYear}
              month={currentMonth}
              availabilities={availabilities}
              onDateClick={handleDateClick}
            />
          )}

          {/* Info Box */}
          <div className="mt-8 bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
            <div className="flex gap-4">
              <span className="text-2xl">💡</span>
              <div>
                <h3 className="font-bold text-blue-900 mb-2">Comment utiliser</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>🟢 <strong>Vert:</strong> Vous êtes disponible ce jour</li>
                  <li>🔴 <strong>Rouge:</strong> Vous êtes indisponible ce jour</li>
                  <li>⚪ <strong>Gris:</strong> Non défini (utilisez pour basculer)</li>
                  <li>Cliquez sur un jour pour changer son statut</li>
                  <li>Les dates passées ne peuvent pas être modifiées</li>
                  <li>N'oubliez pas d'enregistrer vos changements!</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="bg-green-50 rounded-lg p-6 text-center border-2 border-green-200">
              <p className="text-3xl font-bold text-green-600 mb-2">
                {availabilities.filter(a => a.available === true).length}
              </p>
              <p className="text-sm text-green-700 font-semibold">Jours disponibles</p>
            </div>
            <div className="bg-red-50 rounded-lg p-6 text-center border-2 border-red-200">
              <p className="text-3xl font-bold text-red-600 mb-2">
                {availabilities.filter(a => a.available === false).length}
              </p>
              <p className="text-sm text-red-700 font-semibold">Jours indisponibles</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-6 text-center border-2 border-purple-200">
              <p className="text-3xl font-bold text-purple-600 mb-2">
                {availabilities.length}
              </p>
              <p className="text-sm text-purple-700 font-semibold">Total défini</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AvailabilityPage;
