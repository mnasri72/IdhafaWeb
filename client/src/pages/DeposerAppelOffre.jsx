import React, { useState, useEffect } from 'react';
import api from '../services/api';

const DeposerAppelOffre = () => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    location: '',
    deadline: '',
  });
  const [categories, setCategories] = useState([]);
    useEffect(() => {
      // Charger les catégories depuis l'API
      api.get('/tenders/categories/all').then(res => {
        setCategories(res.data.categories || []);
      });
    }, []);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      await api.post('/tenders', {
        title: form.title,
        description: form.description,
        category_id: form.category_id,
        location: form.location,
        deadline: form.deadline,
        status: 'En cours',
      });
      setSuccess(true);
      setForm({ title: '', description: '', category_id: '', location: '', deadline: '' });
    } catch (err) {
      setError('Erreur lors de la soumission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-12">
      <h1 className="text-3xl font-bold mb-6">Déposer un nouvel Appel d'Offre</h1>
      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded shadow">
        <div>
          <label className="block font-medium mb-2">Titre de l'annonce *</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full border px-4 py-2 rounded"
          />
        </div>
        <div>
          <label className="block font-medium mb-2">Description *</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            required
            rows={5}
            className="w-full border px-4 py-2 rounded"
          />
        </div>
        <div>
          <label className="block font-medium mb-2">Catégorie *</label>
          <select
            name="category_id"
            value={form.category_id}
            onChange={handleChange}
            required
            className="w-full border px-4 py-2 rounded"
          >
            <option value="">-- Sélectionner --</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-medium mb-2">Lieu *</label>
          <input
            type="text"
            name="location"
            value={form.location}
            onChange={handleChange}
            required
            className="w-full border px-4 py-2 rounded"
          />
        </div>
        <div>
          <label className="block font-medium mb-2">Date limite de soumission *</label>
          <input
            type="date"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
            required
            className="w-full border px-4 py-2 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 text-white px-6 py-2 rounded font-semibold disabled:opacity-50"
        >
          {loading ? 'Envoi...' : 'Déposer'}
        </button>
        {success && (
          <div className="text-green-600 font-medium mt-2">Appel d'offre déposé avec succès !</div>
        )}
        {error && (
          <div className="text-red-600 font-medium mt-2">{error}</div>
        )}
      </form>
    </div>
  );
};

export default DeposerAppelOffre;
