const fs = require('fs');
const path = require('path');

// Load existing artists from artists-list.js
let existingArtists = [];
try {
  const existingList = require('./artists-list');
  existingArtists = Array.from(existingList);
  console.log(`📋 Loaded ${existingArtists.length} existing artists from artists-list.js`);
} catch (error) {
  console.log('⚠️  Could not load existing artists-list.js');
}

// Extract artists from artists-raw.txt (ranks 7501-10000)
const rawData = fs.readFileSync('artists-raw.txt', 'utf8');
const lines = rawData.split('\n');
const newArtists = new Set();
let currentRank = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  // Check if line is a rank number
  const rankMatch = line.match(/^(\d+)$/);
  if (rankMatch) {
    currentRank = parseInt(rankMatch[1]);
    continue;
  }
  
  // If we have a rank and this line doesn't look like numbers, it's probably the artist name
  if (currentRank && !line.match(/^[\d,\s-]+$/)) {
    const artist = line.trim();
    if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
      newArtists.add(artist);
    }
    currentRank = null; // Reset after getting artist
  }
}

console.log(`📋 Extracted ${newArtists.size} artists from artists-raw.txt (ranks 7501-10000)`);

// Combine all artists
const allArtists = new Set([...existingArtists, ...newArtists]);
const sortedArtists = Array.from(allArtists).sort((a, b) => a.localeCompare(b));

console.log(`\n✅ Total unique artists: ${sortedArtists.length}`);
console.log(`   - From existing list: ${existingArtists.length}`);
console.log(`   - From raw file: ${newArtists.size}`);
console.log(`   - Combined (deduplicated): ${sortedArtists.length}`);

// Write to new file
const output = `// ${sortedArtists.length} artists extracted from Spotify monthly listeners list (Top 1-10000)
// Generated automatically - do not edit manually
// Last updated: ${new Date().toISOString()}
// 
// Note: This includes:
//   - Ranks 1-2500: ${existingArtists.length} artists (from previous extraction)
//   - Ranks 7501-10000: ${newArtists.size} artists (from artists-raw.txt)
//   - Missing: Ranks 2500-5000 and 5000-7500 (need to be added separately)

const POPULAR_ARTISTS = ${JSON.stringify(sortedArtists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;

fs.writeFileSync('artists-list.js', output);
console.log('\n✅ Saved to artists-list.js');
console.log('\n⚠️  NOTE: You are missing artists from ranks 2500-5000 and 5000-7500.');
console.log('   If you have that data, please provide it so we can add those artists too.');

