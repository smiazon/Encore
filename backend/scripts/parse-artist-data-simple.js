const fs = require('fs');

// This script parses the format:
// Rank number (alone on line)
// Empty line
// Artist name
// Empty line  
// Numbers (monthly listeners, etc.)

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

// Main execution
let inputData = '';

if (process.argv[2]) {
  // Read from file
  inputData = fs.readFileSync(process.argv[2], 'utf8');
} else if (!process.stdin.isTTY) {
  // Read from stdin
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity
  });
  for await (const line of rl) {
    inputData += line + '\n';
  }
} else {
  console.log('Usage:');
  console.log('  node parse-artist-data-simple.js <input-file.txt>');
  console.log('  echo "data" | node parse-artist-data-simple.js');
  process.exit(1);
}

const artists = extractArtists(inputData);

console.log(`✅ Extracted ${artists.length} unique artists from ranks 1-2500`);
console.log(`\nSample artists (first 20):`);
artists.slice(0, 20).forEach((artist, index) => {
  console.log(`  ${index + 1}. ${artist}`);
});

// Save to JSON file
const output = JSON.stringify(artists, null, 2);
fs.writeFileSync('top-2500-artists.json', output);
console.log(`\n✅ Saved ${artists.length} artists to top-2500-artists.json`);

