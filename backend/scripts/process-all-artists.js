const fs = require('fs');

// Parse artist data from the format provided
function extractArtists(text) {
  const lines = text.split('\n');
  const artists = new Set();
  let currentRank = null;
  let expectingArtist = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines
    if (!line) {
      if (currentRank) {
        expectingArtist = true;
      }
      continue;
    }
    
    // Check if line is just a rank number (1-2500)
    const rankMatch = line.match(/^(\d+)$/);
    if (rankMatch) {
      const rank = parseInt(rankMatch[1]);
      if (rank >= 1 && rank <= 2500) {
        currentRank = rank;
        expectingArtist = false;
        continue;
      }
    }
    
    // If we have a rank and expecting artist, and line doesn't look like numbers
    if (currentRank && expectingArtist && !line.match(/^[\d,\s-]+$/)) {
      const artist = line.trim();
      // Make sure it's not just numbers or empty
      if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
        artists.add(artist);
      }
      currentRank = null;
      expectingArtist = false;
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

// Load existing artists
let existingArtists = [];
try {
  const existingList = require('./artists-list');
  existingArtists = Array.from(existingList);
  console.log(`📋 Loaded ${existingArtists.length} existing artists`);
} catch (error) {
  console.log('⚠️  Could not load existing artists-list.js');
}

// Read top 2500 data
let top2500Data = '';
if (process.argv[2]) {
  top2500Data = fs.readFileSync(process.argv[2], 'utf8');
} else if (!process.stdin.isTTY) {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity
  });
  for await (const line of rl) {
    top2500Data += line + '\n';
  }
} else {
  console.log('Usage:');
  console.log('  node process-all-artists.js <top-2500-data-file.txt>');
  console.log('  pbpaste | node process-all-artists.js');
  process.exit(1);
}

const top2500Artists = extractArtists(top2500Data);
console.log(`📋 Extracted ${top2500Artists.length} artists from top 2500 data`);

// Extract from artists-raw.txt (7501-10000)
const rawData = fs.readFileSync('artists-raw.txt', 'utf8');
const rawLines = rawData.split('\n');
const rawArtists = new Set();
let currentRank = null;

for (let i = 0; i < rawLines.length; i++) {
  const line = rawLines[i].trim();
  if (!line) continue;
  
  const rankMatch = line.match(/^(\d+)$/);
  if (rankMatch) {
    currentRank = parseInt(rankMatch[1]);
    continue;
  }
  
  if (currentRank && !line.match(/^[\d,\s-]+$/)) {
    const artist = line.trim();
    if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
      rawArtists.add(artist);
    }
    currentRank = null;
  }
}

console.log(`📋 Extracted ${rawArtists.size} artists from artists-raw.txt (ranks 7501-10000)`);

// Combine all
const allArtists = new Set([
  ...existingArtists,
  ...top2500Artists,
  ...Array.from(rawArtists)
]);
const sortedArtists = Array.from(allArtists).sort((a, b) => a.localeCompare(b));

console.log(`\n✅ Total unique artists: ${sortedArtists.length}`);
console.log(`   - From existing: ${existingArtists.length}`);
console.log(`   - From top 2500: ${top2500Artists.length}`);
console.log(`   - From 7501-10000: ${rawArtists.size}`);
console.log(`   - Combined (deduplicated): ${sortedArtists.length}`);

// Save
const output = `// ${sortedArtists.length} artists extracted from Spotify monthly listeners list (Top 1-10000)
// Generated automatically - do not edit manually
// Last updated: ${new Date().toISOString()}
// 
// Note: This includes:
//   - Ranks 1-2500: ${top2500Artists.length} artists
//   - Ranks 2500-5000: (missing - need to be added)
//   - Ranks 5000-7500: (missing - need to be added)
//   - Ranks 7501-10000: ${rawArtists.size} artists

const POPULAR_ARTISTS = ${JSON.stringify(sortedArtists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;

fs.writeFileSync('artists-list.js', output);
console.log('\n✅ Saved to artists-list.js');
console.log('\n⚠️  NOTE: Still missing ranks 2500-5000 and 5000-7500');

