const pool = require('../db/connection');

async function migrateAdmin() {
  try {
    console.log('Adding is_admin column to users table...');

    // Add is_admin column
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;
    `);

    // Set Mark as admin
    const result = await pool.query(
      `UPDATE users 
       SET is_admin = TRUE 
       WHERE email = $1 
       RETURNING id, username, email, is_admin`,
      ['Smiazon@gmail.com']
    );

    if (result.rows.length > 0) {
      console.log(`Admin privileges granted to: ${result.rows[0].email}`);
    } else {
      console.log('Warning: User with email Smiazon@gmail.com not found. Please create the account first.');
    }

    console.log('Admin migration completed successfully!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

migrateAdmin();

