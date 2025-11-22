const fs = require('fs');

// Parse artist data from the format provided (preserving rank order)
function extractArtistsInRankOrder(text) {
  const lines = text.split('\n');
  const artists = []; // Use array to preserve order
  let currentRank = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines
    if (!line) {
      continue;
    }
    
    // Check if line is just a rank number (1-2500)
    const rankMatch = line.match(/^(\d+)$/);
    if (rankMatch) {
      const rank = parseInt(rankMatch[1]);
      if (rank >= 1 && rank <= 2500) {
        currentRank = rank;
        // Look ahead for the artist name (next non-empty, non-number line)
        for (let j = i + 1; j < lines.length; j++) {
          const nextLine = lines[j].trim();
          if (!nextLine) continue; // Skip empty lines
          // If it's not a number line (data line), it's the artist name
          if (!nextLine.match(/^[\d,\s\t-]+$/)) {
            const artist = nextLine;
            if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
              artists.push({ rank: currentRank, name: artist });
            }
            break;
          }
        }
        currentRank = null;
        continue;
      }
    }
  }
  
  // Sort by rank to ensure correct order
  artists.sort((a, b) => a.rank - b.rank);
  
  // Return just the names in rank order
  return artists.map(a => a.name);
}

// Main execution
async function main() {
  let top2500Data = '';

  if (process.argv[2]) {
    // Read from file
    top2500Data = fs.readFileSync(process.argv[2], 'utf8');
  } else if (!process.stdin.isTTY) {
    // Read from stdin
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
    console.log('  node process-top-2500-rank-order.js <top-2500-data-file.txt>');
    console.log('  pbpaste | node process-top-2500-rank-order.js');
    process.exit(1);
  }

  if (!top2500Data.trim()) {
    console.log('❌ No data received');
    process.exit(1);
  }

  const top2500Artists = extractArtistsInRankOrder(top2500Data);
console.log(`✅ Extracted ${top2500Artists.length} artists from top 2500 data (in rank order)`);
console.log(`\nFirst 10 artists (by rank):`);
top2500Artists.slice(0, 10).forEach((artist, index) => {
  console.log(`  ${index + 1}. ${artist}`);
});

console.log(`\n✅ Total artists: ${top2500Artists.length}`);
console.log(`📊 Order: Top 2500 (rank order - most popular first)`);

// Save to artists-list.js (PRESERVING RANK ORDER - NO ALPHABETICAL SORT)
const output = `// ${top2500Artists.length} artists extracted from Spotify monthly listeners list (Top 1-2500)
// Generated automatically - do not edit manually
// Last updated: ${new Date().toISOString()}
// 
// IMPORTANT: Artists are in RANK ORDER (most popular first), NOT alphabetical order
// This ensures the most streamed artists are imported first.
// 
// This includes the top 2500 most popular artists (ranks 1-2500)

const POPULAR_ARTISTS = ${JSON.stringify(top2500Artists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;

  fs.writeFileSync('artists-list.js', output);
  console.log('\n✅ Saved to artists-list.js (in RANK ORDER - most popular first!)');
  console.log('   The import will start with the most popular artists first.');
}

main().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});

