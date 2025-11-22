// Quick script to extract artists from pasted data
// Usage: Paste your data, then run: node quick-extract-artists.js

const fs = require('fs');
const readline = require('readline');

// This will read from a file or you can paste data directly
const inputFile = process.argv[2] || 'artists-raw.txt';

function extractArtists(text) {
  const lines = text.split('\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip headers
    if (trimmed.toLowerCase().includes('monthly') || 
        trimmed.toLowerCase().includes('listener') ||
        trimmed.startsWith('Rank')) continue;
    
    // Try tab-separated
    const tabParts = trimmed.split('\t');
    if (tabParts.length >= 2) {
      const rank = tabParts[0].trim();
      const artist = tabParts[1].trim();
      if (rank.match(/^\d+$/) && artist) {
        artists.add(artist);
        continue;
      }
    }
    
    // Try space-separated
    const match = trimmed.match(/^(\d+)\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*|$)/);
    if (match) {
      let artist = match[2].trim();
      artist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
      if (artist && artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

if (fs.existsSync(inputFile)) {
  const text = fs.readFileSync(inputFile, 'utf8');
  const artists = extractArtists(text);
  
  const output = `// ${artists.length} artists
const POPULAR_ARTISTS = ${JSON.stringify(artists, null, 2)};
module.exports = POPULAR_ARTISTS;
`;
  
  fs.writeFileSync('artists-list.js', output);
  console.log(`✅ Extracted ${artists.length} artists and saved to artists-list.js`);
} else {
  console.log(`❌ File not found: ${inputFile}`);
  console.log('\n💡 To create the file:');
  console.log('   1. Save your artist data to artists-raw.txt');
  console.log('   2. Run: node quick-extract-artists.js');
  console.log('\nOr paste your data directly:');
  console.log('   pbpaste > artists-raw.txt  # macOS');
  console.log('   node quick-extract-artists.js');
}
