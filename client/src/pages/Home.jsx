import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { trainingsAPI, trainersAPI, tendersAPI, contentAPI } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [content, setContent] = useState({});

  useEffect(() => {
    trainingsAPI.getAll({ limit: 3 }).then(res => setFormations(res.data.trainings || [])).catch(err => console.error('Failed to fetch trainings:', err));
    trainersAPI.getAll({ limit: 3 }).then(res => setFormateurs(res.data.trainers || [])).catch(err => console.error('Failed to fetch trainers:', err));
    tendersAPI.getPublic({ limit: 3 }).then(res => setTenders(res.data.tenders || [])).catch(err => console.error('Failed to fetch tenders:', err));

    contentAPI.getLandingPage().then(res => {
      const sections = res.data.sections || [];
      const contentMap = sections.reduce((acc, section) => {
        acc[section.section_key] = section;
        return acc;
      }, {});
      setContent(contentMap);
    }).catch(err => console.error('Failed to fetch content:', err));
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
        <div className="container mx-auto px-8 sm:px-12 lg:px-16 py-24 relative">
          <div className="text-center max-w-6xl mx-auto">
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-extrabold mb-8">
              <span className="text-gray-900">Plateforme de formation professionnelle,</span>
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                accessible & moderne
              </span>
            </h1>
            <p className="text-2xl md:text-3xl text-gray-600 mb-10 leading-relaxed">
              Accélérez la compétitivité de vos équipes et développez les capacités de formation
              dans la nouvelle économie avec des programmes sur-mesure.
            </p>

            {/* CTA Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-16">
              <button
                onClick={() => navigate('/formations')}
                className="flex items-center justify-center gap-3 px-8 py-5 bg-[#6366f1] text-white rounded-xl font-semibold text-lg shadow-lg hover:bg-[#4f46e5] transition-all duration-300 transform hover:-translate-y-1"
              >
                <span className="text-2xl">🔔</span>
                <span>Explorer nos formations</span>
              </button>

              <button
                onClick={() => navigate('/formateurs')}
                className="flex items-center justify-center gap-3 px-8 py-5 bg-[#8b5cf6] text-white rounded-xl font-semibold text-lg shadow-lg hover:bg-[#7c3aed] transition-all duration-300 transform hover:-translate-y-1"
              >
                <span className="text-2xl">👤</span>
                <span>Trouver des formateurs</span>
              </button>

              <button
                onClick={() => navigate('/missions')}
                className="flex items-center justify-center gap-3 px-8 py-5 bg-white text-gray-700 border border-gray-200 rounded-xl font-semibold text-lg shadow-sm hover:bg-gray-50 transition-all duration-300 transform hover:-translate-y-1"
              >
                <span className="text-2xl">🔍</span>
                <span>Rechercher une mission</span>
              </button>

              <button
                onClick={() => navigate('/register')}
                className="flex items-center justify-center gap-3 px-8 py-5 bg-[#eff0ff] text-[#6366f1] border border-[#e0e7ff] rounded-xl font-semibold text-lg shadow-sm hover:bg-[#e0e7ff] transition-all duration-300 transform hover:-translate-y-1"
              >
                <span className="text-2xl">🖊️</span>
                <span>Déposer votre CV</span>
              </button>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mt-20">
              {stats.map((stat, idx) => (
                <div key={idx} className="bg-white rounded-3xl p-8 shadow-lg hover:shadow-xl transition-shadow duration-300 border border-gray-100">
                  <div className={`text-5xl mb-3 bg-gradient-to-r ${stat.color} bg-clip-text`}>
                    {stat.icon}
                  </div>
                  <div className={`text-3xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-2`}>
                    {stat.value}
                  </div>
                  <div className="text-base text-gray-600 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Organisme de Formation Section */}
      {(content.organisme?.is_visible !== false) && (
        <section className="py-20 bg-gradient-to-br from-gray-50 to-indigo-50">
          <div className="container mx-auto px-8 sm:px-12 lg:px-16">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl opacity-20 blur-2xl"></div>
                <div className="relative bg-white rounded-3xl p-16 shadow-2xl overflow-hidden">
                  {content.organisme?.image_url ? (
                    <img
                      src={content.organisme.image_url}
                      alt="Organisme de Formation"
                      className="absolute inset-0 w-full h-full object-cover opacity-20"
                    />
                  ) : null}
                  <div className="relative z-10">
                    <div className="text-8xl mb-8">🏢</div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-6">Organisme de Formation</h3>
                    <p className="text-gray-600 text-xl leading-relaxed">
                      {content.organisme?.description || 'Les formateurs sont notre ressource essentielle !'}
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <h2 className="text-5xl font-bold text-gray-900 mb-8">
                  {content.organisme?.title || 'Vous êtes un Organisme de Formation ?'}
                </h2>
                <p className="text-2xl text-indigo-600 font-semibold mb-8">
                  Trouvez des Formateurs Expert
                </p>
                <ul className="space-y-6 mb-10">
                  <li className="flex items-start">
                    <span className="text-3xl mr-4">✓</span>
                    <span className="text-gray-700 text-xl">Les formateurs sont notre ressource essentielle !</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-3xl mr-4">✓</span>
                    <span className="text-gray-700 text-xl">Accès à un réseau de formateurs qualifiés</span>
                  </li>
                </ul>
                <button
                  onClick={() => navigate(content.organisme?.button_link || '/formateurs')}
                  className="px-12 py-5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  🔍 {content.organisme?.button_text || 'Rechercher des formateurs'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Formateur Section */}
      {(content.trainer?.is_visible !== false) && (
        <section className="py-20 bg-white">
          <div className="container mx-auto px-8 sm:px-12 lg:px-16">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="order-2 md:order-1">
                <h2 className="text-5xl font-bold text-gray-900 mb-8">
                  {content.trainer?.title || 'Vous êtes Formateur ?'}
                </h2>
                <p className="text-2xl text-indigo-600 font-semibold mb-8">
                  Rejoignez notre réseau national
                </p>
                <p className="text-gray-600 text-xl mb-10 leading-relaxed">
                  {content.trainer?.description || 'Inscrivez-vous et rejoignez notre réseau de formateurs experts pour accéder à des opportunités exclusives et développer votre activité.'}
                </p>
                <div className="space-y-6 mb-10">
                  <p className="text-gray-700 text-xl font-medium">Nous avons des milliers pour vous !</p>
                </div>
                <button
                  onClick={() => navigate(content.trainer?.button_link || '/register')}
                  className="px-12 py-5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-semibold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                >
                  📝 {content.trainer?.button_text || 'Rejoindre le réseau'}
                </button>
              </div>
              <div className="order-1 md:order-2 relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl opacity-20 blur-2xl"></div>
                <div className="relative bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-16 shadow-2xl overflow-hidden">
                  {content.trainer?.image_url ? (
                    <img
                      src={content.trainer.image_url}
                      alt="Formateur"
                      className="absolute inset-0 w-full h-full object-cover opacity-20"
                    />
                  ) : null}
                  <div className="relative z-10">
                    <div className="text-8xl mb-8">👨‍🏫</div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-6">Formateurs Experts</h3>
                    <p className="text-gray-600 text-xl leading-relaxed">
                      Partagez votre expertise et développez votre réseau professionnel.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Browse Formations Section */}
      <section className="py-20 bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="container mx-auto px-8 sm:px-12 lg:px-16">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Nos dernières formations
            </h2>
            <p className="text-2xl text-indigo-600 font-semibold">
              Parcourir Nos Formations
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10 mb-16">
            {formations.map((formation, idx) => (
              <div key={formation.id} className="group bg-white rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="h-64 bg-gradient-to-br from-indigo-400 to-purple-500 relative overflow-hidden">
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
                <div className="p-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-4 line-clamp-2">
                    {formation.title}
                  </h3>
                  <p className="text-gray-600 text-lg mb-6 line-clamp-3">
                    {formation.description || 'Formation professionnelle de qualité'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-base text-gray-500">Formation {idx + 1}</span>
                    <button
                      onClick={() => navigate('/formations')}
                      className="px-8 py-3 bg-indigo-600 text-white rounded-full font-semibold text-lg hover:bg-indigo-700 transition-colors"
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
              className="px-14 py-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-bold text-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
            >
              📚 Voir toutes les formations
            </button>
          </div>
        </div>
      </section>

      {/* Appels d'Offres Section */}
      {(content.tenders?.is_visible !== false) && (
        <section className="py-20 bg-white">
          <div className="container mx-auto px-8 sm:px-12 lg:px-16">
            <div className="text-center mb-16">
              <h2 className="text-5xl font-bold text-gray-900 mb-6">
                {content.tenders?.title || 'Appel d\'Offres'}
              </h2>
              <p className="text-2xl text-gray-600">
                Explorez les opportunités et publiez vos offres de formation, de recrutement, et de collaboration.
              </p>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-3xl p-16 mb-12 shadow-xl overflow-hidden relative">
              {content.tenders?.image_url ? (
                <img
                  src={content.tenders.image_url}
                  alt="Appels d'Offres"
                  className="absolute inset-0 w-full h-full object-cover opacity-10"
                />
              ) : null}
              <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
                <div>
                  <h3 className="text-4xl font-bold text-gray-900 mb-6">
                    Découvrez les opportunités
                  </h3>
                  <p className="text-gray-600 text-xl mb-8 leading-relaxed">
                    {content.tenders?.description || 'Accédez à un large éventail d\'appels d\'offres et de consultations, et publiez vos propres offres pour trouver les meilleurs talents et partenaires.'}
                  </p>
                  <button
                    onClick={() => navigate(content.tenders?.button_link || '/appels-offres')}
                    className="px-12 py-5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full font-semibold text-xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
                  >
                    📢 {content.tenders?.button_text || 'Explorer les Appels d\'Offres'}
                  </button>
                </div>
                <div className="relative">
                  <div className="bg-white rounded-3xl p-12 shadow-lg">
                    <div className="text-7xl mb-6">📋</div>
                    <h4 className="text-2xl font-bold text-gray-900 mb-4">Opportunités disponibles</h4>
                    <p className="text-gray-600 text-lg">Consultez et répondez aux appels d'offres en temps réel</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Popular Formations Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="container mx-auto px-8 sm:px-12 lg:px-16">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Nos parcours & formations populaires
            </h2>
            <p className="text-2xl text-gray-600">
              Découvrez les formations les plus demandées par les professionnels
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { title: 'Formation A', price: '2,500 DT', duration: '40h', icon: '💼' },
              { title: 'Formation B', price: '3,200 DT', duration: '60h', icon: '🎯' },
              { title: 'Formation C', price: '1,800 DT', duration: '30h', icon: '🚀' }
            ].map((item, idx) => (
              <div key={idx} className="bg-white rounded-3xl p-12 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-2 border-transparent hover:border-indigo-500">
                <div className="text-7xl mb-6">{item.icon}</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-6">{item.title}</h3>
                <div className="flex items-center justify-between mb-8">
                  <span className="text-4xl font-bold text-indigo-600">{item.price}</span>
                  <span className="text-gray-600 text-lg">{item.duration}</span>
                </div>
                <button
                  onClick={() => navigate('/formations')}
                  className="w-full px-8 py-4 bg-indigo-600 text-white rounded-full font-semibold text-lg hover:bg-indigo-700 transition-colors"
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
        <div className="max-w-5xl mx-auto px-8 sm:px-12 lg:px-16 text-center">
          <h2 className="text-5xl font-bold text-white mb-6">
            Besoin d'une formation sur-mesure ?
          </h2>
          <p className="text-2xl text-indigo-100 mb-10">
            Contactez-nous pour créer un programme adapté à vos besoins spécifiques
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center max-w-3xl mx-auto">
            <input
              type="email"
              placeholder="Votre email professionnel"
              className="flex-1 px-8 py-5 rounded-full text-lg text-gray-900 focus:outline-none focus:ring-4 focus:ring-white/50"
            />
            <button className="px-12 py-5 bg-white text-indigo-600 rounded-full text-xl font-bold hover:bg-gray-100 transition-colors shadow-xl">
              Nous contacter
            </button>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-8 sm:px-12 lg:px-16">
          <div className="text-center mb-20">
            <h2 className="text-5xl font-bold text-gray-900 mb-6">
              Pourquoi choisir IDHAFA ?
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center p-10">
              <div className="w-28 h-28 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center text-white text-5xl mx-auto mb-8 shadow-lg">
                🎓
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Qualité & Expertise</h3>
              <p className="text-gray-600 text-lg">
                Formateurs certifiés et expérimentés dans leurs domaines d'expertise
              </p>
            </div>

            <div className="text-center p-10">
              <div className="w-28 h-28 bg-gradient-to-br from-purple-500 to-purple-600 rounded-3xl flex items-center justify-center text-white text-5xl mx-auto mb-8 shadow-lg">
                ⚡
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Flexibilité</h3>
              <p className="text-gray-600 text-lg">
                Formations adaptées à votre rythme et à vos contraintes professionnelles
              </p>
            </div>

            <div className="text-center p-10">
              <div className="w-28 h-28 bg-gradient-to-br from-pink-500 to-pink-600 rounded-3xl flex items-center justify-center text-white text-5xl mx-auto mb-8 shadow-lg">
                🤝
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Support & Suivi</h3>
              <p className="text-gray-600 text-lg">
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
