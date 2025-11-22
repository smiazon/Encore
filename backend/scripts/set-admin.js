const pool = require('../db/connection');

async function setAdmin() {
  try {
    const email = process.argv[2] || 'Smiazon@gmail.com';
    
    console.log(`Setting admin privileges for: ${email}`);

    // Use case-insensitive search
    const result = await pool.query(
      `UPDATE users 
       SET is_admin = TRUE 
       WHERE LOWER(email) = LOWER($1) 
       RETURNING id, username, email, is_admin`,
      [email]
    );

    if (result.rows.length > 0) {
      console.log(`✅ Admin privileges granted to: ${result.rows[0].username} (${result.rows[0].email})`);
    } else {
      console.log(`❌ User with email ${email} not found.`);
      console.log('Available users:');
      const allUsers = await pool.query('SELECT id, username, email, is_admin FROM users');
      allUsers.rows.forEach(user => {
        console.log(`  - ${user.username} (${user.email}) - Admin: ${user.is_admin}`);
      });
    }
  } catch (error) {
    console.error('Error setting admin:', error);
  } finally {
    await pool.end();
  }
}

setAdmin();

