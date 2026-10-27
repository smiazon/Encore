-- Create Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500),
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Albums table
CREATE TABLE IF NOT EXISTS albums (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  artist VARCHAR(200) NOT NULL,
  release_year INTEGER,
  cover_image_url VARCHAR(500),
  slug VARCHAR(500) UNIQUE,
  score DECIMAL(10, 2) DEFAULT 1500.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Tours table
CREATE TABLE IF NOT EXISTS tours (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  artist VARCHAR(200) NOT NULL,
  year_start INTEGER,
  year_end INTEGER,
  region VARCHAR(100),
  description TEXT,
  cover_image_url VARCHAR(500),
  slug VARCHAR(500) UNIQUE,
  score DECIMAL(10, 2) DEFAULT 1500.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create PairwiseComparisons table
CREATE TABLE IF NOT EXISTS pairwise_comparisons (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  item_a_id INTEGER NOT NULL,
  item_b_id INTEGER NOT NULL,
  winner_id INTEGER NOT NULL,
  item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('album', 'tour')),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Comments table
CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL,
  item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('album', 'tour')),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create User Favorites table
CREATE TABLE IF NOT EXISTS user_favorites (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL,
  item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('album', 'tour')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, item_id, item_type)
);

-- Create Tracks table
CREATE TABLE IF NOT EXISTS tracks (
  id SERIAL PRIMARY KEY,
  album_id INTEGER REFERENCES albums(id) ON DELETE CASCADE,
  track_number INTEGER NOT NULL,
  track_name VARCHAR(500) NOT NULL,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(album_id, track_number)
);

-- Create Track Ratings table
CREATE TABLE IF NOT EXISTS track_ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  album_id INTEGER REFERENCES albums(id) ON DELETE CASCADE,
  track_number INTEGER NOT NULL,
  rating DECIMAL(3, 1) NOT NULL CHECK (rating >= 0 AND rating <= 10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, album_id, track_number)
);

-- Create Tour Dates table (similar to tracks for albums)
CREATE TABLE IF NOT EXISTS tour_dates (
  id SERIAL PRIMARY KEY,
  tour_id INTEGER REFERENCES tours(id) ON DELETE CASCADE,
  date_number INTEGER NOT NULL,
  date_name VARCHAR(500) NOT NULL,
  date_value DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tour_id, date_number)
);

-- Create Tour Ratings table (similar to track_ratings for albums)
CREATE TABLE IF NOT EXISTS tour_ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  tour_id INTEGER REFERENCES tours(id) ON DELETE CASCADE,
  date_number INTEGER NOT NULL,
  rating DECIMAL(3, 1) NOT NULL CHECK (rating >= 0 AND rating <= 10),
  seat_section VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, tour_id, date_number)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pairwise_user_id ON pairwise_comparisons(user_id);
CREATE INDEX IF NOT EXISTS idx_pairwise_item_a ON pairwise_comparisons(item_a_id);
CREATE INDEX IF NOT EXISTS idx_pairwise_item_b ON pairwise_comparisons(item_b_id);
CREATE INDEX IF NOT EXISTS idx_albums_score ON albums(score);
CREATE INDEX IF NOT EXISTS idx_albums_slug ON albums(slug);
CREATE INDEX IF NOT EXISTS idx_tours_score ON tours(score);
CREATE INDEX IF NOT EXISTS idx_tours_slug ON tours(slug);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_item ON comments(item_id, item_type);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON user_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_item ON user_favorites(item_id, item_type);
CREATE INDEX IF NOT EXISTS idx_tracks_album_id ON tracks(album_id);
CREATE INDEX IF NOT EXISTS idx_tracks_album_track_number ON tracks(album_id, track_number);
CREATE INDEX IF NOT EXISTS idx_track_ratings_user_id ON track_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_track_ratings_album_id ON track_ratings(album_id);
CREATE INDEX IF NOT EXISTS idx_track_ratings_user_album ON track_ratings(user_id, album_id);
CREATE INDEX IF NOT EXISTS idx_tour_dates_tour_id ON tour_dates(tour_id);
CREATE INDEX IF NOT EXISTS idx_tour_dates_tour_date_number ON tour_dates(tour_id, date_number);
CREATE INDEX IF NOT EXISTS idx_tour_ratings_user_id ON tour_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_tour_ratings_tour_id ON tour_ratings(tour_id);
CREATE INDEX IF NOT EXISTS idx_tour_ratings_user_tour ON tour_ratings(user_id, tour_id);

-- Shows (individual concerts within a tour), sourced from setlist.fm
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

-- Songs played at a show, in order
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

-- A user's 1-10 score for a show they attended (doubles as their concert diary)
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

-- Sad / neutral / happy micro-notes on individual setlist songs
CREATE TABLE IF NOT EXISTS song_reactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  show_song_id INTEGER REFERENCES show_songs(id) ON DELETE CASCADE,
  reaction VARCHAR(10) NOT NULL CHECK (reaction IN ('sad', 'neutral', 'happy')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, show_song_id)
);

ALTER TABLE tours ADD COLUMN IF NOT EXISTS setlist_synced_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_shows_tour_date ON shows(tour_id, event_date);
CREATE INDEX IF NOT EXISTS idx_show_songs_show_id ON show_songs(show_id);
CREATE INDEX IF NOT EXISTS idx_show_ratings_user_id ON show_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_show_ratings_show_id ON show_ratings(show_id);
CREATE INDEX IF NOT EXISTS idx_song_reactions_song_id ON song_reactions(show_song_id);
CREATE INDEX IF NOT EXISTS idx_song_reactions_user_id ON song_reactions(user_id);
