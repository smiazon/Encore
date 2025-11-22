import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../utils/auth';
import { adminAPI, albumsAPI, toursAPI } from '../utils/api';

function AdminDashboard() {
  const navigate = useNavigate();
  const user = getUser();
  const [activeTab, setActiveTab] = useState('albums');
  const [loading, setLoading] = useState(false);

  // Albums state
  const [albums, setAlbums] = useState([]);
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [albumForm, setAlbumForm] = useState({ name: '', artist: '', release_year: '' });
  const [albumImageFile, setAlbumImageFile] = useState(null);
  const [albumImagePreview, setAlbumImagePreview] = useState(null);

  // Tours state
  const [tours, setTours] = useState([]);
  const [editingTour, setEditingTour] = useState(null);
  const [tourForm, setTourForm] = useState({ name: '', artist: '', year_start: '', year_end: '', region: '', description: '' });

  // Reviews state
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    if (!user || !user.is_admin) {
      navigate('/');
      return;
    }
    fetchAlbums();
    fetchTours();
    fetchReviews();
  }, []);

  // ========== ALBUMS ==========
  const fetchAlbums = async () => {
    try {
      const response = await albumsAPI.getAll({ limit: 100 });
      setAlbums(response.data.items || response.data);
    } catch (error) {
      console.error('Error fetching albums:', error);
    }
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await adminAPI.createAlbum(albumForm);
      const newAlbum = response.data;
      
      // Upload image if provided
      if (albumImageFile && newAlbum.id) {
        try {
          await handleUploadAlbumImage(newAlbum.id, albumImageFile);
        } catch (imageError) {
          console.error('Error uploading image:', imageError);
          const errorMessage = imageError.response?.data?.error || imageError.response?.data?.details || imageError.message || 'Unknown error';
          alert(`Album created successfully, but image upload failed: ${errorMessage}`);
          // Don't fail the whole operation if image upload fails
        }
      }
      
      setAlbumForm({ name: '', artist: '', release_year: '' });
      setAlbumImageFile(null);
      setAlbumImagePreview(null);
      await fetchAlbums();
    } catch (error) {
      console.error('Error creating album:', error);
      alert('Error creating album');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAlbum = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await adminAPI.updateAlbum(editingAlbum.id, albumForm);
      setEditingAlbum(null);
      setAlbumForm({ name: '', artist: '', release_year: '' });
      await fetchAlbums();
    } catch (error) {
      console.error('Error updating album:', error);
      alert('Error updating album');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAlbum = async (id) => {
    if (!window.confirm('Are you sure you want to delete this album?')) {
      return;
    }
    try {
      await adminAPI.deleteAlbum(id);
      await fetchAlbums();
    } catch (error) {
      console.error('Error deleting album:', error);
      alert('Error deleting album');
    }
  };

  const handleEditAlbum = (album) => {
    setEditingAlbum(album);
    setAlbumForm({
      name: album.name,
      artist: album.artist,
      release_year: album.release_year || ''
    });
  };

  const handleUploadAlbumImage = async (albumId, file) => {
    try {
      const formData = new FormData();
      formData.append('image', file);
      console.log('Uploading image for album ID:', albumId, 'File:', file.name, 'Size:', file.size);
      const response = await adminAPI.uploadAlbumImage(albumId, formData);
      console.log('Upload response:', response.data);
      
      // Update the album in state immediately with the new image URL
      const imageUrl = response.data.imageUrl || response.data.coverImageUrl;
      if (imageUrl) {
        setAlbums(prevAlbums => 
          prevAlbums.map(album => 
            album.id === albumId 
              ? { ...album, cover_image_url: imageUrl }
              : album
          )
        );
      }
      
      // Also refresh from server to ensure consistency
      await fetchAlbums();
    } catch (error) {
      console.error('Error uploading image:', error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.error || error.response?.data?.details || error.message || 'Unknown error';
      throw new Error(errorMessage); // Re-throw so caller can handle it
    }
  };

  // ========== TOURS ==========
  const fetchTours = async () => {
    try {
      const response = await toursAPI.getAll({ limit: 100 });
      setTours(response.data.items || response.data);
    } catch (error) {
      console.error('Error fetching tours:', error);
    }
  };

  const handleCreateTour = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await adminAPI.createTour(tourForm);
      setTourForm({ name: '', artist: '', year_start: '', year_end: '', region: '', description: '' });
      await fetchTours();
    } catch (error) {
      console.error('Error creating tour:', error);
      alert('Error creating tour');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTour = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await adminAPI.updateTour(editingTour.id, tourForm);
      setEditingTour(null);
      setTourForm({ name: '', artist: '', year_start: '', year_end: '', region: '', description: '' });
      await fetchTours();
    } catch (error) {
      console.error('Error updating tour:', error);
      alert('Error updating tour');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTour = async (id) => {
    if (!window.confirm('Are you sure you want to delete this tour?')) {
      return;
    }
    try {
      await adminAPI.deleteTour(id);
      await fetchTours();
    } catch (error) {
      console.error('Error deleting tour:', error);
      alert('Error deleting tour');
    }
  };

  const handleEditTour = (tour) => {
    setEditingTour(tour);
    setTourForm({
      name: tour.name,
      artist: tour.artist,
      year_start: tour.year_start || '',
      year_end: tour.year_end || '',
      region: tour.region || '',
      description: tour.description || ''
    });
  };

  const handleUploadTourImage = async (tourId, file) => {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await adminAPI.uploadTourImage(tourId, formData);
      
      // Update the tour in state immediately with the new image URL
      const imageUrl = response.data.imageUrl || response.data.coverImageUrl;
      if (imageUrl) {
        setTours(prevTours => 
          prevTours.map(tour => 
            tour.id === tourId 
              ? { ...tour, cover_image_url: imageUrl }
              : tour
          )
        );
      }
      
      // Also refresh from server to ensure consistency
      await fetchTours();
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error uploading image: ' + (error.response?.data?.error || error.message));
    }
  };

  // ========== REVIEWS ==========
  const fetchReviews = async () => {
    try {
      const response = await adminAPI.getReviews();
      setReviews(response.data);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }
    try {
      await adminAPI.deleteReview(id);
      await fetchReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('Error deleting review');
    }
  };

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `http://localhost:3001${imageUrl}`;
  };

  return (
    <div style={{ 
      padding: '3rem 2rem', 
      maxWidth: '1400px', 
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
        Admin Dashboard
      </h1>

      <div style={{ marginTop: '1rem', marginBottom: '2rem', display: 'flex', gap: '1rem' }}>
        <button
          onClick={() => setActiveTab('albums')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'albums' ? 'var(--gradient-green)' : 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: activeTab === 'albums' ? 'none' : '1px solid var(--border-color)',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600
          }}
        >
          Manage Albums
        </button>
        <button
          onClick={() => setActiveTab('tours')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'tours' ? 'var(--gradient-purple)' : 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: activeTab === 'tours' ? 'none' : '1px solid var(--border-color)',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600
          }}
        >
          Manage Tours
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'reviews' ? 'var(--gradient-blue)' : 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: activeTab === 'reviews' ? 'none' : '1px solid var(--border-color)',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600
          }}
        >
          Moderate Reviews
        </button>
      </div>

      {/* ALBUMS TAB */}
      {activeTab === 'albums' && (
        <div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Manage Albums</h2>
          
          {/* Create/Edit Form */}
          <div className="card" style={{ marginBottom: '2rem', padding: '2rem' }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>{editingAlbum ? 'Edit Album' : 'Create New Album'}</h3>
            <form onSubmit={editingAlbum ? handleUpdateAlbum : handleCreateAlbum}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Name: *
                  <input
                    type="text"
                    value={albumForm.name}
                    onChange={(e) => setAlbumForm({ ...albumForm, name: e.target.value })}
                    required
                    style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                  />
                </label>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Artist: *
                  <input
                    type="text"
                    value={albumForm.artist}
                    onChange={(e) => setAlbumForm({ ...albumForm, artist: e.target.value })}
                    required
                    style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                  />
                </label>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Release Year:
                  <input
                    type="number"
                    value={albumForm.release_year}
                    onChange={(e) => setAlbumForm({ ...albumForm, release_year: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                  />
                </label>
              </div>
              
              {/* Image Upload */}
              {!editingAlbum && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                    Cover Image (optional):
                  </label>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div>
                      <label
                        htmlFor="album-image-upload"
                        style={{
                          display: 'inline-block',
                          padding: '0.75rem 1.5rem',
                          background: 'var(--gradient-green)',
                          color: 'var(--text-primary)',
                          borderRadius: 'var(--radius-full)',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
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
                        Choose Image
                      </label>
                      <input
                        id="album-image-upload"
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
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
                            setAlbumImageFile(file);
                            // Create preview
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setAlbumImagePreview(reader.result);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                    {albumImagePreview && (
                      <div style={{ position: 'relative' }}>
                        <img
                          src={albumImagePreview}
                          alt="Preview"
                          style={{
                            width: '150px',
                            height: '150px',
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-md)',
                            border: '2px solid var(--border-color)'
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setAlbumImageFile(null);
                            setAlbumImagePreview(null);
                            document.getElementById('album-image-upload').value = '';
                          }}
                          style={{
                            position: 'absolute',
                            top: '-8px',
                            right: '-8px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#ff6b6b',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: 'bold',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" disabled={loading} style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}>
                  {editingAlbum ? 'Update Album' : 'Create Album'}
                </button>
                {editingAlbum && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlbum(null);
                      setAlbumForm({ name: '', artist: '', release_year: '' });
                      setAlbumImageFile(null);
                      setAlbumImagePreview(null);
                    }}
                    className="secondary"
                    style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Albums List */}
          <div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>All Albums ({albums.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {albums.map((album) => (
                <div
                  key={album.id}
                  className="card"
                  style={{ padding: '1.5rem' }}
                >
                  <div style={{
                    width: '100%',
                    aspectRatio: '1',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '0.75rem',
                    overflow: 'hidden',
                    border: '2px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: getImageUrl(album.cover_image_url) 
                      ? 'transparent' 
                      : 'var(--gradient-green)'
                  }}>
                    {getImageUrl(album.cover_image_url) ? (
                      <img
                        src={getImageUrl(album.cover_image_url)}
                        alt={album.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : (
                      <div style={{
                        color: 'var(--text-primary)',
                        fontSize: '0.875rem',
                        textAlign: 'center',
                        padding: '1rem',
                        opacity: 0.7
                      }}>
                        No cover image
                      </div>
                    )}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>{album.name}</strong>
                    <span style={{ color: 'var(--text-secondary)' }}> by {album.artist}</span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                    Year: {album.release_year || 'N/A'} | Score: {parseFloat(album.score).toFixed(2)}
                  </div>
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleEditAlbum(album)}
                      className="secondary"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteAlbum(album.id)}
                      className="danger"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                    >
                      Delete
                    </button>
                    <label style={{ 
                      padding: '0.5rem 1rem', 
                      fontSize: '0.875rem', 
                      background: 'var(--gradient-green)',
                      color: 'var(--text-primary)',
                      borderRadius: 'var(--radius-full)',
                      cursor: 'pointer',
                      fontWeight: 600
                    }}>
                      Upload Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files[0]) {
                            handleUploadAlbumImage(album.id, e.target.files[0]);
                          }
                        }}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TOURS TAB */}
      {activeTab === 'tours' && (
        <div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Manage Tours</h2>
          
          {/* Create/Edit Form */}
          <div className="card" style={{ marginBottom: '2rem', padding: '2rem' }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>{editingTour ? 'Edit Tour' : 'Create New Tour'}</h3>
            <form onSubmit={editingTour ? handleUpdateTour : handleCreateTour}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    Name: *
                    <input
                      type="text"
                      value={tourForm.name}
                      onChange={(e) => setTourForm({ ...tourForm, name: e.target.value })}
                      required
                      style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                    />
                  </label>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    Artist: *
                    <input
                      type="text"
                      value={tourForm.artist}
                      onChange={(e) => setTourForm({ ...tourForm, artist: e.target.value })}
                      required
                      style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                    />
                  </label>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    Year Start:
                    <input
                      type="number"
                      value={tourForm.year_start}
                      onChange={(e) => setTourForm({ ...tourForm, year_start: e.target.value })}
                      style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                    />
                  </label>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    Year End:
                    <input
                      type="number"
                      value={tourForm.year_end}
                      onChange={(e) => setTourForm({ ...tourForm, year_end: e.target.value })}
                      style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                    />
                  </label>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    Region:
                    <input
                      type="text"
                      value={tourForm.region}
                      onChange={(e) => setTourForm({ ...tourForm, region: e.target.value })}
                      style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                    />
                  </label>
                </div>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Description:
                  <textarea
                    value={tourForm.description}
                    onChange={(e) => setTourForm({ ...tourForm, description: e.target.value })}
                    rows="3"
                    style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem' }}
                  />
                </label>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" disabled={loading} style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}>
                  {editingTour ? 'Update Tour' : 'Create Tour'}
                </button>
                {editingTour && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTour(null);
                      setTourForm({ name: '', artist: '', year_start: '', year_end: '', region: '', description: '' });
                    }}
                    className="secondary"
                    style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Tours List */}
          <div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>All Tours ({tours.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {tours.map((tour) => {
                const yearRange = tour.year_start === tour.year_end 
                  ? tour.year_start 
                  : `${tour.year_start} - ${tour.year_end}`;
                return (
                  <div
                    key={tour.id}
                    className="card"
                    style={{ padding: '1.5rem' }}
                  >
                    <div style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '0.75rem',
                      overflow: 'hidden',
                      border: '2px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: getImageUrl(tour.cover_image_url) 
                        ? 'transparent' 
                        : 'var(--gradient-purple)'
                    }}>
                      {getImageUrl(tour.cover_image_url) ? (
                        <img
                          src={getImageUrl(tour.cover_image_url)}
                          alt={tour.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          textAlign: 'center',
                          padding: '1rem',
                          opacity: 0.7
                        }}>
                          No cover image
                        </div>
                      )}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{tour.name}</strong>
                      <span style={{ color: 'var(--text-secondary)' }}> by {tour.artist}</span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                      Years: {yearRange || 'N/A'} | Region: {tour.region || 'N/A'}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                      Score: {parseFloat(tour.score).toFixed(2)}
                    </div>
                    <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handleEditTour(tour)}
                        className="secondary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteTour(tour.id)}
                        className="danger"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                      >
                        Delete
                      </button>
                      <label style={{ 
                        padding: '0.5rem 1rem', 
                        fontSize: '0.875rem', 
                        background: 'var(--gradient-purple)',
                        color: 'var(--text-primary)',
                        borderRadius: 'var(--radius-full)',
                        cursor: 'pointer',
                        fontWeight: 600
                      }}>
                        Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files[0]) {
                              handleUploadTourImage(tour.id, e.target.files[0]);
                            }
                          }}
                          style={{ display: 'none' }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {activeTab === 'reviews' && (
        <div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Moderate Reviews</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Review and moderate user-submitted comments/reviews
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {reviews.length === 0 ? (
              <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-secondary)' }}>No reviews to moderate</p>
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review.id}
                  className="card"
                  style={{ padding: '1.5rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{review.username}</strong>
                      <span style={{ color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>({review.email})</span>
                      <span style={{ 
                        marginLeft: '1rem', 
                        padding: '0.25rem 0.75rem', 
                        background: review.item_type === 'album' ? 'var(--gradient-green)' : 'var(--gradient-purple)',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.875rem',
                        fontWeight: 'bold',
                        color: 'var(--text-primary)'
                      }}>
                        {review.item_type === 'album' ? 'Album' : 'Tour'}
                      </span>
                      <span style={{ marginLeft: '0.5rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                        on {review.item_name}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteReview(review.id)}
                      className="danger"
                      style={{
                        padding: '0.5rem 1rem',
                        fontSize: '0.875rem'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  <div style={{ marginTop: '0.5rem', padding: '0.75rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                    <p style={{ color: 'var(--text-secondary)', margin: 0, whiteSpace: 'pre-wrap' }}>{review.content}</p>
                  </div>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                    Posted: {new Date(review.created_at).toLocaleString()}
                    {review.updated_at !== review.created_at && ' (edited)'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;

