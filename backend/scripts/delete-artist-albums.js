const pool = require('../db/connection');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function deleteArtistAlbums(artistName) {
  try {
    console.log(`🗑️  Starting deletion of albums by: ${artistName}...\n`);

    // Get count before deletion
    const albumCount = await pool.query(
      'SELECT COUNT(*) FROM albums WHERE LOWER(artist) = LOWER($1)',
      [artistName]
    );
    const trackCount = await pool.query(
      `SELECT COUNT(*) FROM tracks 
       WHERE album_id IN (SELECT id FROM albums WHERE LOWER(artist) = LOWER($1))`,
      [artistName]
    );
    const trackRatingCount = await pool.query(
      `SELECT COUNT(*) FROM track_ratings 
       WHERE album_id IN (SELECT id FROM albums WHERE LOWER(artist) = LOWER($1))`,
      [artistName]
    );
    
    console.log(`Current state for "${artistName}":`);
    console.log(`  Albums: ${albumCount.rows[0].count}`);
    console.log(`  Tracks: ${trackCount.rows[0].count}`);
    console.log(`  Track Ratings: ${trackRatingCount.rows[0].count}\n`);

    if (parseInt(albumCount.rows[0].count) === 0) {
      console.log(`ℹ️  No albums found for "${artistName}"`);
      return;
    }

    // Delete albums (tracks and track_ratings will be deleted automatically due to CASCADE)
    await pool.query(
      'DELETE FROM albums WHERE LOWER(artist) = LOWER($1)',
      [artistName]
    );

    // Get count after deletion
    const albumCountAfter = await pool.query(
      'SELECT COUNT(*) FROM albums WHERE LOWER(artist) = LOWER($1)',
      [artistName]
    );
    const trackCountAfter = await pool.query(
      `SELECT COUNT(*) FROM tracks 
       WHERE album_id IN (SELECT id FROM albums WHERE LOWER(artist) = LOWER($1))`,
      [artistName]
    );
    const trackRatingCountAfter = await pool.query(
      `SELECT COUNT(*) FROM track_ratings 
       WHERE album_id IN (SELECT id FROM albums WHERE LOWER(artist) = LOWER($1))`,
      [artistName]
    );

    console.log('✅ Deletion complete!\n');
    console.log(`Final state for "${artistName}":`);
    console.log(`  Albums: ${albumCountAfter.rows[0].count}`);
    console.log(`  Tracks: ${trackCountAfter.rows[0].count}`);
    console.log(`  Track Ratings: ${trackRatingCountAfter.rows[0].count}\n`);

    // Show total albums remaining
    const totalAlbums = await pool.query('SELECT COUNT(*) FROM albums');
    console.log(`Total albums remaining in database: ${totalAlbums.rows[0].count}`);

  } catch (error) {
    console.error('❌ Error deleting albums:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Get artist name from command line argument or use default
const artistName = process.argv[2] || 'Radiohead';

deleteArtistAlbums(artistName);

