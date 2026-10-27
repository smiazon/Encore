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
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('albums');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const recommendationsFetchedRef = useRef(false);
  
  // Cache data per tab to avoid refetching
  const dataCacheRef = useRef({
    albums: null,
    tours: null
  });

  // Get user ID only (stable reference)
  const userId = useMemo(() => {
    const user = getUser();
    return user?.id || null;
  }, []);

  useEffect(() => {
    // Check cache first
    if (activeTab === 'albums' && dataCacheRef.current.albums) {
      setHotThisWeek(dataCacheRef.current.albums);
      setLoading(false);
      return;
    }
    if (activeTab === 'tours' && dataCacheRef.current.tours) {
      const cached = dataCacheRef.current.tours;
      setHotTours(cached.hotTours);
      setIconicTours(cached.iconicTours);
      setLoading(false);
      return;
    }
    
    // Fetch if not cached
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    // Fetch recommendations in background (non-blocking)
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
        const albumsData = Array.isArray(hotAlbums) ? [...hotAlbums, ...hotAlbums] : [];
        setHotThisWeek(albumsData);
        // Cache the data
        dataCacheRef.current.albums = albumsData;
      } else {
        // Fetch all tours once, then filter client-side
        const currentYear = new Date().getFullYear();
        const fiveYearsAgo = currentYear - 5;
        
        // Fetch more tours to ensure we have enough after filtering
        const toursRes = await toursAPI.getAll({ 
          sort: 'score', 
          order: 'desc', 
          limit: 50, // Fetch more to ensure we have enough after filtering
          page: 1
        });
        
        const allTours = toursRes.data.items || toursRes.data || [];
        
        // Filter client-side for now (backend doesn't support year_end filtering yet)
        const recentTours = Array.isArray(allTours)
          ? allTours
              .filter(tour => tour.year_end && tour.year_end >= fiveYearsAgo)
              .sort((a, b) => parseFloat(b.score) - parseFloat(a.score))
              .slice(0, 10)
          : [];
        
        const historicalTours = Array.isArray(allTours)
          ? allTours
              .filter(tour => tour.year_end && tour.year_end < fiveYearsAgo)
              .sort((a, b) => parseFloat(b.score) - parseFloat(a.score))
              .slice(0, 10)
          : [];
        
        setHotTours(recentTours);
        setIconicTours(historicalTours);
        // Cache the data
        dataCacheRef.current.tours = { hotTours: recentTours, iconicTours: historicalTours };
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
      setRecommendationsLoading(true);
      // Fetch recommendations in background - don't block UI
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
    } finally {
      setRecommendationsLoading(false);
    }
  }, [userId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm('');
    }
  };

  // Show content progressively - don't block entire page
  const showContent = !loading || (activeTab === 'albums' && hotThisWeek.length > 0) || (activeTab === 'tours' && (hotTours.length > 0 || iconicTours.length > 0));

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${imageUrl}`;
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

  // Apple-style font stack
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

  return (
    <div style={{ 
      padding: '2rem',
      background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
      minHeight: 'calc(100vh - 80px)',
      fontFamily: appleFontFamily
    }}>
      {/* Hero Section */}
      <div style={{ 
        marginBottom: '4rem',
        textAlign: 'center',
        padding: '3rem 2rem'
      }}>
        <h1 style={{
          fontSize: 'clamp(2.25rem, 8vw, 5rem)',
          fontWeight: 600,
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontFamily: appleFontFamily,
          letterSpacing: '-0.02em'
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
            SESSIONS STUDIO
          </span>
        </h1>
        <p style={{ 
          color: 'var(--text-secondary)',
          fontSize: 'clamp(1.125rem, 3.5vw, 1.75rem)',
          fontWeight: 400,
          maxWidth: '800px',
          margin: '1rem auto 0',
          fontFamily: appleFontFamily,
          letterSpacing: '-0.01em',
          lineHeight: 1.2
        }}>
          Discover and rank the greatest music albums and tours
        </p>
        <p style={{ 
          color: 'var(--text-tertiary)',
          fontSize: '1.1rem',
          fontWeight: 400,
          maxWidth: '700px',
          margin: '1.5rem auto 0',
          fontFamily: appleFontFamily,
          letterSpacing: '-0.005em',
          lineHeight: 1.4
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
                transition: 'var(--transition)',
                fontFamily: appleFontFamily,
                fontWeight: 400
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

      {/* Loading indicator - only show if no content yet */}
      {loading && !showContent && (
        <div style={{ 
          padding: '4rem 2rem', 
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          <div style={{ 
            fontSize: '1.5rem',
            fontFamily: appleFontFamily,
            fontWeight: 400
          }}>Loading...</div>
        </div>
      )}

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
            fontWeight: 600,
            marginBottom: '1.5rem',
            textAlign: 'center',
            color: 'var(--text-primary)',
            fontFamily: appleFontFamily,
            letterSpacing: '-0.01em'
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
                        fontWeight: 600, 
                        color: 'var(--text-primary)', 
                        marginBottom: '0.25rem',
                        fontSize: '0.9rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textAlign: 'center',
                        fontFamily: appleFontFamily
                      }}>
                        {album.name}
                      </div>
                      <div style={{ 
                        color: 'var(--text-secondary)', 
                        fontSize: '0.8rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textAlign: 'center',
                        fontFamily: appleFontFamily,
                        fontWeight: 400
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

      {/* How It Works Section - Only show when not logged in */}
      {!userId && (
        <div style={{
          margin: '4rem auto',
          maxWidth: '1200px',
          padding: '0 2rem'
        }}>
          <h2 style={{
            fontSize: '2.5rem',
            fontWeight: 600,
            marginBottom: '3rem',
            textAlign: 'center',
            color: 'var(--text-primary)',
            fontFamily: appleFontFamily,
            letterSpacing: '-0.02em'
          }}>
            ABC, it's easy as...
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '2rem',
            marginBottom: '2rem'
          }}>
            {/* Panel 1: Sign in */}
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              padding: '2.5rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.3s ease',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
            }}
            >
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: '12rem',
                fontWeight: 700,
                background: 'linear-gradient(135deg, rgba(93, 213, 245, 0.15) 0%, rgba(168, 85, 213, 0.15) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontFamily: appleFontFamily,
                lineHeight: 1,
                pointerEvents: 'none',
                userSelect: 'none',
                textShadow: '0 0 30px rgba(93, 213, 245, 0.2)',
                filter: 'blur(0.5px)',
                width: '100%',
                textAlign: 'center'
              }}>
                1
              </div>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '1rem',
                fontFamily: appleFontFamily,
                letterSpacing: '-0.01em',
                position: 'relative',
                zIndex: 1
              }}>
                Sign in or create an account
              </div>
              <p style={{
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                lineHeight: '1.6',
                fontFamily: appleFontFamily,
                fontWeight: 400,
                position: 'relative',
                zIndex: 1
              }}>
                Create your Sessions Studio account to start voting on albums and tours. Your votes help shape the global rankings.
              </p>
            </div>

            {/* Panel 2: Rank Albums */}
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              padding: '2.5rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.3s ease',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
            }}
            >
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: '12rem',
                fontWeight: 700,
                background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(93, 213, 245, 0.15) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontFamily: appleFontFamily,
                lineHeight: 1,
                pointerEvents: 'none',
                userSelect: 'none',
                textShadow: '0 0 30px rgba(34, 197, 94, 0.2)',
                filter: 'blur(0.5px)',
                width: '100%',
                textAlign: 'center'
              }}>
                2
              </div>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '1rem',
                fontFamily: appleFontFamily,
                letterSpacing: '-0.01em',
                position: 'relative',
                zIndex: 1
              }}>
                Compare and vote
              </div>
              <p style={{
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                lineHeight: '1.6',
                fontFamily: appleFontFamily,
                fontWeight: 400,
                position: 'relative',
                zIndex: 1
              }}>
                Vote on head-to-head comparisons between albums and tours. Each vote updates the rankings in real-time using our Elo rating system.
              </p>
            </div>

            {/* Panel 3: See Worldwide Rankings */}
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              padding: '2.5rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.3s ease',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
            }}
            >
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: '12rem',
                fontWeight: 700,
                background: 'linear-gradient(135deg, rgba(168, 85, 213, 0.15) 0%, rgba(236, 72, 153, 0.15) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontFamily: appleFontFamily,
                lineHeight: 1,
                pointerEvents: 'none',
                userSelect: 'none',
                textShadow: '0 0 30px rgba(168, 85, 213, 0.2)',
                filter: 'blur(0.5px)',
                width: '100%',
                textAlign: 'center'
              }}>
                3
              </div>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '1rem',
                fontFamily: appleFontFamily,
                letterSpacing: '-0.01em',
                position: 'relative',
                zIndex: 1
              }}>
                Watch rankings evolve
              </div>
              <p style={{
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                lineHeight: '1.6',
                fontFamily: appleFontFamily,
                fontWeight: 400,
                position: 'relative',
                zIndex: 1
              }}>
                See how your votes contribute to global rankings. Discover personalized recommendations and see where your favorites rank among the community.
              </p>
            </div>
          </div>

          {/* Additional Features Section */}
          <div style={{
            marginTop: '4rem',
            padding: '2rem 0',
            borderTop: '1px solid rgba(255,255,255,0.1)'
          }}>
            <h2 style={{
              fontSize: '2rem',
              fontWeight: 600,
              marginBottom: '2.5rem',
              textAlign: 'center',
              color: 'var(--text-primary)',
              fontFamily: appleFontFamily,
              letterSpacing: '-0.02em'
            }}>
              Everything music lovers need.
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2rem',
              maxWidth: '900px',
              margin: '0 auto'
            }}>
              <div>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: '0.5rem',
                  fontFamily: appleFontFamily,
                  letterSpacing: '-0.01em'
                }}>
                  Interactive Graphs
                </h3>
                <p style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
                }}>
                  Drag, hover, and compare tracks on your interactive ranking interface. Explore detailed analytics with spider charts and visual comparisons.
                </p>
              </div>

              <div>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: '0.5rem',
                  fontFamily: appleFontFamily,
                  letterSpacing: '-0.01em'
                }}>
                  Global Average
                </h3>
                <p style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
                }}>
                  See the world's collective average for any album and its tracks on Sessions Studio. Compare your rankings with the global community.
                </p>
              </div>

              <div>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: '0.5rem',
                  fontFamily: appleFontFamily,
                  letterSpacing: '-0.01em'
                }}>
                  Mobile-Friendly
                </h3>
                <p style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
                }}>
                  Use it on the go! Our responsive design looks great on any device. Vote on albums and tours from anywhere, anytime.
                </p>
              </div>

              <div>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  marginBottom: '0.5rem',
                  fontFamily: appleFontFamily,
                  letterSpacing: '-0.01em'
                }}>
                  Shareable
                </h3>
                <p style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
                }}>
                  Share your ratings on social media, or send a personal link showing your charts and lists. Show the world your music taste.
                </p>
              </div>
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
          flexWrap: 'wrap',
          maxWidth: '800px',
          padding: '0 1rem'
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
                  minWidth: 'min(300px, 100%)',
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
                  overflow: 'hidden',
                  fontFamily: appleFontFamily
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
                  fontWeight: 600, 
                  letterSpacing: '-0.01em',
                  marginBottom: '0.25rem',
                  color: '#ffffff',
                  fontFamily: appleFontFamily
                }}>
                  {button.title}
                </div>
                <div style={{ 
                  color: isActive ? 'rgba(255,255,255,0.9)' : 'var(--text-secondary)', 
                  fontSize: '0.95rem', 
                  fontWeight: 400,
                  lineHeight: 1.5,
                  fontFamily: appleFontFamily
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
          {(recommendedAlbums.length > 0 || recommendationsLoading) && (
            <div style={{ marginBottom: '3rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{
                  fontSize: '1.75rem',
                  marginBottom: '0.5rem',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  fontFamily: appleFontFamily
                }}>
                  Albums You Might Love
                </h2>
                <p style={{ 
                  color: 'var(--text-tertiary)', 
                  fontSize: '0.875rem',
                  fontWeight: 400,
                  fontFamily: appleFontFamily
                }}>
                  {recommendationsLoading ? 'Loading recommendations...' : 'Based on your voting history'}
                </p>
              </div>
              {recommendationsLoading && recommendedAlbums.length === 0 ? (
                <div style={{ 
                  padding: '2rem', 
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  fontFamily: appleFontFamily
                }}>
                  Loading recommendations...
                </div>
              ) : (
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
                          fontWeight: 600, 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem',
                          fontFamily: appleFontFamily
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
                        }}>
                          {album.artist}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-tertiary)', 
                          marginBottom: '0.35rem',
                          height: '1.15rem',
                          lineHeight: '1.15rem',
                          flexShrink: 0,
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                            fontWeight: 500,
                            color: 'var(--accent-green)',
                            fontFamily: appleFontFamily
                          }}>
                            {parseFloat(album.score).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
              )}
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
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  fontFamily: appleFontFamily
                }}>
                  Albums You Might Love
                </h2>
                <p style={{ 
                  color: 'var(--text-tertiary)', 
                  fontSize: '0.875rem',
                  fontWeight: 400,
                  fontFamily: appleFontFamily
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
                          fontWeight: 600, 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem',
                          fontFamily: appleFontFamily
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                            fontWeight: 500,
                            color: 'var(--accent-green)',
                            fontFamily: appleFontFamily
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
              backgroundClip: 'text',
              fontFamily: appleFontFamily,
              fontWeight: 600,
              letterSpacing: '-0.01em'
            }}>
              Hot/Current Tours
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              marginBottom: '1rem',
              fontSize: '0.875rem',
              fontFamily: appleFontFamily,
              fontWeight: 400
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
                          fontWeight: 600, 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem',
                          fontFamily: appleFontFamily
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                            fontWeight: 500,
                            color: 'var(--accent-green)',
                            fontFamily: appleFontFamily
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
                  gridColumn: '1 / -1',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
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
              backgroundClip: 'text',
              fontFamily: appleFontFamily,
              fontWeight: 600,
              letterSpacing: '-0.01em'
            }}>
              Iconic Tours from the Past
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              marginBottom: '1rem',
              fontSize: '0.875rem',
              fontFamily: appleFontFamily,
              fontWeight: 400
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
                          fontWeight: 600, 
                          color: 'var(--text-primary)', 
                          marginBottom: '0.2rem',
                          height: '1.4rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: '1.4rem',
                          fontSize: '0.9rem',
                          fontFamily: appleFontFamily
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                          lineHeight: '1.15rem',
                          fontFamily: appleFontFamily,
                          fontWeight: 400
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
                            fontWeight: 500,
                            color: 'var(--accent-green)',
                            fontFamily: appleFontFamily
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
                  gridColumn: '1 / -1',
                  fontFamily: appleFontFamily,
                  fontWeight: 400
                }}>
                  No iconic tours available
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer style={{
        marginTop: '6rem',
        padding: '3rem 2rem 2rem',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap'
        }}>
          <Link
            to="/privacy"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontFamily: appleFontFamily,
              fontWeight: 400,
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              transition: 'var(--transition)',
              lineHeight: 1.5,
              textDecoration: 'none',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'var(--text-secondary)';
            }}
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontFamily: appleFontFamily,
              fontWeight: 400,
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              transition: 'var(--transition)',
              lineHeight: 1.5,
              textDecoration: 'none',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'var(--text-secondary)';
            }}
          >
            Terms of Service
          </Link>
          <Link
            to="/faq"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontFamily: appleFontFamily,
              fontWeight: 400,
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              transition: 'var(--transition)',
              lineHeight: 1.5,
              textDecoration: 'none',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'var(--text-secondary)';
            }}
          >
            FAQ
          </Link>
        </div>
        <div style={{
          color: 'var(--text-tertiary)',
          fontSize: '0.875rem',
          fontFamily: appleFontFamily,
          fontWeight: 400,
          lineHeight: 1.5
        }}>
          © 2026 Sessions Studio
        </div>
      </footer>
    </div>
  );
}

export default HomeFeed;

