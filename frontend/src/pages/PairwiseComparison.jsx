import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { albumsAPI, toursAPI, voteAPI, usersAPI } from '../utils/api';
import { getUser } from '../utils/auth';

function PairwiseComparison() {
  const [searchParams] = useSearchParams();
  const artistScope = (searchParams.get('artist') || '').trim();
  const [itemType, setItemType] = useState(searchParams.get('type') === 'tour' ? 'tour' : 'album');
  const [itemA, setItemA] = useState(null);
  const [itemB, setItemB] = useState(null);
  const [loading, setLoading] = useState(false);
  const [voting, setVoting] = useState(false);
  const [voteCount, setVoteCount] = useState(0);
  const [tasteInsights, setTasteInsights] = useState(null);
  const [showMilestone, setShowMilestone] = useState(null);
  const navigate = useNavigate();
  const user = getUser();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchRandomPair();
    fetchTasteInsights();
  }, [itemType, artistScope]);

  const fetchTasteInsights = async () => {
    try {
      const response = await usersAPI.getTasteInsights();
      setTasteInsights(response.data);
      setVoteCount(response.data.totalAlbums || 0);
      return response;
    } catch (error) {
      console.error('Error fetching taste insights:', error);
      return null;
    }
  };

  const fetchRandomPair = async () => {
    try {
      setLoading(true);
      
      // Try to get smart pair first (based on user favorites)
      try {
        const smartResponse = await voteAPI.getSmartPair(itemType, artistScope || undefined);
        if (smartResponse.data && smartResponse.data.itemA && smartResponse.data.itemB) {
          setItemA(smartResponse.data.itemA);
          setItemB(smartResponse.data.itemB);
          return;
        }
      } catch (smartError) {
        console.log('Smart pair not available, falling back to random:', smartError);
      }

      // Fallback to random selection (kept to one artist when ranking their catalog)
      const api = itemType === 'album' ? albumsAPI : toursAPI;
      const response = await api.getAll(
        artistScope
          ? (itemType === 'album' ? { search: artistScope, limit: 100 } : { artist: artistScope, limit: 100 })
          : { limit: 100 }
      );
      
      // Handle new response format with cursor pagination
      let items = response.data.items || response.data;
      if (artistScope && Array.isArray(items)) {
        items = items.filter((item) => (item.artist || '').toLowerCase() === artistScope.toLowerCase());
      }

      if (!Array.isArray(items) || items.length < 2) {
        alert(artistScope ? `Not enough ${itemType}s by ${artistScope} to compare yet` : 'Not enough items to compare');
        return;
      }

      // Get two random items
      const randomIndex1 = Math.floor(Math.random() * items.length);
      let randomIndex2 = Math.floor(Math.random() * items.length);
      while (randomIndex2 === randomIndex1) {
        randomIndex2 = Math.floor(Math.random() * items.length);
      }

      setItemA(items[randomIndex1]);
      setItemB(items[randomIndex2]);
    } catch (error) {
      console.error('Error fetching items:', error);
      alert('Error loading items. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (winnerId) => {
    if (!itemA || !itemB) return;

    try {
      setVoting(true);
      await voteAPI.vote(itemA.id, itemB.id, winnerId, itemType);
      // Update vote count
      const oldCount = voteCount;
      setVoteCount(prev => prev + 1);
      // Refresh taste insights
      const insightsResponse = await fetchTasteInsights();
      const newCount = insightsResponse?.data?.totalAlbums || oldCount + 1;
      
      // Check for milestones
      const milestones = [25, 50, 100];
      const reachedMilestone = milestones.find(m => newCount >= m && oldCount < m);
      if (reachedMilestone) {
        setShowMilestone(reachedMilestone);
        setTimeout(() => setShowMilestone(null), 5000);
      }
      
      // Fetch new pair after voting
      await fetchRandomPair();
    } catch (error) {
      console.error('Error voting:', error);
      alert('Error submitting vote. Please try again.');
    } finally {
      setVoting(false);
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
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)',
        minHeight: 'calc(100vh - 80px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ fontSize: '1.5rem' }}>Loading comparison...</div>
      </div>
    );
  }

  if (!itemA || !itemB) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        <div style={{ fontSize: '1.5rem' }}>No items available to compare</div>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{
          fontSize: 'clamp(2rem, 8vw, 3rem)',
          fontWeight: 'bold',
          marginBottom: '0.5rem',
          color: 'var(--text-primary)'
        }}>
          Choose Your Favorite
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', marginBottom: '2rem' }}>
          Compare and rank music albums and tours
        </p>
        {artistScope && (
          <p style={{ color: 'var(--text-secondary)', marginTop: '-1rem', marginBottom: '2rem' }}>
            Ranking {artistScope}'s {itemType === 'album' ? 'albums' : 'tours'} only ·{' '}
            <Link to={`/compare?type=${itemType}`} style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
              Compare everything
            </Link>
          </p>
        )}
        
        {/* Milestone Celebration */}
        {showMilestone && (
          <div style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
            background: 'rgba(0,0,0,0.95)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            padding: '3rem',
            borderRadius: '20px',
            border: '2px solid rgba(29, 185, 84, 0.5)',
            boxShadow: '0 20px 60px rgba(29, 185, 84, 0.3)',
            textAlign: 'center',
            animation: 'fadeInScale 0.3s ease'
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
            <h2 style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: '#ffffff',
              marginBottom: '0.5rem',
              background: 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Milestone Reached!
            </h2>
            <p style={{
              fontSize: '1.25rem',
              color: 'rgba(255,255,255,0.8)',
              marginBottom: '1.5rem'
            }}>
              You've ranked {showMilestone} albums!
            </p>
            <Link
              to="/your-albums"
              style={{
                display: 'inline-block',
                padding: '0.875rem 2rem',
                background: 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)',
                borderRadius: '12px',
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: 600,
                textDecoration: 'none',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(29, 185, 84, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              View Your Albums
            </Link>
          </div>
        )}

        {/* Progress Indicator */}
        {itemType === 'album' && tasteInsights && (
          <div style={{
            maxWidth: '600px',
            margin: '0 auto',
            padding: '1.5rem',
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.1)',
            marginBottom: '1rem'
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
                Building Your Taste Profile
              </p>
              {voteCount > 0 && (
                <Link
                  to="/your-albums"
                  style={{
                    fontSize: '0.8125rem',
                    color: 'rgba(255,255,255,0.8)',
                    textDecoration: 'none',
                    fontWeight: 500,
                    padding: '0.375rem 0.75rem',
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                    e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                    e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
                  }}
                >
                  View Your Albums →
                </Link>
              )}
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.1)',
              height: '8px',
              borderRadius: '4px',
              overflow: 'hidden',
              marginBottom: '0.75rem'
            }}>
              <div style={{
                background: 'linear-gradient(90deg, #1DB954 0%, #1ed760 100%)',
                height: '100%',
                width: `${tasteInsights.profileCompletion}%`,
                transition: 'width 0.5s ease',
                borderRadius: '4px'
              }} />
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <p style={{
                fontSize: '0.8125rem',
                color: 'rgba(255,255,255,0.5)',
                fontWeight: 400
              }}>
                {voteCount} albums ranked • {100 - voteCount > 0 ? `${100 - voteCount} to complete` : 'Profile complete!'}
              </p>
              {tasteInsights.milestones.next && (
                <p style={{
                  fontSize: '0.75rem',
                  color: 'rgba(255,255,255,0.4)',
                  fontWeight: 400
                }}>
                  Next: {tasteInsights.milestones.next} albums
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <label style={{ 
          color: 'var(--text-secondary)',
          marginRight: '1rem',
          fontWeight: 500
        }}>
          Compare: 
        </label>
        <select
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            fontWeight: 600,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-full)',
            color: 'var(--text-primary)',
            cursor: 'pointer'
          }}
        >
          <option value="album">Albums</option>
          <option value="tour">Tours</option>
        </select>
      </div>

      <div style={{ 
        display: 'flex', 
        gap: '3rem', 
        justifyContent: 'center', 
        alignItems: 'center',
        flexWrap: 'wrap',
        marginBottom: '3rem'
      }}>
        {/* Item A */}
        <div
          className="card"
          style={{
            padding: '2rem',
            minWidth: 'min(320px, 100%)',
            maxWidth: '400px',
            textAlign: 'center',
            cursor: voting ? 'not-allowed' : 'pointer',
            position: 'relative',
            background: 'var(--bg-card)',
            border: '2px solid var(--border-color)',
            transition: 'var(--transition)'
          }}
          onMouseEnter={(e) => {
            if (!voting) {
              e.currentTarget.style.borderColor = 'var(--accent-green)';
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
            }
          }}
          onMouseLeave={(e) => {
            if (!voting) {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
        >
          {getImageUrl(itemA.cover_image_url) ? (
            <img
              src={getImageUrl(itemA.cover_image_url)}
              alt={itemA.name}
              style={{
                width: '100%',
                aspectRatio: '1',
                objectFit: 'cover',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '1rem',
                boxShadow: 'var(--shadow-md)'
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                aspectRatio: '1',
                background: 'var(--gradient-green)',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '4rem',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              {itemType === 'album' ? '🎵' : '🎤'}
            </div>
          )}
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            marginBottom: '0.5rem',
            color: 'var(--text-primary)'
          }}>
            {itemA.name}
          </h2>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '1.125rem',
            marginBottom: '1rem'
          }}>
            {itemA.artist}
          </p>
          {itemType === 'album' ? (
            <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
              Year: {itemA.release_year}
            </p>
          ) : (
            <>
              <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
                Years: {itemA.year_start === itemA.year_end ? itemA.year_start : `${itemA.year_start} - ${itemA.year_end}`}
              </p>
              <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
                Region: {itemA.region || 'N/A'}
              </p>
            </>
          )}
          <div style={{
            background: 'var(--gradient-green)',
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '1rem',
            fontWeight: 'bold',
            color: 'var(--text-primary)',
            display: 'inline-block',
            marginBottom: '1.5rem'
          }}>
            Score: {parseFloat(itemA.score).toFixed(0)}
          </div>
          <button
            onClick={() => handleVote(itemA.id)}
            disabled={voting}
            style={{
              width: '100%',
              padding: '1rem',
              fontSize: '1.125rem',
              fontWeight: 'bold',
              background: voting ? 'var(--bg-hover)' : 'var(--gradient-green)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-primary)',
              cursor: voting ? 'not-allowed' : 'pointer',
              transition: 'var(--transition)',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}
            onMouseEnter={(e) => {
              if (!voting) {
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = 'var(--shadow-md)';
              }
            }}
            onMouseLeave={(e) => {
              if (!voting) {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = 'none';
              }
            }}
          >
            {voting ? 'Voting...' : 'Choose This'}
          </button>
        </div>

        {/* VS Divider */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div 
            className="encore-logo"
            style={{
              fontSize: '3rem',
              fontWeight: 'bold',
              textShadow: '0 0 30px rgba(93, 213, 245, 0.4), 0 0 60px rgba(213, 93, 213, 0.2), 0 0 90px rgba(168, 93, 213, 0.15)',
              filter: 'drop-shadow(0 0 10px rgba(93, 213, 245, 0.3))'
            }}
          >
            VS
          </div>
          <div style={{
            width: '2px',
            height: '100px',
            background: 'linear-gradient(180deg, #5dd5f5 0%, #5dd5a8 16.66%, #d5d55d 33.33%, #d59d5d 50%, #d55dd5 66.66%, #a85dd5 83.33%, #5dd5f5 100%)',
            backgroundSize: '100% 200%',
            borderRadius: 'var(--radius-full)',
            animation: 'rainbow-shift 3s ease infinite',
            boxShadow: '0 0 10px rgba(93, 213, 245, 0.4), 0 0 20px rgba(213, 93, 213, 0.3)'
          }} />
        </div>

        {/* Item B */}
        <div
          className="card"
          style={{
            padding: '2rem',
            minWidth: 'min(320px, 100%)',
            maxWidth: '400px',
            textAlign: 'center',
            cursor: voting ? 'not-allowed' : 'pointer',
            position: 'relative',
            background: 'var(--bg-card)',
            border: '2px solid var(--border-color)',
            transition: 'var(--transition)'
          }}
          onMouseEnter={(e) => {
            if (!voting) {
              e.currentTarget.style.borderColor = 'var(--accent-purple)';
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
            }
          }}
          onMouseLeave={(e) => {
            if (!voting) {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
        >
          {getImageUrl(itemB.cover_image_url) ? (
            <img
              src={getImageUrl(itemB.cover_image_url)}
              alt={itemB.name}
              style={{
                width: '100%',
                aspectRatio: '1',
                objectFit: 'cover',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '1rem',
                boxShadow: 'var(--shadow-md)'
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                aspectRatio: '1',
                background: 'var(--gradient-purple)',
                borderRadius: 'var(--radius-lg)',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '4rem',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              {itemType === 'album' ? '🎵' : '🎤'}
            </div>
          )}
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            marginBottom: '0.5rem',
            color: 'var(--text-primary)'
          }}>
            {itemB.name}
          </h2>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '1.125rem',
            marginBottom: '1rem'
          }}>
            {itemB.artist}
          </p>
          {itemType === 'album' ? (
            <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
              Year: {itemB.release_year}
            </p>
          ) : (
            <>
              <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
                Years: {itemB.year_start === itemB.year_end ? itemB.year_start : `${itemB.year_start} - ${itemB.year_end}`}
              </p>
              <p style={{ color: 'var(--text-tertiary)', marginBottom: '0.5rem' }}>
                Region: {itemB.region || 'N/A'}
              </p>
            </>
          )}
          <div style={{
            background: 'var(--gradient-purple)',
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '1rem',
            fontWeight: 'bold',
            color: 'var(--text-primary)',
            display: 'inline-block',
            marginBottom: '1.5rem'
          }}>
            Score: {parseFloat(itemB.score).toFixed(0)}
          </div>
          <button
            onClick={() => handleVote(itemB.id)}
            disabled={voting}
            style={{
              width: '100%',
              padding: '1rem',
              fontSize: '1.125rem',
              fontWeight: 'bold',
              background: voting ? 'var(--bg-hover)' : 'var(--gradient-purple)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-primary)',
              cursor: voting ? 'not-allowed' : 'pointer',
              transition: 'var(--transition)',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}
            onMouseEnter={(e) => {
              if (!voting) {
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = 'var(--shadow-md)';
              }
            }}
            onMouseLeave={(e) => {
              if (!voting) {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = 'none';
              }
            }}
          >
            {voting ? 'Voting...' : 'Choose This'}
          </button>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <button 
          onClick={fetchRandomPair} 
          disabled={loading || voting}
          className="secondary"
          style={{ padding: '0.75rem 2rem' }}
        >
          {loading ? 'Loading...' : 'Skip / Get New Pair'}
        </button>
      </div>
    </div>
  );
}

export default PairwiseComparison;

