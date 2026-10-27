const express = require('express');
const path = require('path');
const fs = require('fs');
const pool = require('../db/connection');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const setlistfm = require('../utils/setlistfm');

const router = express.Router();

const REACTIONS = ['sad', 'neutral', 'happy'];

function removeUploadedFile(relativeUrl) {
  if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
  const filePath = path.join(__dirname, '..', relativeUrl);
  fs.promises.unlink(filePath).catch(() => {});
}

function parseId(value) {
  const id = parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function cleanText(value, max) {
  const text = String(value === undefined || value === null ? '' : value).trim();
  return text ? text.slice(0, max) : null;
}

async function getShowAggregate(showId) {
  const result = await pool.query(
    `SELECT ROUND(AVG(rating)::numeric, 2) AS avg_rating, COUNT(*)::int AS rating_count
     FROM show_ratings WHERE show_id = $1`,
    [showId]
  );
  const row = result.rows[0];
  return {
    avg_rating: row.avg_rating !== null ? parseFloat(row.avg_rating) : null,
    rating_count: row.rating_count
  };
}

async function getSongReactionSummary(songId, userId) {
  const result = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE reaction = 'sad')::int AS sad,
       COUNT(*) FILTER (WHERE reaction = 'neutral')::int AS neutral,
       COUNT(*) FILTER (WHERE reaction = 'happy')::int AS happy,
       MAX(CASE WHEN user_id = $2 THEN reaction END) AS user_reaction
     FROM song_reactions WHERE show_song_id = $1`,
    [songId, userId || null]
  );
  const row = result.rows[0];
  return {
    reactions: { sad: row.sad, neutral: row.neutral, happy: row.happy },
    user_reaction: row.user_reaction || null
  };
}

// Wrap multer so validation errors (type / size) become clean 400s
const seatPhotoUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Invalid image upload' });
    }
    next();
  });
};

// GET /api/tours/:tourId/shows - shows of a tour with community + own scores
router.get('/tours/:tourId/shows', optionalAuth, async (req, res) => {
  try {
    const tourId = parseId(req.params.tourId);
    if (!tourId) return res.status(400).json({ error: 'Invalid tour id' });
    const userId = req.user ? req.user.userId : null;

    const tourResult = await pool.query(
      'SELECT id, name, artist, slug, year_start, year_end, setlist_synced_at FROM tours WHERE id = $1',
      [tourId]
    );
    if (tourResult.rows.length === 0) return res.status(404).json({ error: 'Tour not found' });
    const tour = tourResult.rows[0];

    // Lazily refresh from setlist.fm in the background when a key is configured
    let syncing = setlistfm.isSyncing(tourId);
    if (!syncing && setlistfm.isConfigured() && setlistfm.shouldSync(tour)) {
      setlistfm.syncTourShows(tourId).catch(() => {});
      syncing = true;
    }

    const showsResult = await pool.query(
      `SELECT s.id,
              to_char(s.event_date, 'YYYY-MM-DD') AS event_date,
              s.venue_name, s.city, s.state, s.country, s.country_code, s.setlistfm_id, s.setlistfm_url,
              agg.avg_rating,
              COALESCE(agg.rating_count, 0)::int AS rating_count,
              COALESCE(songs.song_count, 0)::int AS song_count,
              ur.rating AS user_rating
       FROM shows s
       LEFT JOIN (
         SELECT show_id, ROUND(AVG(rating)::numeric, 2) AS avg_rating, COUNT(*) AS rating_count
         FROM show_ratings GROUP BY show_id
       ) agg ON agg.show_id = s.id
       LEFT JOIN (
         SELECT show_id, COUNT(*) AS song_count FROM show_songs GROUP BY show_id
       ) songs ON songs.show_id = s.id
       LEFT JOIN show_ratings ur ON ur.show_id = s.id AND ur.user_id = $2
       WHERE s.tour_id = $1
       ORDER BY s.event_date ASC, s.id ASC`,
      [tourId, userId]
    );

    const shows = showsResult.rows.map((row, index) => ({
      ...row,
      show_number: index + 1,
      avg_rating: row.avg_rating !== null ? parseFloat(row.avg_rating) : null,
      user_rating: row.user_rating !== null && row.user_rating !== undefined ? parseInt(row.user_rating, 10) : null,
      is_sample: typeof row.setlistfm_id === 'string' && row.setlistfm_id.startsWith('sample-')
    }));

    const rated = shows.filter((s) => s.rating_count > 0);
    const totalRatings = rated.reduce((sum, s) => sum + s.rating_count, 0);
    const weighted = rated.reduce((sum, s) => sum + s.avg_rating * s.rating_count, 0);
    const best = rated.reduce((top, s) => (!top || s.avg_rating > top.avg_rating ? s : top), null);

    res.json({
      tour_id: tourId,
      shows,
      summary: {
        show_count: shows.length,
        rated_show_count: rated.length,
        rating_count: totalRatings,
        avg_rating: totalRatings > 0 ? Math.round((weighted / totalRatings) * 100) / 100 : null,
        best_show_id: best ? best.id : null,
        first_date: shows.length ? shows[0].event_date : null,
        last_date: shows.length ? shows[shows.length - 1].event_date : null,
        user_rated_count: shows.filter((s) => s.user_rating !== null).length
      },
      sync: {
        configured: setlistfm.isConfigured(),
        syncing,
        last_synced_at: tour.setlist_synced_at
      }
    });
  } catch (error) {
    console.error('Get tour shows error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/tours/:tourId/shows/sync - force a setlist.fm refresh (logged-in users)
router.post('/tours/:tourId/shows/sync', authenticateToken, async (req, res) => {
  try {
    const tourId = parseId(req.params.tourId);
    if (!tourId) return res.status(400).json({ error: 'Invalid tour id' });
    if (!setlistfm.isConfigured()) {
      return res.status(400).json({
        error: 'setlist.fm is not configured',
        details: 'Add SETLISTFM_API_KEY to backend/.env to import setlists.'
      });
    }
    const result = await setlistfm.syncTourShows(tourId);
    res.json(result);
  } catch (error) {
    console.error('Sync tour shows error:', error);
    res.status(502).json({ error: 'Could not sync setlists from setlist.fm', details: error.message });
  }
});

// GET /api/shows/:showId - show detail: setlist, reactions, scores, seat photos
router.get('/shows/:showId', optionalAuth, async (req, res) => {
  try {
    const showId = parseId(req.params.showId);
    if (!showId) return res.status(400).json({ error: 'Invalid show id' });
    const userId = req.user ? req.user.userId : null;

    const showResult = await pool.query(
      `SELECT s.id, to_char(s.event_date, 'YYYY-MM-DD') AS event_date,
              s.venue_name, s.city, s.state, s.country, s.country_code, s.setlistfm_id, s.setlistfm_url,
              t.id AS tour_id, t.name AS tour_name, t.artist, t.slug AS tour_slug,
              t.cover_image_url AS tour_cover_image_url, t.year_start, t.year_end
       FROM shows s
       JOIN tours t ON t.id = s.tour_id
       WHERE s.id = $1`,
      [showId]
    );
    if (showResult.rows.length === 0) return res.status(404).json({ error: 'Show not found' });
    const row = showResult.rows[0];

    const [aggregate, distributionResult, songsResult, userRatingResult, seatPhotosResult, siblingsResult] =
      await Promise.all([
        getShowAggregate(showId),
        pool.query(
          'SELECT rating, COUNT(*)::int AS count FROM show_ratings WHERE show_id = $1 GROUP BY rating',
          [showId]
        ),
        pool.query(
          `SELECT ss.id, ss.position, ss.name, ss.set_name, ss.is_encore, ss.is_tape, ss.cover_artist, ss.info,
                  COUNT(sr.id) FILTER (WHERE sr.reaction = 'sad')::int AS sad,
                  COUNT(sr.id) FILTER (WHERE sr.reaction = 'neutral')::int AS neutral,
                  COUNT(sr.id) FILTER (WHERE sr.reaction = 'happy')::int AS happy,
                  MAX(CASE WHEN sr.user_id = $2 THEN sr.reaction END) AS user_reaction
           FROM show_songs ss
           LEFT JOIN song_reactions sr ON sr.show_song_id = ss.id
           WHERE ss.show_id = $1
           GROUP BY ss.id
           ORDER BY ss.position ASC`,
          [showId, userId]
        ),
        userId
          ? pool.query(
              `SELECT rating, seat_section, seat_row, seat_photo_url, updated_at
               FROM show_ratings WHERE show_id = $1 AND user_id = $2`,
              [showId, userId]
            )
          : Promise.resolve({ rows: [] }),
        pool.query(
          `SELECT sr.seat_photo_url AS url, sr.seat_section, sr.seat_row, sr.updated_at,
                  u.id AS user_id, u.username, u.avatar_url
           FROM show_ratings sr
           JOIN users u ON u.id = sr.user_id
           WHERE sr.show_id = $1 AND sr.seat_photo_url IS NOT NULL
           ORDER BY sr.updated_at DESC`,
          [showId]
        ),
        pool.query(
          `SELECT id, to_char(event_date, 'YYYY-MM-DD') AS event_date, city
           FROM shows WHERE tour_id = $1 ORDER BY event_date ASC, id ASC`,
          [row.tour_id]
        )
      ]);

    const distribution = Array.from({ length: 10 }, (_, i) => ({ rating: i + 1, count: 0 }));
    distributionResult.rows.forEach((d) => {
      distribution[d.rating - 1].count = d.count;
    });

    const siblings = siblingsResult.rows;
    const index = siblings.findIndex((s) => s.id === showId);

    res.json({
      show: {
        id: row.id,
        event_date: row.event_date,
        venue_name: row.venue_name,
        city: row.city,
        state: row.state,
        country: row.country,
        country_code: row.country_code,
        setlistfm_url: row.setlistfm_url,
        is_sample: typeof row.setlistfm_id === 'string' && row.setlistfm_id.startsWith('sample-'),
        show_number: index >= 0 ? index + 1 : null,
        total_shows: siblings.length
      },
      tour: {
        id: row.tour_id,
        name: row.tour_name,
        artist: row.artist,
        slug: row.tour_slug,
        cover_image_url: row.tour_cover_image_url,
        year_start: row.year_start,
        year_end: row.year_end
      },
      aggregate: { ...aggregate, distribution },
      songs: songsResult.rows.map((song) => ({
        id: song.id,
        position: song.position,
        name: song.name,
        set_name: song.set_name,
        is_encore: song.is_encore,
        is_tape: song.is_tape,
        cover_artist: song.cover_artist,
        info: song.info,
        reactions: { sad: song.sad, neutral: song.neutral, happy: song.happy },
        user_reaction: song.user_reaction || null
      })),
      user_rating: userRatingResult.rows[0] || null,
      seat_photos: seatPhotosResult.rows,
      prev: index > 0 ? siblings[index - 1] : null,
      next: index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null
    });
  } catch (error) {
    console.error('Get show error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/shows/:showId/rating - rate a show you attended (1-10); optional seat section/row
router.put('/shows/:showId/rating', authenticateToken, async (req, res) => {
  try {
    const showId = parseId(req.params.showId);
    if (!showId) return res.status(400).json({ error: 'Invalid show id' });
    const userId = req.user.userId;

    const rating = parseInt(req.body.rating, 10);
    if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
      return res.status(400).json({ error: 'rating must be a whole number from 1 to 10' });
    }

    const showCheck = await pool.query('SELECT id FROM shows WHERE id = $1', [showId]);
    if (showCheck.rows.length === 0) return res.status(404).json({ error: 'Show not found' });

    const hasSection = Object.prototype.hasOwnProperty.call(req.body, 'seat_section');
    const hasRow = Object.prototype.hasOwnProperty.call(req.body, 'seat_row');
    const seatSection = hasSection ? cleanText(req.body.seat_section, 100) : null;
    const seatRow = hasRow ? cleanText(req.body.seat_row, 50) : null;

    const result = await pool.query(
      `INSERT INTO show_ratings (user_id, show_id, rating, seat_section, seat_row)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, show_id) DO UPDATE SET
         rating = EXCLUDED.rating,
         seat_section = CASE WHEN $6::boolean THEN EXCLUDED.seat_section ELSE show_ratings.seat_section END,
         seat_row = CASE WHEN $7::boolean THEN EXCLUDED.seat_row ELSE show_ratings.seat_row END,
         updated_at = CURRENT_TIMESTAMP
       RETURNING rating, seat_section, seat_row, seat_photo_url, updated_at`,
      [userId, showId, rating, seatSection, seatRow, hasSection, hasRow]
    );

    const aggregate = await getShowAggregate(showId);
    res.json({ show_id: showId, rating: result.rows[0], aggregate });
  } catch (error) {
    console.error('Save show rating error:', error);
    if (error.code === '42P01') {
      return res.status(500).json({
        error: 'Database table not found',
        details: 'Run the migration: node backend/scripts/migrate-shows.js'
      });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/shows/:showId/rating - remove your rating (and seat photo) for a show
router.delete('/shows/:showId/rating', authenticateToken, async (req, res) => {
  try {
    const showId = parseId(req.params.showId);
    if (!showId) return res.status(400).json({ error: 'Invalid show id' });
    const userId = req.user.userId;

    const result = await pool.query(
      'DELETE FROM show_ratings WHERE user_id = $1 AND show_id = $2 RETURNING seat_photo_url',
      [userId, showId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rating not found' });
    removeUploadedFile(result.rows[0].seat_photo_url);

    const aggregate = await getShowAggregate(showId);
    res.json({ show_id: showId, removed: true, aggregate });
  } catch (error) {
    console.error('Delete show rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/shows/:showId/seat-photo - one seat photo per user per show, tagged with section/row
router.post('/shows/:showId/seat-photo', authenticateToken, seatPhotoUpload, async (req, res) => {
  const cleanupFile = () => {
    if (req.file) fs.promises.unlink(req.file.path).catch(() => {});
  };
  try {
    const showId = parseId(req.params.showId);
    if (!showId) {
      cleanupFile();
      return res.status(400).json({ error: 'Invalid show id' });
    }
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    const userId = req.user.userId;
    const seatSection = cleanText(req.body.seat_section, 100);
    const seatRow = cleanText(req.body.seat_row, 50);
    if (!seatSection) {
      cleanupFile();
      return res.status(400).json({ error: 'Section is required to tag a seat photo' });
    }

    const existing = await pool.query(
      'SELECT seat_photo_url FROM show_ratings WHERE user_id = $1 AND show_id = $2',
      [userId, showId]
    );
    if (existing.rows.length === 0) {
      cleanupFile();
      return res.status(400).json({ error: 'Rate this show before adding a seat photo' });
    }

    const photoUrl = `/uploads/seats/${req.file.filename}`;
    const result = await pool.query(
      `UPDATE show_ratings
       SET seat_photo_url = $1, seat_section = $2, seat_row = $3, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $4 AND show_id = $5
       RETURNING rating, seat_section, seat_row, seat_photo_url, updated_at`,
      [photoUrl, seatSection, seatRow, userId, showId]
    );

    removeUploadedFile(existing.rows[0].seat_photo_url);
    res.json({ show_id: showId, rating: result.rows[0] });
  } catch (error) {
    console.error('Upload seat photo error:', error);
    cleanupFile();
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/shows/:showId/seat-photo - remove your seat photo (keeps the rating)
router.delete('/shows/:showId/seat-photo', authenticateToken, async (req, res) => {
  try {
    const showId = parseId(req.params.showId);
    if (!showId) return res.status(400).json({ error: 'Invalid show id' });
    const userId = req.user.userId;

    const existing = await pool.query(
      'SELECT seat_photo_url FROM show_ratings WHERE user_id = $1 AND show_id = $2',
      [userId, showId]
    );
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Rating not found' });

    const result = await pool.query(
      `UPDATE show_ratings SET seat_photo_url = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND show_id = $2
       RETURNING rating, seat_section, seat_row, seat_photo_url, updated_at`,
      [userId, showId]
    );
    removeUploadedFile(existing.rows[0].seat_photo_url);
    res.json({ show_id: showId, rating: result.rows[0] });
  } catch (error) {
    console.error('Delete seat photo error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/show-songs/:songId/reaction - set (or clear with null) your sad/neutral/happy note on a song
router.put('/show-songs/:songId/reaction', authenticateToken, async (req, res) => {
  try {
    const songId = parseId(req.params.songId);
    if (!songId) return res.status(400).json({ error: 'Invalid song id' });
    const userId = req.user.userId;
    const { reaction } = req.body;

    const songCheck = await pool.query('SELECT id FROM show_songs WHERE id = $1', [songId]);
    if (songCheck.rows.length === 0) return res.status(404).json({ error: 'Song not found' });

    if (reaction === null || reaction === undefined || reaction === '') {
      await pool.query('DELETE FROM song_reactions WHERE user_id = $1 AND show_song_id = $2', [userId, songId]);
    } else {
      if (!REACTIONS.includes(reaction)) {
        return res.status(400).json({ error: `reaction must be one of: ${REACTIONS.join(', ')}` });
      }
      await pool.query(
        `INSERT INTO song_reactions (user_id, show_song_id, reaction)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, show_song_id) DO UPDATE SET reaction = EXCLUDED.reaction, updated_at = CURRENT_TIMESTAMP`,
        [userId, songId, reaction]
      );
    }

    const summary = await getSongReactionSummary(songId, userId);
    res.json({ song_id: songId, ...summary });
  } catch (error) {
    console.error('Save song reaction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/:userId/shows - a user's concert diary ("me" for the current user)
router.get('/users/:userId/shows', optionalAuth, async (req, res) => {
  try {
    let userId;
    if (req.params.userId === 'me') {
      if (!req.user) return res.status(401).json({ error: 'Access token required' });
      userId = req.user.userId;
    } else {
      userId = parseId(req.params.userId);
      if (!userId) return res.status(400).json({ error: 'Invalid user id' });
    }

    const userResult = await pool.query('SELECT id, username FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length === 0) return res.status(404).json({ error: 'User not found' });

    const result = await pool.query(
      `SELECT sr.rating, sr.seat_section, sr.seat_row, sr.seat_photo_url, sr.updated_at,
              s.id AS show_id, to_char(s.event_date, 'YYYY-MM-DD') AS event_date,
              s.venue_name, s.city, s.state, s.country, s.country_code,
              t.id AS tour_id, t.name AS tour_name, t.artist, t.slug AS tour_slug, t.cover_image_url
       FROM show_ratings sr
       JOIN shows s ON s.id = sr.show_id
       JOIN tours t ON t.id = s.tour_id
       WHERE sr.user_id = $1
       ORDER BY s.event_date DESC, s.id DESC`,
      [userId]
    );

    const shows = result.rows;
    const distinct = (key) => new Set(shows.map((s) => s[key]).filter(Boolean)).size;
    const avg = shows.length
      ? Math.round((shows.reduce((sum, s) => sum + s.rating, 0) / shows.length) * 10) / 10
      : null;

    res.json({
      user: userResult.rows[0],
      counts: {
        shows: shows.length,
        tours: distinct('tour_id'),
        artists: distinct('artist'),
        venues: distinct('venue_name'),
        countries: distinct('country'),
        years: distinct('event_date') ? new Set(shows.map((s) => s.event_date.slice(0, 4))).size : 0,
        avg_rating: avg
      },
      shows
    });
  } catch (error) {
    console.error('Get user shows error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
