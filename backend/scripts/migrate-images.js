const pool = require('../db/connection');

async function migrateImages() {
  try {
    console.log('Adding image fields to database...');

    // Add avatar_url to users table
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);
    `);

    // Add cover_image_url to albums table
    await pool.query(`
      ALTER TABLE albums 
      ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(500);
    `);

    // Add cover_image_url to tours table
    await pool.query(`
      ALTER TABLE tours 
      ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(500);
    `);

    console.log('Image fields added successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateImages();

