import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { trainingsAPI, trainersAPI, tendersAPI } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [tenders, setTenders] = useState([]);

  useEffect(() => {
    trainingsAPI.getAll({ limit: 3 }).then(res => setFormations(res.data.trainings || [])).catch(err => console.error('Failed to fetch trainings:', err));
    trainersAPI.getAll({ limit: 3 }).then(res => setFormateurs(res.data.trainers || [])).catch(err => console.error('Failed to fetch trainers:', err));
    tendersAPI.getPublic({ limit: 3 }).then(res => setTenders(res.data.tenders || [])).catch(err => console.error('Failed to fetch tenders:', err));
  }, []);

  const stats = [
    { value: '1,000,000+', label: 'Apprenants', icon: '👥', color: 'from-blue-500 to-blue-600' },
    { value: '29,000+', label: 'Formateurs', icon: '🎓', color: 'from-purple-500 to-purple-600' },
    { value: '45,000+', label: 'Formations', icon: '📚', color: 'from-pink-500 to-pink-600' },
    { value: '36,000+', label: 'Entreprises', icon: '🏢', color: 'from-orange-500 to-orange-600' },
    { value: '30,000+', label: 'Certifications', icon: '🏆', color: 'from-green-500 to-green-600' }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-indigo-50 via-white to-purple-50 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-extrabold mb-6">
              <span className="text-gray-900">Plateforme de formation professionnelle,</span>
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                accessible & moderne
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Accélérez la compétitivité de vos équipes et développez les capacités de formation 
              dans la nouvelle économie avec des programmes sur-mesure.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <button 
                onClick={() => navigate('/formations')}
                className="group relative px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
              >
                <span className="relative z-10">🎓 Trouver une formation</span>
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 to-purple-700 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </button>
              <button 
                onClick={() => navigate('/formateurs')}
                className="px-8 py-4 bg-white text-indigo-600 rounded-full font-semibold text-lg border-2 border-indigo-600 hover:bg-indigo-50 transform hover:-translate-y-1 transition-all duration-300 shadow-lg"
              >
                👨‍🏫 Rechercher des formateurs
              </button>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-16">
              {stats.map((stat, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 border border-gray-100">
                  <div className={`text-4xl mb-2 bg-gradient-to-r ${stat.color} bg-clip-text`}>
                    {stat.icon}
                  </div>
                  <div className={`text-2xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-1`}>
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Organisme de Formation Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl opacity-20 blur-2xl"></div>
              <div className="relative bg-white rounded-3xl p-12 shadow-2xl">
                <div className="text-6xl mb-6">🏢</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">Organisme de Formation</h3>
                <p className="text-gray-600 text-lg leading-relaxed">
                  Les formateurs sont notre ressource essentielle !
                </p>
              </div>
            </div>
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Vous êtes un Organisme de Formation ?
              </h2>
              <p className="text-xl text-indigo-600 font-semibold mb-6">
                Trouvez des Formateurs Expert
              </p>
              <ul className="space-y-4 mb-8">
                <li className="flex items-start">
                  <span className="text-2xl mr-3">✓</span>
                  <span className="text-gray-700 text-lg">Les formateurs sont notre ressource essentielle !</span>
                </li>
                <li className="flex items-start">
                  <span className="text-2xl mr-3">✓</span>
                  <span className="text-gray-700 text-lg">Accès à un réseau de formateurs qualifiés</span>
                </li>
              </ul>
              <button 
                onClick={() => navigate('/formateurs')}
                className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
              >
                🔍 Rechercher des formateurs
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Formateur Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Vous êtes Formateur ?
              </h2>
              <p className="text-xl text-indigo-600 font-semibold mb-6">
                Rejoignez notre réseau national
              </p>
              <p className="text-gray-600 text-lg mb-8 leading-relaxed">
                Inscrivez-vous et rejoignez notre réseau de formateurs experts pour accéder à des 
                opportunités exclusives et développer votre activité.
              </p>
              <div className="space-y-4 mb-8">
                <p className="text-gray-700 font-medium">Nous avons des milliers pour vous !</p>
              </div>
              <button 
                onClick={() => navigate('/register')}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
              >
                📝 Rejoindre le réseau
              </button>
            </div>
            <div className="order-1 md:order-2 relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl opacity-20 blur-2xl"></div>
              <div className="relative bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-12 shadow-2xl">
                <div className="text-6xl mb-6">👨‍🏫</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">Formateurs Experts</h3>
                <p className="text-gray-600 text-lg leading-relaxed">
                  Partagez votre expertise et développez votre réseau professionnel.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse Formations Section */}
      <section className="py-20 bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Nos dernières formations
            </h2>
            <p className="text-xl text-indigo-600 font-semibold">
              Parcourir Nos Formations
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {formations.map((formation, idx) => (
              <div key={formation.id} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="h-48 bg-gradient-to-br from-indigo-400 to-purple-500 relative overflow-hidden">
                  {formation.cover_image ? (
                    <img 
                      src={formation.cover_image} 
                      alt={formation.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white text-6xl">
                      📚
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                    {formation.title}
                  </h3>
                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {formation.description || 'Formation professionnelle de qualité'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Formation {idx + 1}</span>
                    <button 
                      onClick={() => navigate('/formations')}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition-colors"
                    >
                      Voir plus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <button 
              onClick={() => navigate('/formations')}
              className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
            >
              📚 Voir toutes les formations
            </button>
          </div>
        </div>
      </section>

      {/* Appels d'Offres Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Appel d'Offres
            </h2>
            <p className="text-xl text-gray-600">
              Explorez les opportunités et publiez vos offres de formation, de recrutement, et de collaboration.
            </p>
          </div>

          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-3xl p-12 mb-12 shadow-xl">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">
                  Découvrez les opportunités
                </h3>
                <p className="text-gray-600 text-lg mb-6 leading-relaxed">
                  Accédez à un large éventail d'appels d'offres et de consultations, et publiez 
                  vos propres offres pour trouver les meilleurs talents et partenaires.
                </p>
                <button 
                  onClick={() => navigate('/appels-offres')}
                  className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  📢 Explorer les Appels d'Offres
                </button>
              </div>
              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg">
                  <div className="text-5xl mb-4">📋</div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">Opportunités disponibles</h4>
                  <p className="text-gray-600">Consultez et répondez aux appels d'offres en temps réel</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Formations Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Nos parcours & formations populaires
            </h2>
            <p className="text-xl text-gray-600">
              Découvrez les formations les plus demandées par les professionnels
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'Formation A', price: '2,500 DT', duration: '40h', icon: '💼' },
              { title: 'Formation B', price: '3,200 DT', duration: '60h', icon: '🎯' },
              { title: 'Formation C', price: '1,800 DT', duration: '30h', icon: '🚀' }
            ].map((item, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-2 border-transparent hover:border-indigo-500">
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{item.title}</h3>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-3xl font-bold text-indigo-600">{item.price}</span>
                  <span className="text-gray-600">{item.duration}</span>
                </div>
                <button 
                  onClick={() => navigate('/formations')}
                  className="w-full px-6 py-3 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition-colors"
                >
                  En savoir plus
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Besoin d'une formation sur-mesure ?
          </h2>
          <p className="text-xl text-indigo-100 mb-8">
            Contactez-nous pour créer un programme adapté à vos besoins spécifiques
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-2xl mx-auto">
            <input 
              type="email" 
              placeholder="Votre email professionnel"
              className="flex-1 px-6 py-4 rounded-full text-gray-900 focus:outline-none focus:ring-4 focus:ring-white/50"
            />
            <button className="px-8 py-4 bg-white text-indigo-600 rounded-full font-bold hover:bg-gray-100 transition-colors shadow-xl">
              Nous contacter
            </button>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Pourquoi choisir IDHAFA ?
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto mb-6 shadow-lg">
                🎓
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Qualité & Expertise</h3>
              <p className="text-gray-600">
                Formateurs certifiés et expérimentés dans leurs domaines d'expertise
              </p>
            </div>

            <div className="text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto mb-6 shadow-lg">
                ⚡
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Flexibilité</h3>
              <p className="text-gray-600">
                Formations adaptées à votre rythme et à vos contraintes professionnelles
              </p>
            </div>

            <div className="text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-pink-500 to-pink-600 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto mb-6 shadow-lg">
                🤝
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Support & Suivi</h3>
              <p className="text-gray-600">
                Accompagnement personnalisé tout au long de votre parcours de formation
              </p>
            </div>
          </div>
        </div>
      </section>


    </div>
  );
};

export default Home;
