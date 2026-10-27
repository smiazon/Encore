const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Elo rating system constants
const K_FACTOR = 32;

function calculateElo(winnerScore, loserScore) {
  const expectedWinner = 1 / (1 + Math.pow(10, (loserScore - winnerScore) / 400));
  const expectedLoser = 1 / (1 + Math.pow(10, (winnerScore - loserScore) / 400));
  
  const newWinnerScore = winnerScore + K_FACTOR * (1 - expectedWinner);
  const newLoserScore = loserScore + K_FACTOR * (0 - expectedLoser);
  
  return { newWinnerScore, newLoserScore };
}

// POST /api/vote
router.post('/vote', authenticateToken, async (req, res) => {
  try {
    const { itemAId, itemBId, winnerId, itemType } = req.body;
    const userId = req.user.userId;

    if (!itemAId || !itemBId || !winnerId || !itemType) {
      return res.status(400).json({ error: 'itemAId, itemBId, winnerId, and itemType are required' });
    }

    if (!['album', 'tour'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType must be "album" or "tour"' });
    }

    if (itemAId === itemBId) {
      return res.status(400).json({ error: 'itemAId and itemBId must be different' });
    }

    if (winnerId !== itemAId && winnerId !== itemBId) {
      return res.status(400).json({ error: 'winnerId must be either itemAId or itemBId' });
    }

    const tableName = itemType === 'album' ? 'albums' : 'tours';
    const loserId = winnerId === itemAId ? itemBId : itemAId;

    // Get current scores
    const winnerResult = await pool.query(
      `SELECT score FROM ${tableName} WHERE id = $1`,
      [winnerId]
    );
    const loserResult = await pool.query(
      `SELECT score FROM ${tableName} WHERE id = $1`,
      [loserId]
    );

    if (winnerResult.rows.length === 0 || loserResult.rows.length === 0) {
      return res.status(404).json({ error: 'One or both items not found' });
    }

    const winnerScore = parseFloat(winnerResult.rows[0].score);
    const loserScore = parseFloat(loserResult.rows[0].score);

    // Calculate new Elo scores
    const { newWinnerScore, newLoserScore } = calculateElo(winnerScore, loserScore);

    // Update scores in database
    await pool.query(
      `UPDATE ${tableName} SET score = $1 WHERE id = $2`,
      [newWinnerScore, winnerId]
    );
    await pool.query(
      `UPDATE ${tableName} SET score = $1 WHERE id = $2`,
      [newLoserScore, loserId]
    );

    // Record the comparison
    await pool.query(
      `INSERT INTO pairwise_comparisons (user_id, item_a_id, item_b_id, winner_id, item_type)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, itemAId, itemBId, winnerId, itemType]
    );

    res.json({
      message: 'Vote recorded successfully',
      winner: { id: winnerId, newScore: newWinnerScore },
      loser: { id: loserId, newScore: newLoserScore }
    });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/vote/smart-pair - Get a smart comparison pair based on user preferences
router.get('/vote/smart-pair', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { itemType = 'album' } = req.query;

    if (!['album', 'tour'].includes(itemType)) {
      return res.status(400).json({ error: 'itemType must be "album" or "tour"' });
    }

    const tableName = itemType === 'album' ? 'albums' : 'tours';
    const artistColumn = itemType === 'album' ? 'artist' : 'artist';
    const yearColumn = itemType === 'album' ? 'release_year' : 'year_start';

    // Optional scope: rank one artist's albums or tours against each other
    const artistFilter = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
    if (artistFilter) {
      const scoped = await pool.query(
        `SELECT * FROM ${tableName} WHERE LOWER(artist) = LOWER($1) ORDER BY RANDOM() LIMIT 2`,
        [artistFilter]
      );
      if (scoped.rows.length < 2) {
        return res.status(404).json({ error: `Not enough ${itemType}s by ${artistFilter} to compare yet` });
      }
      return res.json({ itemA: scoped.rows[0], itemB: scoped.rows[1], scope: { artist: scoped.rows[0].artist } });
    }

    // Check if user has seed favorites
    const seedFavoritesQuery = `
      SELECT uf.item_id, 
             CASE 
               WHEN $2 = 'album' THEN a.artist
               ELSE t.artist
             END as artist
      FROM user_favorites uf
      LEFT JOIN albums a ON $2 = 'album' AND uf.item_id = a.id
      LEFT JOIN tours t ON $2 = 'tour' AND uf.item_id = t.id
      WHERE uf.user_id = $1 
        AND uf.item_type = $2 
        AND uf.is_seed = TRUE
      LIMIT 5
    `;
    const seedFavoritesResult = await pool.query(seedFavoritesQuery, [userId, itemType]);
    const seedFavorites = seedFavoritesResult.rows;

    let items = [];
    let query = '';

    if (seedFavorites.length > 0) {
      // User has seed favorites - find similar albums
      const favoriteArtists = seedFavorites.map(f => f.artist).filter(Boolean);
      const favoriteIds = seedFavorites.map(f => f.item_id);

      if (favoriteArtists.length > 0 && favoriteIds.length > 0) {
        try {
          // Find albums by same artists or similar artists
          // Also include albums that users who liked seed favorites also liked
          query = `
            WITH seed_artists AS (
              SELECT DISTINCT artist
              FROM ${tableName}
              WHERE id = ANY($1::int[])
            ),
            similar_by_artist AS (
              SELECT id
              FROM ${tableName}
              WHERE artist = ANY($2::text[])
                AND id != ALL($1::int[])
              ORDER BY score DESC
              LIMIT 50
            ),
            similar_by_users AS (
              SELECT DISTINCT pc.winner_id as id
              FROM pairwise_comparisons pc
              WHERE pc.item_type = $3
                AND pc.winner_id != ALL($1::int[])
                AND EXISTS (
                  SELECT 1
                  FROM pairwise_comparisons pc2
                  WHERE pc2.user_id = pc.user_id
                    AND pc2.item_type = $3
                    AND pc2.winner_id = ANY($1::int[])
                )
              LIMIT 50
            ),
            combined AS (
              SELECT id FROM similar_by_artist
              UNION
              SELECT id FROM similar_by_users
            )
            SELECT id FROM combined
            ORDER BY RANDOM()
            LIMIT 100
          `;
          const result = await pool.query(query, [favoriteIds, favoriteArtists, itemType]);
          items = result.rows.map(r => r.id);
        } catch (error) {
          console.error('Error fetching smart pairs:', error);
          // Fall through to random selection
        }
      }
    }

    // If we don't have enough items from smart recommendations, fill with random
    if (items.length < 2) {
      try {
        const excludeIds = items.length > 0 ? items : [];
        const randomQuery = excludeIds.length > 0
          ? `SELECT id FROM ${tableName} WHERE id != ALL($1::int[]) ORDER BY RANDOM() LIMIT ${Math.max(100 - items.length, 2)}`
          : `SELECT id FROM ${tableName} ORDER BY RANDOM() LIMIT ${Math.max(100 - items.length, 2)}`;
        
        const randomResult = excludeIds.length > 0
          ? await pool.query(randomQuery, [excludeIds])
          : await pool.query(randomQuery);
        
        items = [...items, ...randomResult.rows.map(r => r.id)];
      } catch (error) {
        console.error('Error fetching random items:', error);
      }
    }

    if (items.length < 2) {
      // Fallback to completely random
      const fallbackResult = await pool.query(
        `SELECT id FROM ${tableName} ORDER BY RANDOM() LIMIT 100`
      );
      items = fallbackResult.rows.map(r => r.id);
    }

    // Shuffle and pick two different items
    const shuffled = items.sort(() => Math.random() - 0.5);
    let itemAId = shuffled[0];
    let itemBId = shuffled[1];
    
    // Ensure they're different
    let attempts = 0;
    while (itemAId === itemBId && shuffled.length > 1 && attempts < 10) {
      itemBId = shuffled[Math.floor(Math.random() * shuffled.length)];
      attempts++;
    }

    // Get full item details
    const itemAQuery = `
      SELECT * FROM ${tableName} WHERE id = $1
    `;
    const itemBQuery = `
      SELECT * FROM ${tableName} WHERE id = $1
    `;

    const [itemAResult, itemBResult] = await Promise.all([
      pool.query(itemAQuery, [itemAId]),
      pool.query(itemBQuery, [itemBId])
    ]);

    if (itemAResult.rows.length === 0 || itemBResult.rows.length === 0) {
      return res.status(404).json({ error: 'Could not find items for comparison' });
    }

    res.json({
      itemA: itemAResult.rows[0],
      itemB: itemBResult.rows[0]
    });
  } catch (error) {
    console.error('Smart pair error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

