import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toursAPI, recommendationsAPI } from '../utils/api';
import CommentsSection from '../components/CommentsSection';
import FavoriteButton from '../components/FavoriteButton';
import TourAdvancedRating from '../components/TourAdvancedRating';
import { generateSlug } from '../utils/slug';
import { shareItem } from '../utils/share';

function TourDetail() {
  const { slug } = useParams();
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [showAdvancedRating, setShowAdvancedRating] = useState(false);

  useEffect(() => {
    fetchTour();
  }, [slug]);

  useEffect(() => {
    if (tour) {
      fetchRecommendations();
    }
  }, [tour]);

  const fetchTour = async () => {
    try {
      const response = await toursAPI.getBySlug(slug);
      setTour(response.data);
    } catch (error) {
      console.error('Error fetching tour:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (!tour) return;
    try {
      setLoadingRecommendations(true);
      const response = await recommendationsAPI.getUsersWhoLiked(tour.id, { 
        itemType: 'tour', 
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

  if (!tour) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'var(--text-secondary)',
        minHeight: 'calc(100vh - 80px)'
      }}>
        Tour not found
      </div>
    );
  }

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    return `http://localhost:3001${imageUrl}`;
  };

  const yearRange = tour.year_start === tour.year_end 
    ? tour.year_start 
    : `${tour.year_start} - ${tour.year_end}`;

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
        {getImageUrl(tour.cover_image_url) ? (
          <div>
            <img
              src={getImageUrl(tour.cover_image_url)}
              alt={`${tour.name} cover`}
              style={{
                width: '400px',
                height: '400px',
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
              width: '400px',
              height: '400px',
              background: 'var(--gradient-purple)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '6rem',
              boxShadow: 'var(--shadow-lg)'
            }}
          >
            🎤
          </div>
        )}
        <div style={{ flex: 1, minWidth: '300px' }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 'bold',
            marginBottom: '0.5rem',
            background: 'var(--gradient-purple)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            {tour.name}
          </h1>
          <h2 style={{
            fontSize: '1.5rem',
            color: 'var(--text-secondary)',
            marginBottom: '2rem',
            fontWeight: 500
          }}>
            {tour.artist}
          </h2>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '1rem',
              marginBottom: tour.description ? '1rem' : '0'
            }}>
              <div>
                <div style={{ 
                  color: 'var(--text-tertiary)',
                  fontSize: '0.875rem',
                  marginBottom: '0.25rem'
                }}>
                  Years
                </div>
                <div style={{ 
                  color: 'var(--text-primary)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold'
                }}>
                  {yearRange}
                </div>
              </div>
              <div>
                <div style={{ 
                  color: 'var(--text-tertiary)',
                  fontSize: '0.875rem',
                  marginBottom: '0.25rem'
                }}>
                  Region
                </div>
                <div style={{ 
                  color: 'var(--text-primary)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold'
                }}>
                  {tour.region || 'Global'}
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
                  background: 'var(--gradient-purple)',
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                  color: 'var(--text-primary)',
                  display: 'inline-block'
                }}>
                  {parseFloat(tour.score).toFixed(0)}
                </div>
              </div>
            </div>
            {tour.description && (
              <div style={{
                marginTop: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-color)'
              }}>
                <div style={{ 
                  color: 'var(--text-tertiary)',
                  fontSize: '0.875rem',
                  marginBottom: '0.5rem'
                }}>
                  Description
                </div>
                <div style={{ 
                  color: 'var(--text-secondary)',
                  lineHeight: '1.6'
                }}>
                  {tour.description}
                </div>
              </div>
            )}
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
          <button>Compare This Tour</button>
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
        <FavoriteButton itemId={tour.id} itemType="tour" />
        <button
          onClick={() => shareItem(tour, 'tour')}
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
            setShowAdvancedRating(false);
          }
        }}
        >
          <div 
            className="card" 
            style={{
              padding: '1.5rem',
              maxWidth: '90vw',
              maxHeight: '90vh',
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
              <h2 style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                background: 'var(--gradient-purple)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                Advanced Rating: {tour.name}
              </h2>
              <button
                onClick={() => setShowAdvancedRating(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'var(--bg-hover)';
                  e.target.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = 'var(--text-secondary)';
                }}
              >
                ×
              </button>
            </div>
            <TourAdvancedRating 
              tour={tour} 
              onClose={() => setShowAdvancedRating(false)} 
            />
          </div>
        </div>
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
              const yearRange = rec.year_start === rec.year_end 
                ? rec.year_start 
                : `${rec.year_start} - ${rec.year_end}`;
              return (
                <Link
                  key={rec.id}
                  to={`/tours/${recSlug}`}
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
                          aspectRatio: '16/9',
                          objectFit: 'cover',
                          borderRadius: 'var(--radius-md)',
                          marginBottom: '0.75rem'
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          aspectRatio: '16/9',
                          background: 'var(--gradient-purple)',
                          borderRadius: 'var(--radius-md)',
                          marginBottom: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '2.5rem'
                        }}
                      >
                        🎤
                      </div>
                    )}
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '0.9rem' }}>
                      {rec.name}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                      {rec.artist}
                    </div>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                      {yearRange}
                    </div>
                    <div style={{
                      background: 'var(--gradient-purple)',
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

      <CommentsSection itemId={tour.id} itemType="tour" />
    </div>
  );
}

export default TourDetail;

