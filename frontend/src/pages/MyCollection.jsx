import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getUser } from '../utils/auth';
import { favoritesAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';

function MyCollection() {
  const navigate = useNavigate();
  const user = getUser();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // 'all', 'album', 'tour'

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchFavorites();
  }, [filterType]);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const params = filterType === 'all' ? {} : { item_type: filterType };
      const response = await favoritesAPI.getFavorites(params);
      setFavorites(response.data);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (itemId, itemType) => {
    if (!window.confirm('Remove from your collection?')) {
      return;
    }

    try {
      await favoritesAPI.removeFavorite(itemId, itemType);
      await fetchFavorites(); // Refresh the list
    } catch (error) {
      console.error('Error removing favorite:', error);
      alert('Error removing favorite. Please try again.');
    }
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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

  const albums = favorites.filter(fav => fav.item_type === 'album');
  const tours = favorites.filter(fav => fav.item_type === 'tour');

  return (
    <div style={{ 
      padding: '3rem 2rem', 
      maxWidth: '1200px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      <h1 style={{
        fontSize: '2.5rem',
        fontWeight: 'bold',
        marginBottom: '0.5rem',
        background: 'var(--gradient-purple)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        My Collection
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
        Your favorite albums and tours
      </p>

      {/* Filter */}
      <div style={{ marginTop: '2rem', marginBottom: '1rem' }}>
        <label style={{ marginRight: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>Filter:</label>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{ padding: '0.5rem 1rem', fontSize: '1rem' }}
        >
          <option value="all">All ({favorites.length})</option>
          <option value="album">Albums ({albums.length})</option>
          <option value="tour">Tours ({tours.length})</option>
        </select>
      </div>

      {favorites.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', marginTop: '2rem' }}>
          <p style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Your collection is empty</p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            Start exploring albums and tours, then add them to your favorites!
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link to="/home">
              <button style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}>Browse Albums</button>
            </Link>
            <Link to="/search">
              <button style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}>Search</button>
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {/* Albums Section */}
          {(filterType === 'all' || filterType === 'album') && albums.length > 0 && (
            <div style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Favorite Albums ({albums.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                {albums.map((favorite) => (
                  <div
                    key={favorite.id}
                    className="card"
                    style={{
                      padding: '1.5rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <Link 
                        to={getItemLink(favorite.item, favorite.item_type)}
                        style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
                      >
                        <strong style={{ fontSize: '1.1rem' }}>{favorite.item.name}</strong>
                        <div style={{ marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                          {favorite.item.artist} • {favorite.item.release_year}
                        </div>
                        <div style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                          Score: {parseFloat(favorite.item.score).toFixed(2)} • Added {formatDate(favorite.created_at)}
                        </div>
                      </Link>
                    </div>
                    <button
                      onClick={() => handleRemoveFavorite(favorite.item.id, favorite.item_type)}
                      className="danger"
                      style={{
                        padding: '0.5rem 1rem',
                        fontSize: '0.875rem'
                      }}
                      title="Remove from collection"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tours Section */}
          {(filterType === 'all' || filterType === 'tour') && tours.length > 0 && (
            <div>
              <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Favorite Tours ({tours.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                {tours.map((favorite) => {
                  const yearRange = favorite.item.year_start === favorite.item.year_end 
                    ? favorite.item.year_start 
                    : `${favorite.item.year_start} - ${favorite.item.year_end}`;
                  return (
                    <div
                      key={favorite.id}
                      className="card"
                      style={{
                        padding: '1.5rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <Link 
                          to={getItemLink(favorite.item, favorite.item_type)}
                          style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
                        >
                          <strong style={{ fontSize: '1.1rem' }}>{favorite.item.name}</strong>
                          <div style={{ marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                            {favorite.item.artist} • {yearRange}
                          </div>
                          <div style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                            Score: {parseFloat(favorite.item.score).toFixed(2)} • Region: {favorite.item.region || 'N/A'} • Added {formatDate(favorite.created_at)}
                          </div>
                        </Link>
                      </div>
                      <button
                        onClick={() => handleRemoveFavorite(favorite.item.id, favorite.item_type)}
                        className="danger"
                        style={{
                          padding: '0.5rem 1rem',
                          fontSize: '0.875rem'
                        }}
                        title="Remove from collection"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MyCollection;

