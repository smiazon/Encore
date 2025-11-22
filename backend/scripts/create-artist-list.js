// Script to create the comprehensive artist list from the user's data
// This will read from stdin or a file and generate artists-list.js

const fs = require('fs');
const readline = require('readline');
const path = require('path');

function parseLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return null;
  
  // Skip header lines
  if (trimmed.toLowerCase().includes('monthly') || 
      trimmed.toLowerCase().includes('listener') ||
      trimmed.startsWith('Rank') ||
      trimmed.match(/^[A-Z\s]+$/)) {
    return null;
  }
  
  // Try tab-separated first
  const tabParts = trimmed.split('\t');
  if (tabParts.length >= 2) {
    const rank = tabParts[0].trim();
    const artist = tabParts[1].trim();
    
    if (rank.match(/^\d+$/) && artist && artist.length > 0) {
      // Clean artist name
      const cleanArtist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
      if (cleanArtist && cleanArtist.match(/[a-zA-Z]/)) {
        return cleanArtist;
      }
    }
  }
  
  // Try space-separated as fallback
  const spaceMatch = trimmed.match(/^(\d+)\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*(?:\s|$)|$)/);
  if (spaceMatch) {
    let artist = spaceMatch[2].trim();
    artist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
    if (artist && artist.length > 1 && artist.match(/[a-zA-Z]/)) {
      return artist;
    }
  }
  
  return null;
}

async function processFile(inputFile) {
  const artists = new Set();
  const fileStream = fs.createReadStream(inputFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });
  
  for await (const line of rl) {
    const artist = parseLine(line);
    if (artist) {
      artists.add(artist);
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

async function processStdin() {
  const artists = new Set();
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity
  });
  
  console.log('Reading from stdin. Paste your artist data and press Ctrl+D (or Ctrl+Z on Windows) when done...\n');
  
  for await (const line of rl) {
    const artist = parseLine(line);
    if (artist) {
      artists.add(artist);
    }
  }
  
  return Array.from(artists).sort((a, b) => a.localeCompare(b));
}

async function main() {
  const inputFile = process.argv[2];
  let artists;
  
  if (inputFile) {
    console.log(`Reading from file: ${inputFile}`);
    artists = await processFile(inputFile);
  } else {
    artists = await processStdin();
  }
  
  console.log(`\n✅ Extracted ${artists.length} unique artists`);
  
  // Write to artists-list.js
  const outputPath = path.join(__dirname, 'artists-list.js');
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
  
  console.log('\n💡 Next step: Update spotify-import-albums.js to use this list');
}

main().catch(error => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});

