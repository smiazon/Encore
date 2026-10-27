# Sessions Studio - Music & Tour Ranking App

A web application for ranking music albums and tours using pairwise comparisons with Elo rating system.

## Project Structure

```
Sessions Studio/
├── backend/
│   ├── db/
│   │   ├── connection.js
│   │   └── schema.sql
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── albums.js
│   │   ├── concerts.js
│   │   └── vote.js
│   ├── scripts/
│   │   └── seed.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx
│   │   ├── pages/
│   │   │   ├── HomeFeed.jsx
│   │   │   ├── PairwiseComparison.jsx
│   │   │   ├── AlbumDetail.jsx
│   │   │   ├── ConcertDetail.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Signup.jsx
│   │   ├── utils/
│   │   │   ├── api.js
│   │   │   └── auth.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Update `.env` with your PostgreSQL credentials:
```
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=encore_db
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key-change-in-production
SETLISTFM_API_KEY=            # optional, see "Shows, Setlists & Concert Diary"
```

5. Create the PostgreSQL database:
```bash
createdb encore_db
```

6. Run the schema and seed script:
```bash
npm run seed
```

7. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

To try it on a phone, open the "Network" URL that Vite prints (for example `http://192.168.0.61:3000`) on a device connected to the same Wi-Fi. The dev server proxies `/api` and `/uploads` to the backend, so no other setup is needed. If the backend runs on a different port, start the frontend with `VITE_API_TARGET=http://localhost:<port> npm run dev`.

The UI is responsive down to 375px wide phones; mobile-specific rules live in `frontend/src/responsive.css`.

## Features

### Backend API Endpoints

- `POST /api/signup` - User registration
- `POST /api/login` - User authentication
- `GET /api/albums` - Get all albums (supports query params: sort, order, limit)
- `GET /api/albums/:id` - Get album by ID
- `GET /api/concerts` - Get all concerts (supports query params: sort, order, limit)
- `GET /api/concerts/:id` - Get concert by ID
- `POST /api/vote` - Submit a pairwise comparison vote (requires authentication)

### Frontend Pages

- **Home Feed** (`/`) - Displays ranked albums and concerts
- **Pairwise Comparison** (`/compare`) - Compare two items side-by-side
- **Album Detail** (`/albums/:id`) - View album details
- **Concert Detail** (`/concerts/:id`) - View concert details
- **Profile Page** (`/profile`) - User profile and comparison history
- **Login** (`/login`) - User login
- **Signup** (`/signup`) - User registration

## Shows, Setlists & Concert Diary

Every tour can be broken down show by show:

- **Rating trajectory** – `/tours/:slug` plots the average fan score (1–10) for each show in tour order. Your own ratings are overlaid.
- **Show page** – `/shows/:id` shows the setlist (grouped by set / encore), a 1–10 score picker, per-song 😔 / 😐 / 😃 micro-notes, and a seat viewer.
- **Seat viewer** – after rating a show you can tag your seat (section / row) and attach one photo of the view from your seat.
- **Concert diary** – the profile page has a **Concerts** tab listing every show you've rated with totals (shows, tours, artists, countries).

### Setup

1. Create the tables (safe to re-run):
   ```bash
   cd backend && node scripts/migrate-shows.js
   ```
2. Connect setlist.fm so shows and setlists import automatically the first time a tour page is opened. Get a free key at https://www.setlist.fm/settings/api and add it to `backend/.env`:
   ```
   SETLISTFM_API_KEY=your-key
   ```
   Tours re-sync once a week; `POST /api/tours/:id/shows/sync` forces a refresh.
3. Without a key you can explore the features with sample data (clearly tagged, replaced automatically once real data syncs):
   ```bash
   node scripts/seed-shows-sample.js            # add sample shows for The Eras Tour + A Moon Shaped Pool Tour
   node scripts/seed-shows-sample.js --remove   # remove them
   ```

### Rankings

- **Tour rankings** (`/tours`) – switch between Overall (Elo), Live shows, Stage & visuals, Sound, Setlist, Energy, Venue and Crowd. Aspect rankings come from the "Rate aspects" scores on each tour page.
- **Artist pages** (`/artists/:name`) – list the artist's tours and albums best-first, with "Rank the tours" / "Rank the albums" buttons that open Compare scoped to that artist (`/compare?type=tour&artist=...`).

### API

- `GET /api/tours/rankings?metric=overall|shows|stage|sound|setlist|energy|venue|crowd&limit=50`
- `GET /api/vote/smart-pair?itemType=tour&artist=Pink%20Floyd` – pair scoped to one artist (auth)
- `GET /api/tours/:tourId/shows` – shows with average score, rating count and your rating
- `POST /api/tours/:tourId/shows/sync` – force a setlist.fm import (auth)
- `GET /api/shows/:showId` – show detail: setlist, reactions, score distribution, seat photos
- `PUT /api/shows/:showId/rating` – `{ rating (1–10), seat_section?, seat_row? }` (auth)
- `DELETE /api/shows/:showId/rating` (auth)
- `POST /api/shows/:showId/seat-photo` – multipart `image` + `seat_section` (+ `seat_row`), one per user per show (auth)
- `DELETE /api/shows/:showId/seat-photo` (auth)
- `PUT /api/show-songs/:songId/reaction` – `{ reaction: 'sad' | 'neutral' | 'happy' | null }` (auth)
- `GET /api/users/:userId/shows` – a user's concert diary (`me` for the current user)

## Database Schema

- **users**: id, username, email, password, created_at
- **albums**: id, name, artist, release_year, score, created_at
- **concerts**: id, name, artist, venue, date, score, created_at
- **pairwise_comparisons**: id, user_id, item_a_id, item_b_id, winner_id, item_type, timestamp
- **shows**: id, tour_id, setlistfm_id, event_date, venue_name, city, state, country, country_code
- **show_songs**: id, show_id, position, name, set_name, is_encore, is_tape, cover_artist, info
- **show_ratings**: id, user_id, show_id, rating (1–10), seat_section, seat_row, seat_photo_url
- **song_reactions**: id, user_id, show_song_id, reaction (sad | neutral | happy)

## Elo Rating System

The app uses an Elo rating system with a K-factor of 32. When users vote in pairwise comparisons, the scores are updated using the standard Elo formula.

## Next Steps

- Add styling/CSS framework
- Implement comparison history on profile page
- Add search and filtering
- Add image uploads for albums/concerts
- Add user reviews/comments
- Implement pagination
- Add admin panel

