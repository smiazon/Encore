const pool = require('../db/connection');

async function migrateOnboarding() {
  try {
    console.log('Adding onboarding fields to database...');

    // Add onboarding_completed flag to users table
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;
    `);

    // Add seed_favorite flag to user_favorites to distinguish seed albums from regular favorites
    await pool.query(`
      ALTER TABLE user_favorites 
      ADD COLUMN IF NOT EXISTS is_seed BOOLEAN DEFAULT FALSE;
    `);

    console.log('Onboarding fields added successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateOnboarding();

