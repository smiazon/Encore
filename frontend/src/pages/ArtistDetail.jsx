import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { albumsAPI, toursAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';

function ArtistDetail() {
  const { artistName } = useParams();
  const decodedArtistName = decodeURIComponent(artistName);
  const [albums, setAlbums] = useState([]);
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

  useEffect(() => {
    fetchAlbums();
  }, [decodedArtistName]);

  const fetchAlbums = async () => {
    try {
      setLoading(true);
      // Tours by this artist (exact match), best score first
      try {
        const toursResponse = await toursAPI.getAll({ artist: decodedArtistName, limit: 100 });
        const toursData = toursResponse.data.items || toursResponse.data || [];
        setTours(
          (Array.isArray(toursData) ? toursData : [])
            .filter(tour => tour.artist && tour.artist.toLowerCase() === decodedArtistName.toLowerCase())
            .sort((a, b) => parseFloat(b.score || 0) - parseFloat(a.score || 0))
        );
      } catch (tourError) {
        console.error('Error fetching tours:', tourError);
      }
      const response = await albumsAPI.getAll({ search: decodedArtistName });
      const albumsData = response.data.items || response.data || [];
      // Filter to only albums by this exact artist (case-insensitive)
      const filteredAlbums = Array.isArray(albumsData) 
        ? albumsData.filter(album => 
            album.artist && album.artist.toLowerCase() === decodedArtistName.toLowerCase()
          )
        : [];
      setAlbums(filteredAlbums);
    } catch (error) {
      console.error('Error fetching albums:', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    return `${imageUrl}`;
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '4rem 2rem', 
        textAlign: 'center',
        color: 'rgba(255,255,255,0.7)',
        minHeight: 'calc(100vh - 80px)',
        fontFamily: appleFontFamily
      }}>
        <div style={{
          display: 'inline-block',
          width: '40px',
          height: '40px',
          border: '3px solid rgba(255,255,255,0.2)',
          borderTop: '3px solid rgba(255,255,255,0.8)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
          marginBottom: '1.5rem'
        }} />
        <p style={{ fontSize: '1.125rem', fontWeight: 500, letterSpacing: '-0.01em' }}>
          Loading...
        </p>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)',
      fontFamily: appleFontFamily
    }}>
      <Link 
        to="/search" 
        style={{ 
          marginBottom: '2rem', 
          display: 'inline-block',
          textDecoration: 'none',
          color: 'rgba(255,255,255,0.6)',
          fontSize: '1rem',
          fontWeight: 500,
          transition: 'all 0.2s ease',
          letterSpacing: '-0.01em'
        }}
        onMouseEnter={(e) => {
          e.target.style.color = '#ffffff';
          e.target.style.transform = 'translateX(-4px)';
        }}
        onMouseLeave={(e) => {
          e.target.style.color = 'rgba(255,255,255,0.6)';
          e.target.style.transform = 'translateX(0)';
        }}
      >
        ← Back to Search
      </Link>

      {/* Artist Header */}
      {(albums.length > 0 || tours.length > 0) && (
        <div style={{ marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: '4.5rem',
            fontWeight: 700,
            marginBottom: '1rem',
            color: '#ffffff',
            letterSpacing: '-0.04em',
            lineHeight: '1.1'
          }}>
            {decodedArtistName}
          </h1>
          <p style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: '1.25rem',
            fontWeight: 400,
            letterSpacing: '-0.01em'
          }}>
            {[
              albums.length > 0 && `${albums.length} ${albums.length === 1 ? 'Album' : 'Albums'}`,
              tours.length > 0 && `${tours.length} ${tours.length === 1 ? 'Tour' : 'Tours'}`
            ].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}

      {/* Error Page - Artist Not Found */}
      {albums.length === 0 && tours.length === 0 && !loading && (
        <div style={{ 
          padding: '8rem 2rem', 
          textAlign: 'center',
          fontFamily: appleFontFamily,
          maxWidth: '600px',
          margin: '0 auto'
        }}>
          <div style={{
            fontSize: '6rem',
            marginBottom: '2rem',
            opacity: 0.6,
            lineHeight: '1'
          }}>
            🎤
          </div>
          <h1 style={{
            fontSize: '3.5rem',
            fontWeight: 700,
            marginBottom: '1rem',
            color: '#ffffff',
            letterSpacing: '-0.04em',
            lineHeight: '1.1'
          }}>
            Artist Not Found
          </h1>
          <p style={{ 
            color: 'rgba(255,255,255,0.7)', 
            fontSize: '1.25rem',
            fontWeight: 500,
            letterSpacing: '-0.01em',
            marginBottom: '0.5rem',
            lineHeight: '1.5'
          }}>
            We couldn't find any albums or tours by "{decodedArtistName}" in our database.
          </p>
          <p style={{ 
            color: 'rgba(255,255,255,0.5)', 
            fontSize: '1rem',
            fontWeight: 400,
            marginBottom: '2.5rem',
            lineHeight: '1.5'
          }}>
            Try searching for a different artist or check your spelling.
          </p>
          <Link
            to="/search"
            style={{
              display: 'inline-block',
              padding: '0.875rem 2rem',
              background: 'rgba(255,255,255,0.12)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '12px',
              color: '#ffffff',
              fontSize: '1rem',
              fontWeight: 600,
              textDecoration: 'none',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
              letterSpacing: '-0.01em'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            Back to Search
          </Link>
        </div>
      )}

      {/* Tours */}
      {tours.length > 0 && (
        <div style={{ marginBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.03em' }}>
              Tours
            </h2>
            {tours.length >= 2 && (
              <Link to={`/compare?type=tour&artist=${encodeURIComponent(decodedArtistName)}`} style={{ textDecoration: 'none' }}>
                <button style={{ padding: '0.75rem 1.5rem' }}>Rank the Tours</button>
              </Link>
            )}
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.75rem'
          }}>
            {tours.map((tour, index) => {
              const slug = tour.slug || generateSlug(tour.artist, tour.name);
              const years = tour.year_start === tour.year_end ? tour.year_start : `${tour.year_start} - ${tour.year_end}`;
              return (
                <Link key={tour.id} to={`/tours/${slug}`} style={{ textDecoration: 'none' }}>
                  <div
                    style={{ cursor: 'pointer', transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)', fontFamily: appleFontFamily }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-8px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <div style={{
                      position: 'relative',
                      marginBottom: '1rem',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      aspectRatio: '16 / 9',
                      background: 'rgba(255,255,255,0.05)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4)'
                    }}>
                      {getImageUrl(tour.cover_image_url) ? (
                        <img
                          src={getImageUrl(tour.cover_image_url)}
                          alt={tour.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          background: 'var(--gradient-purple)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '3rem'
                        }}>
                          🎤
                        </div>
                      )}
                      <div style={{
                        position: 'absolute',
                        top: '0.75rem',
                        left: '0.75rem',
                        background: 'rgba(0,0,0,0.65)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        borderRadius: '999px',
                        padding: '0.25rem 0.75rem',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        color: '#ffffff'
                      }}>
                        #{index + 1}
                      </div>
                    </div>
                    <div style={{
                      fontWeight: 600,
                      color: '#ffffff',
                      marginBottom: '0.375rem',
                      fontSize: '1rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      letterSpacing: '-0.01em'
                    }}>
                      {tour.name}
                    </div>
                    <div style={{ fontSize: '0.9375rem', color: 'rgba(255,255,255,0.5)' }}>
                      {years}{tour.region ? ` · ${tour.region}` : ''}
                    </div>
                    {tour.score && (
                      <div style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.5)', fontWeight: 500, marginTop: '0.25rem' }}>
                        Score: {parseFloat(tour.score).toFixed(0)}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
          {albums.length > 0 && (
            <h2 style={{ fontSize: '2rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.03em', marginTop: '3rem' }}>
              Albums
            </h2>
          )}
        </div>
      )}

      {/* Albums Grid */}
      {albums.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '1.75rem',
          marginBottom: '3rem'
        }}>
          {albums.map((album) => {
            const slug = album.slug || generateSlug(album.artist, album.name);
            return (
              <Link 
                key={album.id} 
                to={`/albums/${slug}`} 
                style={{ textDecoration: 'none' }}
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
                    marginBottom: '1rem',
                    borderRadius: '12px',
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
                        fontSize: '4rem'
                      }}>
                        🎵
                      </div>
                    )}
                  </div>
                  <div style={{ 
                    fontWeight: 600, 
                    color: '#ffffff', 
                    marginBottom: '0.375rem',
                    fontSize: '1rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    letterSpacing: '-0.01em',
                    lineHeight: '1.3'
                  }}>
                    {album.name}
                  </div>
                  {album.release_year && (
                    <div style={{ 
                      fontSize: '0.9375rem', 
                      color: 'rgba(255,255,255,0.5)',
                      fontWeight: 400,
                      letterSpacing: '-0.005em'
                    }}>
                      {album.release_year}
                    </div>
                  )}
                  {album.score && (
                    <div style={{ 
                      fontSize: '0.875rem', 
                      color: 'rgba(255,255,255,0.5)',
                      fontWeight: 500,
                      marginTop: '0.25rem'
                    }}>
                      Score: {parseFloat(album.score).toFixed(0)}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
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

export default ArtistDetail;

