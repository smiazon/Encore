const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const path = require('path');

const router = express.Router();

// POST /api/upload/album/:id - Upload album cover image
router.post('/upload/album/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const albumId = req.params.id;
    
    // Verify album exists
    const albumCheck = await pool.query('SELECT id FROM albums WHERE id = $1', [albumId]);
    if (albumCheck.rows.length === 0) {
      // Delete uploaded file if album doesn't exist
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Album not found' });
    }

    // Get old image URL if exists
    const oldAlbum = await pool.query('SELECT cover_image_url FROM albums WHERE id = $1', [albumId]);
    const oldImageUrl = oldAlbum.rows[0].cover_image_url;

    // Update album with new image URL
    const imageUrl = `/uploads/albums/${req.file.filename}`;
    await pool.query(
      'UPDATE albums SET cover_image_url = $1 WHERE id = $2',
      [imageUrl, albumId]
    );

    // Delete old image if it exists
    if (oldImageUrl) {
      const fs = require('fs');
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
    // Delete uploaded file on error
    if (req.file) {
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/upload/tour/:id - Upload tour cover image
router.post('/upload/tour/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const tourId = req.params.id;
    
    // Verify tour exists
    const tourCheck = await pool.query('SELECT id FROM tours WHERE id = $1', [tourId]);
    if (tourCheck.rows.length === 0) {
      // Delete uploaded file if tour doesn't exist
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Tour not found' });
    }

    // Get old image URL if exists
    const oldTour = await pool.query('SELECT cover_image_url FROM tours WHERE id = $1', [tourId]);
    const oldImageUrl = oldTour.rows[0].cover_image_url;

    // Update tour with new image URL
    const imageUrl = `/uploads/tours/${req.file.filename}`;
    await pool.query(
      'UPDATE tours SET cover_image_url = $1 WHERE id = $2',
      [imageUrl, tourId]
    );

    // Delete old image if it exists
    if (oldImageUrl) {
      const fs = require('fs');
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
    // Delete uploaded file on error
    if (req.file) {
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/upload/avatar - Upload user avatar
router.post('/upload/avatar', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const userId = req.user.userId;

    // Get old avatar URL if exists
    const oldUser = await pool.query('SELECT avatar_url FROM users WHERE id = $1', [userId]);
    const oldAvatarUrl = oldUser.rows[0].avatar_url;

    // Update user with new avatar URL
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await pool.query(
      'UPDATE users SET avatar_url = $1 WHERE id = $2',
      [avatarUrl, userId]
    );

    // Delete old avatar if it exists
    if (oldAvatarUrl) {
      const fs = require('fs');
      const oldAvatarPath = path.join(__dirname, '..', oldAvatarUrl);
      if (fs.existsSync(oldAvatarPath)) {
        fs.unlinkSync(oldAvatarPath);
      }
    }

    res.json({ 
      message: 'Avatar uploaded successfully',
      avatarUrl: avatarUrl
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    // Delete uploaded file on error
    if (req.file) {
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

