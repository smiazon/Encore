import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { albumsAPI, toursAPI, recommendationsAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';
import { getUser } from '../utils/auth';

function HomeFeed() {
  const navigate = useNavigate();
  const [hotTours, setHotTours] = useState([]);
  const [iconicTours, setIconicTours] = useState([]);
  const [recommendedAlbums, setRecommendedAlbums] = useState([]);
  const [recommendedTours, setRecommendedTours] = useState([]);
  const [hotThisWeek, setHotThisWeek] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('albums');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const recommendationsFetchedRef = useRef(false);

  // Get user ID only (stable reference)
  const userId = useMemo(() => {
    const user = getUser();
    return user?.id || null;
  }, []);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (userId && !recommendationsFetchedRef.current) {
      recommendationsFetchedRef.current = true;
      fetchRecommendations();
    } else if (!userId) {
      // Clear recommendations when logged out
      setRecommendedAlbums([]);
      setRecommendedTours([]);
      recommendationsFetchedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const currentYear = new Date().getFullYear();
      
      if (activeTab === 'albums') {
        // Hot This Week: Fetch top albums for scrolling
        const hotAlbumsRes = await albumsAPI.getAll({ 
          sort: 'score', 
          order: 'desc', 
          limit: 30,
          page: 1
        });
        const hotAlbums = hotAlbumsRes.data.items || hotAlbumsRes.data;
        // Duplicate albums for seamless infinite scroll
        setHotThisWeek(Array.isArray(hotAlbums) ? [...hotAlbums, ...hotAlbums] : []);
      } else {
        // Hot/current tours: tours from recent years (last 5 years) with high scores
        const recentToursRes = await toursAPI.getAll({ 
          sort: 'score', 
          order: 'desc', 
          limit: 10,
          page: 1
        });
        const recentTours = (recentToursRes.data.items || recentToursRes.data)
          .filter(tour => tour.year_end && tour.year_end >= currentYear - 5)
          .sort((a, b) => parseFloat(b.score) - parseFloat(a.score))
          .slice(0, 10);
        setHotTours(Array.isArray(recentTours) ? recentTours : []);
        
        // Iconic tours: older tours (more than 5 years ago) with high scores
        const historicalTours = (recentToursRes.data.items || recentToursRes.data)
          .filter(tour => tour.year_end && tour.year_end < currentYear - 5)
          .sort((a, b) => parseFloat(b.score) - parseFloat(a.score))
          .slice(0, 10);
        setIconicTours(Array.isArray(historicalTours) ? historicalTours : []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      console.error('Error details:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = useCallback(async () => {
    if (!userId) return;
    try {
      const [albumsRes, toursRes] = await Promise.all([
        recommendationsAPI.getPersonalized({ itemType: 'album', limit: 10 }).catch(err => {
          console.error('Error fetching album recommendations:', err);
          return { data: { recommendations: [] } };
        }),
        recommendationsAPI.getPersonalized({ itemType: 'tour', limit: 10 }).catch(err => {
          console.error('Error fetching tour recommendations:', err);
          return { data: { recommendations: [] } };
        })
      ]);
      
      setRecommendedAlbums(albumsRes.data?.recommendations || []);
      setRecommendedTours(toursRes.data?.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  }, [userId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ fontSize: '1.5rem' }}>Loading...</div>
      </div>
    );
  }

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `http://localhost:3001${imageUrl}`;
  };

  const experienceButtons = [
    {
      id: 'albums',
      title: 'ALBUMS',
      subtitle: 'Rank the greatest records',
      accent: 'var(--gradient-green)',
      glow: '0 20px 50px rgba(34, 197, 94, 0.3)'
    },
    {
      id: 'tours',
      title: 'TOURS',
      subtitle: 'Experience legendary shows',
      accent: 'var(--gradient-purple)',
      glow: '0 20px 50px rgba(168, 85, 247, 0.3)'
    }
  ];

  return (
    <div style={{ 
      padding: '2rem',
      background: 'linear-gradient(to bottom, #121620 0%, #0d1117 20%, #0a0a0a 35%, #080808 45%, #030303 60%, #000000 100%)',
      minHeight: 'calc(100vh - 80px)'
    }}>
      {/* Hero Section */}
      <div style={{ 
        marginBottom: '4rem',
        textAlign: 'center',
        padding: '3rem 2rem'
      }}>
        <h1 style={{
          fontSize: '5rem',
          fontWeight: 'bold',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem'
        }}>
          <span className="encore-logo" style={{ display: 'flex', alignItems: 'center' }}>
            <svg 
              width="64" 
              height="64" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              style={{ 
                display: 'inline-block',
                marginRight: '0.75rem',
                flexShrink: 0
              }}
            >
              <defs>
                <linearGradient id="encore-logo-gradient-home" x1="0%" y1="0%" x2="100%" y2="0%" gradientUnits="userSpaceOnUse">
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
                fill="url(#encore-logo-gradient-home)"
              />
            </svg>
            ENCORE
          </span>
        </h1>
        <p style={{ 
          color: 'var(--text-secondary)',
          fontSize: '1.75rem',
          fontWeight: 400,
          maxWidth: '800px',
          margin: '1rem auto 0'
        }}>
          Discover and rank the greatest music albums and tours
        </p>
        <p style={{ 
          color: 'var(--text-tertiary)',
          fontSize: '1.1rem',
          fontWeight: 300,
          maxWidth: '700px',
          margin: '1.5rem auto 0',
          fontStyle: 'italic',
          letterSpacing: '0.5px'
        }}>
          Where legends collide and rankings decide
        </p>
      </div>

      {/* Search Bar */}
      <div style={{
        margin: '3rem auto 2rem',
        maxWidth: '600px',
        width: '100%',
        padding: '0 2rem'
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
              right: '0.5rem',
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

      {/* Hot This Week Section */}
      {hotThisWeek.length > 0 && (
        <div style={{ 
          marginBottom: '4rem',
          marginTop: '3rem',
          maxWidth: '85%',
          marginLeft: 'auto',
          marginRight: 'auto'
        }}>
          <h2 style={{
            fontSize: '1.65rem',
            fontWeight: 'bold',
            marginBottom: '1.5rem',
            textAlign: 'center',
            color: 'var(--text-primary)'
          }}>
            Hot This Week
          </h2>
          <div style={{
            overflow: 'hidden',
            position: 'relative',
            width: '100%',
            padding: '1rem 0'
          }}>
            <div 
              className="hot-this-week-scroll"
              style={{
                display: 'flex',
                gap: '1.5rem',
                width: 'fit-content'
              }}
            >
              {hotThisWeek.map((album, index) => {
                const slug = album.slug || generateSlug(album.artist, album.name);
                return (
                  <Link
                    key={`${album.id}-${index}`}
                    to={`/albums/${slug}`}
                    style={{
                      textDecoration: 'none',
                      display: 'block',
                      flexShrink: 0,
                      width: '180px'
                    }}
                  >
                    <div style={{
                      padding: '0',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                      height: '100%',
                      background: 'transparent',
                      border: 'none'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                    >
                      {getImageUrl(album.cover_image_url) ? (
                        <img
                          src={getImageUrl(album.cover_image_url)}
                          alt={album.name}
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '0.75rem'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            background: 'var(--gradient-green)',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '3rem'
                          }}
                        >
                          🎵
                        </div>
                      )}
                      <div style={{ 
                        fontWeight: 'bold', 
                        color: 'var(--text-primary)', 
                        marginBottom: '0.25rem',
                        fontSize: '0.9rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textAlign: 'center'
                      }}>
                        {album.name}
                      </div>
                      <div style={{ 
                        color: 'var(--text-secondary)', 
                        fontSize: '0.8rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textAlign: 'center'
                      }}>
                        {album.artist}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
      
      {userId && (
        <div style={{
          margin: '0 auto 3rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'stretch',
          gap: '1.5rem',
          flexWrap: 'nowrap',
          maxWidth: '800px'
        }}>
          {experienceButtons.map((button) => {
            const isActive = activeTab === button.id;
            return (
                <button
                  key={button.id}
                  onClick={() => setActiveTab(button.id)}
                style={{
                  borderRadius: '16px',
                  flex: '1',
                  minWidth: '300px',
                  maxWidth: '380px',
                  padding: '1.75rem 2.5rem',
                  background: isActive ? button.accent : 'rgba(255,255,255,0.03)',
                  boxShadow: isActive ? button.glow : '0 8px 24px rgba(0,0,0,0.4)',
                  border: isActive ? 'none' : '1px solid rgba(255,255,255,0.1)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  textAlign: 'left',
                  gap: '0.5rem',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }
                }}
              >
                <div style={{ 
                  fontSize: '1.5rem', 
                  fontWeight: 700, 
                  letterSpacing: '0.05em',
                  marginBottom: '0.25rem',
                  color: '#ffffff'
                }}>
                  {button.title}
                </div>
                <div style={{ 
                  color: isActive ? 'rgba(255,255,255,0.9)' : 'var(--text-secondary)', 
                  fontSize: '0.95rem', 
                  fontWeight: 400,
                  lineHeight: 1.5
                }}>
                  {button.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {userId && activeTab === 'albums' && (
        <div style={{
          borderRadius: '16px',
          background: 'rgba(255,255,255,0.02)',
          padding: '2rem',
          border: '1px solid rgba(255,255,255,0.05)'
        }}>
          {/* Personalized Recommendations */}
          {recommendedAlbums.length > 0 && (
            <div style={{ marginBottom: '3rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{
                  fontSize: '1.75rem',
                  marginBottom: '0.5rem',
                  color: 'var(--text-primary)',
                  fontWeight: '600',
                  letterSpacing: '-0.02em'
                }}>
                  Recommended for You
                </h2>
                <p style={{ 
                  color: 'var(--text-tertiary)', 
                  fontSize: '0.875rem',
                  fontWeight: 400
                }}>
                  Based on your voting history
                </p>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '0.875rem'
              }}>
                {recommendedAlbums.map((album) => {
                  const slug = album.slug || generateSlug(album.artist, album.name);
                  return (
                    <Link
                      key={album.id}
                      to={`/albums/${slug}`}
                      style={{
                        textDecoration: 'none',
                        display: 'block'
                      }}
                    >
                      <div className="card" style={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s ease, opacity 0.2s ease',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.opacity = '0.9';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.opacity = '1';
                      }}
                      >
                        {getImageUrl(album.cover_image_url) ? (
                          <img
                            src={getImageUrl(album.cover_image_url)}
                            alt={album.name}
                            style={{
                              width: '100%',
                              aspectRatio: '1',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              aspectRatio: '1',
                              background: 'var(--gradient-green)',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '3rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          >
                            🎵
                          </div>
                        )}
                        <div style={{ 
                          fontWeight: 'bold', 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem'
                        }}>
                          {album.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {album.artist}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-tertiary)', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          lineHeight: '1.15rem',
                          flexShrink: 0
                        }}>
                          {album.release_year || '\u00A0'}
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 'auto',
                          height: '1.25rem',
                          flexShrink: 0
                        }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: 'var(--accent-green)'
                          }}>
                            {parseFloat(album.score).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {userId && activeTab === 'tours' && (
        <div style={{
          borderRadius: '16px',
          background: 'rgba(255,255,255,0.02)',
          padding: '2rem',
          border: '1px solid rgba(255,255,255,0.05)'
        }}>
          {/* Personalized Recommendations */}
          {recommendedTours.length > 0 && (
            <div style={{ marginBottom: '3rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{
                  fontSize: '1.75rem',
                  marginBottom: '0.5rem',
                  color: 'var(--text-primary)',
                  fontWeight: '600',
                  letterSpacing: '-0.02em'
                }}>
                  Recommended for You
                </h2>
                <p style={{ 
                  color: 'var(--text-tertiary)', 
                  fontSize: '0.875rem',
                  fontWeight: 400
                }}>
                  Based on your voting history
                </p>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: '0.875rem'
              }}>
                {recommendedTours.map((tour) => {
                  const yearRange = tour.year_start === tour.year_end 
                    ? tour.year_start 
                    : `${tour.year_start} - ${tour.year_end}`;
                  const slug = tour.slug || generateSlug(tour.artist, tour.name);
                  return (
                    <Link
                      key={tour.id}
                      to={`/tours/${slug}`}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <div className="card" style={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s ease, opacity 0.2s ease',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.opacity = '0.9';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.opacity = '1';
                      }}
                      >
                        {getImageUrl(tour.cover_image_url) ? (
                          <img
                            src={getImageUrl(tour.cover_image_url)}
                            alt={tour.name}
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              background: 'var(--gradient-purple)',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '3rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          >
                            🎤
                          </div>
                        )}
                        <div style={{ 
                          fontWeight: 'bold', 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem'
                        }}>
                          {tour.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {tour.artist}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-tertiary)', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {yearRange} • {tour.region || 'Global'}
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 'auto',
                          height: '1.25rem',
                          flexShrink: 0
                        }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: 'var(--accent-green)'
                          }}>
                            {parseFloat(tour.score).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{
              fontSize: '1.75rem',
              marginBottom: '0.4rem',
              background: 'var(--gradient-purple)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Hot/Current Tours
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              marginBottom: '1rem',
              fontSize: '0.875rem'
            }}>
              High-scoring tours from recent years
            </p>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '1rem'
            }}>
              {hotTours.length > 0 ? (
                hotTours.map((tour) => {
                  const yearRange = tour.year_start === tour.year_end 
                    ? tour.year_start 
                    : `${tour.year_start} - ${tour.year_end}`;
                  const slug = tour.slug || generateSlug(tour.artist, tour.name);
                  return (
                    <Link
                      key={tour.id}
                      to={`/tours/${slug}`}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <div className="card" style={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s ease, opacity 0.2s ease',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.opacity = '0.9';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.opacity = '1';
                      }}
                      >
                        {getImageUrl(tour.cover_image_url) ? (
                          <img
                            src={getImageUrl(tour.cover_image_url)}
                            alt={tour.name}
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              background: 'var(--gradient-purple)',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '3rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          >
                            🎤
                          </div>
                        )}
                        <div style={{ 
                          fontWeight: 'bold', 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem'
                        }}>
                          {tour.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {tour.artist}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-tertiary)', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {yearRange} • {tour.region || 'Global'}
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 'auto',
                          height: '1.25rem',
                          flexShrink: 0
                        }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: 'var(--accent-green)'
                          }}>
                            {parseFloat(tour.score).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div style={{ 
                  padding: '2rem', 
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  gridColumn: '1 / -1'
                }}>
                  No current tours available
                </div>
              )}
            </div>
          </div>
          
          <div>
            <h2 style={{
              fontSize: '2rem',
              marginBottom: '0.5rem',
              background: 'var(--gradient-blue)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Iconic Tours from the Past
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              marginBottom: '1rem',
              fontSize: '0.875rem'
            }}>
              Legendary historical tours with high rankings
            </p>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '1rem'
            }}>
              {iconicTours.length > 0 ? (
                iconicTours.map((tour) => {
                  const yearRange = tour.year_start === tour.year_end 
                    ? tour.year_start 
                    : `${tour.year_start} - ${tour.year_end}`;
                  const slug = tour.slug || generateSlug(tour.artist, tour.name);
                  return (
                    <Link
                      key={tour.id}
                      to={`/tours/${slug}`}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <div className="card" style={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s ease, opacity 0.2s ease',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.opacity = '0.9';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.opacity = '1';
                      }}
                      >
                        {getImageUrl(tour.cover_image_url) ? (
                          <img
                            src={getImageUrl(tour.cover_image_url)}
                            alt={tour.name}
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              aspectRatio: '16/9',
                              background: 'var(--gradient-blue)',
                              borderRadius: 'var(--radius-md)',
                              marginBottom: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '3rem',
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                              flexShrink: 0
                            }}
                          >
                            🎸
                          </div>
                        )}
                        <div style={{ 
                          fontWeight: 'bold', 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem'
                        }}>
                          {tour.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {tour.artist}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-tertiary)', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.15rem'
                        }}>
                          {yearRange} • {tour.region || 'Global'}
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 'auto',
                          height: '1.25rem',
                          flexShrink: 0
                        }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: 'var(--accent-green)'
                          }}>
                            {parseFloat(tour.score).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div style={{ 
                  padding: '2rem', 
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  gridColumn: '1 / -1'
                }}>
                  No iconic tours available
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HomeFeed;

