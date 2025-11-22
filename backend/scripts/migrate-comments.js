const pool = require('../db/connection');

async function migrateComments() {
  try {
    console.log('Creating comments table...');

    // Create comments table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        item_id INTEGER NOT NULL,
        item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('album', 'tour')),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_comments_item ON comments(item_id, item_type);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at);
    `);

    console.log('Comments table created successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateComments();

