import { useState, useEffect } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { getUser, setUser } from '../utils/auth';
import { usersAPI, socialAPI, trackRatingsAPI, albumsAPI } from '../utils/api';
import ImageUpload from '../components/ImageUpload';
import AdvancedRating from '../components/AdvancedRating';
import { generateSlug } from '../utils/slug';
import { shareComparison, shareProfile } from '../utils/share';

function ProfilePage() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const currentUser = getUser();
  const [profileUser, setProfileUser] = useState(null);
  const [comparisons, setComparisons] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'album', 'tour'
  const [advancedRatings, setAdvancedRatings] = useState([]);
  const [ratingsLoading, setRatingsLoading] = useState(false);
  const [editingRating, setEditingRating] = useState(null);
  const [viewingRating, setViewingRating] = useState(null);
  const [albumDetails, setAlbumDetails] = useState({});
  
  const isOwnProfile = !userId || (currentUser && parseInt(userId) === currentUser.id);
  const user = isOwnProfile ? currentUser : profileUser;

  useEffect(() => {
    if (!currentUser && !userId) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [filterType, userId]);

  useEffect(() => {
    if (userId && currentUser && parseInt(userId) !== currentUser.id) {
      checkFollowStatus();
    }
  }, [userId, currentUser]);

  useEffect(() => {
    if (isOwnProfile) {
      fetchAdvancedRatings();
    }
  }, [isOwnProfile]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (isOwnProfile) {
        // Fetch own profile data
        const [comparisonsRes, statsRes] = await Promise.all([
          usersAPI.getMyComparisons({ 
            limit: 50, 
            itemType: filterType === 'all' ? undefined : filterType 
          }),
          usersAPI.getMyStats(),
        ]);
        setComparisons(comparisonsRes.data.comparisons || []);
        setStats(statsRes.data);
      } else {
        // Fetch other user's profile data
        const profileRes = await socialAPI.getUserProfile(userId);
        setProfileUser(profileRes.data.user);
        setStats(profileRes.data.stats);
        setIsFollowing(profileRes.data.isFollowing);
        // Note: We don't fetch comparisons for other users in this view
        // You could add a separate endpoint for that if needed
      }
    } catch (error) {
      console.error('Error fetching profile data:', error);
      setComparisons([]);
    } finally {
      setLoading(false);
    }
  };

  const checkFollowStatus = async () => {
    if (!currentUser || !userId) return;
    try {
      const response = await socialAPI.getFollowStatus(userId);
      setIsFollowing(response.data.isFollowing);
    } catch (error) {
      console.error('Error checking follow status:', error);
    }
  };

  const handleFollow = async () => {
    if (!currentUser || !userId) return;
    try {
      setFollowLoading(true);
      if (isFollowing) {
        await socialAPI.unfollow(userId);
        setIsFollowing(false);
      } else {
        await socialAPI.follow(userId);
        setIsFollowing(true);
      }
    } catch (error) {
      console.error('Error following/unfollowing:', error);
      alert('Failed to update follow status');
    } finally {
      setFollowLoading(false);
    }
  };

  const fetchAdvancedRatings = async () => {
    if (!isOwnProfile) return;
    try {
      setRatingsLoading(true);
      const response = await trackRatingsAPI.getAllRatings();
      const albums = response.data.albums || [];
      setAdvancedRatings(albums);
      
      // Fetch album details for each rated album (using slug if available, otherwise ID)
      const detailsPromises = albums.map(async (album) => {
        try {
          let albumRes;
          if (album.slug) {
            albumRes = await albumsAPI.getBySlug(album.slug);
          } else {
            albumRes = await albumsAPI.getById(album.album_id);
          }
          return { [album.album_id]: albumRes.data };
        } catch (error) {
          console.error(`Error fetching album ${album.album_id}:`, error);
          return null;
        }
      });
      
      const details = await Promise.all(detailsPromises);
      const detailsMap = {};
      details.forEach(detail => {
        if (detail) {
          Object.assign(detailsMap, detail);
        }
      });
      setAlbumDetails(detailsMap);
    } catch (error) {
      console.error('Error fetching advanced ratings:', error);
      setAdvancedRatings([]);
    } finally {
      setRatingsLoading(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    return `http://localhost:3001${imageUrl}`;
  };

  const calculateOverallRating = (tracks) => {
    const ratings = Object.values(tracks);
    if (ratings.length === 0) return 0;
    return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  };

  const getRatingColor = (rating) => {
    if (rating >= 7.5) return '#10b981'; // green
    if (rating >= 5.0) return '#eab308'; // yellow
    if (rating >= 2.5) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getItemDisplayName = (item, itemType) => {
    if (itemType === 'album') {
      return `${item.name} by ${item.artist} (${item.release_year})`;
    } else {
      const yearRange = item.year_start === item.year_end 
        ? item.year_start 
        : `${item.year_start} - ${item.year_end}`;
      return `${item.name} by ${item.artist} (${yearRange})`;
    }
  };

  const getItemLink = (item, itemType) => {
    const slug = item.slug || generateSlug(item.artist, item.name);
    return itemType === 'album' ? `/albums/${slug}` : `/tours/${slug}`;
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        Loading...
      </div>
    );
  }

  const handleAvatarUploadSuccess = (avatarUrl) => {
    const updatedUser = { ...user, avatar_url: avatarUrl };
    setUser(updatedUser);
    window.location.reload(); // Refresh to update user in context
  };

  const getAvatarUrl = () => {
    if (!user?.avatar_url) return null;
    if (user.avatar_url.startsWith('http')) {
      return user.avatar_url;
    }
    return `http://localhost:3001${user.avatar_url}`;
  };

  return (
    <div style={{ 
      padding: '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      <div style={{ display: 'flex', gap: '2rem', alignItems: 'start', marginBottom: '2rem' }}>
        <div>
          {getAvatarUrl() ? (
            <img
              src={getAvatarUrl()}
              alt={`${user?.username}'s avatar`}
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--border-color)'
              }}
            />
          ) : (
            <div style={{
              width: '120px',
              height: '120px',
              borderRadius: '50%',
              background: 'var(--gradient-green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '3rem',
              fontWeight: 'bold',
              color: 'var(--text-primary)',
              border: '2px solid var(--border-color)'
            }}>
              {user?.username?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h1 style={{
              fontSize: '2.5rem',
              fontWeight: 'bold',
              background: 'var(--gradient-green)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              margin: 0
            }}>
              {isOwnProfile ? 'Profile' : `${user?.username}'s Profile`}
            </h1>
            {!isOwnProfile && currentUser && (
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: isFollowing ? 'var(--bg-secondary)' : 'var(--gradient-green)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-full)',
                    color: 'var(--text-primary)',
                    cursor: followLoading ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    transition: 'var(--transition)'
                  }}
                  onMouseEnter={(e) => {
                    if (!followLoading) {
                      e.target.style.transform = 'scale(1.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!followLoading) {
                      e.target.style.transform = 'scale(1)';
                    }
                  }}
                >
                  {followLoading ? '...' : isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  onClick={() => shareProfile(user?.username, userId)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-full)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'var(--transition)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'var(--bg-hover)';
                    e.target.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'var(--bg-secondary)';
                    e.target.style.transform = 'scale(1)';
                  }}
                >
                  <span>🔗</span> Share
                </button>
              </div>
            )}
          </div>
          {user && (
            <div className="card" style={{ marginTop: '1rem', padding: '1rem' }}>
              <p style={{ color: 'var(--text-primary)' }}><strong>Username:</strong> {user.username}</p>
              {isOwnProfile && <p style={{ color: 'var(--text-primary)' }}><strong>Email:</strong> {user.email}</p>}
              {!isOwnProfile && stats && (
                <>
                  <p style={{ color: 'var(--text-primary)' }}><strong>Followers:</strong> {stats.followersCount}</p>
                  <p style={{ color: 'var(--text-primary)' }}><strong>Following:</strong> {stats.followingCount}</p>
                </>
              )}
            </div>
          )}
          {isOwnProfile && (
            <ImageUpload
              itemType="avatar"
              currentImageUrl={user?.avatar_url}
              onUploadSuccess={handleAvatarUploadSuccess}
            />
          )}
        </div>
      </div>

      {/* Quick Links Section */}
      {isOwnProfile && (
        <div style={{ 
          marginTop: '2rem', 
          marginBottom: '2rem',
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          <Link
            to="/activity"
            style={{
              textDecoration: 'none'
            }}
          >
            <div className="card" style={{
              padding: '1rem',
              cursor: 'pointer',
              transition: 'var(--transition)',
              border: '2px solid var(--border-color)',
              background: 'var(--bg-card)',
              width: 'fit-content',
              minWidth: '180px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent-green)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '1.1rem',
                fontWeight: 'bold',
                background: 'var(--gradient-purple)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                marginBottom: '0.25rem'
              }}>
                Activity Feed
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                See recent votes and comments from users you follow
              </div>
            </div>
          </Link>
          <Link
            to="/leaderboard"
            style={{
              textDecoration: 'none'
            }}
          >
            <div className="card" style={{
              padding: '1rem',
              cursor: 'pointer',
              transition: 'var(--transition)',
              border: '2px solid var(--border-color)',
              background: 'var(--bg-card)',
              width: 'fit-content',
              minWidth: '180px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent-green)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '1.1rem',
                fontWeight: 'bold',
                color: 'var(--text-primary)',
                marginBottom: '0.25rem'
              }}>
                Leaderboard
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                View top users by votes, accuracy, and recent activity
              </div>
            </div>
          </Link>
          <Link
            to="/collection"
            style={{
              textDecoration: 'none'
            }}
          >
            <div className="card" style={{
              padding: '1rem',
              cursor: 'pointer',
              transition: 'var(--transition)',
              border: '2px solid var(--border-color)',
              background: 'var(--bg-card)',
              width: 'fit-content',
              minWidth: '180px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent-green)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '1.1rem',
                fontWeight: 'bold',
                background: 'var(--gradient-blue)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                marginBottom: '0.25rem'
              }}>
                My Collection
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                View your favorited albums and tours
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* Advanced Ratings Section */}
      {isOwnProfile && (
        <div style={{ marginTop: '3rem', marginBottom: '2rem' }}>
          <h2 style={{
            fontSize: '2rem',
            fontWeight: 'bold',
            background: 'var(--gradient-green)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: '1.5rem'
          }}>
            Advanced Ratings
          </h2>
          {ratingsLoading ? (
            <div style={{ color: 'var(--text-secondary)', padding: '2rem', textAlign: 'center' }}>
              Loading ratings...
            </div>
          ) : advancedRatings.length === 0 ? (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>
                You haven't rated any albums yet. Use the "Advanced Rating" button on any album page to get started!
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1.5rem'
            }}>
              {advancedRatings.map((album) => {
                const overallRating = calculateOverallRating(album.tracks);
                const trackCount = Object.keys(album.tracks).length;
                const slug = album.slug || generateSlug(album.artist, album.album_name);
                const albumData = albumDetails[album.album_id] || {
                  id: album.album_id,
                  name: album.album_name,
                  artist: album.artist
                };
                const isViewing = viewingRating === album.album_id;
                const isEditing = editingRating === album.album_id;
                
                return (
                  <div key={album.album_id}>
                    <div 
                      className="card" 
                      style={{
                        padding: '1rem',
                        border: '2px solid var(--border-color)',
                        background: 'var(--bg-card)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        transition: 'var(--transition)'
                      }}
                      onClick={() => setViewingRating(isViewing ? null : album.album_id)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--accent-green)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'start', marginBottom: '0.75rem' }}>
                        {getImageUrl(album.cover_image_url) ? (
                          <img
                            src={getImageUrl(album.cover_image_url)}
                            alt={album.album_name}
                            style={{
                              width: '60px',
                              height: '60px',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                              border: '1px solid var(--border-color)',
                              flexShrink: 0
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'var(--bg-secondary)',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--text-tertiary)',
                            fontSize: '0.6rem',
                            flexShrink: 0
                          }}>
                            No Image
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h3 style={{
                            fontSize: '1rem',
                            fontWeight: 'bold',
                            color: 'var(--text-primary)',
                            marginBottom: '0.25rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {album.album_name}
                          </h3>
                          <p style={{
                            color: 'var(--text-secondary)',
                            fontSize: '0.85rem',
                            marginBottom: '0.5rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {album.artist}
                          </p>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}>
                            <div style={{
                              fontSize: '1.25rem',
                              fontWeight: 'bold',
                              color: getRatingColor(overallRating),
                              transition: 'color 0.3s ease'
                            }}>
                              {overallRating.toFixed(2)}
                            </div>
                            <div style={{
                              color: 'var(--text-tertiary)',
                              fontSize: '0.75rem'
                            }}>
                              / 10
                            </div>
                          </div>
                        </div>
                      </div>
                      <div style={{
                        paddingTop: '0.75rem',
                        borderTop: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <span style={{
                          color: 'var(--text-secondary)',
                          fontSize: '0.75rem'
                        }}>
                          {trackCount} tracks
                        </span>
                        <span style={{
                          color: 'var(--text-tertiary)',
                          fontSize: '0.7rem'
                        }}>
                          {new Date(album.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    {/* Modal for viewing/editing */}
                    {(isViewing || isEditing) && (
                      <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.9)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '1rem'
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          setViewingRating(null);
                          setEditingRating(null);
                        }
                      }}
                      >
                        <div 
                          className="card" 
                          style={{
                            padding: '1.5rem',
                            maxWidth: '85vw',
                            maxHeight: '85vh',
                            overflow: 'auto',
                            position: 'relative',
                            background: 'var(--bg-card)',
                            borderRadius: 'var(--radius-lg)'
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            marginBottom: '1rem'
                          }}>
                            <div>
                              <h2 style={{
                                fontSize: '1.25rem',
                                fontWeight: 'bold',
                                color: 'var(--text-primary)',
                                marginBottom: '0.125rem'
                              }}>
                                {album.album_name}
                              </h2>
                              <p style={{
                                color: 'var(--text-secondary)',
                                fontSize: '0.875rem'
                              }}>
                                {album.artist}
                              </p>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              {!isEditing && (
                                <button
                                  onClick={() => {
                                    setViewingRating(null);
                                    setEditingRating(album.album_id);
                                  }}
                                  style={{
                                    padding: '0.4rem 0.875rem',
                                    fontSize: '0.8rem',
                                    background: 'var(--gradient-purple)',
                                    border: 'none',
                                    color: 'var(--text-primary)',
                                    borderRadius: 'var(--radius-full)'
                                  }}
                                >
                                  Edit
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setViewingRating(null);
                                  setEditingRating(null);
                                }}
                                style={{
                                  background: 'var(--bg-secondary)',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '50%',
                                  width: '28px',
                                  height: '28px',
                                  cursor: 'pointer',
                                  color: 'var(--text-primary)',
                                  fontSize: '1.1rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'var(--transition)',
                                  padding: 0
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.background = 'var(--bg-hover)';
                                  e.target.style.transform = 'scale(1.1)';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.background = 'var(--bg-secondary)';
                                  e.target.style.transform = 'scale(1)';
                                }}
                              >
                                ×
                              </button>
                            </div>
                          </div>
                          
                          {isEditing ? (
                            <AdvancedRating
                              key={`edit-${album.album_id}`}
                              album={albumData}
                              onClose={() => {
                                setEditingRating(null);
                                setViewingRating(null);
                                fetchAdvancedRatings();
                              }}
                              readOnly={false}
                              initialRatings={album.tracks}
                            />
                          ) : (
                            <AdvancedRating
                              key={`view-${album.album_id}`}
                              album={albumData}
                              onClose={() => {}}
                              readOnly={true}
                              initialRatings={album.tracks}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {stats && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{
            fontSize: '2rem',
            fontWeight: 'bold',
            marginBottom: '1rem',
            color: 'var(--text-primary)'
          }}>
            {isOwnProfile ? 'Your Statistics Dashboard' : 'Statistics'}
          </h2>
          
          {/* Main Stats Grid */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '1rem', 
            marginTop: '1rem',
            marginBottom: '2rem'
          }}>
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', background: 'var(--gradient-blue)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                {stats.totalVotes || stats.totalComparisons || 0}
              </div>
              <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Total Votes</div>
            </div>

            {stats.accuracy !== null && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', background: 'var(--gradient-green)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {stats.accuracy}%
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Accuracy</div>
              </div>
            )}

            {stats.recentComparisons !== undefined && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', background: 'var(--gradient-purple)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {stats.recentComparisons}
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Last 7 Days</div>
              </div>
            )}
            {stats.totalComments !== undefined && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', background: 'var(--gradient-pink)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {stats.totalComments}
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Comments</div>
              </div>
            )}
            {stats.totalFavorites !== undefined && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', background: 'var(--gradient-yellow)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {stats.totalFavorites}
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Favorites</div>
              </div>
            )}

            {stats.avgVotesPerDay !== undefined && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                  {stats.avgVotesPerDay}
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Avg Votes/Day</div>
              </div>
            )}
          </div>

          {/* Breakdown */}
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Breakdown</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
              <div style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Album Comparisons:</strong> {stats.albumComparisons}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Tour Comparisons:</strong> {stats.tourComparisons}
              </div>
              {stats.firstComparison && (
                <div style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>First Comparison:</strong> {formatDate(stats.firstComparison)}
                </div>
              )}
              {stats.lastComparison && (
                <div style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Last Comparison:</strong> {formatDate(stats.lastComparison)}
                </div>
              )}
            </div>
          </div>

          {/* Favorite Artists */}
          {stats.favoriteArtists && stats.favoriteArtists.length > 0 && (
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Your Favorite Artists</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {stats.favoriteArtists.map((fav, index) => (
                  <div 
                    key={index}
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '0.75rem',
                      backgroundColor: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)'
                    }}
                  >
                    <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{fav.artist}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{fav.voteCount} votes</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {isOwnProfile && (
        <div style={{ marginTop: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ color: 'var(--text-primary)' }}>Your Comparisons</h2>
            <div>
              <label style={{ marginRight: '0.5rem', color: 'var(--text-secondary)' }}>Filter:</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                style={{ padding: '0.5rem' }}
              >
                <option value="all">All</option>
                <option value="album">Albums</option>
                <option value="tour">Tours</option>
              </select>
            </div>
          </div>

          {comparisons.length === 0 ? (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>No comparisons yet. Start comparing albums and tours to see your history here!</p>
              <Link to="/compare" style={{ marginTop: '1rem', display: 'inline-block', textDecoration: 'none' }}>
                <button>Start Comparing</button>
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {comparisons.map((comparison) => {
                // Handle null/undefined items
                if (!comparison.item_a || !comparison.item_b) {
                  return null;
                }

                const winner = comparison.winner_id === comparison.item_a.id 
                  ? comparison.item_a 
                  : comparison.item_b;
                const loser = comparison.winner_id === comparison.item_a.id 
                  ? comparison.item_b 
                  : comparison.item_a;

                return (
                  <div
                    key={comparison.id}
                    className="card"
                    style={{ padding: '1.5rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
                      <div>
                        <span style={{ 
                          padding: '0.25rem 0.75rem', 
                          background: comparison.item_type === 'album' ? 'var(--gradient-green)' : 'var(--gradient-purple)',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.875rem',
                          fontWeight: 'bold',
                          color: 'var(--text-primary)'
                        }}>
                          {comparison.item_type === 'album' ? 'Album' : 'Tour'}
                        </span>
                        <span style={{ marginLeft: '1rem', color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
                          {formatDate(comparison.timestamp)}
                        </span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, padding: '0.75rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                        <Link 
                          to={getItemLink(comparison.item_a, comparison.item_type)}
                          style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
                        >
                          {getItemDisplayName(comparison.item_a, comparison.item_type)}
                        </Link>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          Score: {parseFloat(comparison.item_a.score).toFixed(2)}
                        </div>
                      </div>
                      
                      <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>VS</div>
                      
                      <div style={{ flex: 1, padding: '0.75rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                        <Link 
                          to={getItemLink(comparison.item_b, comparison.item_type)}
                          style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
                        >
                          {getItemDisplayName(comparison.item_b, comparison.item_type)}
                        </Link>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          Score: {parseFloat(comparison.item_b.score).toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div style={{ 
                      marginTop: '0.75rem', 
                      padding: '0.75rem', 
                      background: 'var(--gradient-green)', 
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <strong style={{ color: 'var(--text-primary)' }}>Winner: </strong>
                        <Link 
                          to={getItemLink(winner, comparison.item_type)}
                          style={{ textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 'bold' }}
                        >
                          {getItemDisplayName(winner, comparison.item_type)}
                        </Link>
                        <span style={{ marginLeft: '0.5rem', color: 'var(--text-primary)', opacity: 0.8 }}>
                          (Score: {parseFloat(winner.score).toFixed(2)})
                        </span>
                      </div>
                      <button
                        onClick={() => shareComparison(comparison.item_a, comparison.item_b, winner, comparison.item_type)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-full)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          transition: 'var(--transition)'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'var(--bg-hover)';
                          e.target.style.transform = 'scale(1.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'var(--bg-primary)';
                          e.target.style.transform = 'scale(1)';
                        }}
                      >
                        <span>🔗</span> Share
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProfilePage;

