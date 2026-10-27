const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/me/comparisons - Get current user's comparison history
router.get('/users/me/comparisons', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 50, offset = 0, itemType } = req.query;

    let query = '';
    let params = [userId, parseInt(limit), parseInt(offset)];

    if (itemType && ['album', 'tour'].includes(itemType)) {
      // Get comparisons for specific item type
      query = `
        SELECT 
          pc.id,
          pc.item_a_id,
          pc.item_b_id,
          pc.winner_id,
          pc.item_type,
          pc.timestamp,
          CASE 
            WHEN pc.item_type = 'album' THEN 
              json_build_object(
                'id', a1.id,
                'name', a1.name,
                'artist', a1.artist,
                'release_year', a1.release_year,
                'score', a1.score
              )
            ELSE 
              json_build_object(
                'id', t1.id,
                'name', t1.name,
                'artist', t1.artist,
                'year_start', t1.year_start,
                'year_end', t1.year_end,
                'region', t1.region,
                'score', t1.score
              )
          END as item_a,
          CASE 
            WHEN pc.item_type = 'album' THEN 
              json_build_object(
                'id', a2.id,
                'name', a2.name,
                'artist', a2.artist,
                'release_year', a2.release_year,
                'score', a2.score
              )
            ELSE 
              json_build_object(
                'id', t2.id,
                'name', t2.name,
                'artist', t2.artist,
                'year_start', t2.year_start,
                'year_end', t2.year_end,
                'region', t2.region,
                'score', t2.score
              )
          END as item_b
        FROM pairwise_comparisons pc
        LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
        LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
        LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
        LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
        WHERE pc.user_id = $1 AND pc.item_type = $4
        ORDER BY pc.timestamp DESC
        LIMIT $2 OFFSET $3
      `;
      params.push(itemType);
    } else {
      // Get all comparisons
      query = `
        SELECT 
          pc.id,
          pc.item_a_id,
          pc.item_b_id,
          pc.winner_id,
          pc.item_type,
          pc.timestamp,
          CASE 
            WHEN pc.item_type = 'album' THEN 
              json_build_object(
                'id', a1.id,
                'name', a1.name,
                'artist', a1.artist,
                'release_year', a1.release_year,
                'score', a1.score
              )
            ELSE 
              json_build_object(
                'id', t1.id,
                'name', t1.name,
                'artist', t1.artist,
                'year_start', t1.year_start,
                'year_end', t1.year_end,
                'region', t1.region,
                'score', t1.score
              )
          END as item_a,
          CASE 
            WHEN pc.item_type = 'album' THEN 
              json_build_object(
                'id', a2.id,
                'name', a2.name,
                'artist', a2.artist,
                'release_year', a2.release_year,
                'score', a2.score
              )
            ELSE 
              json_build_object(
                'id', t2.id,
                'name', t2.name,
                'artist', t2.artist,
                'year_start', t2.year_start,
                'year_end', t2.year_end,
                'region', t2.region,
                'score', t2.score
              )
          END as item_b
        FROM pairwise_comparisons pc
        LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
        LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
        LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
        LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
        WHERE pc.user_id = $1
        ORDER BY pc.timestamp DESC
        LIMIT $2 OFFSET $3
      `;
    }

    const result = await pool.query(query, params);

    // Parse JSON objects if they're strings (PostgreSQL sometimes returns JSON as strings)
    const parsedRows = result.rows.map(row => ({
      ...row,
      item_a: typeof row.item_a === 'string' ? JSON.parse(row.item_a) : row.item_a,
      item_b: typeof row.item_b === 'string' ? JSON.parse(row.item_b) : row.item_b
    }));

    // Get total count for pagination
    const countQuery = itemType 
      ? 'SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND item_type = $2'
      : 'SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1';
    
    const countParams = itemType ? [userId, itemType] : [userId];
    const countResult = await pool.query(countQuery, countParams);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      comparisons: parsedRows,
      total: totalCount,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Get comparisons error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/me/stats - Get current user's statistics
