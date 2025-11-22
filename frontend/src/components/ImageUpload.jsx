import { useState } from 'react';
import { getUser } from '../utils/auth';
import { uploadAPI } from '../utils/api';

function ImageUpload({ itemId, itemType, currentImageUrl, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const user = getUser();

  if (!user) {
    return null;
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file type
      if (!selectedFile.type.startsWith('image/')) {
        setError('Please select an image file');
        return;
      }

      // Validate file size (10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB. Please compress your image or choose a smaller file.');
        return;
      }

      setFile(selectedFile);
      setError('');

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    try {
      setUploading(true);
      setError('');

      const formData = new FormData();
      formData.append('image', file);

      let response;
      if (itemType === 'album') {
        response = await uploadAPI.uploadAlbumImage(itemId, formData);
      } else if (itemType === 'tour') {
        response = await uploadAPI.uploadTourImage(itemId, formData);
      } else if (itemType === 'avatar') {
        response = await uploadAPI.uploadAvatar(formData);
      }

      if (onUploadSuccess) {
        onUploadSuccess(response.data.imageUrl || response.data.avatarUrl);
      }

      // Reset form
      setFile(null);
      setPreview(null);
      const fileInput = document.getElementById(`file-input-${itemId || 'avatar'}`);
      if (fileInput) {
        fileInput.value = '';
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.error || 'Error uploading image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setPreview(null);
    setError('');
    const fileInput = document.getElementById(`file-input-${itemId || 'avatar'}`);
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const getImageUrl = () => {
    if (preview) return preview;
    if (currentImageUrl) {
      // If it's already a full URL, return it; otherwise prepend the API base
      if (currentImageUrl.startsWith('http')) {
        return currentImageUrl;
      }
      return `http://localhost:3001${currentImageUrl}`;
    }
    return null;
  };

  return (
    <div style={{ marginTop: '1rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <label
          htmlFor={`file-input-${itemId || 'avatar'}`}
          style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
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
          {currentImageUrl ? 'Change Image' : 'Upload Image'}
        </label>
        <input
          id={`file-input-${itemId || 'avatar'}`}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      {getImageUrl() && (
        <div style={{ marginBottom: '1rem' }}>
          <img
            src={getImageUrl()}
            alt="Preview"
            style={{
              maxWidth: '300px',
              maxHeight: '300px',
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--border-color)',
              boxShadow: 'var(--shadow-md)'
            }}
          />
        </div>
      )}

      {file && (
        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={handleUpload}
            disabled={uploading}
            style={{
              padding: '0.5rem 1rem',
              fontSize: '0.875rem'
            }}
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
          <button
            onClick={handleCancel}
            disabled={uploading}
            className="secondary"
            style={{
              padding: '0.5rem 1rem',
              fontSize: '0.875rem'
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {error && (
        <div style={{ 
          color: '#ff6b6b', 
          fontSize: '0.875rem', 
          marginTop: '0.5rem',
          padding: '0.75rem',
          backgroundColor: 'rgba(255, 107, 107, 0.1)',
          borderRadius: 'var(--radius-md)'
        }}>
          {error}
        </div>
      )}
    </div>
  );
}

export default ImageUpload;

