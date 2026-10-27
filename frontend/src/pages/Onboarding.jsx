import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { albumsAPI, favoritesAPI, usersAPI } from '../utils/api';
import { getUser } from '../utils/auth';

function Onboarding() {
  const navigate = useNavigate();
  const user = getUser();
  const [step, setStep] = useState('choose'); // 'choose', 'manual', 'connect', 'loading'
  const [selectedAlbums, setSelectedAlbums] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    try {
      setSearching(true);
      const response = await albumsAPI.getAll({ search: searchTerm, limit: 20 });
      const albums = response.data.items || response.data || [];
      setSearchResults(Array.isArray(albums) ? albums : []);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const toggleAlbumSelection = async (album) => {
    const isSelected = selectedAlbums.some(a => a.id === album.id);
    
    if (isSelected) {
      // Remove from selection
      setSelectedAlbums(selectedAlbums.filter(a => a.id !== album.id));
    } else {
      // Add to selection (max 5)
      if (selectedAlbums.length >= 5) {
        alert('You can only select up to 5 favorite albums');
        return;
      }
      setSelectedAlbums([...selectedAlbums, album]);
    }
  };

  const handleComplete = async () => {
    if (selectedAlbums.length < 5) {
      alert('Please select exactly 5 favorite albums');
      return;
    }

    try {
      setSaving(true);
      
      // Add all selected albums as seed favorites
      let successCount = 0;
      let failedAlbums = [];
      
      for (const album of selectedAlbums) {
        try {
          await favoritesAPI.addFavorite(album.id, 'album', true);
          successCount++;
        } catch (error) {
          console.error(`Error adding favorite ${album.id}:`, error);
          failedAlbums.push(album.name);
        }
      }

      // If some favorites failed, show a warning but continue
      if (failedAlbums.length > 0) {
        console.warn(`Failed to add ${failedAlbums.length} favorites:`, failedAlbums);
        if (successCount === 0) {
          alert('Failed to save favorites. Please try again.');
          return;
        }
      }

      // Mark onboarding as complete
      // If we have 5 successful favorites, require them; otherwise allow with fewer
      try {
        await usersAPI.completeOnboarding(successCount >= 5);
      } catch (error) {
        console.error('Error completing onboarding:', error);
        // If it fails because of favorite count, try without requiring favorites
        if (error.response?.status === 400 && error.response?.data?.seedFavoritesCount !== undefined) {
          await usersAPI.completeOnboarding(false);
        } else {
          throw error;
        }
      }
      
      // Navigate to home
      navigate('/home');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      const errorMsg = error.response?.data?.error || 'Error saving your favorites. Please try again.';
      alert(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    try {
      setSaving(true);
      // Mark onboarding as complete without favorites
      await usersAPI.completeOnboarding();
      navigate('/home');
    } catch (error) {
      console.error('Error skipping onboarding:', error);
      alert('Error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${imageUrl}`;
  };

  // Choose Method Step
  if (step === 'choose') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
        padding: '4rem 2rem',
        fontFamily: appleFontFamily,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          maxWidth: '800px',
          width: '100%',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '3.5rem',
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: '1rem',
            letterSpacing: '-0.04em',
            lineHeight: '1.1'
          }}>
            Welcome to Sessions Studio
          </h1>
          <p style={{
            fontSize: '1.25rem',
            color: 'rgba(255,255,255,0.7)',
            marginBottom: '3rem',
            fontWeight: 400,
            letterSpacing: '-0.01em'
          }}>
            Let's personalize your experience. Choose how you'd like to get started:
          </p>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            {/* Connect Option */}
            <button
              onClick={() => setStep('connect')}
              style={{
                padding: '2rem',
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '20px',
                color: '#ffffff',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                textAlign: 'left',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                marginBottom: '0.75rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem'
                }}>
                  🎵
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    marginBottom: '0.25rem',
                    letterSpacing: '-0.01em'
                  }}>
                    Connect Music Service
                  </h3>
                  <p style={{
                    fontSize: '1rem',
                    color: 'rgba(255,255,255,0.6)',
                    fontWeight: 400
                  }}>
                    Connect Apple Music or Spotify to import your favorite albums
                  </p>
                </div>
              </div>
            </button>

            {/* Manual Selection Option */}
            <button
              onClick={() => setStep('manual')}
              style={{
                padding: '2rem',
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '20px',
                color: '#ffffff',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                textAlign: 'left',
                fontFamily: appleFontFamily
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                marginBottom: '0.75rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem'
                }}>
                  🔍
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    marginBottom: '0.25rem',
                    letterSpacing: '-0.01em'
                  }}>
                    Select Manually
                  </h3>
                  <p style={{
                    fontSize: '1rem',
                    color: 'rgba(255,255,255,0.6)',
                    fontWeight: 400
                  }}>
                    Search and select 5 of your favorite albums
                  </p>
                </div>
              </div>
            </button>

            {/* Skip Option */}
            <button
              onClick={handleSkip}
              disabled={saving}
              style={{
                padding: '2rem',
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '20px',
                color: 'rgba(255,255,255,0.6)',
                cursor: saving ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                textAlign: 'left',
                fontFamily: appleFontFamily,
                opacity: saving ? 0.5 : 1
              }}
              onMouseEnter={(e) => {
                if (!saving) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
                }
              }}
              onMouseLeave={(e) => {
                if (!saving) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                }
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem'
                }}>
                  ⏭️
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    marginBottom: '0.25rem',
                    letterSpacing: '-0.01em'
                  }}>
                    Skip for Now
                  </h3>
                  <p style={{
                    fontSize: '1rem',
                    color: 'rgba(255,255,255,0.5)',
                    fontWeight: 400
                  }}>
                    You can always add favorites later
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Connect Step (Placeholder for now)
  if (step === 'connect') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
        padding: '4rem 2rem',
        fontFamily: appleFontFamily,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          maxWidth: '600px',
          width: '100%',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: '1rem',
            letterSpacing: '-0.04em'
          }}>
            Connect Music Service
          </h1>
          <p style={{
            fontSize: '1.125rem',
            color: 'rgba(255,255,255,0.7)',
            marginBottom: '3rem'
          }}>
            Music service integration coming soon! For now, please use manual selection.
          </p>
          <button
            onClick={() => setStep('manual')}
            style={{
              padding: '0.875rem 2rem',
              background: 'rgba(255,255,255,0.12)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '12px',
              color: '#ffffff',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              fontFamily: appleFontFamily
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
            }}
          >
            Use Manual Selection Instead
          </button>
        </div>
      </div>
    );
  }

  // Manual Selection Step
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
      padding: '4rem 2rem',
      fontFamily: appleFontFamily
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
        <div style={{
          textAlign: 'center',
          marginBottom: '3rem'
        }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: '1rem',
            letterSpacing: '-0.04em'
          }}>
            Select 5 Favorite Albums
          </h1>
          <p style={{
            fontSize: '1.125rem',
            color: 'rgba(255,255,255,0.7)',
            marginBottom: '0.5rem'
          }}>
            Search for albums you love and select 5 to personalize your experience
          </p>
          <p style={{
            fontSize: '1rem',
            color: 'rgba(255,255,255,0.5)',
            fontWeight: 500
          }}>
            {selectedAlbums.length} / 5 selected
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} style={{ marginBottom: '2rem', maxWidth: '600px', margin: '0 auto 3rem' }}>
          <div style={{
            position: 'relative',
            background: 'rgba(255,255,255,0.1)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.15)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
          }}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for albums..."
              style={{
                width: '100%',
                padding: '1.25rem 4rem 1.25rem 1.75rem',
                fontSize: '1.125rem',
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                outline: 'none',
                fontFamily: appleFontFamily,
                fontWeight: 400,
                letterSpacing: '-0.01em'
              }}
            />
            <button
              type="submit"
              disabled={searching}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                borderRadius: '10px',
                cursor: searching ? 'not-allowed' : 'pointer',
                padding: '0.65rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
              onMouseEnter={(e) => {
                if (!searching) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.25)';
                  e.currentTarget.style.transform = 'translateY(-50%) scale(1.05)';
                }
              }}
              onMouseLeave={(e) => {
                if (!searching) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                  e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                }
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </button>
          </div>
        </form>

        {/* Selected Albums */}
        {selectedAlbums.length > 0 && (
          <div style={{ marginBottom: '3rem' }}>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#ffffff',
              marginBottom: '1.5rem',
              letterSpacing: '-0.01em'
            }}>
              Selected Albums
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {selectedAlbums.map((album) => (
                <div
                  key={album.id}
                  style={{
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onClick={() => toggleAlbumSelection(album)}
                >
                  <div style={{
                    position: 'relative',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    aspectRatio: '1',
                    background: 'rgba(255,255,255,0.05)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    border: '2px solid rgba(34, 197, 94, 0.5)'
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
                    <div style={{
                      position: 'absolute',
                      top: '0.5rem',
                      right: '0.5rem',
                      background: 'rgba(34, 197, 94, 0.9)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1rem',
                      fontWeight: 600
                    }}>
                      ✓
                    </div>
                  </div>
                  <div style={{
                    marginTop: '0.75rem',
                    fontWeight: 600,
                    color: '#ffffff',
                    fontSize: '0.9375rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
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
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#ffffff',
              marginBottom: '1.5rem',
              letterSpacing: '-0.01em'
            }}>
              Search Results
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '1.5rem',
              marginBottom: '3rem'
            }}>
              {searchResults.map((album) => {
                const isSelected = selectedAlbums.some(a => a.id === album.id);
                return (
                  <div
                    key={album.id}
                    onClick={() => toggleAlbumSelection(album)}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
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
                      boxShadow: isSelected ? '0 8px 32px rgba(34, 197, 94, 0.4)' : '0 8px 32px rgba(0,0,0,0.4)',
                      border: isSelected ? '2px solid rgba(34, 197, 94, 0.5)' : '2px solid transparent',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.6)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.4)';
                        e.currentTarget.style.borderColor = 'transparent';
                      }
                    }}
                    >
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
                      {isSelected && (
                        <div style={{
                          position: 'absolute',
                          top: '0.5rem',
                          right: '0.5rem',
                          background: 'rgba(34, 197, 94, 0.9)',
                          backdropFilter: 'blur(10px)',
                          borderRadius: '50%',
                          width: '28px',
                          height: '28px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1rem',
                          fontWeight: 600
                        }}>
                          ✓
                        </div>
                      )}
                    </div>
                    <div style={{
                      marginTop: '0.75rem',
                      fontWeight: 600,
                      color: '#ffffff',
                      fontSize: '0.9375rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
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
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center',
          marginTop: '3rem'
        }}>
          <button
            onClick={() => setStep('choose')}
            disabled={saving}
            style={{
              padding: '0.875rem 2rem',
              background: 'rgba(255,255,255,0.06)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '12px',
              color: 'rgba(255,255,255,0.8)',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: saving ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              fontFamily: appleFontFamily
            }}
            onMouseEnter={(e) => {
              if (!saving) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
              }
            }}
            onMouseLeave={(e) => {
              if (!saving) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
              }
            }}
          >
            Back
          </button>
          <button
            onClick={handleComplete}
            disabled={selectedAlbums.length < 5 || saving}
            style={{
              padding: '0.875rem 2rem',
              background: selectedAlbums.length >= 5 
                ? 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)'
                : 'rgba(255,255,255,0.05)',
              border: 'none',
              borderRadius: '12px',
              color: '#ffffff',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: (selectedAlbums.length >= 5 && !saving) ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s ease',
              fontFamily: appleFontFamily,
              opacity: selectedAlbums.length >= 5 ? 1 : 0.5
            }}
            onMouseEnter={(e) => {
              if (selectedAlbums.length >= 5 && !saving) {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(29, 185, 84, 0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (selectedAlbums.length >= 5 && !saving) {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }
            }}
          >
            {saving ? 'Saving...' : selectedAlbums.length >= 5 ? 'Complete' : `Select ${5 - selectedAlbums.length} more`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;

