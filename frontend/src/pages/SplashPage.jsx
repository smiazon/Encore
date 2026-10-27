import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function SplashPage() {
  const navigate = useNavigate();
  const [fadeIn, setFadeIn] = useState(false);

  useEffect(() => {
    // Trigger fade-in animation
    setTimeout(() => setFadeIn(true), 100);
  }, []);

  const handleContinue = () => {
    navigate('/home');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleContinue();
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  return (
    <div 
      style={{
        minHeight: '100vh',
        background: 'var(--gradient-dark)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}
      onKeyDown={handleKeyPress}
      tabIndex={0}
    >
      {/* Animated background elements */}
      <div style={{
        position: 'absolute',
        top: '-50%',
        left: '-50%',
        width: '200%',
        height: '200%',
        background: 'radial-gradient(circle, rgba(93, 213, 245, 0.1) 0%, transparent 70%)',
        animation: 'pulse 4s ease-in-out infinite',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-50%',
        right: '-50%',
        width: '200%',
        height: '200%',
        background: 'radial-gradient(circle, rgba(213, 93, 213, 0.1) 0%, transparent 70%)',
        animation: 'pulse 4s ease-in-out infinite 2s',
        pointerEvents: 'none'
      }} />

      <div style={{
        textAlign: 'center',
        zIndex: 1,
        opacity: fadeIn ? 1 : 0,
        transform: fadeIn ? 'translateY(0)' : 'translateY(20px)',
        transition: 'opacity 1s ease, transform 1s ease'
      }}>
        {/* Logo */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <svg 
              width="64" 
              height="64" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              style={{ 
                flexShrink: 0
              }}
            >
              <defs>
                <linearGradient id="encore-logo-gradient-splash" x1="0%" y1="0%" x2="100%" y2="0%" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#5dd5f5" />
                  <stop offset="16.66%" stopColor="#5dd5a8" />
                  <stop offset="33.33%" stopColor="#d5d55d" />
                  <stop offset="50%" stopColor="#d59d5d" />
                  <stop offset="66.66%" stopColor="#d55dd5" />
                  <stop offset="83.33%" stopColor="#a85dd5" />
                  <stop offset="100%" stopColor="#5dd5f5" />
                </linearGradient>
              </defs>
              <path 
                d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" 
                fill="url(#encore-logo-gradient-splash)"
              />
            </svg>
            <h1 
              className="encore-logo"
              style={{
                fontSize: 'clamp(2.25rem, 9vw, 5rem)',
                fontWeight: 'bold',
                margin: 0,
                lineHeight: 1.05,
                textShadow: '0 0 40px rgba(93, 213, 245, 0.3), 0 0 80px rgba(213, 93, 213, 0.2)'
              }}
            >
              SESSIONS STUDIO
            </h1>
          </div>
        </div>

        {/* Tagline */}
        <p style={{
          fontSize: 'clamp(1.0625rem, 3.5vw, 1.5rem)',
          color: 'var(--text-secondary)',
          marginBottom: '3rem',
          fontWeight: 300,
          letterSpacing: '0.5px'
        }}>
          Discover and rank the greatest music albums and tours
        </p>

        {/* Continue Button */}
        <button
          onClick={handleContinue}
          onKeyDown={handleKeyPress}
          style={{
            padding: '1rem 3rem',
            fontSize: '1.1rem',
            fontWeight: 600,
            background: 'var(--gradient-green)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            transition: 'var(--transition)',
            boxShadow: '0 4px 20px rgba(29, 185, 84, 0.3)',
            textTransform: 'uppercase',
            letterSpacing: '1px'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = '0 6px 30px rgba(29, 185, 84, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = '0 4px 20px rgba(29, 185, 84, 0.3)';
          }}
        >
          Enter
        </button>

        {/* Hint */}
        <p style={{
          marginTop: '2rem',
          fontSize: '0.875rem',
          color: 'var(--text-tertiary)',
          opacity: 0.7
        }}>
          Press Enter or click to continue
        </p>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(1.1);
          }
        }
      `}</style>
    </div>
  );
}

export default SplashPage;

