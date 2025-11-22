import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { albumsAPI, toursAPI, usersAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';
import { getUser } from '../utils/auth';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Search state
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [itemType, setItemType] = useState(searchParams.get('type') || 'all');
  const [artist, setArtist] = useState(searchParams.get('artist') || '');
  const [year, setYear] = useState(searchParams.get('year') || '');
  const [region, setRegion] = useState(searchParams.get('region') || '');
  const [minScore, setMinScore] = useState(searchParams.get('min_score') || '');
  const [maxScore, setMaxScore] = useState(searchParams.get('max_score') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'score');
  const [order, setOrder] = useState(searchParams.get('order') || 'desc');

  // Auto-search when query param changes
  useEffect(() => {
    const queryParam = searchParams.get('q');
    if (queryParam && queryParam.trim().length > 0) {
      if (queryParam !== searchTerm) {
        setSearchTerm(queryParam);
      }
      performSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Results state
  const [albums, setAlbums] = useState([]);
  const [tours, setTours] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const currentUser = getUser();

  // Build query params object
  const buildQueryParams = () => {
    const params = {};
    if (searchTerm) params.search = searchTerm;
    if (artist) params.artist = artist;
    if (year) params.year = year;
    if (region && itemType !== 'album') params.region = region;
    if (minScore) params.min_score = minScore;
    if (maxScore) params.max_score = maxScore;
    params.sort = sort;
    params.order = order;
    params.limit = 100;
    return params;
  };

  // Perform search
  const performSearch = async () => {
    if (!searchTerm || !searchTerm.trim()) {
      return;
    }
    
    setLoading(true);
    setHasSearched(true);
    
    try {
      const queryParams = buildQueryParams();
      
      // Update URL params
      const newParams = new URLSearchParams();
      if (searchTerm) newParams.set('q', searchTerm);
      if (itemType !== 'all') newParams.set('type', itemType);
      if (artist) newParams.set('artist', artist);
      if (year) newParams.set('year', year);
      if (region && itemType !== 'album') newParams.set('region', region);
      if (minScore) newParams.set('min_score', minScore);
      if (maxScore) newParams.set('max_score', maxScore);
      newParams.set('sort', sort);
      newParams.set('order', order);
      setSearchParams(newParams);

      // Fetch results based on item type
      if (itemType === 'all' || itemType === 'album') {
        const albumsRes = await albumsAPI.getAll(queryParams);
        // Handle new response format with cursor pagination
        setAlbums(albumsRes.data.items || albumsRes.data);
      } else {
        setAlbums([]);
      }

      if (itemType === 'all' || itemType === 'tour') {
        const toursRes = await toursAPI.getAll(queryParams);
        // Handle new response format with cursor pagination
        setTours(toursRes.data.items || toursRes.data);
      } else {
        setTours([]);
      }

      // Search users if search term exists
      if (searchTerm && searchTerm.trim().length > 0) {
        try {
          const usersRes = await usersAPI.search({ q: searchTerm, limit: 20 });
          setUsers(usersRes.data.users || []);
        } catch (err) {
          console.error('Error searching users:', err);
          setUsers([]);
        }
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();
    performSearch();
  };

  // Clear filters
  const clearFilters = () => {
    setSearchTerm('');
    setArtist('');
    setYear('');
    setRegion('');
    setMinScore('');
    setMaxScore('');
    setSort('score');
    setOrder('desc');
    setSearchParams({});
    setAlbums([]);
    setTours([]);
    setUsers([]);
    setHasSearched(false);
  };

  // Check if any filters are active
  const hasFilters = searchTerm || artist || year || region || minScore || maxScore;

  const totalResults = albums.length + tours.length + users.length;

  return (
    <div style={{ 
      padding: '3rem 2rem', 
      maxWidth: '1200px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      {searchTerm ? (
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          marginBottom: '2rem',
          background: 'var(--gradient-green)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          Search Results for "{searchTerm}"
        </h1>
      ) : (
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          marginBottom: '0.5rem',
          background: 'var(--gradient-green)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          Search
        </h1>
      )}

      {/* Search Form - Simplified */}
      {!searchTerm && (
        <form onSubmit={handleSubmit} className="card" style={{ marginTop: '2rem', padding: '2rem' }}>
          {/* Search Bar */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Search
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search albums, artists, tours and users..."
              style={{ width: '100%', padding: '0.75rem', fontSize: '1rem' }}
            />
          </div>

        {/* Filters Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          {/* Item Type */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Type
            </label>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              style={{ width: '100%', padding: '0.75rem' }}
            >
              <option value="all">All</option>
              <option value="album">Albums</option>
              <option value="tour">Tours</option>
            </select>
          </div>

          {/* Artist */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Artist
            </label>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Filter by artist..."
              style={{ width: '100%', padding: '0.75rem' }}
            />
          </div>

          {/* Year */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Year
            </label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Filter by year..."
              style={{ width: '100%', padding: '0.75rem' }}
            />
          </div>

          {/* Region (only for tours) */}
          {itemType !== 'album' && (
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                Region
              </label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Filter by region..."
                style={{ width: '100%', padding: '0.75rem' }}
              />
            </div>
          )}
        </div>

        {/* Score Range */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Min Score
            </label>
            <input
              type="number"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              placeholder="Minimum score..."
              step="0.01"
              style={{ width: '100%', padding: '0.75rem' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Max Score
            </label>
            <input
              type="number"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              placeholder="Maximum score..."
              step="0.01"
              style={{ width: '100%', padding: '0.75rem' }}
            />
          </div>
        </div>

        {/* Sort Options */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Sort By
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{ width: '100%', padding: '0.75rem' }}
            >
              <option value="score">Score</option>
              {itemType !== 'tour' && <option value="release_year">Release Year</option>}
              {itemType !== 'album' && <option value="year_start">Start Year</option>}
              <option value="name">Name</option>
              <option value="artist">Artist</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              Order
            </label>
            <select
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              style={{ width: '100%', padding: '0.75rem' }}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.75rem 2rem',
              fontSize: '0.875rem'
            }}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="secondary"
              style={{
                padding: '0.75rem 2rem',
                fontSize: '0.875rem'
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </form>
      )}

      {/* Results */}
      {hasSearched && (
        <div style={{ marginTop: '2rem' }}>
          <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: 'var(--text-primary)' }}>Results ({totalResults} found)</h2>
          </div>

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
          ) : totalResults === 0 ? (
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>No results found. Try adjusting your search criteria.</p>
            </div>
          ) : (
            <>
              {/* Albums Results */}
              {(itemType === 'all' || itemType === 'album') && albums.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Albums ({albums.length})</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {albums.map((album) => {
                      const slug = album.slug || generateSlug(album.artist, album.name);
                      return (
                      <Link 
                        key={album.id} 
                        to={`/albums/${slug}`} 
                        style={{ textDecoration: 'none' }}
                      >
                        <div className="card" style={{ padding: '1rem', cursor: 'pointer' }}>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>{album.name}</strong>
                          <div style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                            by {album.artist}
                          </div>
                          <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                            Year: {album.release_year} | Score: {parseFloat(album.score).toFixed(2)}
                          </div>
                        </div>
                      </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tours Results */}
              {(itemType === 'all' || itemType === 'tour') && tours.length > 0 && (
                <div>
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Tours ({tours.length})</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {tours.map((tour) => {
                      const yearRange = tour.year_start === tour.year_end 
                        ? tour.year_start 
                        : `${tour.year_start} - ${tour.year_end}`;
                      const slug = tour.slug || generateSlug(tour.artist, tour.name);
                      return (
                        <Link 
                          key={tour.id} 
                          to={`/tours/${slug}`} 
                          style={{ textDecoration: 'none' }}
                        >
                          <div className="card" style={{ padding: '1rem', cursor: 'pointer' }}>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>{tour.name}</strong>
                            <div style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                              by {tour.artist}
                            </div>
                            <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                              Years: {yearRange} | Region: {tour.region || 'N/A'} | Score: {parseFloat(tour.score).toFixed(2)}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Users Results */}
              {users.length > 0 && (
                <div style={{ marginTop: '2rem' }}>
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Users ({users.length})</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                    {users.map((user) => (
                      <Link 
                        key={user.id} 
                        to={`/profile/${user.id}`} 
                        style={{ textDecoration: 'none' }}
                      >
                        <div className="card" style={{ 
                          padding: '1.5rem', 
                          cursor: 'pointer',
                          transition: 'var(--transition)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'scale(1.02)';
                          e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'scale(1)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                        >
                          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                            {user.avatar_url ? (
                              <img
                                src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:3001${user.avatar_url}`}
                                alt={user.username}
                                style={{
                                  width: '60px',
                                  height: '60px',
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: '2px solid var(--border-color)'
                                }}
                              />
                            ) : (
                              <div style={{
                                width: '60px',
                                height: '60px',
                                borderRadius: '50%',
                                background: 'var(--gradient-green)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.5rem',
                                fontWeight: 'bold',
                                color: 'var(--text-primary)'
                              }}>
                                {user.username.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div style={{ flex: 1 }}>
                              <div style={{ 
                                color: 'var(--text-primary)', 
                                fontWeight: 'bold',
                                fontSize: '1.1rem',
                                marginBottom: '0.25rem'
                              }}>
                                {user.username}
                              </div>
                              <div style={{ 
                                color: 'var(--text-secondary)', 
                                fontSize: '0.875rem'
                              }}>
                                {user.stats.followersCount} followers
                              </div>
                            </div>
                          </div>
                          <div style={{ 
                            display: 'flex', 
                            gap: '1rem', 
                            fontSize: '0.875rem',
                            color: 'var(--text-tertiary)'
                          }}>
                            <span>{user.stats.totalVotes} votes</span>
                            <span>{user.stats.totalComments} comments</span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!searchTerm && !hasSearched && (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', marginTop: '2rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            Use the search bar in the header to search for albums, artists, tours, and users
          </p>
        </div>
      )}
    </div>
  );
}

export default SearchPage;

