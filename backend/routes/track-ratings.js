const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/track-ratings - Save track ratings for an album
router.post('/track-ratings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { album_id, ratings } = req.body;

    if (!album_id || !ratings || typeof ratings !== 'object') {
      return res.status(400).json({ error: 'album_id and ratings object are required' });
    }

    // Verify the album exists
    const albumCheck = await pool.query(
      'SELECT id FROM albums WHERE id = $1',
      [album_id]
    );

    if (albumCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Album not found' });
    }

    // Delete existing ratings for this user and album
    await pool.query(
      'DELETE FROM track_ratings WHERE user_id = $1 AND album_id = $2',
      [userId, album_id]
    );

    // Insert new ratings
    const trackNumbers = Object.keys(ratings).map(Number).filter(n => !isNaN(n));
    if (trackNumbers.length > 0) {
      // Insert ratings one by one to handle conflicts properly
      for (const trackNumber of trackNumbers) {
        const rating = parseFloat(ratings[trackNumber]);
        if (isNaN(rating) || rating < 0 || rating > 10) {
          return res.status(400).json({ error: `Invalid rating for track ${trackNumber}. Rating must be between 0 and 10.` });
        }
        await pool.query(
          `INSERT INTO track_ratings (user_id, album_id, track_number, rating)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, album_id, track_number) 
           DO UPDATE SET rating = EXCLUDED.rating, updated_at = CURRENT_TIMESTAMP`,
          [userId, album_id, trackNumber, rating]
        );
      }
    }

    res.status(200).json({ 
      message: 'Ratings saved successfully',
      album_id,
      tracks_rated: trackNumbers.length
    });
  } catch (error) {
    console.error('Save track ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      stack: error.stack
    });
    
    // Check if table doesn't exist
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The track_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-track-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/track-ratings/:album_id - Get user's track ratings for an album
router.get('/track-ratings/:album_id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const albumId = parseInt(req.params.album_id);

    if (isNaN(albumId)) {
      return res.status(400).json({ error: 'Invalid album_id' });
    }

    const result = await pool.query(
      `SELECT track_number, rating, created_at, updated_at
       FROM track_ratings
       WHERE user_id = $1 AND album_id = $2
       ORDER BY track_number ASC`,
      [userId, albumId]
    );

    // Convert to object format { trackNumber: rating }
    const ratings = {};
    result.rows.forEach(row => {
      ratings[row.track_number] = parseFloat(row.rating);
    });

    res.json({
      album_id: albumId,
      ratings,
      tracks_rated: result.rows.length
    });
  } catch (error) {
    console.error('Get track ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The track_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-track-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/track-ratings - Get all track ratings for the current user
router.get('/track-ratings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      `SELECT 
        tr.album_id,
        tr.track_number,
        tr.rating,
        tr.created_at,
        tr.updated_at,
        a.name as album_name,
        a.artist,
        a.cover_image_url,
        a.slug
       FROM track_ratings tr
       JOIN albums a ON tr.album_id = a.id
       WHERE tr.user_id = $1
       ORDER BY tr.updated_at DESC, tr.album_id, tr.track_number ASC`,
      [userId]
    );

    // Group by album
    const albumsMap = {};
    result.rows.forEach(row => {
      if (!albumsMap[row.album_id]) {
        albumsMap[row.album_id] = {
          album_id: row.album_id,
          album_name: row.album_name,
          artist: row.artist,
          cover_image_url: row.cover_image_url,
          slug: row.slug,
          updated_at: row.updated_at,
          tracks: {}
        };
      }
      albumsMap[row.album_id].tracks[row.track_number] = parseFloat(row.rating);
    });

    const albums = Object.values(albumsMap);

    res.json({
      albums,
      total_albums: albums.length,
      total_tracks: result.rows.length
    });
  } catch (error) {
    console.error('Get all track ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The track_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-track-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;

