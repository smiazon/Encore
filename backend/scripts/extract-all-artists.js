const fs = require('fs');
const readline = require('readline');

async function extractAllArtists() {
  // Read the user's message data (you'll need to paste it)
  const inputFile = process.argv[2] || 'top-2500-data.txt';
  
  if (!fs.existsSync(inputFile)) {
    console.log('Please provide the full top 2500 data file');
    return;
  }
  
  const data = fs.readFileSync(inputFile, 'utf8');
  const lines = data.split('\n');
  const artists = [];
  let currentRank = null;
  let expectingArtist = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (currentRank) expectingArtist = true;
      continue;
    }
    
    const rankMatch = line.match(/^(\d+)$/);
    if (rankMatch) {
      const rank = parseInt(rankMatch[1]);
      if (rank >= 1 && rank <= 2500) {
        currentRank = rank;
        expectingArtist = false;
        continue;
      }
    }
    
    if (currentRank && expectingArtist && !line.match(/^[\d,\s-]+$/)) {
      const artist = line.trim();
      if (artist && artist.length > 1 && !artist.match(/^\d+$/)) {
        artists.push({ rank: currentRank, name: artist });
        currentRank = null;
        expectingArtist = false;
      }
    }
  }
  
  artists.sort((a, b) => a.rank - b.rank);
  console.log(`✅ Extracted ${artists.length} artists`);
  return artists.map(a => a.name);
}

extractAllArtists().then(artists => {
  if (artists) {
    console.log(`First 10: ${artists.slice(0, 10).join(', ')}`);
    console.log(`Last 10: ${artists.slice(-10).join(', ')}`);
  }
});
