const pool = require('../db/connection');

// Development-only sample data so the Shows / Setlist / Trajectory features can be
// explored before a setlist.fm API key is configured. Every row is tagged with a
// `sample-` setlistfm_id; a real setlist.fm sync replaces them automatically.
//
//   node scripts/seed-shows-sample.js          # insert sample shows
//   node scripts/seed-shows-sample.js --remove # delete all sample shows

const ERAS_MAIN_SET = [
  ['Lover', ['Miss Americana & the Heartbreak Prince', 'Cruel Summer', 'The Man', 'You Need to Calm Down', 'Lover', 'The Archer']],
  ['Fearless', ['Fearless', 'You Belong With Me', 'Love Story']],
  ['evermore', ["'tis the damn season", 'willow', 'marjorie', 'champagne problems', 'tolerate it']],
  ['reputation', ['...Ready for It?', 'Delicate', "Don't Blame Me", 'Look What You Made Me Do']],
  ['Speak Now', ['Enchanted']],
  ['Red', ['22', 'We Are Never Ever Getting Back Together', 'I Knew You Were Trouble', 'All Too Well (10 Minute Version)']],
  ['folklore', ['the 1', 'betty', 'the last great american dynasty', 'august', 'illicit affairs', 'my tears ricochet', 'cardigan']],
  ['1989', ['Style', 'Blank Space', 'Shake It Off', 'Wildest Dreams', 'Bad Blood']]
];
const ERAS_CLOSER = ['Midnights', ['Lavender Haze', 'Anti-Hero', 'Midnight Rain', 'Vigilante Shit', 'Bejeweled', 'Mastermind', 'Karma']];

const erasShow = (key, date, venue, city, state, surprise) => ({
  key,
  date,
  venue,
  city,
  state,
  country: 'United States',
  code: 'US',
  sets: [
    ...ERAS_MAIN_SET.map(([name, songs]) => ({ name, songs })),
    { name: 'Surprise songs', songs: surprise },
    { name: ERAS_CLOSER[0], songs: ERAS_CLOSER[1] }
  ]
});

const RADIOHEAD_MAIN = [
  'Burn the Witch', 'Daydreaming', 'Decks Dark', 'Desert Island Disk', 'Ful Stop', 'Lotus Flower', 'Airbag',
  'Myxomatosis', 'My Iron Lung', 'Climbing Up the Walls', 'No Surprises', 'Bloom', 'Identikit', 'The Numbers',
  'The Gloaming', 'Weird Fishes/Arpeggi', 'Everything in Its Right Place', 'Idioteque', 'Bodysnatchers'
];

const radioheadShow = (key, date, venue, city, country, code, encore1, encore2) => ({
  key,
  date,
  venue,
  city,
  state: null,
  country,
  code,
  sets: [
    { name: 'Main set', songs: RADIOHEAD_MAIN },
    { name: 'Encore', encore: true, songs: encore1 },
    { name: 'Encore 2', encore: true, songs: encore2 }
  ]
});

