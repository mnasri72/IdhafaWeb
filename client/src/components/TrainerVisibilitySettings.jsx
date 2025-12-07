import React, { useEffect, useState } from 'react';
import { getVisibilitySettings, updateVisibilitySettings } from '../services/trainerService';

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between bg-white shadow-sm p-3 rounded-md">
    <span className="text-sm font-medium text-gray-700">{label}</span>
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5" />
  </label>
);

export default function TrainerVisibilitySettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [visibility, setVisibility] = useState({
    show_email: true,
    show_phone: true,
    show_photo: true,
    show_hourly_rate: true,
    show_documents: true,
    show_availability: true
  });

  useEffect(() => {
    let mounted = true;
    getVisibilitySettings().then(data => {
      if (!mounted) return;
      setVisibility(prev => ({ ...prev, ...(data.visibility || {}) }));
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await updateVisibilitySettings(visibility);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 p-4 bg-gray-50 rounded-md">
      <h3 className="text-lg font-semibold">Paramètres de visibilité</h3>
      {loading ? (
        <div className="text-sm text-gray-500">Chargement...</div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          <Toggle label="Afficher l'email" checked={!!visibility.show_email} onChange={v => setVisibility(s => ({ ...s, show_email: v }))} />
          <Toggle label="Afficher le téléphone" checked={!!visibility.show_phone} onChange={v => setVisibility(s => ({ ...s, show_phone: v }))} />
          <Toggle label="Afficher la photo" checked={!!visibility.show_photo} onChange={v => setVisibility(s => ({ ...s, show_photo: v }))} />
          <Toggle label="Afficher le tarif horaire" checked={!!visibility.show_hourly_rate} onChange={v => setVisibility(s => ({ ...s, show_hourly_rate: v }))} />
          <Toggle label="Afficher les documents" checked={!!visibility.show_documents} onChange={v => setVisibility(s => ({ ...s, show_documents: v }))} />
          <Toggle label="Afficher la disponibilité" checked={!!visibility.show_availability} onChange={v => setVisibility(s => ({ ...s, show_availability: v }))} />
          <Toggle label="Afficher le portfolio" checked={!!visibility.show_portfolio} onChange={v => setVisibility(s => ({ ...s, show_portfolio: v }))} />
        </div>
      )}

      <div className="pt-3">
        <button onClick={save} disabled={saving} className="bg-blue-600 text-white px-4 py-2 rounded-md shadow-sm hover:bg-blue-700 disabled:opacity-60">
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </button>
      </div>
    </div>
  );
}
