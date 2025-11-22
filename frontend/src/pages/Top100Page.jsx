import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { albumsAPI, toursAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';

function Top100Page() {
  const [itemType, setItemType] = useState('album'); // 'album' or 'tour'
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTopItems();
  }, [itemType]);

  const fetchTopItems = async () => {
    try {
      setLoading(true);
      const response = itemType === 'album' 
        ? await albumsAPI.getAll({ sort: 'score', order: 'desc', limit: 100 })
        : await toursAPI.getAll({ sort: 'score', order: 'desc', limit: 100 });
      
      // Handle new response format with cursor pagination
      const itemsData = response.data.items || response.data;
      setItems(itemsData);
    } catch (error) {
      console.error('Error fetching top items:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    return `http://localhost:3001${imageUrl}`;
  };

  const formatScore = (score) => {
    return parseFloat(score).toFixed(1);
  };

  const formatDate = (item) => {
    if (itemType === 'album') {
      return item.release_year || 'N/A';
    } else {
      if (item.year_start === item.year_end) {
        return item.year_start || 'N/A';
      }
      return `${item.year_start || 'N/A'} - ${item.year_end || 'N/A'}`;
    }
  };

  return (
    <div style={{
      padding: '3rem 2rem',
      minHeight: 'calc(100vh - 80px)',
      background: 'linear-gradient(to right, #040418 0%, #080810 25%, #000000 50%, #120404 75%, #080000 100%)'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ 
          marginBottom: '2rem',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '3.5rem',
            fontWeight: 'bold',
            marginBottom: '1rem'
          }}>
            <span className="encore-logo" style={{ display: 'inline-block' }}>
              ENCORE'S
            </span>{' '}
            <span style={{ color: 'var(--text-primary)' }}>
              Top 100 {itemType === 'album' ? 'Albums' : 'Tours'}
            </span>
          </h1>
          <p style={{ 
            color: 'var(--text-primary)', 
            fontSize: '1.3rem',
            fontWeight: 400
          }}>
            The greatest {itemType === 'album' ? 'albums' : 'tours'} of all time, ranked by community votes
          </p>
        </div>

        {/* Toggle Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <button
            onClick={() => setItemType('album')}
            style={{
              padding: '0.75rem 2rem',
              fontSize: '1rem',
              fontWeight: 600,
              background: itemType === 'album' ? 'var(--gradient-blue)' : 'rgba(24, 24, 24, 0.4)',
              backdropFilter: 'blur(10px)',
              border: `2px solid ${itemType === 'album' ? 'var(--accent-blue)' : 'rgba(42, 42, 42, 0.5)'}`,
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => {
              if (itemType !== 'album') {
                e.target.style.background = 'rgba(40, 40, 40, 0.6)';
                e.target.style.borderColor = 'var(--accent-blue)';
              }
            }}
            onMouseLeave={(e) => {
              if (itemType !== 'album') {
                e.target.style.background = 'rgba(24, 24, 24, 0.4)';
                e.target.style.borderColor = 'rgba(42, 42, 42, 0.5)';
              }
            }}
          >
            Albums
          </button>
          <button
            onClick={() => setItemType('tour')}
            style={{
              padding: '0.75rem 2rem',
              fontSize: '1rem',
              fontWeight: 600,
              background: itemType === 'tour' ? 'var(--gradient-purple)' : 'rgba(24, 24, 24, 0.4)',
              backdropFilter: 'blur(10px)',
              border: `2px solid ${itemType === 'tour' ? 'var(--accent-pink)' : 'rgba(42, 42, 42, 0.5)'}`,
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => {
              if (itemType !== 'tour') {
                e.target.style.background = 'rgba(40, 40, 40, 0.6)';
                e.target.style.borderColor = 'var(--accent-pink)';
              }
            }}
            onMouseLeave={(e) => {
              if (itemType !== 'tour') {
                e.target.style.background = 'rgba(24, 24, 24, 0.4)';
                e.target.style.borderColor = 'rgba(42, 42, 42, 0.5)';
              }
            }}
          >
            Tours
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div style={{
            padding: '4rem',
            textAlign: 'center',
            color: 'var(--text-secondary)'
          }}>
            Loading top {itemType === 'album' ? 'albums' : 'tours'}...
          </div>
        ) : items.length === 0 ? (
          <div className="card" style={{
            padding: '3rem',
            textAlign: 'center',
            background: 'rgba(30, 30, 30, 0.3)',
            backdropFilter: 'blur(10px)'
          }}>
            <p style={{ color: 'var(--text-secondary)' }}>
              No {itemType === 'album' ? 'albums' : 'tours'} found.
            </p>
          </div>
        ) : (
          /* Ranked List */
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            {items.map((item, index) => {
              const rank = index + 1;
              const slug = item.slug || generateSlug(item.artist, item.name);
              const linkPath = itemType === 'album' ? `/albums/${slug}` : `/tours/${slug}`;
              
              return (
                <Link
                  key={item.id}
                  to={linkPath}
                  style={{ textDecoration: 'none' }}
                >
                  <div className="card" style={{
                    padding: '1rem 1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.5rem',
                    background: 'rgba(30, 30, 30, 0.3)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(42, 42, 42, 0.5)',
                    borderRadius: 'var(--radius-md)',
                    transition: 'var(--transition)',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(40, 40, 40, 0.5)';
                    e.currentTarget.style.borderColor = 'var(--accent-green)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(30, 30, 30, 0.3)';
                    e.currentTarget.style.borderColor = 'rgba(42, 42, 42, 0.5)';
                    e.currentTarget.style.transform = 'translateX(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  >
                    {/* Rank Number */}
                    <div style={{
                      fontSize: '1.5rem',
                      fontWeight: 'bold',
                      color: 'var(--text-tertiary)',
                      minWidth: '40px',
                      textAlign: 'center'
                    }}>
                      {rank}
                    </div>

                    {/* Album/Tour Art */}
                    {getImageUrl(item.cover_image_url) ? (
                      <img
                        src={getImageUrl(item.cover_image_url)}
                        alt={item.name}
                        style={{
                          width: '80px',
                          height: '80px',
                          objectFit: 'cover',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          flexShrink: 0
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '80px',
                        height: '80px',
                        background: 'var(--bg-secondary)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-tertiary)',
                        fontSize: '0.75rem',
                        flexShrink: 0
                      }}>
                        No Image
                      </div>
                    )}

                    {/* Album/Tour Info */}
                    <div style={{
                      flex: 1,
                      minWidth: 0
                    }}>
                      <h3 style={{
                        fontSize: '1.1rem',
                        fontWeight: 'bold',
                        color: 'var(--text-primary)',
                        marginBottom: '0.25rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {item.name}
                      </h3>
                      <p style={{
                        color: 'var(--text-secondary)',
                        fontSize: '0.9rem',
                        marginBottom: '0.25rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {item.artist}
                      </p>
                      <p style={{
                        color: 'var(--text-tertiary)',
                        fontSize: '0.85rem'
                      }}>
                        {formatDate(item)}
                      </p>
                    </div>

                    {/* Score */}
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      minWidth: '100px'
                    }}>
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 'bold',
                        background: 'var(--gradient-green)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text'
                      }}>
                        {formatScore(item.score)}
                      </div>
                      <div style={{
                        color: 'var(--text-tertiary)',
                        fontSize: '0.75rem',
                        marginTop: '0.25rem'
                      }}>
                        ELO Rating
                      </div>
                    </div>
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

export default Top100Page;

