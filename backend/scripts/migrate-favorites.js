const pool = require('../db/connection');

async function migrateFavorites() {
  try {
    console.log('Creating user_favorites table...');

    // Create user_favorites table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_favorites (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        item_id INTEGER NOT NULL,
        item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('album', 'tour')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, item_id, item_type)
      );
    `);

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON user_favorites(user_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_favorites_item ON user_favorites(item_id, item_type);
    `);

    console.log('User favorites table created successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateFavorites();

