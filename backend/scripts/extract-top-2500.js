const fs = require('fs');

// Read the input data (will be provided via stdin or file)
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
  console.log('Please provide data via file argument or pipe to stdin');
  process.exit(1);
}

const lines = inputData.split('\n');
const artists = new Set();
let currentRank = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  // Check if line is just a rank number (1-2500)
  const rankMatch = line.match(/^(\d+)$/);
  if (rankMatch) {
    const rank = parseInt(rankMatch[1]);
    if (rank >= 1 && rank <= 2500) {
      currentRank = rank;
      continue;
    }
  }
  
  // If we have a rank and this line doesn't look like numbers, it's probably the artist name
  if (currentRank && !line.match(/^[\d,\s-]+$/)) {
    const artist = line.trim();
    // Make sure it's not just numbers or empty
    if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
      artists.add(artist);
    }
    currentRank = null; // Reset after getting artist
  }
}

console.log(`✅ Extracted ${artists.size} artists from ranks 1-2500`);
console.log(`\nSample artists (first 20):`);
Array.from(artists).slice(0, 20).forEach((artist, index) => {
  console.log(`  ${index + 1}. ${artist}`);
});

// Save to a temporary file
const artistArray = Array.from(artists).sort((a, b) => a.localeCompare(b));
const output = JSON.stringify(artistArray, null, 2);
fs.writeFileSync('top-2500-artists.json', output);
console.log(`\n✅ Saved ${artistArray.length} artists to top-2500-artists.json`);

