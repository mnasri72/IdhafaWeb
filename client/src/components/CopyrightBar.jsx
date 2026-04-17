import { useState, useEffect } from 'react';

const CopyrightBar = () => {
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const year = new Date().getFullYear();

  return (
    <>
      {/* Copyright Bar */}
      <div
        style={{
          background: '#111827',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          padding: '16px 0',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <p style={{ color: '#6b7280', fontSize: '13px', margin: 0 }}>
            © {year} <span style={{ color: '#9ca3af', fontWeight: 600 }}>IDHAFA</span>. Tous droits réservés.
          </p>
          <p style={{ color: '#4b5563', fontSize: '12px', margin: 0 }}>
            Plateforme de formation professionnelle
          </p>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <button
        onClick={scrollToTop}
        aria-label="Retour en haut"
        style={{
          position: 'fixed',
          bottom: '28px',
          right: '28px',
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          color: '#fff',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
          zIndex: 9998,
          opacity: showTopBtn ? 1 : 0,
          transform: showTopBtn ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.8)',
          transition: 'opacity 0.35s ease, transform 0.35s ease',
          pointerEvents: showTopBtn ? 'auto' : 'none',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px) scale(1.08)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.5)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = showTopBtn ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.8)';
          e.currentTarget.style.boxShadow = '0 4px 14px rgba(99, 102, 241, 0.4)';
        }}
      >
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
        </svg>
      </button>
    </>
  );
};

export default CopyrightBar;
