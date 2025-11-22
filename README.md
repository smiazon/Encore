# Encore - Music & TourRanking App

A web application for ranking music albums and concerts using pairwise comparisons with Elo rating system.

## Project Structure

```
Encore/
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

## Database Schema

- **users**: id, username, email, password, created_at
- **albums**: id, name, artist, release_year, score, created_at
- **concerts**: id, name, artist, venue, date, score, created_at
- **pairwise_comparisons**: id, user_id, item_a_id, item_b_id, winner_id, item_type, timestamp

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

