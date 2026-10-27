import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getUser } from '../utils/auth';
import { usersAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';

function YourAlbums() {
  const navigate = useNavigate();
  const user = getUser();
  const [albums, setAlbums] = useState([]);
  const [tasteInsights, setTasteInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('score'); // 'score', 'recent', 'votes'
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [sortBy]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [albumsRes, insightsRes] = await Promise.all([
        usersAPI.getRankedAlbums({ limit: 200, sort: sortBy }),
        usersAPI.getTasteInsights()
      ]);
      setAlbums(albumsRes.data.albums || []);
      setTasteInsights(insightsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${imageUrl}`;
  };

  if (loading) {
    return (
      <div style={{
        minHeight: 'calc(100vh - 80px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
        fontFamily: appleFontFamily
      }}>
        <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '1.125rem' }}>Loading your albums...</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: 'calc(100vh - 80px)',
      background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
      padding: '3rem 2rem',
      fontFamily: appleFontFamily
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: '0.5rem',
            letterSpacing: '-0.04em'
          }}>
            Your Albums
          </h1>
          <p style={{
            fontSize: '1.125rem',
            color: 'rgba(255,255,255,0.7)',
            marginBottom: '2rem',
            fontWeight: 400
          }}>
            {albums.length} {albums.length === 1 ? 'album' : 'albums'} ranked
          </p>

          {/* Progress Indicator */}
          {tasteInsights && (
            <div style={{
              maxWidth: '600px',
              padding: '1.5rem',
              background: 'rgba(255,255,255,0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.1)',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem'
              }}>
                <p style={{
                  fontSize: '0.9375rem',
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 400
                }}>
                  Taste Profile
                </p>
                <p style={{
                  fontSize: '0.9375rem',
                  color: 'rgba(255,255,255,0.9)',
                  fontWeight: 600
                }}>
                  {tasteInsights.profileCompletion}%
                </p>
              </div>
              <div style={{
                background: 'rgba(255,255,255,0.1)',
                height: '8px',
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  background: 'linear-gradient(90deg, #1DB954 0%, #1ed760 100%)',
                  height: '100%',
                  width: `${tasteInsights.profileCompletion}%`,
                  transition: 'width 0.5s ease',
                  borderRadius: '4px'
                }} />
              </div>
              {tasteInsights.milestones.next && (
                <p style={{
                  fontSize: '0.8125rem',
                  color: 'rgba(255,255,255,0.5)',
                  marginTop: '0.75rem',
                  fontWeight: 400
                }}>
                  {tasteInsights.milestones.next - tasteInsights.totalAlbums} more albums to unlock next milestone
                </p>
              )}
            </div>
          )}

          {/* Sort Options */}
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            marginBottom: '2rem',
            flexWrap: 'wrap'
          }}>
            <button
              onClick={() => setSortBy('score')}
              style={{
                padding: '0.625rem 1.25rem',
                background: sortBy === 'score' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${sortBy === 'score' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '0.9375rem',
                fontWeight: sortBy === 'score' ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                if (sortBy !== 'score') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy !== 'score') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                }
              }}
            >
              Top Rated
            </button>
            <button
              onClick={() => setSortBy('recent')}
              style={{
                padding: '0.625rem 1.25rem',
                background: sortBy === 'recent' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${sortBy === 'recent' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '0.9375rem',
                fontWeight: sortBy === 'recent' ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                if (sortBy !== 'recent') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy !== 'recent') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                }
              }}
            >
              Recently Voted
            </button>
            <button
              onClick={() => setSortBy('votes')}
              style={{
                padding: '0.625rem 1.25rem',
                background: sortBy === 'votes' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${sortBy === 'votes' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '0.9375rem',
                fontWeight: sortBy === 'votes' ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                if (sortBy !== 'votes') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy !== 'votes') {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                }
              }}
            >
              Most Voted
            </button>
          </div>
        </div>

        {/* Taste Insights */}
        {tasteInsights && (
          <div style={{
            padding: '2rem',
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.1)',
            marginBottom: '3rem'
          }}>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#ffffff',
              marginBottom: '1.5rem',
              letterSpacing: '-0.01em'
            }}>
              Your Taste Insights
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '2rem'
            }}>
              {/* Top Artists */}
              {tasteInsights.topArtists.length > 0 && (
                <div>
                  <p style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255,255,255,0.6)',
                    marginBottom: '0.75rem',
                    fontWeight: 400
                  }}>
                    Top Artists
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {tasteInsights.topArtists.slice(0, 5).map((artist, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.5rem 0'
                      }}>
                        <span style={{
                          fontSize: '0.9375rem',
                          color: '#ffffff',
                          fontWeight: 400
                        }}>
                          {idx + 1}. {artist.artist}
                        </span>
                        <span style={{
                          fontSize: '0.875rem',
                          color: 'rgba(255,255,255,0.5)',
                          fontWeight: 400
                        }}>
                          {artist.voteCount} {artist.voteCount === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Profile Stats */}
              <div>
                <p style={{
                  fontSize: '0.875rem',
                  color: 'rgba(255,255,255,0.6)',
                  marginBottom: '0.75rem',
                  fontWeight: 400
                }}>
                  Profile Stats
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem 0'
                  }}>
                    <span style={{
                      fontSize: '0.9375rem',
                      color: 'rgba(255,255,255,0.8)',
                      fontWeight: 400
                    }}>
                      Albums Ranked
                    </span>
                    <span style={{
                      fontSize: '0.9375rem',
                      color: '#ffffff',
                      fontWeight: 600
                    }}>
                      {tasteInsights.totalAlbums}
                    </span>
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem 0'
                  }}>
                    <span style={{
                      fontSize: '0.9375rem',
                      color: 'rgba(255,255,255,0.8)',
                      fontWeight: 400
                    }}>
                      Profile Complete
                    </span>
                    <span style={{
                      fontSize: '0.9375rem',
                      color: '#ffffff',
                      fontWeight: 600
                    }}>
                      {tasteInsights.profileCompletion}%
                    </span>
                  </div>
                  {tasteInsights.milestones.reached.length > 0 && (
                    <div style={{
                      marginTop: '0.5rem',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid rgba(255,255,255,0.1)'
                    }}>
                      <p style={{
                        fontSize: '0.8125rem',
                        color: 'rgba(255,255,255,0.5)',
                        marginBottom: '0.5rem'
                      }}>
                        Milestones Reached
                      </p>
                      <div style={{
                        display: 'flex',
                        gap: '0.5rem',
                        flexWrap: 'wrap'
                      }}>
                        {tasteInsights.milestones.reached.map((milestone, idx) => (
                          <span key={idx} style={{
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            background: 'rgba(29, 185, 84, 0.2)',
                            borderRadius: '6px',
                            color: '#1ed760',
                            fontWeight: 500
                          }}>
                            {milestone} albums
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Albums Grid */}
        {albums.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            color: 'rgba(255,255,255,0.7)'
          }}>
            <p style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>
              You haven't ranked any albums yet
            </p>
            <Link
              to="/compare"
              style={{
                display: 'inline-block',
                padding: '0.875rem 2rem',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '12px',
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: 600,
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
              }}
            >
              Start Ranking Albums
            </Link>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '1.5rem'
          }}>
            {albums.map((album, index) => {
              const slug = album.slug || generateSlug(album.artist, album.name);
              return (
                <Link
                  key={album.id}
                  to={`/albums/${slug}`}
                  style={{
                    textDecoration: 'none',
                    color: 'inherit'
                  }}
                >
                  <div style={{
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-8px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                  >
                    <div style={{
                      position: 'relative',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      aspectRatio: '1',
                      background: 'rgba(255,255,255,0.05)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                      marginBottom: '0.75rem'
                    }}>
                      {getImageUrl(album.cover_image_url) ? (
                        <img
                          src={getImageUrl(album.cover_image_url)}
                          alt={album.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '3rem'
                        }}>
                          🎵
                        </div>
                      )}
                      {sortBy === 'score' && (
                        <div style={{
                          position: 'absolute',
                          top: '0.5rem',
                          left: '0.5rem',
                          background: 'rgba(0,0,0,0.7)',
                          backdropFilter: 'blur(10px)',
                          borderRadius: '6px',
                          padding: '0.25rem 0.5rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#ffffff'
                        }}>
                          #{index + 1}
                        </div>
                      )}
                    </div>
                    <div style={{
                      fontWeight: 600,
                      color: '#ffffff',
                      fontSize: '0.9375rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginBottom: '0.25rem',
                      letterSpacing: '-0.01em'
                    }}>
                      {album.name}
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.65)',
                      fontSize: '0.875rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {album.artist}
                    </div>
                    {album.release_year && (
                      <div style={{
                        color: 'rgba(255,255,255,0.5)',
                        fontSize: '0.8125rem',
                        marginTop: '0.25rem'
                      }}>
                        {album.release_year}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default YourAlbums;

