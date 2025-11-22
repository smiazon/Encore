# Spotify Album Import Script

This script imports albums and their tracks from Spotify into your Encore database.

## Setup

### 1. Get Spotify API Credentials

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Log in with your Spotify account
3. Click "Create an app"
4. Fill in the app details:
   - App name: "Encore Album Importer" (or any name)
   - App description: "Bulk import albums for Encore app"
   - Redirect URI: `http://localhost:3000` (not used for client credentials, but required)
5. Click "Save"
6. Copy your **Client ID** and **Client Secret**

### 2. Add Credentials to .env

Add these lines to your `backend/.env` file:

```
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
```

### 3. Run the Migration (if not already done)

The tracks table needs to exist before importing:

```bash
cd backend
node scripts/migrate-tracks.js
```

### 4. Run the Import Script

```bash
cd backend
node scripts/spotify-import-albums.js
```

## What It Does

- Fetches albums from 60+ popular artists
- Imports each album with:
  - Album name, artist, release year
  - Cover image URL
  - All tracks with track numbers and names
- Skips duplicates (based on slug)
- Respects Spotify rate limits (waits between requests)
- Stops when reaching 1000+ albums (or finishes all artists)

## Expected Output

```
🚀 Starting Spotify album import with tracks...

🔑 Getting Spotify access token...
✅ Spotify token obtained

[1/60] Fetching albums for: The Beatles...
  📀 Found 12 albums
    ✅ Abbey Road (17 tracks)
    ✅ Sgt. Pepper's Lonely Hearts Club Band (13 tracks)
    ...
  ✅ Completed The Beatles

...

✨ Import complete!
   Total albums in database: 1247
   Total tracks in database: 15234
   Newly imported albums: 1247
   Skipped (duplicates): 0
   Total tracks imported: 15234
```

## Notes

- The script imports **studio albums only** (excludes compilations, singles, EPs)
- Rate limiting is built in to respect Spotify's API limits
- The script can be run multiple times - it will skip duplicates
- Track durations are not included (would require additional API calls)
- Cover images are stored as URLs (not downloaded locally)

## Troubleshooting

**Error: "Spotify credentials not found"**
- Make sure you've added `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` to your `.env` file
- Restart your terminal/IDE after adding the credentials

**Error: "Invalid client"**
- Double-check your Client ID and Client Secret
- Make sure there are no extra spaces or quotes in the `.env` file

**Rate Limit Errors**
- The script includes rate limiting, but if you see errors, wait a few minutes and try again
- Spotify allows 10,000 requests per hour for client credentials flow

**No albums found for an artist**
- Some artists might not have albums on Spotify
- The script will continue with the next artist

