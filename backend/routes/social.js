const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/social/follow/:userId - Follow a user
router.post('/social/follow/:userId', authenticateToken, async (req, res) => {
  try {
    const followerId = req.user.userId;
    const followingId = parseInt(req.params.userId);

    if (followerId === followingId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    // Check if user exists
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [followingId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already following
    const existingFollow = await pool.query(
      'SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, followingId]
    );

    if (existingFollow.rows.length > 0) {
      return res.status(400).json({ error: 'Already following this user' });
    }

    // Create follow relationship
    await pool.query(
      'INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)',
      [followerId, followingId]
    );

    res.json({ message: 'Successfully followed user' });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/social/follow/:userId - Unfollow a user
router.delete('/social/follow/:userId', authenticateToken, async (req, res) => {
  try {
    const followerId = req.user.userId;
    const followingId = parseInt(req.params.userId);

    const result = await pool.query(
      'DELETE FROM follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, followingId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Not following this user' });
    }

    res.json({ message: 'Successfully unfollowed user' });
  } catch (error) {
    console.error('Unfollow error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/social/following - Get users the current user is following
router.get('/social/following', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      `SELECT 
        u.id,
        u.username,
        u.avatar_url,
        u.created_at,
        f.created_at as followed_at
      FROM follows f
      JOIN users u ON f.following_id = u.id
      WHERE f.follower_id = $1
      ORDER BY f.created_at DESC`,
      [userId]
    );

    res.json({ following: result.rows });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/social/followers - Get users following the current user
router.get('/social/followers', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      `SELECT 
        u.id,
        u.username,
        u.avatar_url,
        u.created_at,
        f.created_at as followed_at
      FROM follows f
      JOIN users u ON f.follower_id = u.id
      WHERE f.following_id = $1
      ORDER BY f.created_at DESC`,
      [userId]
    );

    res.json({ followers: result.rows });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/social/follow-status/:userId - Check if current user follows a specific user
router.get('/social/follow-status/:userId', authenticateToken, async (req, res) => {
  try {
    const followerId = req.user.userId;
    const followingId = parseInt(req.params.userId);

    const result = await pool.query(
      'SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, followingId]
    );

    res.json({ isFollowing: result.rows.length > 0 });
  } catch (error) {
    console.error('Get follow status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/social/activity - Get activity feed (votes and comments from followed users)
router.get('/social/activity', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 50, offset = 0 } = req.query;

    // Check if user follows anyone
    const followCheck = await pool.query(
      'SELECT COUNT(*) FROM follows WHERE follower_id = $1',
      [userId]
    );
    const followingCount = parseInt(followCheck.rows[0].count);

    // If user doesn't follow anyone, return empty array
    if (followingCount === 0) {
      return res.json({ activities: [] });
    }

    // Get activity from users being followed
    // Fetch votes and comments separately, then combine
    const votesQuery = `
      SELECT 
        'vote' as activity_type,
        pc.id as activity_id,
        pc.user_id,
        u.username,
        u.avatar_url,
        pc.timestamp as activity_time,
        pc.item_type,
        pc.item_a_id,
        pc.item_b_id,
        pc.winner_id,
        NULL::text as comment_content,
        NULL::integer as item_id,
        CASE 
          WHEN pc.item_type = 'album' THEN 
            json_build_object(
              'id', a1.id,
              'name', a1.name,
              'artist', a1.artist,
              'year', a1.release_year,
              'cover_image_url', a1.cover_image_url,
              'slug', a1.slug
            )
          ELSE 
            json_build_object(
              'id', t1.id,
              'name', t1.name,
              'artist', t1.artist,
              'year', t1.year_start,
              'cover_image_url', t1.cover_image_url,
              'slug', t1.slug
            )
        END as item_a,
        CASE 
          WHEN pc.item_type = 'album' THEN 
            json_build_object(
              'id', a2.id,
              'name', a2.name,
              'artist', a2.artist,
              'year', a2.release_year,
              'cover_image_url', a2.cover_image_url,
              'slug', a2.slug
            )
          ELSE 
            json_build_object(
              'id', t2.id,
              'name', t2.name,
              'artist', t2.artist,
              'year', t2.year_start,
              'cover_image_url', t2.cover_image_url,
              'slug', t2.slug
            )
        END as item_b
      FROM pairwise_comparisons pc
      JOIN users u ON pc.user_id = u.id
      JOIN follows f ON f.following_id = pc.user_id
      LEFT JOIN albums a1 ON pc.item_type = 'album' AND pc.item_a_id = a1.id
      LEFT JOIN albums a2 ON pc.item_type = 'album' AND pc.item_b_id = a2.id
      LEFT JOIN tours t1 ON pc.item_type = 'tour' AND pc.item_a_id = t1.id
      LEFT JOIN tours t2 ON pc.item_type = 'tour' AND pc.item_b_id = t2.id
      WHERE f.follower_id = $1
      AND pc.user_id != $1
      ORDER BY pc.timestamp DESC
      LIMIT $2
    `;

    const commentsQuery = `
      SELECT 
        'comment' as activity_type,
        c.id as activity_id,
        c.user_id,
        u.username,
        u.avatar_url,
        c.created_at as activity_time,
        c.item_type,
        NULL::integer as item_a_id,
        NULL::integer as item_b_id,
        NULL::integer as winner_id,
        c.content as comment_content,
        c.item_id,
        CASE 
          WHEN c.item_type = 'album' THEN 
            json_build_object(
              'id', a.id,
              'name', a.name,
              'artist', a.artist,
              'year', a.release_year,
              'cover_image_url', a.cover_image_url,
              'slug', a.slug
            )
          ELSE 
            json_build_object(
              'id', t.id,
              'name', t.name,
              'artist', t.artist,
              'year', t.year_start,
              'cover_image_url', t.cover_image_url,
              'slug', t.slug
            )
        END as item_a,
        NULL::jsonb as item_b
      FROM comments c
      JOIN users u ON c.user_id = u.id
      JOIN follows f ON f.following_id = c.user_id
      LEFT JOIN albums a ON c.item_type = 'album' AND c.item_id = a.id
      LEFT JOIN tours t ON c.item_type = 'tour' AND c.item_id = t.id
      WHERE f.follower_id = $1
      AND c.user_id != $1
      ORDER BY c.created_at DESC
      LIMIT $2
    `;

    // Fetch votes and comments separately
    const [votesResult, commentsResult] = await Promise.all([
      pool.query(votesQuery, [userId, parseInt(limit)]),
      pool.query(commentsQuery, [userId, parseInt(limit)])
    ]);

    // Combine and sort by time
    const allActivities = [
      ...votesResult.rows.map(row => ({ ...row, activity_time: row.activity_time })),
      ...commentsResult.rows.map(row => ({ ...row, activity_time: row.activity_time }))
    ].sort((a, b) => new Date(b.activity_time) - new Date(a.activity_time))
     .slice(0, parseInt(limit));

    const result = { rows: allActivities };

    // Parse JSON objects
    const enrichedActivities = result.rows.map(activity => {
      try {
        const parsed = {
          ...activity,
          item_a: activity.item_a 
            ? (typeof activity.item_a === 'string' ? JSON.parse(activity.item_a) : activity.item_a)
            : null,
          item_b: activity.item_b 
            ? (typeof activity.item_b === 'string' ? JSON.parse(activity.item_b) : activity.item_b)
            : null
        };
        
        // For comments, rename item_a to item
        if (activity.activity_type === 'comment') {
          parsed.item = parsed.item_a;
          delete parsed.item_a;
          delete parsed.item_b;
        }
        
        return parsed;
      } catch (parseError) {
        console.error('Error parsing activity item:', parseError, activity);
        // Return activity without parsed items if parsing fails
        return {
          ...activity,
          item_a: null,
          item_b: null
        };
      }
    });

    res.json({ activities: enrichedActivities });
  } catch (error) {
    console.error('Get activity feed error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/social/user/:userId - Get public user profile with stats
router.get('/social/user/:userId', authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);

    // Get user info
    const userResult = await pool.query(
      'SELECT id, username, avatar_url, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Get stats
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1) as total_votes,
        (SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND item_type = 'album') as album_votes,
        (SELECT COUNT(*) FROM pairwise_comparisons WHERE user_id = $1 AND item_type = 'tour') as tour_votes,
        (SELECT COUNT(*) FROM comments WHERE user_id = $1) as total_comments,
        (SELECT COUNT(*) FROM user_favorites WHERE user_id = $1) as total_favorites,
        (SELECT COUNT(*) FROM follows WHERE follower_id = $1) as following_count,
        (SELECT COUNT(*) FROM follows WHERE following_id = $1) as followers_count
    `;

    const statsResult = await pool.query(statsQuery, [userId]);
    const stats = {
      totalVotes: parseInt(statsResult.rows[0].total_votes) || 0,
      albumVotes: parseInt(statsResult.rows[0].album_votes) || 0,
      tourVotes: parseInt(statsResult.rows[0].tour_votes) || 0,
      totalComments: parseInt(statsResult.rows[0].total_comments) || 0,
      totalFavorites: parseInt(statsResult.rows[0].total_favorites) || 0,
      followingCount: parseInt(statsResult.rows[0].following_count) || 0,
      followersCount: parseInt(statsResult.rows[0].followers_count) || 0
    };

    // Check if current user (if authenticated) follows this user
    let isFollowing = false;
    if (req.user) {
      const followCheck = await pool.query(
        'SELECT id FROM follows WHERE follower_id = $1 AND following_id = $2',
        [req.user.userId, userId]
      );
      isFollowing = followCheck.rows.length > 0;
    }

    res.json({
      user,
      stats,
      isFollowing
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

