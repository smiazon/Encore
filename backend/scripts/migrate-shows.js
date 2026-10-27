const pool = require('../db/connection');

// Creates the tables behind Shows, Setlists, Show Ratings (concert diary) and
// per-song reactions. Safe to run more than once.
async function migrateShows() {
  try {
    console.log('Creating shows, show_songs, show_ratings and song_reactions tables...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS shows (
        id SERIAL PRIMARY KEY,
        tour_id INTEGER REFERENCES tours(id) ON DELETE CASCADE,
        setlistfm_id VARCHAR(50) UNIQUE,
        event_date DATE NOT NULL,
        venue_name VARCHAR(300),
        city VARCHAR(200),
        state VARCHAR(200),
        country VARCHAR(200),
        country_code VARCHAR(10),
        setlistfm_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS show_songs (
        id SERIAL PRIMARY KEY,
        show_id INTEGER REFERENCES shows(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        name VARCHAR(500) NOT NULL,
        set_name VARCHAR(200),
        is_encore BOOLEAN DEFAULT FALSE,
        is_tape BOOLEAN DEFAULT FALSE,
        cover_artist VARCHAR(300),
        info TEXT,
        UNIQUE(show_id, position)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS show_ratings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        show_id INTEGER REFERENCES shows(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
        seat_section VARCHAR(100),
        seat_row VARCHAR(50),
        seat_photo_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, show_id)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS song_reactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        show_song_id INTEGER REFERENCES show_songs(id) ON DELETE CASCADE,
        reaction VARCHAR(10) NOT NULL CHECK (reaction IN ('sad', 'neutral', 'happy')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, show_song_id)
      );
    `);

    await pool.query(`ALTER TABLE tours ADD COLUMN IF NOT EXISTS setlist_synced_at TIMESTAMP;`);

    await pool.query(`CREATE INDEX IF NOT EXISTS idx_shows_tour_date ON shows(tour_id, event_date);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_show_songs_show_id ON show_songs(show_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_show_ratings_user_id ON show_ratings(user_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_show_ratings_show_id ON show_ratings(show_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_song_reactions_song_id ON song_reactions(show_song_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_song_reactions_user_id ON song_reactions(user_id);`);

    console.log('Shows migration completed successfully.');
  } catch (error) {
    console.error('Migration error:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrateShows();
