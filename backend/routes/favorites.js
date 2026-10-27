const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/favorites - Get user's favorites
router.get('/favorites', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { item_type } = req.query;

    let query = '';
    let params = [userId];

    if (item_type && ['album', 'tour'].includes(item_type)) {
      query = `
        SELECT 
          uf.id,
          uf.item_id,
          uf.item_type,
          uf.created_at,
          CASE 
            WHEN uf.item_type = 'album' THEN 
              json_build_object(
                'id', a.id,
                'name', a.name,
                'artist', a.artist,
                'release_year', a.release_year,
                'score', a.score
              )
            ELSE 
              json_build_object(
                'id', t.id,
                'name', t.name,
                'artist', t.artist,
                'year_start', t.year_start,
                'year_end', t.year_end,
                'region', t.region,
                'description', t.description,
                'score', t.score
              )
          END as item
        FROM user_favorites uf
        LEFT JOIN albums a ON uf.item_type = 'album' AND uf.item_id = a.id
        LEFT JOIN tours t ON uf.item_type = 'tour' AND uf.item_id = t.id
        WHERE uf.user_id = $1 AND uf.item_type = $2
        ORDER BY uf.created_at DESC
      `;
      params.push(item_type);
    } else {
      query = `
        SELECT 
          uf.id,
          uf.item_id,
          uf.item_type,
          uf.created_at,
          CASE 
            WHEN uf.item_type = 'album' THEN 
              json_build_object(
                'id', a.id,
                'name', a.name,
                'artist', a.artist,
                'release_year', a.release_year,
                'score', a.score
              )
            ELSE 
              json_build_object(
                'id', t.id,
                'name', t.name,
                'artist', t.artist,
                'year_start', t.year_start,
                'year_end', t.year_end,
                'region', t.region,
                'description', t.description,
                'score', t.score
              )
          END as item
        FROM user_favorites uf
        LEFT JOIN albums a ON uf.item_type = 'album' AND uf.item_id = a.id
        LEFT JOIN tours t ON uf.item_type = 'tour' AND uf.item_id = t.id
        WHERE uf.user_id = $1
        ORDER BY uf.created_at DESC
      `;
    }

    const result = await pool.query(query, params);

    // Parse JSON objects if they're strings
    const parsedRows = result.rows.map(row => ({
      ...row,
      item: typeof row.item === 'string' ? JSON.parse(row.item) : row.item
    }));

    res.json(parsedRows);
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/favorites/check - Check if item is favorited
router.get('/favorites/check', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { item_id, item_type } = req.query;

    if (!item_id || !item_type) {
      return res.status(400).json({ error: 'item_id and item_type are required' });
    }

    if (!['album', 'tour'].includes(item_type)) {
      return res.status(400).json({ error: 'item_type must be "album" or "tour"' });
    }

    const result = await pool.query(
      'SELECT id FROM user_favorites WHERE user_id = $1 AND item_id = $2 AND item_type = $3',
      [userId, item_id, item_type]
    );

    res.json({ isFavorited: result.rows.length > 0 });
  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/favorites - Add item to favorites
router.post('/favorites', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { item_id, item_type, is_seed } = req.body;

    if (!item_id || !item_type) {
      return res.status(400).json({ error: 'item_id and item_type are required' });
    }

    if (!['album', 'tour'].includes(item_type)) {
      return res.status(400).json({ error: 'item_type must be "album" or "tour"' });
    }

    // Verify the item exists
    const tableName = item_type === 'album' ? 'albums' : 'tours';
    const itemCheck = await pool.query(
      `SELECT id FROM ${tableName} WHERE id = $1`,
      [item_id]
    );

    if (itemCheck.rows.length === 0) {
      return res.status(404).json({ error: `${item_type} not found` });
    }

    // Check if already favorited
    const existingCheck = await pool.query(
      'SELECT id FROM user_favorites WHERE user_id = $1 AND item_id = $2 AND item_type = $3',
      [userId, item_id, item_type]
    );

    if (existingCheck.rows.length > 0) {
      // If updating to seed, try to update the is_seed flag (if column exists)
      if (is_seed) {
        try {
          await pool.query(
            'UPDATE user_favorites SET is_seed = TRUE WHERE user_id = $1 AND item_id = $2 AND item_type = $3',
            [userId, item_id, item_type]
          );
        } catch (updateError) {
          // Column might not exist yet, that's okay
          console.log('is_seed column might not exist:', updateError.message);
        }
        const updated = await pool.query(
          'SELECT id, user_id, item_id, item_type, created_at FROM user_favorites WHERE user_id = $1 AND item_id = $2 AND item_type = $3',
          [userId, item_id, item_type]
        );
        return res.status(200).json(updated.rows[0]);
      }
      return res.status(400).json({ error: 'Item is already in favorites' });
    }

    // Try to insert with is_seed, fallback to without if column doesn't exist
    let result;
    try {
      result = await pool.query(
        `INSERT INTO user_favorites (user_id, item_id, item_type, is_seed)
         VALUES ($1, $2, $3, $4)
         RETURNING id, user_id, item_id, item_type, is_seed, created_at`,
        [userId, item_id, item_type, is_seed || false]
      );
    } catch (insertError) {
      // If is_seed column doesn't exist, try without it
      // Check for various error messages that indicate missing column
      const errorMsg = insertError.message || '';
      const errorCode = insertError.code || '';
      if (errorMsg.includes('is_seed') || 
          errorMsg.includes('column') && errorMsg.includes('does not exist') ||
          errorCode === '42703') { // PostgreSQL error code for undefined column
        console.log('is_seed column does not exist, inserting without it');
        result = await pool.query(
          `INSERT INTO user_favorites (user_id, item_id, item_type)
           VALUES ($1, $2, $3)
           RETURNING id, user_id, item_id, item_type, created_at`,
          [userId, item_id, item_type]
        );
      } else {
        console.error('Insert error details:', {
          message: insertError.message,
          code: insertError.code,
          detail: insertError.detail
        });
        throw insertError;
      }
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Add favorite error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint
    });
    if (error.code === '23505') { // Unique constraint violation
      return res.status(400).json({ error: 'Item is already in favorites' });
    }
    // Return more detailed error in development
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? error.message 
      : 'Internal server error';
    res.status(500).json({ 
      error: errorMessage,
      code: error.code,
      detail: process.env.NODE_ENV === 'development' ? error.detail : undefined
    });
  }
});

// DELETE /api/favorites/:item_id - Remove item from favorites
router.delete('/favorites/:item_id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { item_id } = req.params;
    const { item_type } = req.query;

    if (!item_type || !['album', 'tour'].includes(item_type)) {
      return res.status(400).json({ error: 'item_type query parameter is required and must be "album" or "tour"' });
    }

    const result = await pool.query(
      'DELETE FROM user_favorites WHERE user_id = $1 AND item_id = $2 AND item_type = $3 RETURNING id',
      [userId, item_id, item_type]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Favorite not found' });
    }

    res.json({ message: 'Favorite removed successfully' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

