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
