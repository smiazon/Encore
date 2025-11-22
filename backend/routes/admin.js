const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const upload = require('../middleware/upload');
const path = require('path');
const fs = require('fs');
const { generateSlug } = require('../utils/slug');

const router = express.Router();

// All admin routes require authentication and admin privileges
router.use(authenticateToken);
router.use(requireAdmin);

// ========== ALBUM MANAGEMENT ==========

// POST /api/admin/albums - Create new album
router.post('/albums', async (req, res) => {
  try {
    const { name, artist, release_year } = req.body;

    if (!name || !artist) {
      return res.status(400).json({ error: 'Name and artist are required' });
    }

    // Generate slug
    let slug = generateSlug(artist, name);
    let counter = 1;
    let finalSlug = slug;
    
    // Ensure uniqueness
    while (true) {
      const existing = await pool.query('SELECT id FROM albums WHERE slug = $1', [finalSlug]);
      if (existing.rows.length === 0) {
        break;
      }
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    const result = await pool.query(
      'INSERT INTO albums (name, artist, release_year, slug) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, artist, release_year || null, finalSlug]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create album error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/admin/albums/:id - Update album
router.put('/albums/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, artist, release_year } = req.body;

    // Check if album exists
    const albumCheck = await pool.query('SELECT id FROM albums WHERE id = $1', [id]);
    if (albumCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Album not found' });
    }

    // Generate new slug
    let slug = generateSlug(artist, name);
    let counter = 1;
    let finalSlug = slug;
    
    // Ensure uniqueness (excluding current album)
    while (true) {
      const existing = await pool.query('SELECT id FROM albums WHERE slug = $1 AND id != $2', [finalSlug, id]);
      if (existing.rows.length === 0) {
        break;
      }
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    const result = await pool.query(
      'UPDATE albums SET name = $1, artist = $2, release_year = $3, slug = $4 WHERE id = $5 RETURNING *',
      [name, artist, release_year || null, finalSlug, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update album error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/admin/albums/:id - Delete album
router.delete('/albums/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if album exists
    const albumCheck = await pool.query('SELECT id, cover_image_url FROM albums WHERE id = $1', [id]);
    if (albumCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Album not found' });
    }

    // Delete cover image if exists
    const coverImageUrl = albumCheck.rows[0].cover_image_url;
    if (coverImageUrl) {
      const imagePath = path.join(__dirname, '..', coverImageUrl);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await pool.query('DELETE FROM albums WHERE id = $1', [id]);

    res.json({ message: 'Album deleted successfully' });
  } catch (error) {
    console.error('Delete album error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/albums/:id/image - Upload album cover image
router.post('/albums/:id/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const albumId = req.params.id;

    // Verify album exists
    const albumCheck = await pool.query('SELECT id, cover_image_url FROM albums WHERE id = $1', [albumId]);
    if (albumCheck.rows.length === 0) {
      // Delete uploaded file if album doesn't exist
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Album not found' });
    }

    // Get old image URL if exists
    const oldImageUrl = albumCheck.rows[0].cover_image_url;

    // Update album with new image URL
    const imageUrl = `/uploads/albums/${req.file.filename}`;
    await pool.query(
      'UPDATE albums SET cover_image_url = $1 WHERE id = $2',
      [imageUrl, albumId]
    );

    // Delete old image if it exists
    if (oldImageUrl) {
      const oldImagePath = path.join(__dirname, '..', oldImageUrl);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    res.json({ 
      message: 'Album cover image uploaded successfully',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Upload album image error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      albumId: req.params.id,
      file: req.file ? {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size
      } : 'No file'
    });
    
    // Handle multer errors specifically
    if (error.code === 'LIMIT_FILE_SIZE') {
      if (req.file && req.file.path) {
        try {
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
        } catch (unlinkError) {
          console.error('Error deleting uploaded file:', unlinkError);
        }
      }
      return res.status(400).json({ 
        error: 'File too large',
        details: 'Maximum file size is 10MB. Please compress your image or choose a smaller file.'
      });
    }
    
    if (req.file && req.file.path) {
      try {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ========== TOUR MANAGEMENT ==========

// POST /api/admin/tours - Create new tour
router.post('/tours', async (req, res) => {
  try {
    const { name, artist, year_start, year_end, region, description } = req.body;

    if (!name || !artist) {
      return res.status(400).json({ error: 'Name and artist are required' });
    }

    // Generate slug
    let slug = generateSlug(artist, name);
    let counter = 1;
    let finalSlug = slug;
    
    // Ensure uniqueness
    while (true) {
      const existing = await pool.query('SELECT id FROM tours WHERE slug = $1', [finalSlug]);
      if (existing.rows.length === 0) {
        break;
      }
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    const result = await pool.query(
      'INSERT INTO tours (name, artist, year_start, year_end, region, description, slug) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [name, artist, year_start || null, year_end || null, region || null, description || null, finalSlug]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create tour error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/admin/tours/:id - Update tour
router.put('/tours/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, artist, year_start, year_end, region, description } = req.body;

    // Check if tour exists
    const tourCheck = await pool.query('SELECT id FROM tours WHERE id = $1', [id]);
    if (tourCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tour not found' });
    }

    // Generate new slug
    let slug = generateSlug(artist, name);
    let counter = 1;
    let finalSlug = slug;
    
    // Ensure uniqueness (excluding current tour)
    while (true) {
      const existing = await pool.query('SELECT id FROM tours WHERE slug = $1 AND id != $2', [finalSlug, id]);
      if (existing.rows.length === 0) {
        break;
      }
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    const result = await pool.query(
      'UPDATE tours SET name = $1, artist = $2, year_start = $3, year_end = $4, region = $5, description = $6, slug = $7 WHERE id = $8 RETURNING *',
      [name, artist, year_start || null, year_end || null, region || null, description || null, finalSlug, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update tour error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/admin/tours/:id - Delete tour
router.delete('/tours/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if tour exists
    const tourCheck = await pool.query('SELECT id, cover_image_url FROM tours WHERE id = $1', [id]);
    if (tourCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tour not found' });
    }

    // Delete cover image if exists
    const coverImageUrl = tourCheck.rows[0].cover_image_url;
    if (coverImageUrl) {
      const imagePath = path.join(__dirname, '..', coverImageUrl);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await pool.query('DELETE FROM tours WHERE id = $1', [id]);

    res.json({ message: 'Tour deleted successfully' });
  } catch (error) {
    console.error('Delete tour error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/tours/:id/image - Upload tour cover image
router.post('/tours/:id/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const tourId = req.params.id;

    // Verify tour exists
    const tourCheck = await pool.query('SELECT id, cover_image_url FROM tours WHERE id = $1', [tourId]);
    if (tourCheck.rows.length === 0) {
      // Delete uploaded file if tour doesn't exist
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Tour not found' });
    }

    // Get old image URL if exists
    const oldImageUrl = tourCheck.rows[0].cover_image_url;

    // Update tour with new image URL
    const imageUrl = `/uploads/tours/${req.file.filename}`;
    await pool.query(
      'UPDATE tours SET cover_image_url = $1 WHERE id = $2',
      [imageUrl, tourId]
    );

    // Delete old image if it exists
    if (oldImageUrl) {
      const oldImagePath = path.join(__dirname, '..', oldImageUrl);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    res.json({ 
      message: 'Tour cover image uploaded successfully',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Upload tour image error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      tourId: req.params.id,
      file: req.file ? {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size
      } : 'No file'
    });
    
    // Handle multer errors specifically
    if (error.code === 'LIMIT_FILE_SIZE') {
      if (req.file && req.file.path) {
        try {
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
        } catch (unlinkError) {
          console.error('Error deleting uploaded file:', unlinkError);
        }
      }
      return res.status(400).json({ 
        error: 'File too large',
        details: 'Maximum file size is 10MB. Please compress your image or choose a smaller file.'
      });
    }
    
    if (req.file && req.file.path) {
      try {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ========== MODERATION ==========

// GET /api/admin/reviews - Get all comments for moderation
router.get('/reviews', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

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
        u.email,
        CASE 
          WHEN c.item_type = 'album' THEN a.name
          ELSE t.name
        END as item_name
      FROM comments c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN albums a ON c.item_type = 'album' AND c.item_id = a.id
      LEFT JOIN tours t ON c.item_type = 'tour' AND c.item_id = t.id
      ORDER BY c.created_at DESC
      LIMIT $1 OFFSET $2`,
      [parseInt(limit), parseInt(offset)]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/admin/reviews/:id - Delete comment (moderation)
router.delete('/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM comments WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

