const pool = require('../db/connection');
const axios = require('axios');
const { generateSlug } = require('../utils/slug');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

async function getSpotifyToken() {
  const response = await axios.post(
    'https://accounts.spotify.com/api/token',
    'grant_type=client_credentials',
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`
      }
    }
  );
  return response.data.access_token;
}

async function fetchAlbumsFromSpotify(artistName, accessToken) {
  let allAlbums = [];
  let offset = 0;
  const limit = 50;

  while (true) {
    const searchResponse = await axios.get('https://api.spotify.com/v1/search', {
      headers: { 'Authorization': `Bearer ${accessToken}` },
      params: {
        q: `artist:"${artistName}"`,
        type: 'album',
        limit: limit,
        offset: offset,
        market: 'US'
      }
    });

    const albums = searchResponse.data.albums.items;
    if (albums.length === 0) break;

    allAlbums = allAlbums.concat(albums);
    if (albums.length < limit || offset + limit >= searchResponse.data.albums.total) break;
    offset += limit;
  }

  const results = [];
  const seenAlbums = new Set();

  for (const album of allAlbums) {
    const albumNameLower = album.name.toLowerCase();
    const albumNameNormalized = albumNameLower
      .replace(/\s*\([^)]*remaster[^)]*\)/gi, '')
      .replace(/\s*-\s*remaster[^)]*/gi, '')
      .replace(/\s*\([^)]*edition[^)]*\)/gi, '')
      .replace(/\s*\([^)]*version[^)]*\)/gi, '')
      .trim();
    
    const isDeluxeOrSpecial = albumNameLower.includes('deluxe') || 
                               albumNameLower.includes('special edition') ||
                               albumNameLower.includes('expanded edition') ||
                               albumNameLower.includes('anniversary edition') ||
                               albumNameLower.includes('super deluxe') ||
                               albumNameLower.includes('collector\'s edition') ||
                               albumNameLower.includes('limited edition') ||
                               albumNameLower.includes('collectors edition') ||
                               albumNameLower.includes('(track by track') ||
                               albumNameLower.includes('(3am edition') ||
                               albumNameLower.includes('(taylor\'s version)') ||
                               albumNameLower.includes('(mixtape)') ||
                               albumNameLower.includes('songtrack') ||
                               albumNameLower.includes('compilation') ||
                               albumNameLower.includes('greatest hits') ||
                               albumNameLower.includes('best of') ||
                               albumNameLower.includes('anthology') ||
                               (albumNameLower.includes('live') && !albumNameLower.includes('live at the'));
    
    if (album.album_type === 'album' && 
        album.artists[0].name === artistName && 
        !isDeluxeOrSpecial &&
        !seenAlbums.has(albumNameNormalized)) {
      seenAlbums.add(albumNameNormalized);
      results.push({
        name: album.name,
        artist: artistName,
        release_year: album.release_date ? parseInt(album.release_date.split('-')[0]) : null,
        cover_image_url: album.images[0]?.url || null,
        spotify_id: album.id
      });
    }
  }

  return results;
}

async function fetchTracksFromSpotify(albumSpotifyId, accessToken) {
  let allTracks = [];
  let offset = 0;
  const limit = 50;

  while (true) {
    const tracksResponse = await axios.get(`https://api.spotify.com/v1/albums/${albumSpotifyId}/tracks`, {
      headers: { 'Authorization': `Bearer ${accessToken}` },
      params: { limit: limit, offset: offset }
    });

    const tracks = tracksResponse.data.items;
    if (tracks.length === 0) break;

    allTracks = allTracks.concat(tracks);
    if (tracks.length < limit) break;
    offset += limit;
  }

  return allTracks.map((track, i) => ({
    track_number: i + 1,
    track_name: track.name,
    duration_ms: null
  }));
}

async function importAlbum(album, accessToken) {
  const existingCheck = await pool.query(
    'SELECT id FROM albums WHERE LOWER(artist) = LOWER($1) AND LOWER(name) = LOWER($2)',
    [album.artist, album.name]
  );

  if (existingCheck.rows.length > 0) {
    return { imported: false, tracksCount: 0, reason: 'duplicate' };
  }

  let slug = generateSlug(album.artist, album.name);
  let counter = 1;
  let finalSlug = slug;
  
  while (true) {
    const existing = await pool.query('SELECT id FROM albums WHERE slug = $1', [finalSlug]);
    if (existing.rows.length === 0) break;
    finalSlug = `${slug}-${counter}`;
    counter++;
  }

  const albumResult = await pool.query(
    'INSERT INTO albums (name, artist, release_year, slug, cover_image_url) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING RETURNING id',
    [album.name, album.artist, album.release_year || null, finalSlug, album.cover_image_url || null]
  );

  if (albumResult.rows.length > 0) {
    const albumId = albumResult.rows[0].id;
    const tracks = await fetchTracksFromSpotify(album.spotify_id, accessToken);

    if (tracks.length > 0) {
      for (const track of tracks) {
        await pool.query(
          'INSERT INTO tracks (album_id, track_number, track_name) VALUES ($1, $2, $3) ON CONFLICT (album_id, track_number) DO NOTHING',
          [albumId, track.track_number, track.track_name]
        );
      }
    }

    return { imported: true, tracksCount: tracks.length };
  }

  return { imported: false, tracksCount: 0 };
}

async function importBeatles() {
  try {
    console.log('🎵 Importing The Beatles albums...\n');
    const accessToken = await getSpotifyToken();
    const albums = await fetchAlbumsFromSpotify('The Beatles', accessToken);
    
    console.log(`Found ${albums.length} albums\n`);
    
    let imported = 0;
    let skipped = 0;
    
    for (const album of albums) {
      const result = await importAlbum(album, accessToken);
      if (result.imported) {
        imported++;
        console.log(`✅ ${album.name} (${result.tracksCount} tracks)`);
      } else {
        skipped++;
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    console.log(`\n✨ Complete! Imported: ${imported}, Skipped: ${skipped}`);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

importBeatles();

