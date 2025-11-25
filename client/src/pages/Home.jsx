import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api, { trainingsAPI, trainersAPI, tendersAPI } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [searchFormation, setSearchFormation] = useState('');
  const [searchFormateur, setSearchFormateur] = useState('');
  const [formationSuggestions, setFormationSuggestions] = useState([]);
  const [formateurSuggestions, setFormateurSuggestions] = useState([]);

  useEffect(() => {
    trainingsAPI.getAll({ limit: 4 }).then(res => setFormations(res.data.trainings || [])).catch(err => console.error('Failed to fetch trainings:', err));
    trainersAPI.getAll({ limit: 4 }).then(res => setFormateurs(res.data.trainers || [])).catch(err => console.error('Failed to fetch trainers:', err));
    tendersAPI.getPublic({ limit: 4 }).then(res => setTenders(res.data.tenders || [])).catch(err => console.error('Failed to fetch tenders:', err));
  }, []);

  // Simulated autocomplete for formations
  useEffect(() => {
    if (searchFormation.length > 1) {
      const filtered = formations.filter(f =>
        f.title.toLowerCase().includes(searchFormation.toLowerCase()) ||
        (f.description && f.description.toLowerCase().includes(searchFormation.toLowerCase()))
      );
      setFormationSuggestions(filtered);
    } else {
      setFormationSuggestions([]);
    }
  }, [searchFormation, formations]);

  // Simulated autocomplete for formateurs
  useEffect(() => {
    if (searchFormateur.length > 1) {
      const filtered = formateurs.filter(f =>
        `${f.first_name} ${f.last_name}`.toLowerCase().includes(searchFormateur.toLowerCase()) ||
        (f.specialties && f.specialties.join(', ').toLowerCase().includes(searchFormateur.toLowerCase()))
      );
      setFormateurSuggestions(filtered);
    } else {
      setFormateurSuggestions([]);
    }
  }, [searchFormateur, formateurs]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-cyan-50 flex flex-col">
      {/* Hero + 4 Piliers */}
      <section className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400 text-white py-16 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">AL-IDHAFA : Plateforme de Services</h1>
          <p className="text-lg mb-8">Votre partenaire pour la formation, le développement IT, l'accompagnement et les opportunités d'affaires.</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
            {/* 4 Piliers */}
            <div className="bg-white/10 rounded-xl shadow p-6 flex flex-col items-center">
              <span className="text-3xl mb-2">🎓</span>
              <h3 className="font-bold mb-2">Formation</h3>
              <p className="text-sm">Catalogue complet de formations professionnelles et sur-mesure.</p>
            </div>
            <div className="bg-white/10 rounded-xl shadow p-6 flex flex-col items-center">
              <span className="text-3xl mb-2">💻</span>
              <h3 className="font-bold mb-2">Développement IT</h3>
              <p className="text-sm">Solutions digitales, développement web et mobile, accompagnement technique.</p>
            </div>
            <div className="bg-white/10 rounded-xl shadow p-6 flex flex-col items-center">
              <span className="text-3xl mb-2">🤝</span>
              <h3 className="font-bold mb-2">Accompagnement</h3>
              <p className="text-sm">Coaching, conseil RH, gestion de carrière et recrutement.</p>
            </div>
            <div className="bg-white/10 rounded-xl shadow p-6 flex flex-col items-center">
              <span className="text-3xl mb-2">📢</span>
              <h3 className="font-bold mb-2">Annonces & Appels d'Offres</h3>
              <p className="text-sm">Publiez ou consultez des appels d'offres et des CVs qualifiés.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section Formation */}
      <section className="max-w-5xl mx-auto py-16 px-4">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold mb-2 text-indigo-700">Catalogue de Formation</h2>
          <p className="text-gray-600 mb-4">Trouvez la formation adaptée à vos besoins</p>
          <div className="relative w-full max-w-lg mx-auto">
            <input
              type="text"
              value={searchFormation}
              onChange={e => setSearchFormation(e.target.value)}
              placeholder="Thèmes de formation, mots-clés, secteur..."
              className="w-full px-4 py-3 rounded-lg border border-indigo-300 focus:ring-2 focus:ring-indigo-500"
              autoComplete="off"
            />
            {formationSuggestions.length > 0 && (
              <ul className="absolute left-0 right-0 bg-white border border-indigo-200 rounded-lg shadow z-10 mt-1 max-h-48 overflow-y-auto">
                {formationSuggestions.map(f => (
                  <li
                    key={f.id}
                    className="px-4 py-2 cursor-pointer hover:bg-indigo-50"
                    onClick={() => setSearchFormation(f.title)}
                  >
                    <span className="font-semibold text-indigo-700">{f.title}</span>
                    <span className="ml-2 text-gray-500 text-sm">{f.description}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {formations.map(f => (
            <div key={f.id} className="bg-white rounded-xl shadow p-0 flex flex-col justify-between overflow-hidden">
              <div className="h-32 w-full bg-gray-100 flex items-center justify-center">
                <img
                  src={f.cover_image || 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=400&q=80'}
                  alt={f.title}
                  className="object-cover h-full w-full"
                  onError={e => { e.target.src = 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=400&q=80'; }}
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <h3 className="font-bold text-lg mb-2 text-indigo-700">{f.title}</h3>
                <p className="text-gray-600 mb-4">{f.description}</p>
                <button onClick={() => navigate('/formations')} className="bg-indigo-600 text-white px-4 py-2 rounded-full font-semibold shadow hover:bg-indigo-700 transition">Voir le catalogue</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section Formateurs */}
      <section className="max-w-5xl mx-auto py-16 px-4">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold mb-2 text-indigo-700">Recherche Formateurs</h2>
          <p className="text-gray-600 mb-4">Trouvez le formateur idéal selon vos critères</p>
          <div className="relative w-full max-w-lg mx-auto">
            <input
              type="text"
              value={searchFormateur}
              onChange={e => setSearchFormateur(e.target.value)}
              placeholder="Linkedin URL, Job Title, Industry, Revenue, Nombre d'employés, Années d'expérience..."
              className="w-full px-4 py-3 rounded-lg border border-indigo-300 focus:ring-2 focus:ring-indigo-500"
              autoComplete="off"
            />
            {formateurSuggestions.length > 0 && (
              <ul className="absolute left-0 right-0 bg-white border border-indigo-200 rounded-lg shadow z-10 mt-1 max-h-48 overflow-y-auto">
                {formateurSuggestions.map(f => (
                  <li
                    key={f.id}
                    className="px-4 py-2 cursor-pointer hover:bg-indigo-50"
                    onClick={() => setSearchFormateur(`${f.first_name} ${f.last_name}`)}
                  >
                    <span className="font-semibold text-indigo-700">{f.first_name} {f.last_name}</span>
                    <span className="ml-2 text-gray-500 text-sm">{f.specialties?.join(', ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {formateurs.map(f => (
            <div key={f.id} className="bg-white rounded-xl shadow p-0 flex flex-col justify-between overflow-hidden">
              <div className="h-32 w-full bg-gray-100 flex items-center justify-center">
                <img
                  src={f.profile_photo || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                  alt={f.first_name + ' ' + f.last_name}
                  className="object-cover h-full w-full"
                  onError={e => { e.target.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'; }}
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <h3 className="font-bold text-lg mb-2 text-indigo-700">{f.first_name} {f.last_name}</h3>
                <p className="text-gray-600 mb-4">{f.specialties?.join(', ')}</p>
                <button onClick={() => navigate('/formateurs')} className="bg-indigo-600 text-white px-4 py-2 rounded-full font-semibold shadow hover:bg-indigo-700 transition">Voir les formateurs</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section Appels d'Offres */}
      <section className="max-w-5xl mx-auto py-16 px-4">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold mb-2 text-indigo-700">Appels d'Offres & Annonces</h2>
          <p className="text-gray-600 mb-4">Consultez les dernières opportunités</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {tenders.map(t => (
            <div key={t.id} className="bg-white rounded-xl shadow p-6 flex flex-col justify-between">
              <h3 className="font-bold text-lg mb-2 text-indigo-700">{t.title}</h3>
              <p className="text-gray-600 mb-4">{t.description}</p>
              <button onClick={() => navigate('/appels-offres')} className="bg-indigo-600 text-white px-4 py-2 rounded-full font-semibold shadow hover:bg-indigo-700 transition">Voir les annonces</button>
            </div>
          ))}
        </div>
        <div className="text-center">
          <button onClick={() => navigate('/appels-offres')} className="bg-cyan-600 text-white px-6 py-3 rounded-full font-bold shadow hover:bg-cyan-700 transition">Consulter tous les appels d'offres</button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400 text-white py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h3 className="font-bold text-lg mb-2">AL-IDHAFA</h3>
            <p>Adresse : 12 Rue du Progrès, Tunis</p>
            <p>Email : <a href="mailto:idhafa.com@gmail.com" className="underline">idhafa.com@gmail.com</a></p>
            <p>Téléphone : +216 55 123 456</p>
          </div>
          <div className="text-right">
            <p className="text-sm">© 2025 AL-IDHAFA. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;