const pool = require('../db/connection');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function deleteAllAlbums() {
  try {
    console.log('🗑️  Starting deletion of all albums...\n');

    // Get count before deletion
    const albumCount = await pool.query('SELECT COUNT(*) FROM albums');
    const trackCount = await pool.query('SELECT COUNT(*) FROM tracks');
    const trackRatingCount = await pool.query('SELECT COUNT(*) FROM track_ratings');
    
    console.log(`Current database state:`);
    console.log(`  Albums: ${albumCount.rows[0].count}`);
    console.log(`  Tracks: ${trackCount.rows[0].count}`);
    console.log(`  Track Ratings: ${trackRatingCount.rows[0].count}\n`);

    // Confirm deletion
    console.log('⚠️  WARNING: This will delete ALL albums and their associated data!');
    console.log('   - All albums will be deleted');
    console.log('   - All tracks will be deleted (CASCADE)');
    console.log('   - All track ratings will be deleted (CASCADE)');
    console.log('   - All comments on albums will remain (they reference item_id/item_type)');
    console.log('   - All votes/comparisons will remain (they reference item_id)');
    console.log('   - All favorites will remain (they reference item_id/item_type)\n');

    // Delete all albums (tracks and track_ratings will be deleted automatically due to CASCADE)
    await pool.query('DELETE FROM albums');

    // Get count after deletion
    const albumCountAfter = await pool.query('SELECT COUNT(*) FROM albums');
    const trackCountAfter = await pool.query('SELECT COUNT(*) FROM tracks');
    const trackRatingCountAfter = await pool.query('SELECT COUNT(*) FROM track_ratings');

    console.log('✅ Deletion complete!\n');
    console.log(`Final database state:`);
    console.log(`  Albums: ${albumCountAfter.rows[0].count}`);
    console.log(`  Tracks: ${trackCountAfter.rows[0].count}`);
    console.log(`  Track Ratings: ${trackRatingCountAfter.rows[0].count}\n`);

    console.log('✨ Database is now clean and ready for fresh import!');

  } catch (error) {
    console.error('❌ Error deleting albums:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

deleteAllAlbums();

