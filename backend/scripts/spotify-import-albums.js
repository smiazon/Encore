const pool = require('../db/connection');
const axios = require('axios');
const { generateSlug } = require('../utils/slug');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

// Popular artists to fetch albums from
// Load from external file if it exists, otherwise use fallback list
let POPULAR_ARTISTS;
try {
  POPULAR_ARTISTS = require('./artists-list');
  console.log(`📋 Loaded ${POPULAR_ARTISTS.length} artists from artists-list.js`);
} catch (error) {
  // Fallback to a smaller list if artists-list.js doesn't exist
  console.log('⚠️  artists-list.js not found, using fallback list');
  console.log('💡 To use the full 10,000 artist list:');
  console.log('   1. Save your artist data to a text file');
  console.log('   2. Run: node scripts/create-artist-list.js <your-data-file.txt>');
  console.log('   3. This will generate artists-list.js\n');
  POPULAR_ARTISTS = [
    'The Beatles', 'Pink Floyd', 'Led Zeppelin', 'The Rolling Stones', 'Queen',
    'David Bowie', 'Bob Dylan', 'The Who', 'Nirvana', 'Radiohead',
    'The Doors', 'Jimi Hendrix', 'The Clash', 'U2', 'AC/DC',
    'Metallica', 'Black Sabbath', 'The Velvet Underground', 'The Beach Boys', 'Fleetwood Mac',
    'Michael Jackson', 'Prince', 'Stevie Wonder', 'Marvin Gaye', 'Aretha Franklin',
    'Bob Marley', 'The Cure', 'Joy Division', 'Talking Heads', 'R.E.M.',
    'Pearl Jam', 'Soundgarden', 'Alice in Chains', 'Tool', 'Red Hot Chili Peppers',
    'Oasis', 'Blur', 'Pulp', 'The Smiths', 'New Order',
    'Kanye West', 'Kendrick Lamar', 'Outkast', 'Wu-Tang Clan', 'A Tribe Called Quest',
    'Daft Punk', 'Aphex Twin', 'Boards of Canada', 'Björk',
    'Arcade Fire', 'The Strokes', 'Interpol', 'Modest Mouse', 'Wilco',
    'Taylor Swift', 'Billie Eilish', 'Lana Del Rey', 'Adele', 'Amy Winehouse',
    'Frank Ocean', 'D\'Angelo', 'Erykah Badu', 'Lauryn Hill',
    'Miles Davis', 'John Coltrane', 'Charles Mingus', 'Thelonious Monk', 'Bill Evans'
  ];
}

// Spotify API setup
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

let accessToken = null;

async function getSpotifyToken() {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    throw new Error('Spotify credentials not found. Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in your .env file');
  }

  try {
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
  } catch (error) {
    console.error('Error getting Spotify token:', error.message);
    throw error;
  }
}

async function fetchAlbumsFromSpotify(artistName, accessToken) {
  try {
    let allAlbums = [];
    let offset = 0;
    const limit = 50;

    // Fetch all albums with pagination (handle artists with many albums)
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

      // Check if there are more albums
      if (albums.length < limit || offset + limit >= searchResponse.data.albums.total) break;
      offset += limit;
    }

    const results = [];

    // Track album names we've seen to avoid duplicates
    const seenAlbums = new Set();

    for (const album of allAlbums) {
      // Filter for studio albums only (exclude compilations, singles, EPs, deluxe, special editions)
      const albumNameLower = album.name.toLowerCase();
      const albumNameNormalized = albumNameLower
        .replace(/\s*\([^)]*remaster[^)]*\)/gi, '') // Remove (Remastered) variants
        .replace(/\s*-\s*remaster[^)]*/gi, '') // Remove - Remastered variants
        .replace(/\s*\([^)]*edition[^)]*\)/gi, '') // Remove (Edition) variants
        .replace(/\s*\([^)]*version[^)]*\)/gi, '') // Remove (Version) variants
        .trim();
      
      // More specific filtering - allow basic remastered but exclude deluxe/special editions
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
                                 (albumNameLower.includes('live') && !albumNameLower.includes('live at') && albumNameLower.includes('live album')) ||
                                 albumNameLower.includes('original jazz classics') ||
                                 albumNameLower.includes('songtrack') ||
                                 albumNameLower.includes('compilation') ||
                                 albumNameLower.includes('greatest hits') ||
                                 albumNameLower.includes('best of') ||
                                 albumNameLower.includes('anthology');
      
      // Skip compilations, live albums (unless it's a specific live album), and special editions
      // But allow basic remastered studio albums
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
  } catch (error) {
    console.error(`Error fetching albums for ${artistName}:`, error.message);
    return [];
  }
}

