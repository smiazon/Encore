import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { albumsAPI, toursAPI, usersAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';
import { getUser } from '../utils/auth';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';
  
  // Search state
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'albums');
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get('page')) || 1);
  const itemsPerPage = 20;

  // Results state
  const [albums, setAlbums] = useState([]);
  const [tours, setTours] = useState([]);
  const [users, setUsers] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const currentUser = getUser();

  // Auto-search when query param or tab changes
  useEffect(() => {
    const queryParam = searchParams.get('q');
    const tabParam = searchParams.get('tab') || 'albums';
    const pageParam = parseInt(searchParams.get('page')) || 1;
    
    if (queryParam && queryParam.trim().length > 0) {
      if (queryParam !== searchTerm) {
        setSearchTerm(queryParam);
      }
      if (tabParam !== activeTab) {
        setActiveTab(tabParam);
      }
      if (pageParam !== currentPage) {
        setCurrentPage(pageParam);
      }
      performSearch(queryParam, tabParam, pageParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Perform search
  const performSearch = async (term = searchTerm, tab = activeTab, page = currentPage) => {
    const searchValue = term || searchTerm;
    if (!searchValue || !searchValue.trim()) {
      return;
    }
    
    setLoading(true);
    setHasSearched(true);
    
    try {
      const params = {
        search: searchValue,
        limit: itemsPerPage,
        page: page
      };

      // Update URL params
      const newParams = new URLSearchParams();
      newParams.set('q', searchValue);
      newParams.set('tab', tab);
      newParams.set('page', page.toString());
      setSearchParams(newParams);

      // Fetch results based on active tab
      if (tab === 'albums') {
        const albumsRes = await albumsAPI.getAll(params);
        const albumsData = albumsRes.data.items || albumsRes.data || [];
        setAlbums(Array.isArray(albumsData) ? albumsData : []);
        // Calculate total pages (assuming we get total count or estimate)
        const total = albumsRes.data.total || albumsData.length;
        setTotalPages(Math.ceil(total / itemsPerPage));
      } else if (tab === 'tours') {
        const toursRes = await toursAPI.getAll(params);
        const toursData = toursRes.data.items || toursRes.data || [];
        setTours(Array.isArray(toursData) ? toursData : []);
        const total = toursRes.data.total || toursData.length;
        setTotalPages(Math.ceil(total / itemsPerPage));
      } else if (tab === 'users') {
        const usersRes = await usersAPI.search({ q: searchValue, limit: itemsPerPage, page });
        const usersData = usersRes.data.users || usersRes.data || [];
        setUsers(Array.isArray(usersData) ? usersData : []);
        const total = usersRes.data.total || usersData.length;
        setTotalPages(Math.ceil(total / itemsPerPage));
      } else if (tab === 'artists') {
        // For artists, we'll extract unique artists from albums
        const albumsRes = await albumsAPI.getAll({ search: searchValue, limit: 100 });
        const albumsData = albumsRes.data.items || albumsRes.data || [];
        const uniqueArtists = Array.from(
          new Map(
            albumsData
              .filter(a => a.artist && a.artist.toLowerCase().includes(searchValue.toLowerCase()))
              .map(a => [a.artist.toLowerCase(), a.artist])
          ).values()
        );
        const startIdx = (page - 1) * itemsPerPage;
        const endIdx = startIdx + itemsPerPage;
        setArtists(uniqueArtists.slice(startIdx, endIdx));
        setTotalPages(Math.ceil(uniqueArtists.length / itemsPerPage));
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
    setCurrentPage(1);
    performSearch(searchTerm, activeTab, 1);
  };

  // Handle tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    performSearch(searchTerm, tab, 1);
  };

  // Handle pagination
  const handlePrevious = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
      performSearch(searchTerm, activeTab, newPage);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      performSearch(searchTerm, activeTab, newPage);
    }
  };

  const getCurrentResults = () => {
    switch (activeTab) {
      case 'albums': return albums;
      case 'tours': return tours;
      case 'users': return users;
      case 'artists': return artists;
      default: return [];
    }
  };

  const currentResults = getCurrentResults();
  const totalResults = currentResults.length;

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${imageUrl}`;
  };

  const tabs = [
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
    { id: 'tours', label: 'Tours' },
    { id: 'users', label: 'Users' }
  ];

  return (
    <div style={{ 
      padding: searchTerm ? '2rem 1.5rem 4rem' : '4rem 1.5rem 6rem', 
      maxWidth: '1400px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      fontFamily: appleFontFamily
    }}>
      {/* Header */}
      <div style={{ marginBottom: searchTerm ? '3rem' : '4rem' }}>
        {searchTerm ? (
          <>
            <h1 style={{
              fontSize: 'clamp(2.25rem, 9vw, 4rem)',
              fontWeight: 700,
              marginBottom: '1rem',
              color: '#ffffff',
              letterSpacing: '-0.04em',
              fontFamily: appleFontFamily,
              lineHeight: '1.1'
            }}>
              Search Results
            </h1>
            <p style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: '1.5rem',
              fontWeight: 400,
              letterSpacing: '-0.01em'
            }}>
              Results for "{searchTerm}"
            </p>
          </>
        ) : (
          <>
            <h1 style={{
              fontSize: 'clamp(2.5rem, 11vw, 5rem)',
              fontWeight: 700,
              marginBottom: '1.5rem',
              color: '#ffffff',
              letterSpacing: '-0.04em',
              fontFamily: appleFontFamily,
              lineHeight: '1.1'
            }}>
              Search
            </h1>
            <p style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: '1.5rem',
              fontWeight: 400,
              letterSpacing: '-0.01em',
              maxWidth: '600px'
            }}>
              Discover albums, artists, tours, and users
            </p>
          </>
        )}
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '3rem', maxWidth: '700px' }}>
        <div style={{ 
          position: 'relative',
          background: 'rgba(255,255,255,0.1)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '16px',
          border: '1px solid rgba(255,255,255,0.15)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden'
        }}
        onFocus={(e) => {
          if (e.currentTarget === e.target.closest('div')) {
            e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
            e.currentTarget.style.transform = 'scale(1.01)';
          }
        }}
        onBlur={(e) => {
          if (e.currentTarget === e.target.closest('div')) {
            e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
            e.currentTarget.style.transform = 'scale(1)';
          }
        }}
        >
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for anything..."
            style={{
              width: '100%',
              padding: '1.25rem 4rem 1.25rem 1.75rem',
              fontSize: '1.125rem',
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              outline: 'none',
              fontFamily: appleFontFamily,
              fontWeight: 400,
              letterSpacing: '-0.01em'
            }}
            onFocus={(e) => {
              e.target.style.opacity = '1';
            }}
          />
          <button
            type="submit"
            style={{
              position: 'absolute',
              right: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              padding: '0.65rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.25)';
              e.currentTarget.style.transform = 'translateY(-50%) scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
              e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
          </button>
        </div>
      </form>

      {/* Tabs */}
      {hasSearched && searchTerm && (
        <div className="search-tabs" style={{
          display: 'flex',
          gap: '0.25rem',
          marginBottom: '3rem',
          paddingBottom: '1.5rem',
          borderBottom: '1px solid rgba(255,255,255,0.08)'
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              style={{
                padding: '0.75rem 1.75rem',
                background: activeTab === tab.id ? 'rgba(255,255,255,0.15)' : 'transparent',
                border: 'none',
                borderRadius: '12px',
                color: activeTab === tab.id ? '#ffffff' : 'rgba(255,255,255,0.6)',
                fontSize: '1.0625rem',
                fontWeight: activeTab === tab.id ? 600 : 500,
                cursor: 'pointer',
                fontFamily: appleFontFamily,
                letterSpacing: '-0.01em',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'relative'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                }
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      {hasSearched && searchTerm && (
        <div>
          {loading ? (
            <div style={{ 
              padding: '6rem 2rem', 
              textAlign: 'center', 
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
              <p style={{ 
                color: 'rgba(255,255,255,0.7)', 
                fontSize: '1.125rem',
                fontWeight: 500,
                letterSpacing: '-0.01em'
              }}>
                Loading...
              </p>
            </div>
          ) : totalResults === 0 ? (
            <div style={{ 
              padding: '6rem 2rem', 
              textAlign: 'center',
              fontFamily: appleFontFamily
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
                fontSize: '1.25rem',
                fontWeight: 500,
                letterSpacing: '-0.01em',
                marginBottom: '0.5rem'
              }}>
                No {activeTab} found
              </p>
              <p style={{ 
                color: 'rgba(255,255,255,0.5)', 
                fontSize: '1rem',
                fontWeight: 400
              }}>
                Try a different search term
              </p>
            </div>
          ) : (
            <>
              {/* Albums Results */}
              {activeTab === 'albums' && (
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
                          <div style={{ 
                            color: 'rgba(255,255,255,0.65)', 
                            fontSize: '0.9375rem',
                            marginBottom: '0.25rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            letterSpacing: '-0.005em',
                            fontWeight: 400
                          }}>
                            {album.artist}
                          </div>
                          <div style={{ 
                            fontSize: '0.875rem', 
                            color: 'rgba(255,255,255,0.5)',
                            fontWeight: 500
                          }}>
                            Score: {parseFloat(album.score).toFixed(0)}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Artists Results */}
              {activeTab === 'artists' && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: '1.75rem',
                  marginBottom: '3rem'
                }}>
                  {artists.map((artist, index) => (
                    <Link
                      key={index}
                      to={`/artists/${encodeURIComponent(artist)}`}
                      style={{ textDecoration: 'none' }}
                    >
                      <div style={{
                        cursor: 'pointer',
                        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: appleFontFamily,
                        textAlign: 'center'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-8px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                      >
                        <div style={{
                          width: '140px',
                          height: '140px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '3.5rem',
                          fontWeight: '700',
                          margin: '0 auto 1.25rem',
                          color: '#ffffff',
                          boxShadow: '0 8px 32px rgba(102,126,234,0.4)',
                          transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                          letterSpacing: '-0.02em'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 16px 48px rgba(102,126,234,0.6)';
                          e.currentTarget.style.transform = 'scale(1.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = '0 8px 32px rgba(102,126,234,0.4)';
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                        >
                          {artist.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ 
                          fontWeight: 600, 
                          color: '#ffffff', 
                          fontSize: '1.0625rem',
                          letterSpacing: '-0.01em',
                          lineHeight: '1.3'
                        }}>
                          {artist}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Tours Results */}
              {activeTab === 'tours' && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '1.75rem',
                  marginBottom: '3rem'
                }}>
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
                            aspectRatio: '16/9',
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
                            {getImageUrl(tour.cover_image_url) ? (
                              <img
                                src={getImageUrl(tour.cover_image_url)}
                                alt={tour.name}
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
                                🎤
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
                            {tour.name}
                          </div>
                          <div style={{ 
                            color: 'rgba(255,255,255,0.65)', 
                            fontSize: '0.9375rem',
                            marginBottom: '0.5rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            letterSpacing: '-0.005em',
                            fontWeight: 400
                          }}>
                            {tour.artist}
                          </div>
                          <div style={{ 
                            display: 'flex',
                            gap: '1rem',
                            fontSize: '0.875rem', 
                            color: 'rgba(255,255,255,0.5)',
                            fontWeight: 500
                          }}>
                            <span>{yearRange}</span>
                            <span>•</span>
                            <span>Score: {parseFloat(tour.score).toFixed(0)}</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Users Results */}
              {activeTab === 'users' && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '1.75rem',
                  marginBottom: '3rem'
                }}>
                  {users.map((user) => (
                    <Link 
                      key={user.id} 
                      to={`/profile/${user.id}`} 
                      style={{ textDecoration: 'none' }}
                    >
                      <div style={{
                        background: 'rgba(255,255,255,0.06)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '16px',
                        padding: '1.5rem',
                        cursor: 'pointer',
                        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                        fontFamily: appleFontFamily
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.transform = 'translateY(-8px)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                        e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                      >
                        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1.25rem' }}>
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url.startsWith('http') ? user.avatar_url : `${user.avatar_url}`}
                              alt={user.username}
                              style={{
                                width: '70px',
                                height: '70px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '3px solid rgba(255,255,255,0.2)',
                                boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
                              }}
                            />
                          ) : (
                            <div style={{
                              width: '70px',
                              height: '70px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '2rem',
                              fontWeight: '700',
                              color: '#ffffff',
                              border: '3px solid rgba(255,255,255,0.2)',
                              boxShadow: '0 4px 16px rgba(17,153,142,0.4)',
                              letterSpacing: '-0.02em'
                            }}>
                              {user.username.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div style={{ flex: 1 }}>
                            <div style={{ 
                              color: '#ffffff', 
                              fontWeight: 600,
                              fontSize: '1.125rem',
                              marginBottom: '0.375rem',
                              letterSpacing: '-0.01em',
                              lineHeight: '1.3'
                            }}>
                              {user.username}
                            </div>
                            <div style={{ 
                              color: 'rgba(255,255,255,0.65)', 
                              fontSize: '0.9375rem',
                              fontWeight: 400
                            }}>
                              {user.stats?.followersCount || 0} followers
                            </div>
                          </div>
                        </div>
                        <div style={{ 
                          display: 'flex', 
                          gap: '1.5rem', 
                          fontSize: '0.9375rem',
                          color: 'rgba(255,255,255,0.6)',
                          fontWeight: 500,
                          paddingTop: '1rem',
                          borderTop: '1px solid rgba(255,255,255,0.1)'
                        }}>
                          <span>{user.stats?.totalVotes || 0} votes</span>
                          <span>{user.stats?.totalComments || 0} comments</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '2rem',
                  marginTop: '4rem',
                  paddingTop: '3rem',
                  borderTop: '1px solid rgba(255,255,255,0.08)'
                }}>
                  <button
                    onClick={handlePrevious}
                    disabled={currentPage === 1}
                    style={{
                      padding: '0.875rem 2rem',
                      background: currentPage === 1 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.12)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '12px',
                      color: currentPage === 1 ? 'rgba(255,255,255,0.3)' : '#ffffff',
                      fontSize: '1rem',
                      fontWeight: 600,
                      cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                      fontFamily: appleFontFamily,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      letterSpacing: '-0.01em',
                      opacity: currentPage === 1 ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (currentPage > 1) {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (currentPage > 1) {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }
                    }}
                  >
                    ← Previous
                  </button>
                  <span style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: '1rem',
                    fontFamily: appleFontFamily,
                    padding: '0 1.5rem',
                    fontWeight: 500,
                    letterSpacing: '-0.01em'
                  }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={handleNext}
                    disabled={currentPage >= totalPages}
                    style={{
                      padding: '0.875rem 2rem',
                      background: currentPage >= totalPages ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.12)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '12px',
                      color: currentPage >= totalPages ? 'rgba(255,255,255,0.3)' : '#ffffff',
                      fontSize: '1rem',
                      fontWeight: 600,
                      cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                      fontFamily: appleFontFamily,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      letterSpacing: '-0.01em',
                      opacity: currentPage >= totalPages ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (currentPage < totalPages) {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (currentPage < totalPages) {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }
                    }}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!searchTerm && !hasSearched && (
        <div style={{ 
          padding: '6rem 2rem', 
          textAlign: 'center', 
          marginTop: '2rem',
          fontFamily: appleFontFamily
        }}>
          <div style={{
            fontSize: '5rem',
            marginBottom: '2rem',
            opacity: 0.4
          }}>
            🎵
          </div>
          <p style={{ 
            color: 'rgba(255,255,255,0.6)', 
            fontSize: '1.25rem',
            fontWeight: 400,
            letterSpacing: '-0.01em',
            maxWidth: '500px',
            margin: '0 auto'
          }}>
            Use the search bar above to discover albums, artists, tours, and users
          </p>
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

export default SearchPage;

