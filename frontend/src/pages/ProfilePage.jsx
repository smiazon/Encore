import { useState, useEffect } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { getUser, setUser } from '../utils/auth';
import { usersAPI, socialAPI, trackRatingsAPI, albumsAPI, uploadAPI, showsAPI } from '../utils/api';
import ConcertDiary from '../components/ConcertDiary';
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
  const [activeTab, setActiveTab] = useState('ratings'); // 'ratings', 'concerts', 'comparisons', 'stats'
  const [showCount, setShowCount] = useState(null);
  
  const isOwnProfile = !userId || (currentUser && parseInt(userId) === currentUser.id);
  const user = isOwnProfile ? currentUser : profileUser;
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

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

  useEffect(() => {
    if (!currentUser && !userId) return;
    let cancelled = false;
    showsAPI
      .getUserShows(isOwnProfile ? 'me' : userId)
      .then((res) => {
        if (!cancelled) setShowCount(res.data.counts?.shows ?? 0);
      })
      .catch(() => {
        if (!cancelled) setShowCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, userId]);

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
    return `${imageUrl}`;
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

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB. Please compress your image or choose a smaller file.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await uploadAPI.uploadAvatar(formData);
      handleAvatarUploadSuccess(response.data.avatarUrl || response.data.imageUrl);
    } catch (err) {
      console.error('Upload error:', err);
      alert(err.response?.data?.error || 'Error uploading image. Please try again.');
    } finally {
      // Reset file input
      e.target.value = '';
    }
  };

  const getAvatarUrl = () => {
    if (!user?.avatar_url) return null;
    if (user.avatar_url.startsWith('http')) {
      return user.avatar_url;
    }
    return `${user.avatar_url}`;
  };

  return (
    <div style={{ 
      padding: isOwnProfile ? '0' : '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
      fontFamily: appleFontFamily
    }}>
      {/* Modern Header - Instagram/Spotify Style */}
      {isOwnProfile ? (
        <div style={{
          padding: '3rem 2rem 2rem',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <div style={{
            display: 'flex',
            gap: '3rem',
            alignItems: 'start',
            marginBottom: '2rem',
            flexWrap: 'wrap'
          }}>
            {/* Avatar */}
            <div style={{ position: 'relative' }}>
              {getAvatarUrl() ? (
                <div style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '3px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                  position: 'relative',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  flexShrink: 0
                }}>
                  <img
                    src={getAvatarUrl()}
                    alt={`${user?.username}'s avatar`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '150px',
                      height: '150px',
                      objectFit: 'cover',
                      objectPosition: 'center',
                      margin: 0,
                      padding: 0
                    }}
                  />
                </div>
              ) : (
                <div style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '4rem',
                  fontWeight: '700',
                  color: '#ffffff',
                  border: '3px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                  letterSpacing: '-0.02em'
                }}>
                  {user?.username?.charAt(0).toUpperCase() || '?'}
                </div>
              )}
              {isOwnProfile && (
                <>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    style={{ display: 'none' }}
                    id="avatar-upload-input"
                  />
                  <label
                    htmlFor="avatar-upload-input"
                    style={{
                      position: 'absolute',
                      bottom: '0',
                      right: '0',
                      background: 'rgba(0,0,0,0.7)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                      borderRadius: '50%',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      border: '2px solid rgba(255,255,255,0.3)',
                      transition: 'all 0.2s ease',
                      margin: 0,
                      padding: 0
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(0,0,0,0.9)';
                      e.currentTarget.style.transform = 'scale(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(0,0,0,0.7)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </label>
                </>
              )}
            </div>

            {/* User Info */}
            <div style={{ flex: 1, minWidth: '300px' }}>
              <h1 style={{
                fontSize: '2.5rem',
                fontWeight: 300,
                color: '#ffffff',
                marginBottom: '1.5rem',
                letterSpacing: '-0.02em'
              }}>
                {user?.username}
              </h1>

              {/* Stats Row - Instagram Style */}
              {stats && (
                <div style={{
                  display: 'flex',
                  gap: '2.5rem',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{
                      fontSize: '1.5rem',
                      fontWeight: 600,
                      color: '#ffffff',
                      marginBottom: '0.25rem'
                    }}>
                      {stats.totalVotes || stats.totalComparisons || 0}
                    </div>
                    <div style={{
                      fontSize: '0.9375rem',
                      color: 'rgba(255,255,255,0.6)',
                      fontWeight: 400
                    }}>
                      votes
                    </div>
                  </div>
                  {showCount !== null && (
                    <div
                      style={{ textAlign: 'center', cursor: isOwnProfile ? 'pointer' : 'default' }}
                      onClick={() => isOwnProfile && setActiveTab('concerts')}
                      title={isOwnProfile ? 'Open your concert diary' : undefined}
                    >
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 600,
                        color: '#ffffff',
                        marginBottom: '0.25rem'
                      }}>
                        {showCount}
                      </div>
                      <div style={{
                        fontSize: '0.9375rem',
                        color: 'rgba(255,255,255,0.6)',
                        fontWeight: 400
                      }}>
                        {showCount === 1 ? 'show' : 'shows'}
                      </div>
                    </div>
                  )}
                  {!isOwnProfile && stats && (
                    <>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          fontSize: '1.5rem',
                          fontWeight: 600,
                          color: '#ffffff',
                          marginBottom: '0.25rem'
                        }}>
                          {stats.followersCount || 0}
                        </div>
                        <div style={{
                          fontSize: '0.9375rem',
                          color: 'rgba(255,255,255,0.6)',
                          fontWeight: 400
                        }}>
                          followers
                        </div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          fontSize: '1.5rem',
                          fontWeight: 600,
                          color: '#ffffff',
                          marginBottom: '0.25rem'
                        }}>
                          {stats.followingCount || 0}
                        </div>
                        <div style={{
                          fontSize: '0.9375rem',
                          color: 'rgba(255,255,255,0.6)',
                          fontWeight: 400
                        }}>
                          following
                        </div>
                      </div>
                    </>
                  )}
                  {advancedRatings.length > 0 && (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 600,
                        color: '#ffffff',
                        marginBottom: '0.25rem'
                      }}>
                        {advancedRatings.length}
                      </div>
                      <div style={{
                        fontSize: '0.9375rem',
                        color: 'rgba(255,255,255,0.6)',
                        fontWeight: 400
                      }}>
                        ratings
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              {isOwnProfile ? (
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Link to="/compare" style={{ textDecoration: 'none' }}>
                    <button style={{
                      padding: '0.625rem 1.5rem',
                      background: 'rgba(255,255,255,0.1)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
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
                      e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                    }}
                    >
                      Compare
                    </button>
                  </Link>
                  <Link to="/collection" style={{ textDecoration: 'none' }}>
                    <button style={{
                      padding: '0.625rem 1.5rem',
                      background: 'rgba(255,255,255,0.1)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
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
                      e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                    }}
                    >
                      Collection
                    </button>
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={handleFollow}
                    disabled={followLoading}
                    style={{
                      padding: '0.625rem 1.5rem',
                      background: isFollowing ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.15)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
                      fontWeight: 600,
                      cursor: followLoading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s ease',
                      fontFamily: appleFontFamily
                    }}
                    onMouseEnter={(e) => {
                      if (!followLoading) {
                        e.currentTarget.style.background = isFollowing ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.25)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!followLoading) {
                        e.currentTarget.style.background = isFollowing ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.15)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                      }
                    }}
                  >
                    {followLoading ? '...' : isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <button
                    onClick={() => shareProfile(user?.username, userId)}
                    style={{
                      padding: '0.625rem 1.5rem',
                      background: 'rgba(255,255,255,0.1)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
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
                      e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                    }}
                  >
                    Share
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Tab Navigation - Instagram/Spotify Style */}
          <div style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            marginTop: '2rem',
            paddingTop: '0'
          }}>
            <div className="profile-tabs" style={{
              display: 'flex',
              gap: '0',
              justifyContent: 'center',
              marginTop: '0'
            }}>
              {['ratings', 'concerts', 'comparisons', 'stats'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: '1rem 2rem',
                    background: 'transparent',
                    border: 'none',
                    borderTop: activeTab === tab ? '2px solid #ffffff' : '2px solid transparent',
                    color: activeTab === tab ? '#ffffff' : 'rgba(255,255,255,0.6)',
                    fontSize: '0.9375rem',
                    fontWeight: activeTab === tab ? 600 : 400,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    transition: 'all 0.2s ease',
                    fontFamily: appleFontFamily,
                    letterSpacing: '-0.01em',
                    marginTop: '-1px'
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== tab) {
                      e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== tab) {
                      e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                    }
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        // Other user's profile (keep original design for now)
      <div style={{ display: 'flex', gap: '2rem', alignItems: 'start', marginBottom: '2rem' }}>
        <div>
          {getAvatarUrl() ? (
              <div style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '2px solid var(--border-color)',
                position: 'relative',
                backgroundColor: 'rgba(255,255,255,0.05)',
                flexShrink: 0
              }}>
            <img
              src={getAvatarUrl()}
              alt={`${user?.username}'s avatar`}
              style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                width: '120px',
                height: '120px',
                objectFit: 'cover',
                    objectPosition: 'center',
                    margin: 0,
                    padding: 0
              }}
            />
              </div>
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
            </div>
        </div>
      )}

      {/* Content Sections */}
      {isOwnProfile && (
        <div style={{ 
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 2rem 4rem'
        }}>

          {/* Tab Content */}
          {activeTab === 'ratings' && (
            <div style={{ marginTop: '3rem' }}>
              <h2 style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: '#ffffff',
                marginBottom: '1.5rem',
                letterSpacing: '-0.01em'
              }}>
                Your Ratings
              </h2>

              {ratingsLoading ? (
              <div style={{
                  padding: '6rem 2rem', 
                  textAlign: 'center',
                  color: 'rgba(255,255,255,0.7)'
                }}>
                  <div style={{
                    display: 'inline-block',
                    width: '40px',
                    height: '40px',
                    border: '3px solid rgba(255,255,255,0.2)',
                    borderTop: '3px solid rgba(255,255,255,0.8)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                    marginBottom: '1rem'
                  }} />
                  <p style={{ fontSize: '1rem', fontWeight: 500 }}>Loading ratings...</p>
              </div>
              ) : advancedRatings.length === 0 ? (
              <div style={{
                  padding: '6rem 2rem', 
                  textAlign: 'center'
                }}>
                  <div style={{
                    fontSize: '4rem',
                    marginBottom: '1.5rem',
                    opacity: 0.5
              }}>
                    🎵
              </div>
                  <p style={{ 
                    color: 'rgba(255,255,255,0.7)', 
                    fontSize: '1.125rem',
                    fontWeight: 500,
                    marginBottom: '0.5rem'
                  }}>
                    No ratings yet
                  </p>
                  <p style={{ 
                    color: 'rgba(255,255,255,0.5)', 
                    fontSize: '0.9375rem',
                    marginBottom: '1.5rem'
                  }}>
                    Use the "Advanced Rating" button on any album page to get started
                  </p>
                  <Link to="/search" style={{ textDecoration: 'none' }}>
                    <button style={{
                      padding: '0.625rem 1.5rem',
                      background: 'rgba(255,255,255,0.12)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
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
                      Browse Albums
                    </button>
          </Link>
            </div>
          ) : (
            <div style={{
              display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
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
                    <Link
                      to={`/albums/${slug}`}
                      style={{ textDecoration: 'none' }}
                      onClick={(e) => {
                        e.preventDefault();
                        setViewingRating(isViewing ? null : album.album_id);
                      }}
                    >
                      <div style={{
                        cursor: 'pointer',
                        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: appleFontFamily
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
                          marginBottom: '0.75rem',
                          borderRadius: '50%',
                          overflow: 'hidden',
                          aspectRatio: '1',
                          background: 'rgba(255,255,255,0.05)',
                          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                          transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.6)';
                          e.currentTarget.style.transform = 'scale(1.02)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.4)';
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                        >
                        {getImageUrl(album.cover_image_url) ? (
                          <img
                            src={getImageUrl(album.cover_image_url)}
                            alt={album.album_name}
                            style={{
                                width: '100%',
                                height: '100%',
                              objectFit: 'cover',
                                objectPosition: 'center',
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
                              fontSize: '4rem'
                          }}>
                              🎵
                          </div>
                        )}
                          {/* Rating Overlay */}
                          <div style={{
                            position: 'absolute',
                            top: '0.5rem',
                            right: '0.5rem',
                            background: 'rgba(0,0,0,0.7)',
                            backdropFilter: 'blur(10px)',
                            WebkitBackdropFilter: 'blur(10px)',
                            borderRadius: '8px',
                            padding: '0.375rem 0.625rem',
                            fontSize: '0.875rem',
                            fontWeight: 600,
                            color: '#ffffff'
                          }}>
                            {overallRating.toFixed(1)}
                          </div>
                        </div>
                        <div style={{ 
                          fontWeight: 600, 
                          color: '#ffffff', 
                            marginBottom: '0.25rem',
                          fontSize: '0.9375rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          letterSpacing: '-0.01em',
                          lineHeight: '1.3'
                          }}>
                            {album.album_name}
                        </div>
                        <div style={{ 
                          color: 'rgba(255,255,255,0.65)', 
                          fontSize: '0.875rem',
                          marginBottom: '0.25rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 400
                          }}>
                            {album.artist}
                            </div>
                            <div style={{
                          fontSize: '0.8125rem', 
                          color: 'rgba(255,255,255,0.5)',
                          fontWeight: 400
                        }}>
                          {trackCount} tracks
                      </div>
                    </div>
                    </Link>
                    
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

          {/* Concerts Tab - personal concert diary */}
          {activeTab === 'concerts' && (
            <div style={{ marginTop: '3rem' }}>
              <div className="ec-section-header" style={{ marginBottom: '1.5rem' }}>
                <div>
                  <h2 className="ec-section-title">Concert Diary</h2>
                  <div className="ec-section-caption">Every show you've rated, with your seat views.</div>
                </div>
              </div>
              <ConcertDiary userId="me" isOwn />
            </div>
          )}

          {/* Comparisons Tab */}
          {activeTab === 'comparisons' && (
            <div style={{ marginTop: '3rem' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                marginBottom: '1.5rem'
              }}>
                <div style={{
                  display: 'flex',
                  gap: '0.5rem'
                }}>
                  {['all', 'album', 'tour'].map((type) => (
                    <button
                      key={type}
                      onClick={() => setFilterType(type)}
                      style={{
                        padding: '0.5rem 1rem',
                        background: filterType === type ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '8px',
                        color: filterType === type ? '#ffffff' : 'rgba(255,255,255,0.6)',
                        fontSize: '0.875rem',
                        fontWeight: filterType === type ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        fontFamily: appleFontFamily,
                        textTransform: 'capitalize'
                      }}
                      onMouseEnter={(e) => {
                        if (filterType !== type) {
                          e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                          e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (filterType !== type) {
                          e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                          e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                        }
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {comparisons.length === 0 ? (
                <div style={{ 
                  padding: '6rem 2rem', 
                  textAlign: 'center'
                }}>
                  <div style={{
                    fontSize: '4rem',
                    marginBottom: '1.5rem',
                    opacity: 0.5
                  }}>
                    ⚖️
                  </div>
                  <p style={{ 
                    color: 'rgba(255,255,255,0.7)', 
                    fontSize: '1.125rem',
                    fontWeight: 500,
                    marginBottom: '0.5rem'
                  }}>
                    No comparisons yet
                  </p>
                  <p style={{ 
                    color: 'rgba(255,255,255,0.5)', 
                    fontSize: '0.9375rem',
                    marginBottom: '1.5rem'
                  }}>
                    Start comparing albums and tours to see your history here
                  </p>
                  <Link to="/compare" style={{ textDecoration: 'none' }}>
                    <button style={{
                      padding: '0.625rem 1.5rem',
                      background: 'rgba(255,255,255,0.12)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '0.9375rem',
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
                      Start Comparing
                    </button>
                  </Link>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                  gap: '1.5rem'
                }}>
                  {comparisons.map((comparison) => {
                    if (!comparison.item_a || !comparison.item_b) return null;
                    const winner = comparison.winner_id === comparison.item_a.id 
                      ? comparison.item_a 
                      : comparison.item_b;
                    return (
                      <Link
                        key={comparison.id}
                        to="/compare"
                        style={{ textDecoration: 'none' }}
                      >
                        <div style={{
                          background: 'rgba(255,255,255,0.06)',
                          backdropFilter: 'blur(20px)',
                          WebkitBackdropFilter: 'blur(20px)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '16px',
                          padding: '1.25rem',
                          cursor: 'pointer',
                          transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                          fontFamily: appleFontFamily
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                          e.currentTarget.style.transform = 'translateY(-4px)';
                          e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                        >
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginBottom: '1rem'
                          }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              background: comparison.item_type === 'album' 
                                ? 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)'
                                : 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#ffffff'
                            }}>
                              {comparison.item_type === 'album' ? 'Album' : 'Tour'}
                            </span>
                            <span style={{
                              color: 'rgba(255,255,255,0.5)',
                              fontSize: '0.8125rem',
                              fontWeight: 400
                            }}>
                              {formatDate(comparison.timestamp)}
                            </span>
                          </div>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            marginBottom: '0.75rem'
                          }}>
                            <div style={{ flex: 1 }}>
                              <div style={{
                                color: '#ffffff',
                                fontSize: '0.9375rem',
                                fontWeight: 500,
                                marginBottom: '0.25rem',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {getItemDisplayName(comparison.item_a, comparison.item_type)}
                              </div>
                              <div style={{
                                color: 'rgba(255,255,255,0.6)',
                                fontSize: '0.8125rem'
                              }}>
                                Score: {parseFloat(comparison.item_a.score).toFixed(2)}
                              </div>
                            </div>
                            <div style={{
                              color: 'rgba(255,255,255,0.4)',
                              fontSize: '0.875rem',
                              fontWeight: 600
                            }}>
                              VS
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{
                                color: '#ffffff',
                                fontSize: '0.9375rem',
                                fontWeight: 500,
                                marginBottom: '0.25rem',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {getItemDisplayName(comparison.item_b, comparison.item_type)}
                              </div>
                              <div style={{
                                color: 'rgba(255,255,255,0.6)',
                                fontSize: '0.8125rem'
                              }}>
                                Score: {parseFloat(comparison.item_b.score).toFixed(2)}
                              </div>
                            </div>
                          </div>
                          <div style={{
                            paddingTop: '0.75rem',
                            borderTop: '1px solid rgba(255,255,255,0.1)',
                            color: '#ffffff',
                            fontSize: '0.875rem',
                            fontWeight: 500
                          }}>
                            Winner: {getItemDisplayName(winner, comparison.item_type)}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Stats Tab */}
          {activeTab === 'stats' && stats && (
            <div style={{ marginTop: '3rem' }}>
              <h2 style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: '#ffffff',
                marginBottom: '2rem',
                letterSpacing: '-0.01em'
              }}>
                Your Statistics
              </h2>
              
              {/* Main Stats Grid */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', 
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                <div style={{
                  background: 'rgba(255,255,255,0.06)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div style={{
                    fontSize: '2.5rem',
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    marginBottom: '0.5rem'
                  }}>
                    {stats.totalVotes || stats.totalComparisons || 0}
                  </div>
                  <div style={{
                    color: 'rgba(255,255,255,0.6)',
                    fontSize: '0.9375rem',
                    fontWeight: 400
                  }}>
                    Total Votes
                  </div>
                </div>

                {stats.accuracy !== null && (
                  <div style={{
                    background: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '2.5rem',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #1DB954 0%, #1ed760 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      marginBottom: '0.5rem'
                    }}>
                      {stats.accuracy}%
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.6)',
                      fontSize: '0.9375rem',
                      fontWeight: 400
                    }}>
                      Accuracy
                    </div>
                  </div>
                )}

                {stats.recentComparisons !== undefined && (
                  <div style={{
                    background: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '2.5rem',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      marginBottom: '0.5rem'
                    }}>
                      {stats.recentComparisons}
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.6)',
                      fontSize: '0.9375rem',
                      fontWeight: 400
                    }}>
                      Last 7 Days
                    </div>
                  </div>
                )}

                {stats.totalComments !== undefined && (
                  <div style={{
                    background: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '2.5rem',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #ec4899 0%, #f97316 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      marginBottom: '0.5rem'
                    }}>
                      {stats.totalComments}
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.6)',
                      fontSize: '0.9375rem',
                      fontWeight: 400
                    }}>
                      Comments
                    </div>
                  </div>
                )}

                {stats.totalFavorites !== undefined && (
                  <div style={{
                    background: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '2.5rem',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #eab308 0%, #f59e0b 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      marginBottom: '0.5rem'
                    }}>
                      {stats.totalFavorites}
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.6)',
                      fontSize: '0.9375rem',
                      fontWeight: 400
                    }}>
                      Favorites
                    </div>
                  </div>
                )}

                {stats.avgVotesPerDay !== undefined && (
                  <div style={{
                    background: 'rgba(255,255,255,0.06)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '2.5rem',
                      fontWeight: 700,
                      color: '#ffffff',
                      marginBottom: '0.5rem'
                    }}>
                      {stats.avgVotesPerDay}
                    </div>
                    <div style={{
                      color: 'rgba(255,255,255,0.6)',
                      fontSize: '0.9375rem',
                      fontWeight: 400
                    }}>
                      Avg Votes/Day
                    </div>
                  </div>
                )}
              </div>

              {/* Breakdown */}
              <div style={{
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '16px',
                padding: '1.5rem',
                marginBottom: '2rem'
              }}>
                <h3 style={{
                  marginBottom: '1rem',
                  color: '#ffffff',
                  fontSize: '1.125rem',
                  fontWeight: 600
                }}>
                  Breakdown
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem'
                }}>
                  <div style={{ color: 'rgba(255,255,255,0.7)' }}>
                    <strong style={{ color: '#ffffff' }}>Album Comparisons:</strong> {stats.albumComparisons}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.7)' }}>
                    <strong style={{ color: '#ffffff' }}>Tour Comparisons:</strong> {stats.tourComparisons}
                  </div>
                  {stats.firstComparison && (
                    <div style={{ color: 'rgba(255,255,255,0.7)' }}>
                      <strong style={{ color: '#ffffff' }}>First Comparison:</strong> {formatDate(stats.firstComparison)}
                    </div>
                  )}
                  {stats.lastComparison && (
                    <div style={{ color: 'rgba(255,255,255,0.7)' }}>
                      <strong style={{ color: '#ffffff' }}>Last Comparison:</strong> {formatDate(stats.lastComparison)}
                    </div>
                  )}
                </div>
              </div>

              {/* Favorite Artists */}
              {stats.favoriteArtists && stats.favoriteArtists.length > 0 && (
                <div style={{
                  background: 'rgba(255,255,255,0.06)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '16px',
                  padding: '1.5rem'
                }}>
                  <h3 style={{
                    marginBottom: '1rem',
                    color: '#ffffff',
                    fontSize: '1.125rem',
                    fontWeight: 600
                  }}>
                    Your Favorite Artists
                  </h3>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem'
                  }}>
                    {stats.favoriteArtists.map((fav, index) => (
                      <div 
                        key={index}
                        style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          padding: '0.75rem',
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          borderRadius: '12px'
                        }}
                      >
                        <span style={{
                          fontWeight: 600,
                          color: '#ffffff',
                          fontSize: '0.9375rem'
                        }}>
                          {fav.artist}
                        </span>
                        <span style={{
                          color: 'rgba(255,255,255,0.6)',
                          fontSize: '0.875rem'
                        }}>
                          {fav.voteCount} votes
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Public concert diary for other users */}
      {!isOwnProfile && profileUser && (
        <div style={{ marginTop: '2.5rem', marginBottom: '2.5rem' }}>
          <div className="ec-section-header" style={{ marginBottom: '1rem' }}>
            <div>
              <h2 className="ec-section-title">Concerts</h2>
              <div className="ec-section-caption">Shows {profileUser.username} has attended and rated.</div>
            </div>
          </div>
          <ConcertDiary userId={userId} isOwn={false} username={profileUser.username} />
        </div>
      )}

      {/* Old sections - keep for non-own profiles or remove */}
      {!isOwnProfile && stats && (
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

      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default ProfilePage;

