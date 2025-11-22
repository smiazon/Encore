require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const pool = require('../db/connection');
const { generateSlug } = require('../utils/slug');

async function migrateSlugs() {
  try {
    console.log('Adding slug columns...');
    
    // Add slug column to albums
    await pool.query(`
      ALTER TABLE albums 
      ADD COLUMN IF NOT EXISTS slug VARCHAR(500) UNIQUE
    `);
    
    // Add slug column to tours
    await pool.query(`
      ALTER TABLE tours 
      ADD COLUMN IF NOT EXISTS slug VARCHAR(500) UNIQUE
    `);
    
    console.log('Generating slugs for existing albums...');
    const albums = await pool.query('SELECT id, artist, name FROM albums WHERE slug IS NULL');
    for (const album of albums.rows) {
      let slug = generateSlug(album.artist, album.name);
      let counter = 1;
      let finalSlug = slug;
      
      // Ensure uniqueness by appending number if needed
      while (true) {
        const existing = await pool.query('SELECT id FROM albums WHERE slug = $1', [finalSlug]);
        if (existing.rows.length === 0) {
          break;
        }
        finalSlug = `${slug}-${counter}`;
        counter++;
      }
      
      await pool.query('UPDATE albums SET slug = $1 WHERE id = $2', [finalSlug, album.id]);
      console.log(`  - ${album.artist} - ${album.name} -> ${finalSlug}`);
    }
    
    console.log('Generating slugs for existing tours...');
    const tours = await pool.query('SELECT id, artist, name FROM tours WHERE slug IS NULL');
    for (const tour of tours.rows) {
      let slug = generateSlug(tour.artist, tour.name);
      let counter = 1;
      let finalSlug = slug;
      
      // Ensure uniqueness by appending number if needed
      while (true) {
        const existing = await pool.query('SELECT id FROM tours WHERE slug = $1', [finalSlug]);
        if (existing.rows.length === 0) {
          break;
        }
        finalSlug = `${slug}-${counter}`;
        counter++;
      }
      
      await pool.query('UPDATE tours SET slug = $1 WHERE id = $2', [finalSlug, tour.id]);
      console.log(`  - ${tour.artist} - ${tour.name} -> ${finalSlug}`);
    }
    
    // Create indexes for slug lookups
    await pool.query('CREATE INDEX IF NOT EXISTS idx_albums_slug ON albums(slug)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_tours_slug ON tours(slug)');
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

migrateSlugs();

