import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { socialAPI } from '../utils/api';
import { getUser } from '../utils/auth';
import { generateSlug } from '../utils/slug';

function ActivityFeed() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const activityFetchedRef = useRef(false);
  
  // Memoize user ID to prevent infinite loops
  const userId = useMemo(() => {
    const user = getUser();
    return user?.id || null;
  }, []);

  const fetchActivity = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      setError(null);
      const response = await socialAPI.getActivity({ limit: 50 });
      setActivities(response.data.activities || []);
    } catch (err) {
      console.error('Error fetching activity:', err);
      setError('Failed to load activity feed');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId && !activityFetchedRef.current) {
      activityFetchedRef.current = true;
      fetchActivity();
    } else if (!userId) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `http://localhost:3001${imageUrl}`;
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now - time) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return time.toLocaleDateString();
  };

  const getItemLink = (item, itemType) => {
    if (!item) return '#';
    const slug = item.slug || generateSlug(item.artist, item.name);
    return `/${itemType}s/${slug}`;
  };

  if (!userId) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        background: 'var(--gradient-dark)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Activity Feed</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Please <Link to="/login" style={{ color: 'var(--accent-green)' }}>login</Link> to see activity from users you follow.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        background: 'var(--gradient-dark)',
        minHeight: 'calc(100vh - 80px)',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ fontSize: '1.5rem' }}>Loading activity...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        background: 'var(--gradient-dark)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        <p style={{ color: 'var(--text-error)' }}>{error}</p>
        <button 
          onClick={fetchActivity}
          style={{
            marginTop: '1rem',
            padding: '0.75rem 1.5rem',
            background: 'var(--gradient-green)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer'
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        background: 'var(--gradient-dark)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        <h2 style={{ 
          color: 'var(--text-primary)', 
          marginBottom: '1rem',
          fontSize: '2rem'
        }}>
          Activity Feed
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          No activity yet. Follow some users to see their votes and comments here!
        </p>
        <Link 
          to="/search"
          style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--gradient-green)',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            borderRadius: 'var(--radius-full)',
            display: 'inline-block'
          }}
        >
          Discover Users
        </Link>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '2rem',
      background: 'var(--gradient-dark)',
      minHeight: 'calc(100vh - 80px)'
    }}>
      <h1 style={{
        fontSize: '2.5rem',
        fontWeight: 'bold',
        marginBottom: '2rem',
        background: 'var(--gradient-purple)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        Activity Feed
      </h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {activities.map((activity) => (
          <div
            key={`${activity.activity_type}-${activity.activity_id}`}
            className="card"
            style={{
              padding: '1.5rem',
              display: 'flex',
              gap: '1rem',
              alignItems: 'flex-start'
            }}
          >
            {/* Avatar */}
            <Link to={`/profile/${activity.user_id}`} style={{ textDecoration: 'none' }}>
              {getImageUrl(activity.avatar_url) ? (
                <img
                  src={getImageUrl(activity.avatar_url)}
                  alt={activity.username}
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid var(--border-color)'
                  }}
                />
              ) : (
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'var(--gradient-green)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: 'var(--text-primary)'
                }}>
                  {activity.username.charAt(0).toUpperCase()}
                </div>
              )}
            </Link>

            {/* Activity Content */}
            <div style={{ flex: 1 }}>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link 
                  to={`/profile/${activity.user_id}`}
                  style={{ 
                    color: 'var(--text-primary)', 
                    fontWeight: 600,
                    textDecoration: 'none',
                    marginRight: '0.5rem'
                  }}
                >
                  {activity.username}
                </Link>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {activity.activity_type === 'vote' ? 'voted on' : 'commented on'}
                </span>
                <span style={{ color: 'var(--text-tertiary)', marginLeft: '0.5rem', fontSize: '0.875rem' }}>
                  {formatTimeAgo(activity.activity_time)}
                </span>
              </div>

              {activity.activity_type === 'vote' ? (
                <div style={{ 
                  display: 'flex', 
                  gap: '1rem', 
                  alignItems: 'center',
                  flexWrap: 'wrap'
                }}>
                  <Link
                    to={getItemLink(activity.item_a, activity.item_type)}
                    style={{ textDecoration: 'none' }}
                  >
                    <div style={{
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'center',
                      padding: '0.75rem',
                      background: activity.winner_id === activity.item_a?.id 
                        ? 'rgba(29, 185, 84, 0.1)' 
                        : 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: activity.winner_id === activity.item_a?.id 
                        ? '2px solid var(--accent-green)' 
                        : '1px solid var(--border-color)',
                      transition: 'var(--transition)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.02)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                    >
                      {getImageUrl(activity.item_a?.cover_image_url) ? (
                        <img
                          src={getImageUrl(activity.item_a.cover_image_url)}
                          alt={activity.item_a.name}
                          style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: 'var(--radius-sm)',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--gradient-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.5rem'
                        }}>
                          🎵
                        </div>
                      )}
                      <div>
                        <div style={{ 
                          color: 'var(--text-primary)', 
                          fontWeight: 600,
                          fontSize: '0.9rem'
                        }}>
                          {activity.item_a?.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem'
                        }}>
                          {activity.item_a?.artist}
                        </div>
                      </div>
                      {activity.winner_id === activity.item_a?.id && (
                        <span style={{
                          marginLeft: 'auto',
                          fontSize: '1.2rem'
                        }}>✓</span>
                      )}
                    </div>
                  </Link>

                  <span style={{ 
                    color: 'var(--text-secondary)',
                    fontSize: '1.2rem',
                    fontWeight: 'bold'
                  }}>
                    VS
                  </span>

                  <Link
                    to={getItemLink(activity.item_b, activity.item_type)}
                    style={{ textDecoration: 'none' }}
                  >
                    <div style={{
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'center',
                      padding: '0.75rem',
                      background: activity.winner_id === activity.item_b?.id 
                        ? 'rgba(29, 185, 84, 0.1)' 
                        : 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: activity.winner_id === activity.item_b?.id 
                        ? '2px solid var(--accent-green)' 
                        : '1px solid var(--border-color)',
                      transition: 'var(--transition)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.02)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                    >
                      {getImageUrl(activity.item_b?.cover_image_url) ? (
                        <img
                          src={getImageUrl(activity.item_b.cover_image_url)}
                          alt={activity.item_b.name}
                          style={{
                            width: '60px',
                            height: '60px',
                            borderRadius: 'var(--radius-sm)',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--gradient-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.5rem'
                        }}>
                          🎵
                        </div>
                      )}
                      <div>
                        <div style={{ 
                          color: 'var(--text-primary)', 
                          fontWeight: 600,
                          fontSize: '0.9rem'
                        }}>
                          {activity.item_b?.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.8rem'
                        }}>
                          {activity.item_b?.artist}
                        </div>
                      </div>
                      {activity.winner_id === activity.item_b?.id && (
                        <span style={{
                          marginLeft: 'auto',
                          fontSize: '1.2rem'
                        }}>✓</span>
                      )}
                    </div>
                  </Link>
                </div>
              ) : (
                <div style={{
                  padding: '1rem',
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  marginTop: '0.5rem'
                }}>
                  <p style={{ 
                    color: 'var(--text-primary)',
                    marginBottom: '0.75rem',
                    lineHeight: '1.5'
                  }}>
                    {activity.comment_content}
                  </p>
                  {activity.item && (
                    <Link
                      to={getItemLink(activity.item, activity.item_type)}
                      style={{
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'center',
                        textDecoration: 'none',
                        padding: '0.5rem',
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-sm)',
                        marginTop: '0.5rem'
                      }}
                    >
                      {getImageUrl(activity.item.cover_image_url) ? (
                        <img
                          src={getImageUrl(activity.item.cover_image_url)}
                          alt={activity.item.name}
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: 'var(--radius-sm)',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--gradient-green)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1rem'
                        }}>
                          🎵
                        </div>
                      )}
                      <div>
                        <div style={{ 
                          color: 'var(--text-primary)', 
                          fontWeight: 600,
                          fontSize: '0.85rem'
                        }}>
                          {activity.item.name}
                        </div>
                        <div style={{ 
                          color: 'var(--text-secondary)', 
                          fontSize: '0.75rem'
                        }}>
                          {activity.item.artist}
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ActivityFeed;

