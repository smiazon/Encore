const pool = require('../db/connection');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function migrateTourRatings() {
  try {
    console.log('Creating tour_dates and tour_ratings tables...');
    
    // Create tour_dates table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tour_dates (
        id SERIAL PRIMARY KEY,
        tour_id INTEGER REFERENCES tours(id) ON DELETE CASCADE,
        date_number INTEGER NOT NULL,
        date_name VARCHAR(500) NOT NULL,
        date_value DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(tour_id, date_number)
      );
    `);

    // Create tour_ratings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tour_ratings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        tour_id INTEGER REFERENCES tours(id) ON DELETE CASCADE,
        date_number INTEGER NOT NULL,
        rating DECIMAL(3, 1) NOT NULL CHECK (rating >= 0 AND rating <= 10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, tour_id, date_number)
      );
    `);

    // Create indexes
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tour_dates_tour_id ON tour_dates(tour_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tour_dates_tour_date_number ON tour_dates(tour_id, date_number);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tour_ratings_user_id ON tour_ratings(user_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tour_ratings_tour_id ON tour_ratings(tour_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tour_ratings_user_tour ON tour_ratings(user_id, tour_id);
    `);

    console.log('✅ Tour dates and tour_ratings tables created successfully!');
  } catch (error) {
    console.error('❌ Migration error:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateTourRatings();

