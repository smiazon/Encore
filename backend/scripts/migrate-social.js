require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const pool = require('../db/connection');

async function migrateSocial() {
  try {
    console.log('Creating social features tables...');

    // Create follows table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS follows (
        id SERIAL PRIMARY KEY,
        follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        following_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(follower_id, following_id),
        CHECK (follower_id != following_id)
      );
    `);

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_follows_created_at ON follows(created_at);
    `);

    // Add index for pairwise_comparisons timestamp if it doesn't exist
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_pairwise_timestamp ON pairwise_comparisons(timestamp);
    `);

    console.log('Social features tables created successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateSocial();

