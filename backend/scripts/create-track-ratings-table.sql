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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_track_ratings_user_id ON track_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_track_ratings_album_id ON track_ratings(album_id);
CREATE INDEX IF NOT EXISTS idx_track_ratings_user_album ON track_ratings(user_id, album_id);

