import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../utils/auth';
import { favoritesAPI } from '../utils/api';

function FavoriteButton({ itemId, itemType }) {
  const [isFavorited, setIsFavorited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const user = getUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      checkFavoriteStatus();
    } else {
      setLoading(false);
    }
  }, [itemId, itemType, user]);

  const checkFavoriteStatus = async () => {
    try {
      const response = await favoritesAPI.checkFavorite(itemId, itemType);
      setIsFavorited(response.data.isFavorited);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setToggling(true);
      if (isFavorited) {
        await favoritesAPI.removeFavorite(itemId, itemType);
        setIsFavorited(false);
      } else {
        await favoritesAPI.addFavorite(itemId, itemType);
        setIsFavorited(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      alert('Error updating favorite. Please try again.');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return null; // Don't show button while checking status
  }

  return (
    <button
      onClick={handleToggle}
      disabled={toggling}
      className={isFavorited ? '' : 'secondary'}
      style={{
        padding: '0.75rem 1.5rem',
        background: isFavorited ? 'var(--gradient-purple)' : 'transparent',
        color: isFavorited ? 'var(--text-primary)' : 'var(--text-secondary)',
        border: isFavorited ? 'none' : '1px solid var(--border-color)',
        borderRadius: 'var(--radius-full)',
        cursor: toggling ? 'not-allowed' : 'pointer',
        fontSize: '0.875rem',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'var(--transition)',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}
      onMouseEnter={(e) => {
        if (!toggling) {
          if (!isFavorited) {
            e.target.style.borderColor = 'var(--text-primary)';
            e.target.style.color = 'var(--text-primary)';
            e.target.style.background = 'var(--bg-hover)';
          } else {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = 'var(--shadow-md)';
          }
        }
      }}
      onMouseLeave={(e) => {
        if (!toggling) {
          if (!isFavorited) {
            e.target.style.borderColor = 'var(--border-color)';
            e.target.style.color = 'var(--text-secondary)';
            e.target.style.background = 'transparent';
          } else {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = 'none';
          }
        }
      }}
      title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
    >
      {toggling ? (
        '...'
      ) : (
        <>
          {isFavorited ? '❤️' : '🤍'}
          {isFavorited ? 'Favorited' : 'Favorite'}
        </>
      )}
    </button>
  );
}

export default FavoriteButton;

