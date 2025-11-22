const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/tour-ratings - Save tour ratings for a tour
router.post('/tour-ratings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { tour_id, ratings, seat_section } = req.body;

    if (!tour_id || !ratings || typeof ratings !== 'object') {
      return res.status(400).json({ error: 'tour_id and ratings object are required' });
    }

    if (!seat_section) {
      return res.status(400).json({ error: 'seat_section is required' });
    }

    // Verify the tour exists
    const tourCheck = await pool.query(
      'SELECT id FROM tours WHERE id = $1',
      [tour_id]
    );

    if (tourCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tour not found' });
    }

    // Delete existing ratings for this user and tour
    await pool.query(
      'DELETE FROM tour_ratings WHERE user_id = $1 AND tour_id = $2',
      [userId, tour_id]
    );

    // Aspect names mapping (date_number 1-6 represents aspects)
    const ASPECTS = [
      'Setlist Quality',
      'Energy/Performance',
      'Sound Quality',
      'Venue/Atmosphere',
      'Crowd Engagement',
      'Visuals/Stage Production'
    ];

    // Insert new ratings - each aspect gets a date_number (1-6)
    const aspectKeys = Object.keys(ratings);
    if (aspectKeys.length > 0) {
      for (let i = 0; i < ASPECTS.length; i++) {
        const aspect = ASPECTS[i];
        const dateNumber = i + 1; // 1-6
        
        if (ratings[aspect] !== undefined) {
          const rating = parseFloat(ratings[aspect]);
          if (isNaN(rating) || rating < 0 || rating > 10) {
            return res.status(400).json({ error: `Invalid rating for ${aspect}. Rating must be between 0 and 10.` });
          }
          await pool.query(
            `INSERT INTO tour_ratings (user_id, tour_id, date_number, rating, seat_section)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, tour_id, date_number) 
             DO UPDATE SET rating = EXCLUDED.rating, seat_section = EXCLUDED.seat_section, updated_at = CURRENT_TIMESTAMP`,
            [userId, tour_id, dateNumber, rating, seat_section]
          );
        }
      }
    }

    res.status(200).json({ 
      message: 'Ratings saved successfully',
      tour_id,
      aspects_rated: aspectKeys.length,
      seat_section
    });
  } catch (error) {
    console.error('Save tour ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      stack: error.stack
    });
    
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The tour_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-tour-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/tour-ratings/:tour_id - Get user's tour ratings for a tour
router.get('/tour-ratings/:tour_id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const tourId = parseInt(req.params.tour_id);

    if (isNaN(tourId)) {
      return res.status(400).json({ error: 'Invalid tour_id' });
    }

    const ASPECTS = [
      'Setlist Quality',
      'Energy/Performance',
      'Sound Quality',
      'Venue/Atmosphere',
      'Crowd Engagement',
      'Visuals/Stage Production'
    ];

    const result = await pool.query(
      `SELECT date_number, rating, seat_section, created_at, updated_at
       FROM tour_ratings
       WHERE user_id = $1 AND tour_id = $2
       ORDER BY date_number ASC`,
      [userId, tourId]
    );

    // Convert from date_number format to aspect format
    const ratings = {};
    let seatSection = null;
    
    result.rows.forEach(row => {
      const aspectIndex = row.date_number - 1; // date_number 1-6 maps to aspect index 0-5
      if (aspectIndex >= 0 && aspectIndex < ASPECTS.length) {
        ratings[ASPECTS[aspectIndex]] = parseFloat(row.rating);
      }
      // Get seat_section from first row (should be same for all)
      if (!seatSection && row.seat_section) {
        seatSection = row.seat_section;
      }
    });

    res.json({
      tour_id: tourId,
      ratings,
      seat_section: seatSection,
      aspects_rated: Object.keys(ratings).length
    });
  } catch (error) {
    console.error('Get tour ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The tour_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-tour-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/tour-ratings - Get all tour ratings for the current user
router.get('/tour-ratings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const ASPECTS = [
      'Setlist Quality',
      'Energy/Performance',
      'Sound Quality',
      'Venue/Atmosphere',
      'Crowd Engagement',
      'Visuals/Stage Production'
    ];

    const result = await pool.query(
      `SELECT 
        tr.tour_id,
        tr.date_number,
        tr.rating,
        tr.seat_section,
        tr.created_at,
        tr.updated_at,
        t.name as tour_name,
        t.artist,
        t.cover_image_url,
        t.slug
       FROM tour_ratings tr
       JOIN tours t ON tr.tour_id = t.id
       WHERE tr.user_id = $1
       ORDER BY tr.updated_at DESC, tr.tour_id, tr.date_number ASC`,
      [userId]
    );

    // Group by tour
    const toursMap = {};
    result.rows.forEach(row => {
      if (!toursMap[row.tour_id]) {
        toursMap[row.tour_id] = {
          tour_id: row.tour_id,
          tour_name: row.tour_name,
          artist: row.artist,
          cover_image_url: row.cover_image_url,
          slug: row.slug,
          updated_at: row.updated_at,
          seat_section: row.seat_section,
          aspects: {}
        };
      }
      // Convert date_number to aspect name
      const aspectIndex = row.date_number - 1;
      if (aspectIndex >= 0 && aspectIndex < ASPECTS.length) {
        toursMap[row.tour_id].aspects[ASPECTS[aspectIndex]] = parseFloat(row.rating);
      }
    });

    const tours = Object.values(toursMap);

    res.json({
      tours,
      total_tours: tours.length,
      total_aspects: result.rows.length
    });
  } catch (error) {
    console.error('Get all tour ratings error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    
    if (error.code === '42P01') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: 'The tour_ratings table does not exist. Please run the migration script: node backend/scripts/migrate-tour-ratings.js'
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;

