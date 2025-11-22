const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/comments - Get comments for an item
router.get('/comments', async (req, res) => {
  try {
    const { item_id, item_type } = req.query;

    if (!item_id || !item_type) {
      return res.status(400).json({ error: 'item_id and item_type are required' });
    }

    if (!['album', 'tour'].includes(item_type)) {
      return res.status(400).json({ error: 'item_type must be "album" or "tour"' });
    }

    const result = await pool.query(
      `SELECT 
        c.id,
        c.user_id,
        c.item_id,
        c.item_type,
        c.content,
        c.created_at,
        c.updated_at,
        u.username,
        u.avatar_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.item_id = $1 AND c.item_type = $2
      ORDER BY c.created_at DESC`,
      [item_id, item_type]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/comments - Create a new comment
router.post('/comments', authenticateToken, async (req, res) => {
  try {
    const { item_id, item_type, content } = req.body;
    const user_id = req.user.userId;

    if (!item_id || !item_type || !content) {
      return res.status(400).json({ error: 'item_id, item_type, and content are required' });
    }

    if (!['album', 'tour'].includes(item_type)) {
      return res.status(400).json({ error: 'item_type must be "album" or "tour"' });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content cannot be empty' });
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

    const result = await pool.query(
      `INSERT INTO comments (user_id, item_id, item_type, content)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, item_id, item_type, content, created_at, updated_at`,
      [user_id, item_id, item_type, content.trim()]
    );

    // Get username and avatar for response
    const userResult = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [user_id]
    );

    const comment = {
      ...result.rows[0],
      username: userResult.rows[0].username,
      avatar_url: userResult.rows[0].avatar_url
    };

    res.status(201).json(comment);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/comments/:id - Update a comment
router.put('/comments/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const user_id = req.user.userId;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content cannot be empty' });
    }

    // Check if comment exists and belongs to user
    const commentCheck = await pool.query(
      'SELECT id, user_id FROM comments WHERE id = $1',
      [id]
    );

    if (commentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (commentCheck.rows[0].user_id !== user_id) {
      return res.status(403).json({ error: 'You can only edit your own comments' });
    }

    const result = await pool.query(
      `UPDATE comments 
       SET content = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, user_id, item_id, item_type, content, created_at, updated_at`,
      [content.trim(), id]
    );

    // Get username and avatar for response
    const userResult = await pool.query(
      'SELECT username, avatar_url FROM users WHERE id = $1',
      [user_id]
    );

    const comment = {
      ...result.rows[0],
      username: userResult.rows[0].username,
      avatar_url: userResult.rows[0].avatar_url
    };

    res.json(comment);
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/comments/:id - Delete a comment
router.delete('/comments/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.userId;

    // Check if comment exists and belongs to user
    const commentCheck = await pool.query(
      'SELECT id, user_id FROM comments WHERE id = $1',
      [id]
    );

    if (commentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (commentCheck.rows[0].user_id !== user_id) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    await pool.query('DELETE FROM comments WHERE id = $1', [id]);

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

