const pool = require('../db/connection');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrateTrackRatings() {
  try {
    console.log('Creating track_ratings table...');

    // Create track_ratings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS track_ratings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        album_id INTEGER REFERENCES albums(id) ON DELETE CASCADE,
        track_number INTEGER NOT NULL,
        rating DECIMAL(3, 1) NOT NULL CHECK (rating >= 0 AND rating <= 10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, album_id, track_number)
      );
    `);

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_track_ratings_user_id ON track_ratings(user_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_track_ratings_album_id ON track_ratings(album_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_track_ratings_user_album ON track_ratings(user_id, album_id);
    `);

    console.log('Track ratings table created successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateTrackRatings();