async function fetchTracksFromSpotify(albumSpotifyId, accessToken) {
  try {
    let allTracks = [];
    let offset = 0;
    const limit = 50;

    // Fetch all tracks (handle pagination if album has more than 50 tracks)
    while (true) {
      const tracksResponse = await axios.get(`https://api.spotify.com/v1/albums/${albumSpotifyId}/tracks`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
        params: {
          limit: limit,
          offset: offset
        }
      });

      const tracks = tracksResponse.data.items;
      if (tracks.length === 0) break;

      allTracks = allTracks.concat(tracks);

      // Check if there are more tracks
      if (tracks.length < limit) break;
      offset += limit;
    }

    const results = [];

    for (let i = 0; i < allTracks.length; i++) {
      const track = allTracks[i];
      results.push({
        track_number: i + 1,
        track_name: track.name,
        duration_ms: null // Duration is not in the tracks endpoint, would need another API call
      });
    }

    return results;
  } catch (error) {
    console.error(`Error fetching tracks for album ${albumSpotifyId}:`, error.message);
    return [];
  }
}

async function importAlbum(album, tracks, accessToken) {
  try {
    // Check for existing album with same artist and name (case-insensitive)
    const existingCheck = await pool.query(
      'SELECT id FROM albums WHERE LOWER(artist) = LOWER($1) AND LOWER(name) = LOWER($2)',
      [album.artist, album.name]
    );

    if (existingCheck.rows.length > 0) {
      // Album already exists, skip
      return { imported: false, tracksCount: 0, reason: 'duplicate' };
    }

    // Generate slug
    let slug = generateSlug(album.artist, album.name);
    let counter = 1;
    let finalSlug = slug;
    
    // Ensure uniqueness
    while (true) {
      const existing = await pool.query('SELECT id FROM albums WHERE slug = $1', [finalSlug]);
      if (existing.rows.length === 0) {
        break;
      }
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    // Insert album
    const albumResult = await pool.query(
      'INSERT INTO albums (name, artist, release_year, slug, cover_image_url) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING RETURNING id',
      [album.name, album.artist, album.release_year || null, finalSlug, album.cover_image_url || null]
    );

    // If album was inserted (not a duplicate)
    if (albumResult.rows.length > 0) {
      const albumId = albumResult.rows[0].id;

      // Fetch tracks if we have a Spotify ID
      let tracksToImport = tracks;
      if (!tracksToImport && album.spotify_id) {
        tracksToImport = await fetchTracksFromSpotify(album.spotify_id, accessToken);
        // Rate limiting: wait a bit between track fetches
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Insert tracks
      if (tracksToImport && tracksToImport.length > 0) {
        for (const track of tracksToImport) {
          await pool.query(
            'INSERT INTO tracks (album_id, track_number, track_name, duration_ms) VALUES ($1, $2, $3, $4) ON CONFLICT (album_id, track_number) DO NOTHING',
            [albumId, track.track_number, track.track_name, track.duration_ms || null]
          );
        }
        return { imported: true, tracksCount: tracksToImport.length };
      }

      return { imported: true, tracksCount: 0 };
    }

    return { imported: false, tracksCount: 0 };
  } catch (error) {
    console.error(`Error importing album ${album.name}:`, error.message);
    return { imported: false, tracksCount: 0, error: error.message };
  }
}

async function bulkImportAlbums() {
  try {
    console.log('🚀 Starting Spotify album import with tracks...\n');

    // Get Spotify token
    console.log('🔑 Getting Spotify access token...');
    accessToken = await getSpotifyToken();
    console.log('✅ Spotify token obtained\n');

    let totalImported = 0;
    let totalSkipped = 0;
    let totalTracks = 0;

    // Start from artist #569 (index 568) since we've already imported up to bbno$ (index 567)
    for (let i = 568; i < POPULAR_ARTISTS.length; i++) {
      const artist = POPULAR_ARTISTS[i];
      try {
        console.log(`[${i + 1}/${POPULAR_ARTISTS.length}] Fetching albums for: ${artist}...`);

        let albums;
        try {
          albums = await fetchAlbumsFromSpotify(artist, accessToken);
        } catch (error) {
          console.error(`  ❌ Error fetching albums for ${artist}:`, error.message);
          // If token expired, try to get a new one
          if (error.response?.status === 401) {
            console.log('  🔑 Token expired, refreshing...');
            accessToken = await getSpotifyToken();
            albums = await fetchAlbumsFromSpotify(artist, accessToken);
          } else {
            // Rate limiting: wait 1 second between artist requests
            await new Promise(resolve => setTimeout(resolve, 1000));
            continue;
          }
        }

        if (albums.length === 0) {
          console.log(`  ⚠️  No albums found for ${artist}\n`);
          // Rate limiting: wait 1 second between artist requests
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }

        console.log(`  📀 Found ${albums.length} albums`);

        for (const album of albums) {
          try {
            const result = await importAlbum(album, null, accessToken);
            
            if (result.imported) {
              totalImported++;
              totalTracks += result.tracksCount;
              console.log(`    ✅ ${album.name} (${result.tracksCount} tracks)`);
            } else {
              totalSkipped++;
            }
          } catch (error) {
            console.error(`    ❌ Error importing album ${album.name}:`, error.message);
            totalSkipped++;
          }

          // Rate limiting: wait 200ms between album imports
          await new Promise(resolve => setTimeout(resolve, 200));
        }

        console.log(`  ✅ Completed ${artist}\n`);
      } catch (error) {
        console.error(`  ❌ Error processing artist ${artist}:`, error.message);
        console.error(`  Continuing with next artist...\n`);
      }

      // Rate limiting: wait 1 second between artist requests
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Progress update every 100 artists
      if ((i + 1) % 100 === 0) {
        const countResult = await pool.query('SELECT COUNT(*) FROM albums');
        const currentCount = parseInt(countResult.rows[0].count);
        console.log(`\n📊 Progress: ${i + 1}/${POPULAR_ARTISTS.length} artists processed, ${currentCount} albums imported so far\n`);
      }
    }

    const finalCount = await pool.query('SELECT COUNT(*) FROM albums');
    const tracksCount = await pool.query('SELECT COUNT(*) FROM tracks');
    
    console.log(`\n✨ Import complete!`);
    console.log(`   Total albums in database: ${finalCount.rows[0].count}`);
    console.log(`   Total tracks in database: ${tracksCount.rows[0].count}`);
    console.log(`   Newly imported albums: ${totalImported}`);
    console.log(`   Skipped (duplicates): ${totalSkipped}`);
    console.log(`   Total tracks imported: ${totalTracks}`);

  } catch (error) {
    console.error('❌ Error during bulk import:', error);
    if (error.message.includes('Spotify credentials')) {
      console.error('\n💡 To get Spotify credentials:');
      console.error('   1. Go to https://developer.spotify.com/dashboard');
      console.error('   2. Create an app');
      console.error('   3. Copy Client ID and Client Secret');
      console.error('   4. Add them to your .env file:');
      console.error('      SPOTIFY_CLIENT_ID=your_client_id');
      console.error('      SPOTIFY_CLIENT_SECRET=your_client_secret');
    }
  } finally {
    await pool.end();
  }
}

bulkImportAlbums();

