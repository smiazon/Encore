// Extract artists from the chat data format
// The format appears to be: rank, artist, listeners, change, peak_rank, peak_listeners

const fs = require('fs');

// Since the data was provided in chat, we'll create a parser that handles the format
// The data format from chat appears to be tab or space separated

function extractArtistsFromChatData(text) {
  const lines = text.split('\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip empty lines, headers, or non-data lines
    if (trimmed.length === 0 || 
        trimmed.toLowerCase().includes('monthly') ||
        trimmed.toLowerCase().includes('listener') ||
        trimmed.startsWith('Rank') ||
        trimmed.match(/^[A-Z\s]+$/)) {
      continue;
    }
    
    // Try to match the pattern: number, artist name, then numbers
    // The artist name is typically between the rank and the first large number
    
    // Method 1: Tab-separated
    const tabParts = trimmed.split('\t');
    if (tabParts.length >= 2) {
      const rank = tabParts[0].trim();
      const artist = tabParts[1].trim();
      
      if (rank.match(/^\d+$/) && artist && artist.length > 0) {
        // Clean artist name - remove any trailing numbers
        const cleanArtist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
        if (cleanArtist && cleanArtist.match(/[a-zA-Z]/)) {
          artists.add(cleanArtist);
          continue;
        }
      }
    }
    
    // Method 2: Space-separated - rank, artist, then numbers
    // Pattern: starts with number, then artist name (until we hit a large number with commas)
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
  console.log('Usage: node extract-from-chat-data.js <input-file.txt>');
  console.log('\nThis script will extract artist names from your data file');
  console.log('and create artists-list.js');
  process.exit(1);
}

try {
  console.log(`Reading from: ${inputFile}`);
  const text = fs.readFileSync(inputFile, 'utf8');
  const artists = extractArtistsFromChatData(text);
  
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
  if (error.code === 'ENOENT') {
    console.error(`\nFile not found: ${inputFile}`);
    console.error('\n💡 To create the file:');
    console.error('   1. Copy all your artist data (all 4 chunks)');
    console.error('   2. Paste into a text file: artists-raw.txt');
    console.error('   3. Run: node extract-from-chat-data.js artists-raw.txt');
  }
  process.exit(1);
}