const SAMPLE_TOURS = [
  {
    slug: 'taylor-swift-the-eras-tour',
    shows: [
      erasShow('eras-1', '2023-03-17', 'State Farm Stadium', 'Glendale', 'Arizona', ['mirrorball', 'Tim McGraw']),
      erasShow('eras-2', '2023-03-18', 'State Farm Stadium', 'Glendale', 'Arizona', ['this is me trying', 'State of Grace']),
      erasShow('eras-3', '2023-03-24', 'Allegiant Stadium', 'Las Vegas', 'Nevada', ['Our Song', 'Snow on the Beach']),
      erasShow('eras-4', '2023-03-25', 'Allegiant Stadium', 'Las Vegas', 'Nevada', ['cowboy like me', 'White Horse']),
      erasShow('eras-5', '2023-03-31', 'AT&T Stadium', 'Arlington', 'Texas', ['Sad Beautiful Tragic', 'Ours']),
      erasShow('eras-6', '2023-04-01', 'AT&T Stadium', 'Arlington', 'Texas', ['Death by a Thousand Cuts', 'Clean']),
      erasShow('eras-7', '2023-04-02', 'AT&T Stadium', 'Arlington', 'Texas', ['Jump Then Fall', 'The Lucky One']),
      erasShow('eras-8', '2023-04-13', 'Raymond James Stadium', 'Tampa', 'Florida', ['Speak Now', 'Treacherous']),
      erasShow('eras-9', '2023-04-14', 'Raymond James Stadium', 'Tampa', 'Florida', ['The Great War', "You're on Your Own, Kid"]),
      erasShow('eras-10', '2023-04-15', 'Raymond James Stadium', 'Tampa', 'Florida', ['mad woman', 'Mean'])
    ]
  },
  {
    slug: 'radiohead-a-moon-shaped-pool-tour',
    shows: [
      radioheadShow('amsp-1', '2016-05-20', 'Heineken Music Hall', 'Amsterdam', 'Netherlands', 'NL', ['Let Down', 'Present Tense', 'Nude', 'Reckoner'], ['Street Spirit (Fade Out)', 'Karma Police']),
      radioheadShow('amsp-2', '2016-05-21', 'Heineken Music Hall', 'Amsterdam', 'Netherlands', 'NL', ['Give Up the Ghost', 'Paranoid Android', 'Nude', 'Reckoner'], ['There There', 'Karma Police']),
      radioheadShow('amsp-3', '2016-05-23', 'Le Zénith', 'Paris', 'France', 'FR', ['Let Down', 'Present Tense', 'Lucky', 'Reckoner'], ['Creep', 'Karma Police']),
      radioheadShow('amsp-4', '2016-05-24', 'Le Zénith', 'Paris', 'France', 'FR', ['Give Up the Ghost', 'Paranoid Android', 'Nude', 'Reckoner'], ['Street Spirit (Fade Out)', 'Karma Police']),
      radioheadShow('amsp-5', '2016-05-26', 'Roundhouse', 'London', 'United Kingdom', 'GB', ['Let Down', 'Present Tense', 'Nude', 'Reckoner'], ['Creep', 'Karma Police']),
      radioheadShow('amsp-6', '2016-05-27', 'Roundhouse', 'London', 'United Kingdom', 'GB', ['Give Up the Ghost', 'Paranoid Android', 'Lucky', 'Reckoner'], ['Street Spirit (Fade Out)', 'Karma Police']),
      radioheadShow('amsp-7', '2016-05-28', 'Roundhouse', 'London', 'United Kingdom', 'GB', ['Let Down', 'Present Tense', 'Nude', 'Reckoner'], ['There There', 'Karma Police']),
      radioheadShow('amsp-8', '2016-06-03', 'Parc del Fòrum (Primavera Sound)', 'Barcelona', 'Spain', 'ES', ['Let Down', 'Paranoid Android', 'Nude', 'Reckoner'], ['Creep', 'Karma Police'])
    ]
  }
];

async function removeSamples() {
  const result = await pool.query("DELETE FROM shows WHERE setlistfm_id LIKE 'sample-%'");
  console.log(`Removed ${result.rowCount} sample shows.`);
}

async function insertShow(tourId, show) {
  const result = await pool.query(
    `INSERT INTO shows (tour_id, setlistfm_id, event_date, venue_name, city, state, country, country_code)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (setlistfm_id) DO UPDATE SET
       tour_id = EXCLUDED.tour_id, event_date = EXCLUDED.event_date, venue_name = EXCLUDED.venue_name,
       city = EXCLUDED.city, state = EXCLUDED.state, country = EXCLUDED.country, country_code = EXCLUDED.country_code,
       updated_at = CURRENT_TIMESTAMP
     RETURNING id`,
    [tourId, `sample-${show.key}`, show.date, show.venue, show.city, show.state, show.country, show.code]
  );
  const showId = result.rows[0].id;

  let position = 0;
  for (const set of show.sets) {
    for (const song of set.songs) {
      position += 1;
      await pool.query(
        `INSERT INTO show_songs (show_id, position, name, set_name, is_encore)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (show_id, position) DO UPDATE SET
           name = EXCLUDED.name, set_name = EXCLUDED.set_name, is_encore = EXCLUDED.is_encore`,
        [showId, position, song, set.name, Boolean(set.encore)]
      );
    }
  }
  await pool.query('DELETE FROM show_songs WHERE show_id = $1 AND position > $2', [showId, position]);
  return showId;
}

async function seed() {
  let total = 0;
  for (const tour of SAMPLE_TOURS) {
    const tourResult = await pool.query('SELECT id, name, artist FROM tours WHERE slug = $1', [tour.slug]);
    if (tourResult.rows.length === 0) {
      console.log(`Skipping ${tour.slug}: tour not found in database.`);
      continue;
    }
    const { id, name, artist } = tourResult.rows[0];
    for (const show of tour.shows) {
      await insertShow(id, show);
      total += 1;
    }
    console.log(`Seeded ${tour.shows.length} sample shows for ${artist} - ${name}.`);
  }
  console.log(`Done. ${total} sample shows in place. Remove them anytime with --remove.`);
}

(async () => {
  try {
    if (process.argv.includes('--remove')) {
      await removeSamples();
    } else {
      await seed();
    }
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
