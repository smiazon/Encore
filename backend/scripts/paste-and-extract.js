// Simple script to extract artists from pasted data
// Usage: 
//   Option 1: pbpaste | node paste-and-extract.js
//   Option 2: node paste-and-extract.js < artists-raw.txt
//   Option 3: node paste-and-extract.js (then paste and press Ctrl+D)

const fs = require('fs');
const readline = require('readline');

function extractArtists(text) {
  const lines = text.split('\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip headers
    if (trimmed.toLowerCase().includes('monthly') || 
        trimmed.toLowerCase().includes('listener') ||
        trimmed.startsWith('Rank') ||
        trimmed.match(/^[A-Z\s]+$/)) continue;
    
    // Tab-separated
    const tabParts = trimmed.split('\t');
    if (tabParts.length >= 2) {
      const rank = tabParts[0].trim();
      const artist = tabParts[1].trim();
      if (rank.match(/^\d+$/) && artist) {
        artists.add(artist);
        continue;
      }
    }
    
    // Space-separated: rank, artist, then numbers
    const match = trimmed.match(/^(\d+)\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*(?:\s|$)|$)/);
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

async function main() {
  let input = '';
  
  // Check if file argument provided
  const file = process.argv[2];
  if (file && fs.existsSync(file)) {
    // Read from file
    input = fs.readFileSync(file, 'utf8');
  } else if (!process.stdin.isTTY) {
    // Reading from pipe
    const rl = readline.createInterface({
      input: process.stdin,
      crlfDelay: Infinity
    });
    
    for await (const line of rl) {
      input += line + '\n';
    }
  } else {
    // Interactive mode
    console.log('📋 Paste your artist data (all 4 chunks: 1-2500, 2500-5000, 5000-7500, 7500-10000)');
    console.log('   Press Ctrl+D (Mac/Linux) or Ctrl+Z (Windows) when done\n');
    
    const rl = readline.createInterface({
      input: process.stdin,
      crlfDelay: Infinity
    });
    
    for await (const line of rl) {
      input += line + '\n';
    }
  }
  
  if (!input.trim()) {
    console.log('❌ No data received');
    console.log('\n💡 Usage options:');
    console.log('   1. pbpaste | node paste-and-extract.js  (paste from clipboard)');
    console.log('   2. node paste-and-extract.js < artists-raw.txt  (from file)');
    console.log('   3. node paste-and-extract.js artists-raw.txt  (from file)');
    process.exit(1);
  }
  
  const artists = extractArtists(input);
  
  console.log(`\n✅ Extracted ${artists.length} unique artists`);
  
  const output = `// ${artists.length} artists extracted from Spotify monthly listeners list (Top 1-10000)
// Generated automatically - do not edit manually
// Last updated: ${new Date().toISOString()}

const POPULAR_ARTISTS = ${JSON.stringify(artists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;
  
  fs.writeFileSync('artists-list.js', output);
  console.log(`✅ Saved to artists-list.js`);
  
  console.log('\n📊 Sample artists (first 20):');
  artists.slice(0, 20).forEach((artist, i) => {
    console.log(`  ${i + 1}. ${artist}`);
  });
  
  if (artists.length > 20) {
    console.log(`\n... and ${artists.length - 20} more artists`);
  }
  
  console.log('\n✨ Ready to import! Run:');
  console.log('   cd .. && node scripts/spotify-import-albums.js');
}

main().catch(error => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});

