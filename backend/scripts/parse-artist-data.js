// Quick script to parse the artist data from the user's provided lists
// This will extract artist names and create the comprehensive list

// Since the data format is: rank TAB artist TAB listeners TAB change TAB peak_rank TAB peak_listeners
// We'll parse it and create the artist array

// For now, let's create a function that processes the raw text data
// The user can paste their data into a file and run this

const fs = require('fs');
const path = require('path');

function parseArtistData(text) {
  const lines = text.split('\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip empty lines or header lines
    if (trimmed.length === 0 || 
        trimmed.toLowerCase().includes('monthly') ||
        trimmed.toLowerCase().includes('listener') ||
        trimmed.match(/^[A-Z\s]+$/)) {
      continue;
    }
    
    // Try tab-separated first (most likely format)
    const tabParts = trimmed.split('\t');
    if (tabParts.length >= 2) {
      const rank = tabParts[0].trim();
      const artist = tabParts[1].trim();
      
      // Validate: rank should be a number, artist should have content
      if (rank.match(/^\d+$/) && artist && artist.length > 0) {
        // Clean artist name (remove any trailing numbers that might have been included)
        const cleanArtist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
        if (cleanArtist && cleanArtist.match(/[a-zA-Z]/)) {
          artists.add(cleanArtist);
          continue;
        }
      }
    }
    
    // Try space-separated as fallback
    // Pattern: number, artist name, then numbers
    const spaceMatch = trimmed.match(/^(\d+)\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*(?:\s|$)|$)/);
    if (spaceMatch) {
      let artist = spaceMatch[2].trim();
      // Remove trailing numbers
      artist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
      if (artist && artist.length > 1 && artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

// Main execution
const inputFile = process.argv[2];

if (!inputFile) {
  console.log('Usage: node parse-artist-data.js <input-file.txt>');
  console.log('\nThe input file should contain the artist data in format:');
  console.log('rank TAB artist TAB listeners TAB change TAB peak_rank TAB peak_listeners');
  console.log('\nExample:');
  console.log('1\tThe Weeknd\t123,302,686\t-64,232\t1\t126,192,069');
  process.exit(1);
}

try {
  console.log(`Reading artist data from: ${inputFile}`);
  const text = fs.readFileSync(inputFile, 'utf8');
  const artists = parseArtistData(text);
  
  console.log(`\n✅ Extracted ${artists.length} unique artists`);
  
  // Write to artists-list.js
  const outputPath = path.join(__dirname, 'artists-list.js');
  const output = `// ${artists.length} artists extracted from Spotify monthly listeners list (Top 1-10000)
// Generated automatically - do not edit manually

const POPULAR_ARTISTS = ${JSON.stringify(artists, null, 2)};

module.exports = POPULAR_ARTISTS;
`;
  
  fs.writeFileSync(outputPath, output);
  console.log(`✅ Saved to ${outputPath}`);
  
  console.log('\n📊 Sample artists (first 20):');
  artists.slice(0, 20).forEach((artist, i) => {
    console.log(`  ${i + 1}. ${artist}`);
  });
  
  console.log(`\n... and ${artists.length - 20} more artists`);
  
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.code === 'ENOENT') {
    console.error(`\nFile not found: ${inputFile}`);
    console.error('Please make sure the file exists and the path is correct.');
  }
  process.exit(1);
}

