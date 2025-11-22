const pool = require('../db/connection');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrateTracks() {
  try {
    console.log('Creating tracks table...');
    
    const sqlPath = path.join(__dirname, 'create-tracks-table.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    await pool.query(sql);
    
    console.log('Tracks table created successfully!');
  } catch (error) {
    console.error('Migration error:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateTracks();

