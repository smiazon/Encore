// Script to extract artist names from the provided lists
// This will parse the artist data and create a clean array

const fs = require('fs');
const path = require('path');

// Since the user provided the data in the chat, we'll create it programmatically
// The format appears to be: rank, artist name, monthly listeners, change, peak rank, peak listeners

// For now, let's create a function that can parse the format
// The user's data format: rank number, artist name, then numbers

function extractArtistsFromText(text) {
  const lines = text.split('\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip header lines or non-data lines
    if (trimmed.toLowerCase().includes('monthly') || 
        trimmed.toLowerCase().includes('listener') ||
        trimmed.startsWith('Rank') ||
        trimmed.match(/^[A-Z\s]+$/)) {
      continue;
    }
    
    // Pattern: starts with number (rank), then artist name (until we hit a large number)
    // The artist name is typically between the rank and the first large number (monthly listeners)
    const match = trimmed.match(/^\d+\s+(.+?)(?:\s+\d{1,3}(?:,\d{3})*(?:\s|$)|$)/);
    
    if (match) {
      let artist = match[1].trim();
      
      // Clean up: remove any trailing numbers or special characters that might have been captured
      artist = artist.replace(/\s+\d{1,3}(?:,\d{3})*.*$/, '').trim();
      
      // Additional cleanup: if artist name contains tabs, take the first part
      if (artist.includes('\t')) {
        artist = artist.split('\t')[0].trim();
      }
      
      // Validate: should not be just numbers, should have some letters
      if (artist && 
          artist.length > 1 && 
          !artist.match(/^\d+$/) &&
          artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
    }
  }
  
  return Array.from(artists).sort();
}

// Since we have the data in the conversation, let's create a comprehensive list
// I'll need to parse the actual data provided by the user
// For now, let me create a script that the user can run with their data file

const scriptContent = `// Extract artists from text file
// Usage: node extract-artists.js <input-file.txt> <output-file.js>

const fs = require('fs');
const path = require('path');

function extractArtistsFromText(text) {
  const lines = text.split('\\n');
  const artists = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Skip header lines
    if (trimmed.toLowerCase().includes('monthly') || 
        trimmed.toLowerCase().includes('listener') ||
        trimmed.startsWith('Rank')) {
      continue;
    }
    
    // Pattern: rank number, then artist name
    // Try tab-separated first
    const parts = trimmed.split('\\t');
    if (parts.length >= 2) {
      const rank = parts[0].trim();
      const artist = parts[1].trim();
      if (rank.match(/^\\d+$/) && artist && artist.length > 0) {
        artists.add(artist);
        continue;
      }
    }
    
    // Try space-separated: rank, artist, then numbers
    const match = trimmed.match(/^(\\d+)\\s+(.+?)(?:\\s+\\d{1,3}(?:,\\d{3})*(?:\\s|$)|$)/);
    if (match) {
      let artist = match[2].trim();
      // Remove any trailing numbers
      artist = artist.replace(/\\s+\\d{1,3}(?:,\\d{3})*.*$/, '').trim();
      if (artist && artist.length > 1 && artist.match(/[a-zA-Z]/)) {
        artists.add(artist);
      }
    }
  }
  
  return Array.from(artists).sort();
}

// Get command line arguments
const inputFile = process.argv[2] || 'artists-raw.txt';
const outputFile = process.argv[3] || 'artists-list.js';

try {
  console.log(\`Reading from: \${inputFile}\`);
  const text = fs.readFileSync(inputFile, 'utf8');
  const artists = extractArtistsFromText(text);
  
  console.log(\`Extracted \${artists.length} unique artists\`);
  
  // Write as JavaScript module
  const output = \`// \${artists.length} artists extracted from Spotify monthly listeners list
// Generated automatically - do not edit manually

const POPULAR_ARTISTS = \${JSON.stringify(artists, null, 2)};

module.exports = POPULAR_ARTISTS;
\`;
  
  fs.writeFileSync(outputFile, output);
  console.log(\`✅ Saved to \${outputFile}\`);
  console.log(\`\\nFirst 10 artists:\`);
  artists.slice(0, 10).forEach((artist, i) => console.log(\`  \${i + 1}. \${artist}\`));
  
} catch (error) {
  console.error('Error:', error.message);
  console.error('\\nUsage: node extract-artists.js <input-file.txt> [output-file.js]');
  process.exit(1);
}
`;

fs.writeFileSync(path.join(__dirname, 'extract-artists.js'), scriptContent);
console.log('✅ Created extract-artists.js helper script');

