import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { trainingsAPI, trainersAPI, tendersAPI, contentAPI, BASE_URL } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [content, setContent] = useState({});
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  };

  // Auto-unmute on first user interaction
  useEffect(() => {
    let hasInteracted = false;

    const handleFirstInteraction = () => {
      if (!hasInteracted && videoRef.current && videoRef.current.muted) {
        hasInteracted = true;
        videoRef.current.muted = false;
        setIsMuted(false);
        
        // Remove event listeners after first interaction
        document.removeEventListener('click', handleFirstInteraction);
        document.removeEventListener('scroll', handleFirstInteraction);
        document.removeEventListener('touchstart', handleFirstInteraction);
      }
    };

    // Add event listeners for first user interaction
    document.addEventListener('click', handleFirstInteraction);
    document.addEventListener('scroll', handleFirstInteraction);
    document.addEventListener('touchstart', handleFirstInteraction);

    return () => {
      // Cleanup event listeners
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('scroll', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, []);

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
    { value: '1M+', label: 'Apprenants', icon: '👥', color: 'from-blue-500 to-cyan-500' },
    { value: '29K+', label: 'Formateurs', icon: '🎓', color: 'from-purple-500 to-pink-500' },
    { value: '45K+', label: 'Formations', icon: '📚', color: 'from-violet-500 to-purple-500' },
    { value: '36K+', label: 'Entreprises', icon: '🏢', color: 'from-amber-500 to-orange-500' },
    { value: '30K+', label: 'Certifications', icon: '🏆', color: 'from-emerald-500 to-green-500' }
  ];

  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* Hero Section with Premium Design */}
      <section className="relative min-h-screen flex items-center overflow-hidden bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900">
        {/* Ambient Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>

        {/* Grid Pattern Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.02)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>

        <div className="container mx-auto px-6 sm:px-12 lg:px-20 relative z-10">
          <div className="max-w-7xl mx-auto">
            {/* Trust Badge */}
            <div className="mb-12 animate-fade-in">
              <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-white/5 backdrop-blur-xl rounded-full border border-white/10 shadow-xl">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-sm font-bold text-emerald-400">ACTIF</span>
                </div>
                <div className="w-px h-4 bg-white/10"></div>
                <span className="text-sm font-semibold text-white/90">Plateforme #1 en Tunisie</span>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
              {/* Left Column - Content */}
              <div className="space-y-6 lg:space-y-8 text-center lg:text-left">
                <div className="space-y-4 lg:space-y-6">
                  <h2 className="text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-black leading-[1.1] text-white">
                    Transformez
                    <span className="block bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
                      Votre Avenir
                    </span>
                  </h2>
                  <p className="text-lg lg:text-2xl text-slate-300 leading-relaxed font-light max-w-2xl mx-auto lg:mx-0">
                    La plateforme la plus complète pour la <span className="text-purple-400 font-semibold">formation professionnelle</span> en Tunisie. Développez vos compétences avec les meilleurs experts.
                  </p>
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                  <button
                    onClick={() => navigate('/formations')}
                    className="group relative px-6 lg:px-8 py-3 lg:py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl font-bold text-base lg:text-lg text-white shadow-2xl shadow-purple-500/50 hover:shadow-purple-500/70 transform hover:scale-105 transition-all duration-300 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="relative flex items-center gap-3">
                      <span>Explorer les formations</span>
                      <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </div>
                  </button>

                  <button
                    onClick={() => navigate('/formateurs')}
                    className="px-6 lg:px-8 py-3 lg:py-4 bg-white/5 backdrop-blur-xl border-2 border-white/20 rounded-2xl font-bold text-base lg:text-lg text-white hover:bg-white/10 transition-all duration-300"
                  >
                    Nos formateurs
                  </button>
                </div>

                {/* Mini Stats */}
                <div className="flex flex-wrap justify-center lg:justify-start gap-6 lg:gap-8 pt-4">
                  <div className="space-y-1">
                    <div className="text-2xl lg:text-3xl font-black text-white">29,000+</div>
                    <div className="text-xs lg:text-sm text-slate-400 font-medium">Formateurs experts</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-2xl lg:text-3xl font-black text-white">45,000+</div>
                    <div className="text-xs lg:text-sm text-slate-400 font-medium">Formations disponibles</div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-2xl lg:text-3xl font-black text-white">4.9</span>
                      <div className="flex text-amber-400 text-lg lg:text-xl">★★★★★</div>
                    </div>
                    <div className="text-xs lg:text-sm text-slate-400 font-medium">Note moyenne</div>
                  </div>
                </div>
              </div>

              {/* Right Column - Visual Element */}
              <div className="relative block">
                <div className="relative">
                  {/* Main Visual / Video Element */}
                  <div className="relative bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-2xl border border-white/20 rounded-3xl overflow-hidden shadow-2xl">
                    {content.hero?.video_url ? (
                      <div className="aspect-[4/3] w-full">
                        <video
                          ref={videoRef}
                          src={content.hero.video_url.startsWith('http') ? content.hero.video_url : `${BASE_URL}${content.hero.video_url}`}
                          className="w-full h-full object-cover cursor-pointer"
                          autoPlay
                          loop
                          muted
                          playsInline
                          onClick={togglePlay}
                        />
                        <div
                          className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent cursor-pointer flex items-center justify-center group"
                          onClick={togglePlay}
                        >
                          {!isPlaying && (
                            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30 shadow-2xl transition-all hover:scale-110">
                              <svg className="w-10 h-10 ml-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </div>
                          )}

                          {/* Hover Play/Pause Hint */}
                          <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-md p-2 rounded-full text-white pointer-events-none">
                            {isPlaying ? (
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                              </svg>
                            ) : (
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            )}
                          </div>

                          {/* Mute/Unmute Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMute();
                            }}
                            className="absolute bottom-6 right-6 bg-black/60 backdrop-blur-md p-3 rounded-full text-white hover:bg-black/80 transition-all hover:scale-110 z-20 shadow-xl"
                            title={isMuted ? 'Activer le son' : 'Couper le son'}
                          >
                            {isMuted ? (
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                              </svg>
                            ) : (
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                              </svg>
                            )}
                          </button>
                        </div>

                        {/* Overlay text if hero section has title/description */}
                        {(content.hero.title || content.hero.description) && (
                          <div className="absolute bottom-6 left-6 right-6 z-10">
                            <h3 className="text-xl font-bold text-white mb-2">{content.hero.title}</h3>
                            <p className="text-sm text-slate-200 line-clamp-2">{content.hero.description}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-8">
                        {/* Original Stylized Card as Fallback */}
                        <div className="space-y-6">
                          {/* Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl"></div>
                              <div>
                                <div className="h-3 w-24 bg-white/20 rounded"></div>
                                <div className="h-2 w-16 bg-white/10 rounded mt-1"></div>
                              </div>
                            </div>
                            <div className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/30 rounded-full text-xs font-bold text-emerald-400">
                              EN LIGNE
                            </div>
                          </div>

                          {/* Progress Bars */}
                          {[80, 95, 70].map((width, i) => (
                            <div key={i} className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-white/60">Module {i + 1}</span>
                                <span className="text-white/90 font-bold">{width}%</span>
                              </div>
                              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-1000"
                                  style={{ width: `${width}%` }}
                                ></div>
                              </div>
                            </div>
                          ))}

                          {/* Stats Grid */}
                          <div className="grid grid-cols-3 gap-4 pt-4">
                            {['12h', '8/12', '856'].map((stat, i) => (
                              <div key={i} className="text-center p-3 bg-white/5 rounded-xl border border-white/10">
                                <div className="text-2xl font-black text-white">{stat}</div>
                                <div className="text-xs text-white/50 font-medium mt-1">
                                  {i === 0 ? 'Total' : i === 1 ? 'Modules' : 'Points'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-20">
              {stats.map((stat, idx) => (
                <div
                  key={idx}
                  className="relative group cursor-pointer"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300"></div>
                  <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300">
                    <div className="text-4xl mb-2">{stat.icon}</div>
                    <div className="text-2xl font-black text-white mb-1">{stat.value}</div>
                    <div className="text-sm text-slate-400 font-medium">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="flex flex-col items-center gap-2 text-white/50">
            <span className="text-xs font-medium">Défiler</span>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 bg-gradient-to-r from-slate-50 to-purple-50/30 border-y border-slate-200">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap items-center justify-center gap-12">
            <div className="flex items-center gap-4">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className={`w-12 h-12 rounded-full border-4 border-white shadow-lg bg-gradient-to-br ${i % 3 === 0 ? 'from-purple-400 to-pink-400' : i % 2 === 0 ? 'from-blue-400 to-cyan-400' : 'from-amber-400 to-orange-400'
                    }`}></div>
                ))}
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900">1,000,000+</div>
                <div className="text-sm text-slate-600 font-medium">Utilisateurs actifs</div>
              </div>
            </div>
            <div className="w-px h-12 bg-slate-300 hidden md:block"></div>
            <div className="text-center">
              <div className="flex items-center gap-2 justify-center mb-1">
                <div className="flex text-amber-500 text-2xl">
                  {[1, 2, 3, 4, 5].map(i => <span key={i}>★</span>)}
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900">4.9/5</div>
              <div className="text-sm text-slate-600 font-medium">10,000+ avis</div>
            </div>
            <div className="w-px h-12 bg-slate-300 hidden md:block"></div>
            <div className="text-center">
              <div className="text-2xl font-black text-slate-900">🏆 Certifié</div>
              <div className="text-sm text-slate-600 font-medium">Organisme agréé</div>
            </div>
          </div>
        </div>
      </section>

      {/* Organisme Section - Premium */}
      {(content.organisme?.is_visible !== false) && (
        <section className="py-32 bg-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-purple-50 to-transparent"></div>
          <div className="container mx-auto px-6 sm:px-12 lg:px-20 relative z-10">
            <div className="grid lg:grid-cols-2 gap-20 items-center max-w-7xl mx-auto">
              <div className="space-y-6 lg:space-y-8 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 rounded-full mx-auto lg:mx-0">
                  <span className="text-xl lg:text-2xl">🏢</span>
                  <span className="text-xs lg:text-sm font-bold text-purple-600 uppercase tracking-wide">Pour les Organismes</span>
                </div>

                <div className="space-y-4 lg:space-y-6">
                  <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-slate-900 leading-tight">
                    Trouvez les
                    <span className="block text-transparent bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text">
                      Meilleurs Formateurs
                    </span>
                  </h2>
                  <p className="text-lg lg:text-xl text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                    Accédez à notre réseau exclusif de <span className="font-bold text-purple-600">29,000+ formateurs</span> experts et certifiés.
                  </p>
                </div>

                <div className="space-y-3 lg:space-y-4 text-left">
                  {[
                    { icon: '⚡', title: 'Matching Intelligent', desc: 'Trouvez le formateur parfait en quelques clics' },
                    { icon: '🎯', title: 'Profils Vérifiés', desc: 'Tous nos formateurs sont certifiés et évalués' },
                    { icon: '📊', title: 'Dashboard Complet', desc: 'Gérez vos formations en temps réel' }
                  ].map((feature, i) => (
                    <div key={i} className="flex gap-4 p-4 lg:p-5 rounded-2xl hover:bg-purple-50 transition-all duration-300 cursor-pointer group border border-transparent hover:border-purple-100">
                      <div className="w-12 h-12 lg:w-14 lg:h-14 flex-shrink-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center text-2xl lg:text-3xl group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-purple-200">
                        {feature.icon}
                      </div>
                      <div>
                        <div className="text-base lg:text-lg font-black text-slate-900 mb-0.5">{feature.title}</div>
                        <div className="text-sm lg:text-base text-slate-600">{feature.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate(content.organisme?.button_link || '/formateurs')}
                  className="w-full lg:w-auto group px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl font-bold text-lg text-white shadow-xl shadow-purple-500/30 hover:shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300"
                >
                  <div className="flex items-center justify-center gap-3">
                    <span>Commencer maintenant</span>
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </button>
              </div>

              <div className="relative mt-12 lg:mt-0">
                <div className="aspect-square bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 rounded-[2.5rem] lg:rounded-[3rem] p-1 shadow-2xl shadow-purple-500/30">
                  <div className="w-full h-full bg-white rounded-[2.3rem] lg:rounded-[2.8rem] p-8 lg:p-12 flex flex-col items-center justify-center">
                    <div className="text-6xl lg:text-8xl mb-4 lg:mb-6">👥</div>
                    <div className="text-center">
                      <div className="text-4xl lg:text-5xl font-black text-slate-900 mb-1 lg:mb-2">29,000+</div>
                      <div className="text-base lg:text-xl text-slate-600 font-semibold">Formateurs Experts</div>
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-8 -right-8 w-40 h-40 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl blur-2xl opacity-40"></div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Formateur Section - Premium */}
      {(content.trainer?.is_visible !== false) && (
        <section className="py-32 bg-gradient-to-br from-slate-50 to-purple-50/30 relative overflow-hidden">
          <div className="absolute bottom-0 left-0 w-1/3 h-full bg-gradient-to-r from-pink-100/50 to-transparent"></div>
          <div className="container mx-auto px-6 sm:px-12 lg:px-20 relative z-10">
            <div className="grid lg:grid-cols-2 gap-20 items-center max-w-7xl mx-auto">
              <div className="relative order-2 lg:order-1 mt-12 lg:mt-0">
                <div className="aspect-square bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-500 rounded-[2.5rem] lg:rounded-[3rem] p-1 shadow-2xl shadow-pink-500/30">
                  <div className="w-full h-full bg-white rounded-[2.3rem] lg:rounded-[2.8rem] p-8 lg:p-12 flex flex-col items-center justify-center">
                    <div className="text-6xl lg:text-8xl mb-4 lg:mb-6">🎓</div>
                    <div className="text-center">
                      <div className="text-3xl lg:text-5xl font-black text-slate-900 mb-1 lg:mb-2">Rejoignez-nous</div>
                      <div className="text-base lg:text-xl text-slate-600 font-semibold">Développez votre activité</div>
                    </div>
                  </div>
                </div>
                <div className="absolute -top-8 -left-8 w-32 lg:w-40 h-32 lg:h-40 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-3xl blur-2xl opacity-40"></div>
              </div>

              <div className="space-y-6 lg:space-y-8 order-1 lg:order-2 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-pink-100 rounded-full mx-auto lg:mx-0">
                  <span className="text-xl lg:text-2xl">👨‍🏫</span>
                  <span className="text-xs lg:text-sm font-bold text-pink-600 uppercase tracking-wide">Pour les Formateurs</span>
                </div>

                <div className="space-y-4 lg:space-y-6">
                  <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-slate-900 leading-tight">
                    Développez
                    <span className="block text-transparent bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text">
                      Votre Expertise
                    </span>
                  </h2>
                  <p className="text-lg lg:text-xl text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                    Rejoignez <span className="font-bold text-pink-600">29,000+ formateurs</span> et accédez à des milliers d'opportunités.
                  </p>
                </div>

                <div className="space-y-3 lg:space-y-4 text-left">
                  {[
                    { icon: '💼', title: 'Opportunités Illimitées', desc: 'Accédez à des milliers d\'opportunités' },
                    { icon: '📈', title: 'Croissance Garantie', desc: 'Développez votre réseau professionnel' },
                    { icon: '💰', title: 'Revenus Optimisés', desc: 'Maximisez votre potentiel de gains' }
                  ].map((feature, i) => (
                    <div key={i} className="flex gap-4 p-4 lg:p-5 rounded-2xl hover:bg-pink-50 transition-all duration-300 cursor-pointer group border border-transparent hover:border-pink-100">
                      <div className="w-12 h-12 lg:w-14 lg:h-14 flex-shrink-0 bg-gradient-to-br from-pink-500 to-purple-500 rounded-xl flex items-center justify-center text-2xl lg:text-3xl group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-pink-200">
                        {feature.icon}
                      </div>
                      <div>
                        <div className="text-base lg:text-lg font-black text-slate-900 mb-0.5">{feature.title}</div>
                        <div className="text-sm lg:text-base text-slate-600">{feature.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate(content.trainer?.button_link || '/register')}
                  className="w-full lg:w-auto group px-8 py-4 bg-gradient-to-r from-pink-600 to-purple-600 rounded-2xl font-bold text-lg text-white shadow-xl shadow-pink-500/30 hover:shadow-2xl hover:shadow-pink-500/50 transform hover:scale-105 transition-all duration-300"
                >
                  <div className="flex items-center justify-center gap-3">
                    <span>Rejoindre maintenant</span>
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Formations Section - Modern Grid */}
      <section className="py-32 bg-white">
        <div className="container mx-auto px-6 sm:px-12 lg:px-20">
          <div className="text-center mb-12 lg:mb-20 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-100 rounded-full mb-4 lg:mb-6">
              <span className="text-xl lg:text-2xl">📚</span>
              <span className="text-xs lg:text-sm font-bold text-indigo-600 uppercase tracking-wide">Nos Formations</span>
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-slate-900 mb-4 lg:mb-6">
              Formations Populaires
            </h2>
            <p className="text-lg lg:text-xl text-slate-600 px-4 lg:px-0">
              Découvrez notre sélection de formations les plus demandées
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-16 max-w-7xl mx-auto">
            {formations.map((formation) => (
              <div
                key={formation.id}
                className="group relative bg-white rounded-3xl overflow-hidden border-2 border-slate-100 hover:border-purple-200 shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer"
              >
                <div className="h-64 bg-gradient-to-br from-purple-400 to-pink-400 relative overflow-hidden">
                  {formation.cover_image ? (
                    <img
                      src={formation.cover_image}
                      alt={formation.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      onError={e => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white text-7xl">
                      📚
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="absolute top-4 right-4 px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-full text-xs font-black text-purple-600">
                    NOUVEAU
                  </div>
                </div>
                <div className="p-8">
                  <h3 className="text-2xl font-black text-slate-900 mb-4 line-clamp-2 group-hover:text-purple-600 transition-colors">
                    {formation.title}
                  </h3>
                  <p className="text-slate-600 mb-6 line-clamp-3 leading-relaxed">
                    {formation.description || 'Formation professionnelle de qualité'}
                  </p>
                  <button
                    onClick={() => navigate('/formations')}
                    className="w-full px-6 py-3.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-purple-600 transition-all duration-300 group-hover:shadow-lg"
                  >
                    Découvrir →
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <button
              onClick={() => navigate('/formations')}
              className="w-full lg:w-auto px-12 py-5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl font-black text-lg lg:text-xl text-white shadow-xl shadow-purple-500/30 hover:shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300"
            >
              Voir toutes les formations →
            </button>
          </div>
        </div>
      </section>

      {/* Final CTA - Powerful */}
      <section className="py-32 bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/3 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-1/3 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        <div className="container mx-auto px-6 text-center relative z-10">
          <div className="max-w-4xl mx-auto space-y-6 lg:space-y-8">
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-tight">
              Prêt à Transformer
              <span className="block text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text">
                Votre Carrière ?
              </span>
            </h2>
            <p className="text-lg lg:text-2xl text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Rejoignez <span className="font-bold text-white">1,000,000+</span> professionnels qui font confiance à IDHAFA
            </p>
            <div className="flex flex-col sm:flex-row gap-4 lg:gap-6 justify-center pt-6 lg:pt-8">
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto px-10 lg:px-12 py-4 lg:py-5 bg-white text-slate-900 rounded-2xl text-lg lg:text-xl font-black shadow-2xl hover:shadow-white/20 transform hover:scale-105 transition-all duration-300"
              >
                Commencer Gratuitement
              </button>
              <button
                onClick={() => navigate('/formations')}
                className="w-full sm:w-auto px-10 lg:px-12 py-4 lg:py-5 bg-white/10 backdrop-blur-xl border-2 border-white/20 text-white rounded-2xl text-lg lg:text-xl font-black hover:bg-white/20 transition-all duration-300"
              >
                Explorer les Formations
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
