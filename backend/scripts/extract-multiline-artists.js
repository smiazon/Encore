// Extract artists from multi-line format
// Format: rank number, then artist name on next line, then numbers

const fs = require('fs');

function extractArtistsMultiline(text) {
  const lines = text.split('\n');
  const artists = new Set();
  let currentRank = null;
  let currentArtist = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Check if line is just a number (rank)
    const rankMatch = line.match(/^(\d+)$/);
    if (rankMatch) {
      currentRank = rankMatch[1];
      // Next line should be artist name
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1].trim();
        // If next line doesn't start with a number, it's likely the artist name
        if (nextLine && !nextLine.match(/^\d/)) {
          currentArtist = nextLine;
          // Skip the artist line in next iteration
          i++;
          // The line after artist should be numbers - skip it
          if (i + 1 < lines.length && lines[i + 1].trim().match(/^\d/)) {
            i++;
          }
          if (currentArtist && currentArtist.match(/[a-zA-Z]/)) {
            artists.add(currentArtist);
          }
        }
      }
      continue;
    }
    
    // Alternative: rank and artist on same line separated by tab or space
    const tabMatch = line.match(/^(\d+)\t(.+)$/);
    if (tabMatch) {
      const artist = tabMatch[2].trim();
      if (artist && artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
      continue;
    }
    
    // Space-separated: rank, artist, then numbers
    const spaceMatch = line.match(/^(\d+)\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*(?:\s|$)|$)/);
    if (spaceMatch) {
      let artist = spaceMatch[2].trim();
      artist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
      if (artist && artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

// Main execution
const inputFile = process.argv[2] || 'artists-raw.txt';

if (!fs.existsSync(inputFile)) {
  console.log(`❌ File not found: ${inputFile}`);
  process.exit(1);
}

try {
  console.log(`Reading from: ${inputFile}`);
  const text = fs.readFileSync(inputFile, 'utf8');
  const artists = extractArtistsMultiline(text);
  
  console.log(`\n✅ Extracted ${artists.length} unique artists`);
  
  // Write to artists-list.js
  const outputPath = 'artists-list.js';
  const output = `// ${artists.length} artists extracted from Spotify monthly listeners list (Top 1-10000)
// Generated automatically - do not edit manually
// Last updated: ${new Date().toISOString()}

const POPULAR_ARTISTS = ${JSON.stringify(artists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;
  
  fs.writeFileSync(outputPath, output);
  console.log(`✅ Saved to ${outputPath}`);
  
  console.log('\n📊 Sample artists (first 20):');
  artists.slice(0, 20).forEach((artist, i) => {
    console.log(`  ${i + 1}. ${artist}`);
  });
  
  if (artists.length > 20) {
    console.log(`\n... and ${artists.length - 20} more artists`);
  }
  
  console.log('\n✨ Next step: Run the import script');
  console.log('   cd .. && node scripts/spotify-import-albums.js');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}

