import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUser, logout } from '../utils/auth';

function Navbar() {
  const navigate = useNavigate();
  const user = getUser();
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/');
    setShowDropdown(false);
  };

  const handleProfileClick = () => {
    navigate('/profile');
    setShowDropdown(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  return (
    <nav className="site-nav" style={{
      padding: '1rem 2rem',
      background: 'var(--bg-secondary)',
      borderBottom: '1px solid var(--border-color)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(10px)',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div className="nav-left" style={{ display: 'flex', alignItems: 'center', gap: '2rem', flex: 1 }}>
        <Link 
          to="/home" 
          className="nav-brand"
          style={{ 
            textDecoration: 'none',
            fontSize: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexShrink: 0
          }}
        >
          <span className="encore-logo" style={{ display: 'flex', alignItems: 'center' }}>
            <svg 
              width="24" 
              height="24" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              style={{ 
                display: 'inline-block',
                marginRight: '0.5rem',
                flexShrink: 0
              }}
            >
              <defs>
                <linearGradient id="encore-logo-gradient" x1="0%" y1="0%" x2="100%" y2="0%" gradientUnits="userSpaceOnUse">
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
                fill="url(#encore-logo-gradient)"
              />
            </svg>
            SESSIONS STUDIO
          </span>
        </Link>
        <div className="nav-links" style={{ display: 'flex', gap: '1.5rem', flexShrink: 0 }}>
          <Link 
            to="/top" 
            style={{ 
              textDecoration: 'none',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              transition: 'var(--transition)',
              padding: '0.5rem 0'
            }}
            onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
          >
            Top
          </Link>
          <Link 
            to="/tours" 
            style={{ 
              textDecoration: 'none',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              transition: 'var(--transition)',
              padding: '0.5rem 0'
            }}
            onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
          >
            Tours
          </Link>
          <Link 
            to="/compare" 
            style={{ 
              textDecoration: 'none',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              transition: 'var(--transition)',
              padding: '0.5rem 0'
            }}
            onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
          >
            Compare
          </Link>
          {user && (
            <Link 
              to="/your-albums" 
              style={{ 
                textDecoration: 'none',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                transition: 'var(--transition)',
                padding: '0.5rem 0'
              }}
              onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
            >
              Your Albums
            </Link>
          )}
        </div>
      </div>

      {/* Search Bar - Center (Absolute Positioned) */}
      <div className="nav-search" style={{ 
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '500px',
        maxWidth: 'calc(100vw - 400px)',
        display: 'flex',
        justifyContent: 'center'
      }}>
        <form onSubmit={handleSearch} style={{ width: '100%', position: 'relative' }}>
          <div className={isSearchFocused ? 'search-bar-rainbow-border' : ''} style={{
            width: '100%',
            borderRadius: 'var(--radius-full)',
            transition: 'all 0.3s ease'
          }}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search albums, artists, tours and users..."
              style={{
                width: '100%',
                padding: '0.75rem 3rem 0.75rem 1rem',
                fontSize: '0.9rem',
                background: 'var(--bg-card)',
                border: isSearchFocused ? 'none' : '1px solid var(--border-color)',
                borderRadius: 'var(--radius-full)',
                color: 'var(--text-primary)',
                outline: 'none',
                transition: 'var(--transition)'
              }}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
            />
          </div>
          <button
            type="submit"
            style={{
              position: 'absolute',
              right: isSearchFocused ? '0.5rem' : '0.5rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              transition: 'var(--transition)',
              zIndex: 1
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'var(--accent-green)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'var(--text-secondary)';
            }}
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
          </button>
        </form>
      </div>
      <div className="nav-right" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, justifyContent: 'flex-end' }}>
        {user ? (
          <>
            {user.is_admin && (
              <Link 
                to="/admin" 
                style={{ 
                  textDecoration: 'none',
                  color: 'var(--accent-pink)',
                  fontWeight: 'bold',
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(236, 72, 153, 0.1)',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'rgba(236, 72, 153, 0.2)';
                  e.target.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'rgba(236, 72, 153, 0.1)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                Admin
              </Link>
            )}
            <div style={{ position: 'relative' }} ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url.startsWith('http') ? user.avatar_url : `${user.avatar_url}`}
                    alt={user.username}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid var(--border-color)',
                      flexShrink: 0
                    }}
                  />
                ) : (
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'var(--gradient-green)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    color: 'var(--text-primary)',
                    flexShrink: 0,
                    border: '2px solid var(--border-color)'
                  }}>
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}
              </button>
              
              {/* Dropdown Menu */}
              {showDropdown && (
                <div style={{
                  position: 'absolute',
                  top: 'calc(100% + 0.5rem)',
                  right: 0,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  minWidth: '150px',
                  zIndex: 1000,
                  overflow: 'hidden'
                }}>
                  <button
                    onClick={handleProfileClick}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-primary)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                      fontSize: '0.9rem',
                      fontWeight: 500
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent';
                    }}
                  >
                    Profile
                  </button>
                  <div style={{
                    height: '1px',
                    background: 'var(--border-color)',
                    margin: '0.25rem 0'
                  }} />
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-primary)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                      fontSize: '0.9rem',
                      fontWeight: 500
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent';
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Link 
              to="/login" 
              style={{ 
                textDecoration: 'none',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
            >
              Login
            </Link>
            <Link to="/signup">
              <button style={{ padding: '0.5rem 1.5rem', fontSize: '0.875rem' }}>
                Sign Up
              </button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

