import { useNavigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { trainingsAPI, trainersAPI, tendersAPI, contentAPI, eventsAPI, BASE_URL } from '../services/api';
import TrainerProfileModal from '../components/TrainerProfileModal';

const Home = () => {
  const navigate = useNavigate();
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [content, setContent] = useState({});
  const [newestTrainers, setNewestTrainers] = useState([]);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [stats, setStats] = useState({ trainers: 0, formations: 0, opportunities: 0, tenders: 0, missions: 0, projects: 0, companies: 0 });
  const [homeEvents, setHomeEvents] = useState([]);
  const [countdowns, setCountdowns] = useState({});
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) { videoRef.current.play(); setIsPlaying(true); }
      else { videoRef.current.pause(); setIsPlaying(false); }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) { videoRef.current.muted = !videoRef.current.muted; setIsMuted(videoRef.current.muted); }
  };

  useEffect(() => {
    trainingsAPI.getAll({ limit: 3 }).then(res => setFormations(res.data.trainings || [])).catch(() => {});
    trainersAPI.getAll({ limit: 4 }).then(res => setFormateurs(res.data.trainers || [])).catch(() => {});
    contentAPI.getLandingPage().then(res => {
      const sections = res.data.sections || [];
      setContent(sections.reduce((acc, s) => { acc[s.section_key] = s; return acc; }, {}));
    }).catch(() => {});
    contentAPI.getNewestTrainers().then(res => {
      setNewestTrainers(res.data.trainers || []);
    }).catch(() => {});
    contentAPI.getStats().then(res => {
      const s = res.data.stats || {};
      setStats({
        trainers: s.trainers || 0,
        formations: s.formations || 0,
        opportunities: s.opportunities || 0,
        tenders: s.tenders || 0,
        missions: s.missions || 0,
        projects: s.projects || 0,
        companies: s.companies || 0
      });
    }).catch(() => {});
    eventsAPI.getActive().then(res => {
      setHomeEvents(res.data.events || []);
    }).catch(() => {});
  }, []);

  // Countdown timer for events
  useEffect(() => {
    if (homeEvents.length === 0) return;
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const newCountdowns = {};
      homeEvents.forEach(evt => {
        if (evt.end_date) {
          const target = new Date(evt.end_date).getTime();
          const diff = target - now;
          if (diff > 0) {
            newCountdowns[evt.id] = {
              days: Math.floor(diff / (1000 * 60 * 60 * 24)),
              hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
              minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
              seconds: Math.floor((diff % (1000 * 60)) / 1000)
            };
          } else {
            newCountdowns[evt.id] = null;
          }
        }
      });
      setCountdowns(newCountdowns);
    }, 1000);
    return () => clearInterval(timer);
  }, [homeEvents]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    const timer = setTimeout(() => {
      document.querySelectorAll('.scroll-reveal, .scroll-reveal-stagger').forEach(el => {
        observer.observe(el);
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [content, newestTrainers]);

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* ═══════════════════════════════ HERO ═══════════════════════════════ */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(139,92,246,.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(99,102,241,.3) 0%, transparent 40%)' }}></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="text-center md:text-left scroll-reveal from-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-8">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative rounded-full h-2 w-2 bg-emerald-400"></span></span>
                <span className="text-xs font-semibold text-white/90">Plateforme #1 en Tunisie</span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-[1.1] mb-6">
                L'annuaire intelligent des{' '}
                <span className="bg-gradient-to-r from-violet-300 to-indigo-200 bg-clip-text text-transparent">formateurs professionnels</span>
              </h1>
              <p className="text-lg text-indigo-200 leading-relaxed mb-10 max-w-lg mx-auto md:mx-0">
                La solution tout-en-un qui connecte les bureaux de formation, les
                formateurs et les partenaires pédagogiques, pour créer un ensemble des
                formations adaptées aux besoins réels des clients.
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto md:mx-0">
                <Link to="/formations" className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/30">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Explorer les formations
                </Link>
                <Link to="/formateurs" className="flex items-center justify-center gap-2 px-5 py-3 bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-rose-500/30">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Trouver des formateurs
                </Link>
                <Link to="/missions" className="flex items-center justify-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-sm font-semibold rounded-xl border border-white/20 transition-all duration-200">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Rechercher une mission
                </Link>
                <Link to="/register" className="flex items-center justify-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-sm font-semibold rounded-xl border border-white/20 transition-all duration-200">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Devenir un Formateur
                </Link>
              </div>
            </div>

            {/* Right - Video or Placeholder */}
            <div className="hidden md:block scroll-reveal from-right delay-2">
              {content.hero?.video_url ? (
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                  <video ref={videoRef} src={content.hero.video_url.startsWith('http') ? content.hero.video_url : `${BASE_URL}${content.hero.video_url}`} className="w-full aspect-[4/3] object-cover cursor-pointer" autoPlay loop muted playsInline onClick={togglePlay} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none"></div>
                  <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} className="absolute bottom-4 right-4 bg-black/50 backdrop-blur p-2.5 rounded-full text-white hover:bg-black/70 transition z-20">
                    {isMuted ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" /></svg>
                    )}
                  </button>
                </div>
              ) : (
                <div className="w-full aspect-[4/3] bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 flex items-center justify-center">
                  <span className="text-sm text-white/40 font-medium">Image non disponible</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════ STATS BAR ═══════════════════════════ */}
      <section className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 scroll-reveal-stagger">
            {[
              { icon: '👥', value: `${stats.companies || 0}+`, label: 'Entreprises' },
              { icon: '🎓', value: `${stats.trainers || 0}+`, label: 'Formateurs' },
              { icon: '📚', value: `${stats.formations || 0}+`, label: 'Formations' },
              { icon: '💼', value: `${stats.missions || 0}+`, label: 'Missions' },
              { icon: '📋', value: `${stats.tenders || 0}+`, label: 'Appels d\'Offres' },
            ].map((stat, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-lg bg-indigo-50 shadow-sm">{stat.icon}</div>
                <div>
                  <div className="text-xl font-bold text-gray-900">{stat.value}</div>
                  <div className="text-xs text-gray-500">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════ ECOSYSTEM SECTION ═══════════════════════════ */}
      <section className="bg-gradient-to-b from-white to-gray-50 py-24 relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-indigo-50/40 rounded-full blur-3xl -mt-96 pointer-events-none"></div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          {/* Header */}
          <div className="text-center mb-16 scroll-reveal zoom-in">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm mb-5 shadow-sm">
              Notre Écosystème
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-5 tracking-tight">
              Optimisez vos Formations avec <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Idhafa</span>
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg leading-relaxed">
              Une synergie intelligente qui connecte les meilleurs formateurs, les entreprises en quête
              d'excellence et les organismes de formation innovants.
            </p>
          </div>

          {/* SVG Connecting Lines + Center Logo */}
          <div className="relative flex justify-center mb-14 scroll-reveal zoom-in delay-2">
            <svg className="w-full max-w-xl h-20" viewBox="0 0 500 80" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Left dashed line */}
              <path d="M80 10 Q80 40 150 60 Q200 72 250 72" stroke="#c7d2fe" strokeWidth="2" strokeDasharray="6 4" fill="none" opacity="0.7" />
              {/* Right dashed line */}
              <path d="M420 10 Q420 40 350 60 Q300 72 250 72" stroke="#c7d2fe" strokeWidth="2" strokeDasharray="6 4" fill="none" opacity="0.7" />
            </svg>
            {/* Center Idhafa Logo */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-10">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-300/50 rotate-6 hover:rotate-0 transition-transform duration-300">
                <span className="text-white text-2xl font-black -rotate-6">i</span>
              </div>
            </div>
          </div>

          {/* Three Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8">
            {/* FORMATEURS */}
            <div className="scroll-reveal-stagger">
              <div className="bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl p-6 text-center shadow-xl shadow-indigo-200/40 mb-4 group hover:shadow-2xl hover:shadow-indigo-300/50 hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <h3 className="text-white font-extrabold text-lg tracking-wide mb-1">FORMATEURS</h3>
                <p className="text-indigo-200 text-xs font-medium">Plateforme de Gestion & Opportunités</p>
              </div>
              <div className="space-y-2.5">
                {['Trouvez des Missions Directes', 'Profil Premium & Visibilité', 'Networking & Collaboration'].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white rounded-xl px-5 py-3.5 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all duration-200 group/item">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0 group-hover/item:scale-150 transition-transform"></span>
                    <span className="text-gray-800 text-sm font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ENTREPRISES */}
            <div className="scroll-reveal-stagger" style={{ transitionDelay: '0.15s' }}>
              <div className="bg-gradient-to-br from-violet-600 to-purple-600 rounded-2xl p-6 text-center shadow-xl shadow-violet-200/40 mb-4 group hover:shadow-2xl hover:shadow-violet-300/50 hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </div>
                <h3 className="text-white font-extrabold text-lg tracking-wide mb-1">ENTREPRISES</h3>
                <p className="text-violet-200 text-xs font-medium">Sourcing d'Experts & Recrutement</p>
              </div>
              <div className="space-y-2.5">
                {['Accès aux Meilleurs Experts', 'Gain de Temps (Sourcing Simple)', 'Gestion Centralisée des Besoins'].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white rounded-xl px-5 py-3.5 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-100 transition-all duration-200 group/item">
                    <span className="w-2 h-2 rounded-full bg-violet-400 flex-shrink-0 group-hover/item:scale-150 transition-transform"></span>
                    <span className="text-gray-800 text-sm font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ORGANISMES */}
            <div className="scroll-reveal-stagger" style={{ transitionDelay: '0.3s' }}>
              <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-center shadow-xl shadow-blue-200/40 mb-4 group hover:shadow-2xl hover:shadow-blue-300/50 hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <h3 className="text-white font-extrabold text-lg tracking-wide mb-1">ORGANISMES</h3>
                <p className="text-blue-100 text-xs font-medium">Experts Certifiés CNFCPP</p>
              </div>
              <div className="space-y-2.5">
                {['Collaboration Experts CNFCPP', 'Déploiement National Facile', "Gestion des Missions d'Offres"].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white rounded-xl px-5 py-3.5 border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all duration-200 group/item">
                    <span className="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0 group-hover/item:scale-150 transition-transform"></span>
                    <span className="text-gray-800 text-sm font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════ NEWEST TRAINERS SECTION ══════════════════ */}
      {newestTrainers && newestTrainers.length > 0 && (
        <section className="bg-slate-50 py-20 border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm mb-4">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative rounded-full h-2 w-2 bg-emerald-500"></span></span>
                Nouveautés
              </div>
              <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">Nos Nouveaux <span className="text-indigo-600">Formateurs</span></h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">Découvrez les derniers experts qui ont rejoint notre réseau pour vous accompagner dans vos projets de formation.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {newestTrainers.map((trainer) => (
                <div key={trainer.id} className="bg-white rounded-3xl overflow-hidden shadow-xl shadow-indigo-100/40 border border-indigo-50 hover:-translate-y-2 hover:shadow-2xl hover:shadow-indigo-200/50 transition-all duration-300 flex flex-col group">
                  <div className="h-24 bg-gradient-to-r from-indigo-500 to-violet-600 relative">
                    <div className="absolute -bottom-12 inset-x-0 flex justify-center">
                      <div className="w-24 h-24 rounded-2xl bg-white p-1.5 shadow-lg group-hover:scale-110 transition-transform duration-300">
                        {trainer.photo_url ? (
                          <img src={trainer.photo_url.startsWith('http') ? trainer.photo_url : `${BASE_URL}${trainer.photo_url}`} alt={trainer.first_name} className="w-full h-full object-cover rounded-xl" />
                        ) : (
                          <div className="w-full h-full bg-indigo-50 text-indigo-500 flex items-center justify-center text-3xl font-black rounded-xl uppercase">
                            {trainer.first_name?.[0] || ''}{trainer.last_name?.[0] || ''}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-16 pb-8 px-6 flex-1 flex flex-col text-center">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">{trainer.first_name} {trainer.last_name}</h3>
                    <p className="text-sm font-semibold text-indigo-600 mb-4 flex items-center justify-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      {trainer.city || 'Tunisie'}
                    </p>
                    
                    <p className="text-gray-600 text-sm line-clamp-3 mb-6">
                      {trainer.bio || "Formateur professionnel passionné par le partage d'expertise et l'accompagnement."}
                    </p>
                    
                    <div className="flex flex-wrap gap-2 justify-center mb-6 mt-auto">
                      {trainer.specialties && trainer.specialties.length > 0 ? (
                        trainer.specialties.slice(0, 2).map((s, idx) => (
                          <span key={idx} className="px-3 py-1 bg-violet-50 text-violet-700 rounded-lg text-xs font-bold border border-violet-100">{s}</span>
                        ))
                      ) : (
                        <span className="px-3 py-1 bg-violet-50 text-violet-700 rounded-lg text-xs font-bold border border-violet-100">Formation Continue</span>
                      )}
                    </div>
                    
                    <button 
                      onClick={() => { setSelectedTrainer(trainer); setShowTrainerModal(true); }}
                      className="w-full py-3 bg-gray-50 text-indigo-600 font-bold rounded-xl hover:bg-indigo-600 hover:text-white transition-colors duration-300 border border-gray-100 flex items-center justify-center gap-2"
                    >
                      Voir le profil complet
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-12 text-center">
              <Link to="/formateurs" className="inline-flex items-center gap-2 font-bold text-indigo-600 hover:text-indigo-800 transition-colors">
                Explorer tout l'annuaire
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════ ORGANISME SECTION ═══════════════════════ */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 scroll-reveal from-left">
              <div className="w-full h-80 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-100 to-violet-50 border border-indigo-100 flex items-center justify-center">
                {content.organisme?.image_url ? (
                  <img
                    src={content.organisme.image_url.startsWith('http') ? content.organisme.image_url : `${BASE_URL}${content.organisme.image_url}`}
                    alt="Organisme de Formation"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center">
                    <svg className="w-14 h-14 text-indigo-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                    <span className="text-sm text-indigo-300 font-medium">Organisme de la création</span>
                  </div>
                )}
              </div>
            </div>
            <div className="order-1 md:order-2 scroll-reveal from-right delay-2">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Vous êtes un Organisme de Formation ?
              </h2>
              <p className="text-indigo-600 font-semibold mb-5">
                Trouvez et collaborez avec des Formateurs & Experts certifiés CNFCPP
              </p>
              <p className="text-gray-600 leading-relaxed mb-6">
                Développez vos actions de formation en toute simplicité grâce à une
                plateforme nationale dédiée à la collaboration entre organismes,
                formateurs et experts.
              </p>
              <ul className="space-y-3.5 mb-8">
                {['Accédez à des formateurs CNFCPP', 'Proposez des missions et des opportunités de formation', 'Collaborez efficacement avec des experts qualifiés', 'Gérez gratuitement vos actions de formation'].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                    <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5"><svg className="w-3 h-3 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/formateurs" className="inline-flex items-center gap-2 px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-600/20">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                Rechercher des formateurs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ FORMATEUR SECTION ═══════════════════════ */}
      <section className="bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="scroll-reveal from-left">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Vous êtes Formateur ou Expert ?
              </h2>
              <p className="text-indigo-600 font-semibold mb-5">
                Rejoignez un réseau national de formateurs et d'experts qualifiés
              </p>
              <p className="text-gray-600 leading-relaxed mb-6">
                Des entreprises et organismes de formation recherchent activement des
                formateurs pour des missions ponctuelles, continues ou sur-mesure,
                partout sur le territoire.
              </p>
              <ul className="space-y-3.5 mb-8">
                {['Mettez en avant vos compétences professionnelles', 'Proposez vos thèmes et programmes de formation', 'Accédez aux opportunités proposées par les organismes de formation', 'Collaborez directement avec des entreprises et des bureaux de formation', 'Recevez des invitations et des notifications pour des missions de formation'].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5"><svg className="w-3 h-3 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/missions" className="inline-flex items-center gap-2 px-7 py-3 bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-rose-500/20">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                Rechercher des missions
              </Link>
            </div>
            <div className="hidden md:flex items-center justify-center scroll-reveal from-right delay-2">
              <div className="w-full h-80 bg-gradient-to-br from-rose-50 to-indigo-50 rounded-2xl overflow-hidden border border-rose-100 flex items-center justify-center">
                {content.trainer?.image_url ? (
                  <img
                    src={content.trainer.image_url.startsWith('http') ? content.trainer.image_url : `${BASE_URL}${content.trainer.image_url}`}
                    alt="Formateur ou Expert"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm text-gray-400 font-medium">Image non disponible</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════ FORMATION ADAPTÉE SECTION ═══════════════════ */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 scroll-reveal from-left">
              <div className="w-full h-80 rounded-2xl overflow-hidden border border-indigo-100" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' }}>
                {content.formation?.image_url ? (
                  <img
                    src={content.formation.image_url.startsWith('http') ? content.formation.image_url : `${BASE_URL}${content.formation.image_url}`}
                    alt="Catalogue de Formations"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-center">
                      <svg className="w-14 h-14 text-amber-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                      <span className="text-sm text-amber-400 font-medium">Catalogue de Formations</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="order-1 md:order-2 scroll-reveal from-right delay-2">
              <p className="text-sm text-gray-500 mb-2 font-medium">Parcourir nos formateurs</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-5">
                Vous recherchez une formation adaptée à vos besoins ?
              </h2>
              <p className="text-gray-600 leading-relaxed mb-4">
                Accédez à un large catalogue de formations continues et à la carte,
                conçues et publiées par des organismes de formation qualifiés.
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                Que vous soyez un particulier, une entreprise, une institution publique ou
                privée, ou un indépendant, vous pouvez rechercher, comparer et parcourir
                des formations adaptées à vos objectifs professionnels et à votre secteur
                d'activité.
              </p>
              <Link to="/formations" className="inline-flex items-center gap-2 px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-600/20">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                Explorer les formations disponibles
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════ APPEL D'OFFRES SECTION ═══════════════════ */}
      <section className="bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="scroll-reveal from-left">
              <p className="text-sm text-gray-500 mb-2 font-medium">Découvrez les opportunités - partagez vos besoins.</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Appel d'Offres</h2>
              <p className="text-indigo-600 font-semibold mb-4 text-sm">Centralisez vos appels d'offres - consultez, publiez, collaborez.</p>
              <p className="text-gray-600 leading-relaxed mb-3">
                Accédez à une large base d'appels d'offres et de consultations, et publiez
                gratuitement vos propres besoins en formation, services ou projets.
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                Un service complet pour entreprises et organismes, rapide et entièrement
                dématérialisé.
              </p>
              <Link to="/appels-offres" className="inline-flex items-center gap-2 px-7 py-3 bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-rose-500/20">
                Consulter les appels d'offres... ou publiez les vôtres.
              </Link>
            </div>
            <div className="hidden md:flex items-center justify-center scroll-reveal from-right delay-2">
              <div className="w-full h-80 bg-gradient-to-br from-rose-50 to-amber-50 rounded-2xl overflow-hidden border border-rose-100 flex items-center justify-center">
                {content.tenders?.image_url ? (
                  <img
                    src={content.tenders.image_url.startsWith('http') ? content.tenders.image_url : `${BASE_URL}${content.tenders.image_url}`}
                    alt="Appel d'Offres"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm text-gray-400 font-medium">Image non disponible</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ COMMENT ÇA MARCHE ═══════════════════════ */}
      <section className="bg-white relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-gradient-to-br from-indigo-50/60 via-transparent to-violet-50/40 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 relative z-10">
          {/* Header */}
          <div className="text-center mb-16 scroll-reveal zoom-in">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm mb-5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              Simple & Rapide
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-5 tracking-tight">
              Comment ça marche sur <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Idhafa</span> ?
            </h2>
            <div className="w-16 h-1 bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full mx-auto mb-5"></div>
            <p className="text-gray-500 max-w-2xl mx-auto text-lg">
              En 4 étapes simples, accédez à un réseau de formateurs qualifiés et développez vos projets de formation.
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-4 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-[68px] left-[12.5%] right-[12.5%] h-[2px]" style={{ background: 'linear-gradient(90deg, #c7d2fe 0%, #a5b4fc 25%, #818cf8 50%, #a5b4fc 75%, #c7d2fe 100%)' }}></div>

            {[
              {
                step: '01',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                ),
                title: 'Inscrivez-vous',
                desc: "Créez votre compte gratuitement en tant que formateur, entreprise ou organisme de formation.",
                color: '#6366f1',
                bg: '#eef2ff',
              },
              {
                step: '02',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                ),
                title: 'Trouvez un Expert',
                desc: "Parcourez notre annuaire de formateurs qualifiés et trouvez l'expert idéal pour vos besoins.",
                color: '#8b5cf6',
                bg: '#f5f3ff',
              },
              {
                step: '03',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                ),
                title: 'Collaborez',
                desc: "Envoyez des demandes de collaboration, échangez via le chat sécurisé et planifiez vos projets.",
                color: '#0ea5e9',
                bg: '#f0f9ff',
              },
              {
                step: '04',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                ),
                title: 'Réussissez',
                desc: "Développez vos compétences, publiez vos formations et faites grandir votre réseau professionnel.",
                color: '#10b981',
                bg: '#ecfdf5',
              },
            ].map((item, i) => (
              <div key={i} className="scroll-reveal-stagger" style={{ transitionDelay: `${i * 0.1}s` }}>
                <div className="flex flex-col items-center text-center group">
                  {/* Icon Circle */}
                  <div
                    className="relative w-[88px] h-[88px] rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl"
                    style={{ background: item.bg, border: `2px solid ${item.color}20`, color: item.color }}
                  >
                    {item.icon}
                    {/* Step number badge */}
                    <div
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black text-white shadow-md"
                      style={{ background: item.color }}
                    >
                      {item.step}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-700 transition-colors">{item.title}</h3>

                  {/* Description */}
                  <p className="text-sm text-gray-500 leading-relaxed max-w-[220px]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="text-center mt-16 scroll-reveal zoom-in delay-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2.5 px-8 py-4 text-white text-sm font-bold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              Commencer Gratuitement
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ EVENTS SECTION ═══════════════════════ */}
      {homeEvents.length > 0 && (
        <section className="bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/20 relative overflow-hidden">
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c7d2fe' fill-opacity='0.3'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10">
            {homeEvents.map(evt => (
              <div key={evt.id} className="scroll-reveal zoom-in">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
                  {/* Left: Event Content (3 cols) */}
                  <div className="lg:col-span-3">
                    {evt.label && (
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-5 border" style={{
                        color: evt.badge_color || '#6366f1',
                        background: `${evt.badge_color || '#6366f1'}12`,
                        borderColor: `${evt.badge_color || '#6366f1'}30`,
                      }}>
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute h-full w-full rounded-full opacity-75" style={{ background: evt.badge_color || '#6366f1' }}></span>
                          <span className="relative rounded-full h-2 w-2" style={{ background: evt.badge_color || '#6366f1' }}></span>
                        </span>
                        {evt.label}
                      </div>
                    )}

                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight tracking-tight">
                      {evt.title}
                    </h2>

                    {evt.description && (
                      <p className="text-gray-600 text-lg leading-relaxed mb-8 max-w-xl">
                        {evt.description}
                      </p>
                    )}

                    {/* Countdown Timer */}
                    {evt.end_date && countdowns[evt.id] && (
                      <div className="inline-flex items-center bg-white rounded-2xl px-6 py-4 shadow-lg shadow-indigo-100/50 border border-indigo-100/60">
                        {/* Date */}
                        <div className="flex flex-col items-center pr-5 border-r border-gray-200 mr-5">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Date</span>
                          <span className="text-sm font-bold text-gray-800 mt-0.5">
                            {new Date(evt.end_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                        </div>
                        {/* Countdown units */}
                        {[
                          { val: countdowns[evt.id].days, label: 'Jours' },
                          { val: countdowns[evt.id].hours, label: 'H' },
                          { val: countdowns[evt.id].minutes, label: 'Min' },
                          { val: countdowns[evt.id].seconds, label: 'Sec' },
                        ].map((unit, i) => (
                          <div key={i} className="flex items-center">
                            <div className="flex flex-col items-center min-w-[42px]">
                              <span className="text-2xl font-extrabold text-gray-900 tabular-nums leading-none">
                                {String(unit.val).padStart(2, '0')}
                              </span>
                              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-1">
                                {unit.label}
                              </span>
                            </div>
                            {i < 3 && (
                              <span className="text-xl font-bold text-gray-300 mx-1 -mt-3">:</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Expired message */}
                    {evt.end_date && countdowns[evt.id] === null && (
                      <div className="inline-flex items-center gap-2 px-5 py-3 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-600">
                        ⏰ Cet événement est terminé
                      </div>
                    )}
                  </div>

                  {/* Right: CTA Card (2 cols) */}
                  <div className="lg:col-span-2">
                    <div className="bg-white rounded-2xl p-8 shadow-xl shadow-indigo-100/40 border border-indigo-100/60 text-center hover:shadow-2xl transition-shadow duration-300">
                      {evt.badge_text && (
                        <div className="flex items-center justify-center gap-1.5 text-sm text-gray-500 mb-5">
                          <span>✨</span>
                          <span>{evt.badge_text}</span>
                        </div>
                      )}
                      {evt.button_text && evt.button_link && (
                        <Link
                          to={evt.button_link}
                          className="block w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-base rounded-xl shadow-lg shadow-indigo-300/40 hover:shadow-xl hover:shadow-indigo-400/40 transform hover:-translate-y-0.5 transition-all duration-200 text-center"
                        >
                          {evt.button_text}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ═══════════════════════ FINAL CTA ═══════════════════════ */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(139,92,246,.5) 0%, transparent 50%)' }}></div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center relative z-10 scroll-reveal zoom-in">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-5 leading-tight">
            Prêt à Transformer{' '}
            <span className="bg-gradient-to-r from-violet-300 to-indigo-200 bg-clip-text text-transparent">Votre Carrière ?</span>
          </h2>
          <p className="text-lg text-indigo-200 mb-10 max-w-2xl mx-auto">
            Rejoignez les professionnels qui font confiance à IDHAFA pour leur développement.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="px-10 py-4 bg-white text-indigo-700 rounded-xl text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-200">
              Commencer Gratuitement
            </Link>
            <Link to="/formations" className="px-10 py-4 bg-white/10 backdrop-blur-sm border border-white/20 text-white rounded-xl text-lg font-bold hover:bg-white/20 transition-all duration-200">
              Explorer les Formations
            </Link>
          </div>
        </div>
      </section>

      {/* Trainer Profile Modal */}
      {showTrainerModal && selectedTrainer && (
        <TrainerProfileModal
          trainer={selectedTrainer}
          onClose={() => {
            setShowTrainerModal(false);
            setSelectedTrainer(null);
          }}
        />
      )}
    </div>
  );
};

export default Home;
