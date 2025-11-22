const pool = require('../db/connection');

async function migrateToTours() {
  try {
    console.log('Starting migration from concerts to tours...');

    // Check if concerts table exists
    const concertsCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'concerts'
      );
    `);

    if (concertsCheck.rows[0].exists) {
      console.log('Concerts table exists. Dropping it...');
      await pool.query('DROP TABLE IF EXISTS concerts CASCADE');
    }

    // Create tours table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tours (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        artist VARCHAR(200) NOT NULL,
        year_start INTEGER,
        year_end INTEGER,
        region VARCHAR(100),
        description TEXT,
        score DECIMAL(10, 2) DEFAULT 1500.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Update pairwise_comparisons to use 'tour' instead of 'concert'
    await pool.query(`
      UPDATE pairwise_comparisons 
      SET item_type = 'tour' 
      WHERE item_type = 'concert';
    `);

    // Update the check constraint
    await pool.query(`
      ALTER TABLE pairwise_comparisons 
      DROP CONSTRAINT IF EXISTS pairwise_comparisons_item_type_check;
    `);

    await pool.query(`
      ALTER TABLE pairwise_comparisons 
      ADD CONSTRAINT pairwise_comparisons_item_type_check 
      CHECK (item_type IN ('album', 'tour'));
    `);

    // Create index if it doesn't exist
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tours_score ON tours(score);
    `);

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateToTours();

