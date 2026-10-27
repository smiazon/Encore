const axios = require('axios');
const pool = require('../db/connection');

// Thin client around the setlist.fm REST API that keeps our `shows` and
// `show_songs` tables in sync for a tour. Requires SETLISTFM_API_KEY in .env
// (free keys: https://www.setlist.fm/settings/api). Without a key everything
// here degrades gracefully: isConfigured() is false and no requests are made.

const BASE_URL = 'https://api.setlist.fm/rest/1.0';
const MAX_PAGES = 15;                      // 20 setlists per page -> up to 300 shows per tour
const REQUEST_GAP_MS = 650;                // setlist.fm allows roughly 2 requests per second
const SYNC_TTL_MS = 7 * 24 * 60 * 60 * 1000;   // re-check a tour once a week
const FAILURE_BACKOFF_MS = 10 * 60 * 1000;     // wait 10 minutes after a failed sync

const inFlight = new Map();      // tourId -> Promise
const recentFailures = new Map(); // tourId -> timestamp

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isConfigured() {
  return Boolean(process.env.SETLISTFM_API_KEY);
}

function isSyncing(tourId) {
  return inFlight.has(Number(tourId));
}

function shouldSync(tour) {
  const failedAt = recentFailures.get(Number(tour.id));
  if (failedAt && Date.now() - failedAt < FAILURE_BACKOFF_MS) return false;
  if (!tour.setlist_synced_at) return true;
  return Date.now() - new Date(tour.setlist_synced_at).getTime() > SYNC_TTL_MS;
}

function http() {
  return axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: {
      'x-api-key': process.env.SETLISTFM_API_KEY,
      Accept: 'application/json',
      'Accept-Language': 'en'
    }
  });
}

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(the|tour|world|live|in concert)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tourNamesMatch(a, b) {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

// setlist.fm dates are dd-MM-yyyy
function parseEventDate(value) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value || '');
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

async function searchPage(params, page, attempt = 1) {
  try {
    const response = await http().get('/search/setlists', { params: { ...params, p: page } });
    return response.data || {};
  } catch (error) {
    const status = error.response && error.response.status;
    if (status === 404) return { setlist: [], total: 0 }; // setlist.fm answers 404 for "no results"
    if (status === 429 && attempt < 3) {
      await sleep(1500 * attempt);
      return searchPage(params, page, attempt + 1);
    }
    throw error;
  }
}

async function searchAll(params) {
  const results = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await searchPage(params, page);
    const items = Array.isArray(data.setlist) ? data.setlist : [];
    results.push(...items);
    const total = Number(data.total) || 0;
    const perPage = Number(data.itemsPerPage) || 20;
    if (items.length === 0 || page * perPage >= total) break;
    await sleep(REQUEST_GAP_MS);
  }
  return results;
}

