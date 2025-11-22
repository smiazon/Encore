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

module.exports = router;

