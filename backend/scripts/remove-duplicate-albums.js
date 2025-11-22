const pool = require('../db/connection');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function removeDuplicateAlbums() {
  try {
    console.log('🔍 Finding duplicate albums...\n');

    // Find duplicates (same artist and album name)
    const duplicates = await pool.query(`
      SELECT artist, name, COUNT(*) as count, 
             ARRAY_AGG(id ORDER BY id) as ids,
             ARRAY_AGG(created_at ORDER BY id) as created_dates
      FROM albums 
      GROUP BY artist, name 
      HAVING COUNT(*) > 1
      ORDER BY count DESC, artist, name
    `);

    if (duplicates.rows.length === 0) {
      console.log('✅ No duplicates found!');
      return;
    }

    console.log(`Found ${duplicates.rows.length} duplicate groups\n`);

    let totalDeleted = 0;

    for (const dup of duplicates.rows) {
      const ids = dup.ids;
      const createdDates = dup.created_dates;
      
      // Keep the first one (oldest ID), delete the rest
      const keepId = ids[0];
      const deleteIds = ids.slice(1);

      console.log(`📀 ${dup.artist} - ${dup.name} (${dup.count} copies)`);
      console.log(`   Keeping: ID ${keepId} (created: ${createdDates[0]})`);
      console.log(`   Deleting: ${deleteIds.length} duplicate(s)`);

      // Delete duplicates (tracks will be deleted automatically via CASCADE)
      for (const deleteId of deleteIds) {
        await pool.query('DELETE FROM albums WHERE id = $1', [deleteId]);
        totalDeleted++;
      }
      console.log('');
    }

    console.log(`✅ Removed ${totalDeleted} duplicate albums`);
    console.log(`   Kept ${duplicates.rows.length} original albums`);

    // Show final count
    const finalCount = await pool.query('SELECT COUNT(*) FROM albums');
    console.log(`\n📊 Total albums remaining: ${finalCount.rows[0].count}`);

  } catch (error) {
    console.error('❌ Error removing duplicates:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

removeDuplicateAlbums();