async function fetchTourSetlists(tour) {
  // 1) Search by artist + tour name
  let setlists = await searchAll({ artistName: tour.artist, tourName: tour.name });
  setlists = setlists.filter((s) => !s.tour || !s.tour.name || tourNamesMatch(s.tour.name, tour.name));

  // 2) Fall back to the tour's years and match on setlist.fm's tour name
  if (setlists.length === 0 && tour.year_start) {
    const lastYear = tour.year_end || tour.year_start;
    for (let year = tour.year_start; year <= lastYear && year < tour.year_start + 4; year++) {
      await sleep(REQUEST_GAP_MS);
      const yearly = await searchAll({ artistName: tour.artist, year });
      setlists.push(...yearly.filter((s) => s.tour && s.tour.name && tourNamesMatch(s.tour.name, tour.name)));
    }
  }

  const seen = new Set();
  return setlists.filter((s) => {
    if (!s.id || seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

function extractSongs(setlist) {
  const sets = setlist.sets && Array.isArray(setlist.sets.set) ? setlist.sets.set : [];
  const mainSetCount = sets.filter((set) => set.encore === undefined || set.encore === null).length;
  const songs = [];
  let position = 0;
  let mainIndex = 0;

  sets.forEach((set) => {
    const isEncore = set.encore !== undefined && set.encore !== null;
    let setName = set.name;
    if (!setName) {
      if (isEncore) {
        setName = Number(set.encore) > 1 ? `Encore ${set.encore}` : 'Encore';
      } else {
        mainIndex += 1;
        setName = mainSetCount > 1 ? `Set ${mainIndex}` : 'Main set';
      }
    }

    (set.song || []).forEach((song) => {
      const name = String(song.name || '').trim();
      if (!name) return;
      position += 1;
      songs.push({
        position,
        name: name.slice(0, 500),
        set_name: String(setName).slice(0, 200),
        is_encore: isEncore,
        is_tape: Boolean(song.tape),
        cover_artist: song.cover && song.cover.name ? String(song.cover.name).slice(0, 300) : null,
        info: song.info ? String(song.info) : null
      });
    });
  });

  return songs;
}

const clip = (value, max) => (value ? String(value).slice(0, max) : null);

async function upsertShow(tour, setlist) {
  const eventDate = parseEventDate(setlist.eventDate);
  if (!eventDate) return null;

  const venue = setlist.venue || {};
  const city = venue.city || {};
  const country = city.country || {};

  const result = await pool.query(
    `INSERT INTO shows (tour_id, setlistfm_id, event_date, venue_name, city, state, country, country_code, setlistfm_url, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
     ON CONFLICT (setlistfm_id) DO UPDATE SET
       tour_id = EXCLUDED.tour_id,
       event_date = EXCLUDED.event_date,
       venue_name = EXCLUDED.venue_name,
       city = EXCLUDED.city,
       state = EXCLUDED.state,
       country = EXCLUDED.country,
       country_code = EXCLUDED.country_code,
       setlistfm_url = EXCLUDED.setlistfm_url,
       updated_at = CURRENT_TIMESTAMP
     RETURNING id, (xmax = 0) AS inserted`,
    [
      tour.id,
      clip(setlist.id, 50),
      eventDate,
      clip(venue.name, 300),
      clip(city.name, 200),
      clip(city.state, 200),
      clip(country.name, 200),
      clip(country.code, 10),
      clip(setlist.url, 500)
    ]
  );

  const show = result.rows[0];
  const songs = extractSongs(setlist);

  for (const song of songs) {
    await pool.query(
      `INSERT INTO show_songs (show_id, position, name, set_name, is_encore, is_tape, cover_artist, info)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (show_id, position) DO UPDATE SET
         name = EXCLUDED.name,
         set_name = EXCLUDED.set_name,
         is_encore = EXCLUDED.is_encore,
         is_tape = EXCLUDED.is_tape,
         cover_artist = EXCLUDED.cover_artist,
         info = EXCLUDED.info`,
      [show.id, song.position, song.name, song.set_name, song.is_encore, song.is_tape, song.cover_artist, song.info]
    );
  }
  await pool.query('DELETE FROM show_songs WHERE show_id = $1 AND position > $2', [show.id, songs.length]);

  return show;
}

async function runSync(tourId) {
  const tourResult = await pool.query(
    'SELECT id, name, artist, year_start, year_end FROM tours WHERE id = $1',
    [tourId]
  );
  if (tourResult.rows.length === 0) {
    throw new Error('Tour not found');
  }
  const tour = tourResult.rows[0];

  const setlists = await fetchTourSetlists(tour);

  // Real data replaces any sample placeholder shows for this tour
  if (setlists.length > 0) {
    await pool.query("DELETE FROM shows WHERE tour_id = $1 AND setlistfm_id LIKE 'sample-%'", [tourId]);
  }

  let inserted = 0;
  let updated = 0;
  for (const setlist of setlists) {
    const show = await upsertShow(tour, setlist);
    if (!show) continue;
    if (show.inserted) inserted += 1;
    else updated += 1;
  }

  await pool.query('UPDATE tours SET setlist_synced_at = CURRENT_TIMESTAMP WHERE id = $1', [tourId]);
  recentFailures.delete(tourId);

  return { tour_id: tourId, found: setlists.length, inserted, updated };
}

// Sync a tour's shows from setlist.fm. Concurrent calls for the same tour share one request.
function syncTourShows(tourId) {
  const id = Number(tourId);
  if (inFlight.has(id)) return inFlight.get(id);

  const promise = runSync(id)
    .catch((error) => {
      recentFailures.set(id, Date.now());
      console.error(`setlist.fm sync failed for tour ${id}:`, error.message);
      throw error;
    })
    .finally(() => inFlight.delete(id));

  inFlight.set(id, promise);
  return promise;
}

module.exports = {
  isConfigured,
  isSyncing,
  shouldSync,
  syncTourShows,
  // exported for tests / scripts
  extractSongs,
  parseEventDate,
  tourNamesMatch
};
