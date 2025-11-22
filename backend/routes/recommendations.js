const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const {
  getUsersWhoLikedAlsoLiked,
  getPersonalizedRecommendations,
  getItemBasedRecommendations
} = require('../utils/recommendations');

const router = express.Router();

/**
 * GET /api/recommendations/personalized
 * Get personalized recommendations for the current user
 */
router.get('/personalized', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { itemType = 'album', limit = 10 } = req.query;

    if (!['album', 'tour'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType must be "album" or "tour"' });
    }

    const recommendations = await getPersonalizedRecommendations(
      userId,
      itemType,
      parseInt(limit)
    );

    res.json({
      recommendations,
      itemType,
      count: recommendations.length
    });
  } catch (error) {
    console.error('Get personalized recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/recommendations/item-based
 * Get recommendations based on user's favorite items
 */
router.get('/item-based', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { itemType = 'album', limit = 10 } = req.query;

    if (!['album', 'tour'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType must be "album" or "tour"' });
    }

    const recommendations = await getItemBasedRecommendations(
      userId,
      itemType,
      parseInt(limit)
    );

    res.json({
      recommendations,
      itemType,
      count: recommendations.length
    });
  } catch (error) {
    console.error('Get item-based recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/recommendations/users-who-liked/:itemId
 * Get items that users who liked this item also liked
 * "Users who liked X also liked Y"
 */
router.get('/users-who-liked/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { itemType = 'album', limit = 10 } = req.query;

    if (!['album', 'tour'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType must be "album" or "tour"' });
    }

    // Verify item exists
    const tableName = itemType === 'album' ? 'albums' : 'tours';
    const itemCheck = await pool.query(
      `SELECT id FROM ${tableName} WHERE id = $1`,
      [itemId]
    );

    if (itemCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const recommendations = await getUsersWhoLikedAlsoLiked(
      parseInt(itemId),
      itemType,
      parseInt(limit)
    );

    res.json({
      recommendations,
      itemType,
      itemId: parseInt(itemId),
      count: recommendations.length
    });
  } catch (error) {
    console.error('Get users-who-liked recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

