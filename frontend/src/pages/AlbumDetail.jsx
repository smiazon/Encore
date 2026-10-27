import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { albumsAPI, recommendationsAPI } from '../utils/api';
import CommentsSection from '../components/CommentsSection';
import FavoriteButton from '../components/FavoriteButton';
import AdvancedRating from '../components/AdvancedRating';
import { generateSlug } from '../utils/slug';
import { shareItem } from '../utils/share';

function AlbumDetail() {
  const { slug } = useParams();
  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [showAdvancedRating, setShowAdvancedRating] = useState(false);

  useEffect(() => {
    fetchAlbum();
  }, [slug]);

  useEffect(() => {
    if (album) {
      fetchRecommendations();
    }
  }, [album]);

  const fetchAlbum = async () => {
    try {
      const response = await albumsAPI.getBySlug(slug);
      setAlbum(response.data);
    } catch (error) {
      console.error('Error fetching album:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (!album) return;
    try {
      setLoadingRecommendations(true);
      const response = await recommendationsAPI.getUsersWhoLiked(album.id, { 
        itemType: 'album', 
        limit: 6 
      });
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoadingRecommendations(false);
    }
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

  if (!album) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        Album not found
      </div>
    );
  }

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    return `${imageUrl}`;
  };

  return (
    <div style={{ 
      padding: '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      <Link 
        to="/home" 
        style={{ 
          marginBottom: '2rem', 
          display: 'inline-block',
          textDecoration: 'none',
          color: 'var(--text-secondary)',
          transition: 'var(--transition)'
        }}
        onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
        onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
      >
        ← Back to Home
      </Link>
      
      <div style={{ 
        display: 'flex', 
        gap: '3rem', 
        marginBottom: '3rem',
        flexWrap: 'wrap'
      }}>
        {getImageUrl(album.cover_image_url) ? (
          <div>
            <img
              src={getImageUrl(album.cover_image_url)}
              alt={`${album.name} cover`}
              style={{
                width: 'min(400px, 100%)',
                aspectRatio: '1',
                height: 'auto',
                objectFit: 'cover',
                borderRadius: 'var(--radius-xl)',
                border: '2px solid var(--border-color)',
                boxShadow: 'var(--shadow-lg)'
              }}
            />
          </div>
        ) : (
          <div
            style={{
              width: 'min(400px, 100%)',
              aspectRatio: '1',
              height: 'auto',
              background: 'var(--gradient-green)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '6rem',
              boxShadow: 'var(--shadow-lg)'
            }}
          >
            🎵
          </div>
        )}
        <div style={{ flex: 1, minWidth: '300px' }}>
          <h1 style={{
            fontSize: 'clamp(2rem, 7vw, 3rem)',
            fontWeight: 'bold',
            marginBottom: '0.5rem',
            background: 'var(--gradient-green)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            {album.name}
          </h1>
          <h2 style={{
            fontSize: '1.5rem',
            color: 'var(--text-secondary)',
            marginBottom: '2rem',
            fontWeight: 500
          }}>
            {album.artist}
          </h2>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '1rem'
            }}>
              <div>
                <div style={{ 
                  color: 'var(--text-tertiary)',
                  fontSize: '0.875rem',
                  marginBottom: '0.25rem'
                }}>
                  Release Year
                </div>
                <div style={{ 
                  color: 'var(--text-primary)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold'
                }}>
                  {album.release_year}
                </div>
              </div>
              <div>
                <div style={{ 
                  color: 'var(--text-tertiary)',
                  fontSize: '0.875rem',
                  marginBottom: '0.25rem'
                }}>
                  Score
                </div>
                <div style={{
                  background: 'var(--gradient-green)',
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                  color: 'var(--text-primary)',
                  display: 'inline-block'
                }}>
                  {parseFloat(album.score).toFixed(0)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ 
        marginBottom: '3rem',
        display: 'flex', 
        gap: '1rem', 
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <Link to="/compare">
          <button>Compare This Album</button>
        </Link>
        <button
          onClick={() => setShowAdvancedRating(true)}
          style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--gradient-purple)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            fontWeight: 600,
            transition: 'var(--transition)'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = 'none';
          }}
        >
          Advanced Rating
        </button>
        <FavoriteButton itemId={album.id} itemType="album" />
        <button
          onClick={() => shareItem(album, 'album')}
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

      {showAdvancedRating && (
        <AdvancedRating 
          album={album} 
          onClose={() => setShowAdvancedRating(false)} 
        />
      )}

      {/* Users who liked this also liked */}
      {recommendations.length > 0 && (
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={{
            fontSize: '1.75rem',
            marginBottom: '1rem',
            background: 'var(--gradient-purple)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            fontWeight: 'bold'
          }}>
            Users who liked this also liked
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '1.5rem'
          }}>
            {recommendations.map((rec) => {
              const recSlug = rec.slug || generateSlug(rec.artist, rec.name);
              return (
                <Link
                  key={rec.id}
                  to={`/albums/${recSlug}`}
                  style={{ textDecoration: 'none', display: 'block' }}
                >
                  <div className="card" style={{ 
                    padding: '1rem', 
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  >
                    {getImageUrl(rec.cover_image_url) ? (
                      <img
                        src={getImageUrl(rec.cover_image_url)}
                        alt={rec.name}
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
                          fontSize: '2.5rem'
                        }}
                      >
                        🎵
                      </div>
                    )}
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '0.9rem' }}>
                      {rec.name}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                      {rec.artist}
                    </div>
                    <div style={{
                      background: 'var(--gradient-green)',
                      padding: '0.25rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                      color: 'var(--text-primary)',
                      display: 'inline-block'
                    }}>
                      {parseFloat(rec.score).toFixed(0)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <CommentsSection itemId={album.id} itemType="album" />
    </div>
  );
}

export default AlbumDetail;