router.get('/users/me/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get total comparisons
    const totalResult = await pool.query(
      'SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1',
      [userId]
    );
    const totalComparisons = parseInt(totalResult.rows[0].count);

    // Get comparisons by type
    const albumResult = await pool.query(
      'SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND item_type = $2',
      [userId, 'album']
    );
    const albumComparisons = parseInt(albumResult.rows[0].count);

    const tourResult = await pool.query(
      'SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND item_type = $2',
      [userId, 'tour']
    );
    const tourComparisons = parseInt(tourResult.rows[0].count);

    // Get first and last comparison dates
    const dateResult = await pool.query(
      'SELECT MIN(timestamp) as first_comparison, MAX(timestamp) as last_comparison FROM pairwise_comparisons WHERE user_id = $1',
      [userId]
    );
    const firstComparison = dateResult.rows[0].first_comparison;
    const lastComparison = dateResult.rows[0].last_comparison;

    // Calculate accuracy (how often user picked the higher-scored item)
    let accuracy = null;
    if (totalComparisons > 0) {
      const accuracyQuery = `
        SELECT COUNT(*) as correct_picks
        FROM pairwise_comparisons pc
        LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
        LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
        LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
        LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
        WHERE pc.user_id = $1
        AND (
          (pc.item_type = 'album' AND (
            (pc.winner_id = pc.item_a_id AND a1.score >= a2.score) OR
            (pc.winner_id = pc.item_b_id AND a2.score >= a1.score)
          )) OR
          (pc.item_type = 'tour' AND (
            (pc.winner_id = pc.item_a_id AND t1.score >= t2.score) OR
            (pc.winner_id = pc.item_b_id AND t2.score >= t1.score)
          ))
        )
      `;
      const accuracyResult = await pool.query(accuracyQuery, [userId]);
      const correctPicks = parseInt(accuracyResult.rows[0].correct_picks);
      accuracy = totalComparisons > 0 ? (correctPicks / totalComparisons * 100).toFixed(1) : 0;
    }

    // Get favorite artists (top 5 most voted on)
    // Use UNION to get artists from both item_a and item_b
    const favoriteArtistsQuery = `
      SELECT artist, COUNT(*) as vote_count
      FROM (
        SELECT 
          CASE 
            WHEN pc.item_type = 'album' THEN a1.artist
            ELSE t1.artist
          END as artist
        FROM pairwise_comparisons pc
        LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
        LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
        WHERE pc.user_id = $1
        AND (a1.artist IS NOT NULL OR t1.artist IS NOT NULL)
        
        UNION ALL
        
        SELECT 
          CASE 
            WHEN pc.item_type = 'album' THEN a2.artist
            ELSE t2.artist
          END as artist
        FROM pairwise_comparisons pc
        LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
        LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
        WHERE pc.user_id = $1
        AND (a2.artist IS NOT NULL OR t2.artist IS NOT NULL)
      ) as all_artists
      WHERE artist IS NOT NULL
      GROUP BY artist
      ORDER BY vote_count DESC
      LIMIT 5
    `;
    const favoriteArtistsResult = await pool.query(favoriteArtistsQuery, [userId]);
    const favoriteArtists = favoriteArtistsResult.rows.map(row => ({
      artist: row.artist,
      voteCount: parseInt(row.vote_count)
    }));

    // Get comparisons in last 7 days
    const recentResult = await pool.query(
      `SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND timestamp >= NOW() - INTERVAL '7 days'`,
      [userId]
    );
    const recentComparisons = parseInt(recentResult.rows[0].count);

    // Calculate average votes per day
    let avgVotesPerDay = 0;
    if (firstComparison && lastComparison) {
      const daysDiff = Math.max(1, Math.ceil((new Date(lastComparison) - new Date(firstComparison)) / (1000 * 60 * 60 * 24)));
      avgVotesPerDay = (totalComparisons / daysDiff).toFixed(2);
    }

    res.json({
      totalComparisons,
      albumComparisons,
      tourComparisons,
      firstComparison,
      lastComparison,
      accuracy: accuracy ? parseFloat(accuracy) : null,
      favoriteArtists,
      recentComparisons,
      avgVotesPerDay: parseFloat(avgVotesPerDay)
    });
  } catch (error) {
    console.error('Get stats error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// GET /api/leaderboard - Get leaderboard of top users
router.get('/leaderboard', async (req, res) => {
  try {
    const { metric = 'votes', limit = 50 } = req.query;
    const validLimit = Math.min(parseInt(limit) || 50, 100);

    let query = '';
    let orderBy = '';

    switch (metric) {
      case 'votes':
        // Top users by total votes
        query = `
          SELECT 
            u.id,
            u.username,
            u.avatar_url,
            COUNT(pc.id) as total_votes,
            COUNT(CASE WHEN pc.item_type = 'album' THEN 1 END) as album_votes,
            COUNT(CASE WHEN pc.item_type = 'tour' THEN 1 END) as tour_votes,
            MIN(pc.timestamp) as first_vote,
            MAX(pc.timestamp) as last_vote
          FROM users u
          LEFT JOIN pairwise_comparisons pc ON u.id = pc.user_id
          GROUP BY u.id, u.username, u.avatar_url
          HAVING COUNT(pc.id) > 0
          ORDER BY total_votes DESC
          LIMIT $1
        `;
        break;

      case 'accuracy':
        // Top users by accuracy (requires complex calculation)
        query = `
          WITH user_accuracy AS (
            SELECT 
              pc.user_id,
              COUNT(*) as total_votes,
              SUM(
                CASE 
                  WHEN pc.item_type = 'album' AND (
                    (pc.winner_id = pc.item_a_id AND a1.score >= a2.score) OR
                    (pc.winner_id = pc.item_b_id AND a2.score >= a1.score)
                  ) THEN 1
                  WHEN pc.item_type = 'tour' AND (
                    (pc.winner_id = pc.item_a_id AND t1.score >= t2.score) OR
                    (pc.winner_id = pc.item_b_id AND t2.score >= t1.score)
                  ) THEN 1
                  ELSE 0
                END
              ) as correct_picks
            FROM pairwise_comparisons pc
            LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
            LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
            LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
            LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
            GROUP BY pc.user_id
            HAVING COUNT(*) >= 10
          )
          SELECT 
            u.id,
            u.username,
            u.avatar_url,
            ua.total_votes,
            ua.correct_picks,
            ROUND((ua.correct_picks::numeric / ua.total_votes * 100), 1) as accuracy_percentage
          FROM user_accuracy ua
          JOIN users u ON ua.user_id = u.id
          ORDER BY accuracy_percentage DESC, total_votes DESC
          LIMIT $1
        `;
        break;

      case 'recent':
        // Most active users in last 7 days
        query = `
          SELECT 
            u.id,
            u.username,
            u.avatar_url,
            COUNT(pc.id) as recent_votes,
            COUNT(DISTINCT pc.timestamp::date) as active_days
          FROM users u
          JOIN pairwise_comparisons pc ON u.id = pc.user_id
          WHERE pc.timestamp >= NOW() - INTERVAL '7 days'
          GROUP BY u.id, u.username, u.avatar_url
          ORDER BY recent_votes DESC, active_days DESC
          LIMIT $1
        `;
        break;

      default:
        return res.status(400).json({ error: 'Invalid metric. Use: votes, accuracy, or recent' });
    }

    const result = await pool.query(query, [validLimit]);

    res.json({
      metric,
      users: result.rows,
      limit: validLimit
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/search - Search users by username
router.get('/users/search', async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.json({ users: [] });
    }

    const searchTerm = `%${q.trim().toLowerCase()}%`;
    const query = `
      SELECT 
        u.id,
        u.username,
        u.avatar_url,
        u.created_at,
        (SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = u.id) as total_votes,
        (SELECT COUNT(*) FROM comments WHERE user_id = u.id) as total_comments,
        (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count
      FROM users u
      WHERE LOWER(u.username) LIKE $1
      ORDER BY 
        CASE WHEN LOWER(u.username) = LOWER($2) THEN 1 ELSE 2 END,
        u.username ASC
      LIMIT $3
    `;

    const result = await pool.query(query, [searchTerm, q.trim(), parseInt(limit)]);
    
    const users = result.rows.map(row => ({
      id: row.id,
      username: row.username,
      avatar_url: row.avatar_url,
      created_at: row.created_at,
      stats: {
        totalVotes: parseInt(row.total_votes) || 0,
        totalComments: parseInt(row.total_comments) || 0,
        followersCount: parseInt(row.followers_count) || 0
      }
    }));

    res.json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/me/ranked-albums - Get user's ranked albums from votes
router.get('/users/me/ranked-albums', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 100, offset = 0, sort = 'score' } = req.query;

    // Get all unique albums user has voted on as winners, with their current scores
    // We'll use a user-specific scoring system based on how many times they voted for each album
    const query = `
      WITH user_album_votes AS (
        SELECT 
          pc.winner_id as album_id,
          COUNT(*) as vote_count,
          MAX(pc.timestamp) as last_voted,
          MIN(pc.timestamp) as first_voted
        FROM pairwise_comparisons pc
        WHERE pc.user_id = $1 
          AND pc.item_type = 'album'
          AND pc.winner_id IS NOT NULL
        GROUP BY pc.winner_id
      ),
      album_details AS (
        SELECT 
          uav.album_id,
          uav.vote_count,
          uav.last_voted,
          uav.first_voted,
          a.name,
          a.artist,
          a.release_year,
          a.cover_image_url,
          a.slug,
          a.score as global_score,
          -- Calculate user's personal score: base score + vote count bonus
          (a.score + (uav.vote_count * 10)) as personal_score
        FROM user_album_votes uav
        JOIN albums a ON uav.album_id = a.id
      )
      SELECT 
        album_id as id,
        name,
        artist,
        release_year,
        cover_image_url,
        slug,
        global_score,
        personal_score,
        vote_count,
        last_voted,
        first_voted
      FROM album_details
      ORDER BY 
        CASE 
          WHEN $4 = 'score' THEN personal_score 
          WHEN $4 = 'recent' THEN EXTRACT(EPOCH FROM last_voted)
          WHEN $4 = 'votes' THEN vote_count
          ELSE personal_score
        END DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [userId, parseInt(limit), parseInt(offset), sort]);

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(DISTINCT winner_id) as total
       FROM pairwise_comparisons
       WHERE user_id = $1 AND item_type = 'album'`,
      [userId]
    );
    const total = parseInt(countResult.rows[0].total);

    res.json({
      albums: result.rows,
      total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Get ranked albums error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/me/taste-insights - Get user's taste insights
router.get('/users/me/taste-insights', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get top artists from votes (only albums)
    const topArtistsQuery = `
      SELECT 
        CASE 
          WHEN pc.winner_id = pc.item_a_id THEN a1.artist 
          ELSE a2.artist 
        END as artist,
        COUNT(*) as vote_count
      FROM pairwise_comparisons pc
      LEFT JOIN albums a1 ON pc.item_a_id = a1.id
      LEFT JOIN albums a2 ON pc.item_b_id = a2.id
      WHERE pc.user_id = $1 
        AND pc.item_type = 'album'
        AND (
          (pc.winner_id = pc.item_a_id AND a1.artist IS NOT NULL) OR
          (pc.winner_id = pc.item_b_id AND a2.artist IS NOT NULL)
        )
      GROUP BY 
        CASE 
          WHEN pc.winner_id = pc.item_a_id THEN a1.artist 
          ELSE a2.artist 
        END
      HAVING 
        CASE 
          WHEN pc.winner_id = pc.item_a_id THEN a1.artist 
          ELSE a2.artist 
        END IS NOT NULL
      ORDER BY vote_count DESC
      LIMIT 10
    `;

    const topArtistsResult = await pool.query(topArtistsQuery, [userId]);
    const topArtists = topArtistsResult.rows.map(row => ({
      artist: row.artist,
      voteCount: parseInt(row.vote_count)
    }));

    // Get total albums voted on
    const totalAlbumsResult = await pool.query(
      `SELECT COUNT(DISTINCT winner_id) as total
       FROM pairwise_comparisons
       WHERE user_id = $1 AND item_type = 'album'`,
      [userId]
    );
    const totalAlbums = parseInt(totalAlbumsResult.rows[0].total);

    // Calculate profile completion percentage (100 albums = 100%)
    const profileCompletion = Math.min(100, Math.round((totalAlbums / 100) * 100));

    res.json({
      topArtists,
      totalAlbums,
      profileCompletion,
      milestones: {
        next: totalAlbums < 25 ? 25 : totalAlbums < 50 ? 50 : totalAlbums < 100 ? 100 : null,
        reached: [
          totalAlbums >= 25 && 25,
          totalAlbums >= 50 && 50,
          totalAlbums >= 100 && 100
        ].filter(Boolean)
      }
    });
  } catch (error) {
    console.error('Get taste insights error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/me/onboarding-status - Check onboarding status
router.get('/users/me/onboarding-status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Check if user has completed onboarding (handle case where column might not exist)
    let onboardingCompleted = false;
    try {
      const userResult = await pool.query(
        'SELECT onboarding_completed FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      onboardingCompleted = userResult.rows[0].onboarding_completed || false;
    } catch (userError) {
      // If onboarding_completed column doesn't exist, assume not completed
      if (userError.message && userError.message.includes('onboarding_completed')) {
        onboardingCompleted = false;
      } else {
        throw userError;
      }
    }

    // Count seed favorites (handle case where is_seed column might not exist)
    let seedFavoritesCount = 0;
    try {
      const seedFavoritesResult = await pool.query(
        'SELECT COUNT(*) as count FROM user_favorites WHERE user_id = $1 AND is_seed = TRUE AND item_type = $2',
        [userId, 'album']
      );
      seedFavoritesCount = parseInt(seedFavoritesResult.rows[0].count);
    } catch (countError) {
      // If is_seed column doesn't exist, count all favorites as seed
      if (countError.message && countError.message.includes('is_seed')) {
        const allFavoritesResult = await pool.query(
          'SELECT COUNT(*) as count FROM user_favorites WHERE user_id = $1 AND item_type = $2',
          [userId, 'album']
        );
        seedFavoritesCount = parseInt(allFavoritesResult.rows[0].count);
      } else {
        // If error is something else, just set to 0
        seedFavoritesCount = 0;
      }
    }

    res.json({
      onboardingCompleted,
      seedFavoritesCount,
      needsOnboarding: !onboardingCompleted && seedFavoritesCount < 5
    });
  } catch (error) {
    console.error('Get onboarding status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/users/me/complete-onboarding - Mark onboarding as complete
router.post('/users/me/complete-onboarding', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Count seed favorites (handle case where is_seed column might not exist)
    let seedFavoritesCount = 0;
    try {
      const seedFavoritesResult = await pool.query(
        'SELECT COUNT(*) as count FROM user_favorites WHERE user_id = $1 AND is_seed = TRUE AND item_type = $2',
        [userId, 'album']
      );
      seedFavoritesCount = parseInt(seedFavoritesResult.rows[0].count);
    } catch (countError) {
      // If is_seed column doesn't exist, count all favorites as seed
      if (countError.message && countError.message.includes('is_seed')) {
        const allFavoritesResult = await pool.query(
          'SELECT COUNT(*) as count FROM user_favorites WHERE user_id = $1 AND item_type = $2',
          [userId, 'album']
        );
        seedFavoritesCount = parseInt(allFavoritesResult.rows[0].count);
      } else {
        throw countError;
      }
    }

    // Allow completion with 0 favorites (skip option) or 5+ favorites
    // Only require 5 if they're trying to complete with favorites
    const { requireFavorites } = req.body || {};
    if (requireFavorites === true && seedFavoritesCount < 5) {
      return res.status(400).json({ 
        error: 'Please select at least 5 favorite albums to complete onboarding',
        seedFavoritesCount 
      });
    }

    // Mark onboarding as complete (handle case where column might not exist)
    try {
      await pool.query(
        'UPDATE users SET onboarding_completed = TRUE WHERE id = $1',
        [userId]
      );
    } catch (updateError) {
      // If onboarding_completed column doesn't exist, that's okay - user can still proceed
      console.log('onboarding_completed column might not exist:', updateError.message);
    }

    res.json({ 
      message: 'Onboarding completed successfully',
      onboardingCompleted: true,
      seedFavoritesCount
    });
  } catch (error) {
    console.error('Complete onboarding error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

