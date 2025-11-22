// Progress checker for Spotify album import
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const pool = require('../db/connection');
const POPULAR_ARTISTS = require('./artists-list');

function createProgressBar(current, total, width = 50) {
  const percentage = Math.min(100, Math.round((current / total) * 100));
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${bar}] ${percentage}%`;
}

async function checkProgress() {
  try {
    const totalArtists = POPULAR_ARTISTS.length;
    
    // Get current album count
    const albumResult = await pool.query('SELECT COUNT(*) FROM albums');
    const albumCount = parseInt(albumResult.rows[0].count);
    
    // Get track count
    const trackResult = await pool.query('SELECT COUNT(*) FROM tracks');
    const trackCount = parseInt(trackResult.rows[0].count);
    
    // Get unique artists that have albums imported
    // This gives us a more accurate count of processed artists
    const artistResult = await pool.query(`
      SELECT COUNT(DISTINCT artist) as unique_artists 
      FROM albums
    `);
    const uniqueArtistsProcessed = parseInt(artistResult.rows[0].unique_artists || 0);
    
    // Calculate progress percentage
    const progressPercent = Math.min(100, Math.round((uniqueArtistsProcessed / totalArtists) * 100));
    
    console.log('\n📊 Import Progress\n');
    console.log('═'.repeat(60));
    console.log(`Total Artists:        ${totalArtists.toLocaleString()}`);
    console.log(`Artists Processed:    ${uniqueArtistsProcessed.toLocaleString()} artists`);
    console.log(`Albums Imported:      ${albumCount.toLocaleString()}`);
    console.log(`Tracks Imported:      ${trackCount.toLocaleString()}`);
    console.log('');
    console.log(createProgressBar(uniqueArtistsProcessed, totalArtists, 50));
    console.log(`Progress: ${progressPercent}% (${uniqueArtistsProcessed}/${totalArtists} artists)`);
    console.log('═'.repeat(60));
    
    // Calculate average albums per artist
    if (uniqueArtistsProcessed > 0) {
      const avgAlbums = (albumCount / uniqueArtistsProcessed).toFixed(1);
      console.log(`\n📈 Average: ${avgAlbums} albums per artist`);
    }
    
    // Estimate remaining time (rough estimate)
    if (progressPercent > 0 && progressPercent < 100) {
      const remainingArtists = totalArtists - uniqueArtistsProcessed;
      // Rough estimate: 2-3 seconds per artist (1s delay + API calls)
      const estimatedSeconds = remainingArtists * 2.5;
      const hours = Math.floor(estimatedSeconds / 3600);
      const minutes = Math.floor((estimatedSeconds % 3600) / 60);
      
      if (hours > 0) {
        console.log(`⏱️  Estimated time remaining: ~${hours}h ${minutes}m`);
      } else {
        console.log(`⏱️  Estimated time remaining: ~${minutes}m`);
      }
    }
    
    if (progressPercent === 100) {
      console.log('\n✅ Import complete!');
    } else {
      console.log('\n💡 Run this script again to check updated progress');
    }
    
  } catch (error) {
    console.error('❌ Error checking progress:', error.message);
    if (error.code === '42P01') {
      console.error('   Database table might not exist yet. Import may not have started.');
    }
  } finally {
    await pool.end();
  }
}

checkProgress();

