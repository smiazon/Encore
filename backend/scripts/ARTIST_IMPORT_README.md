# Importing Albums from Top 10,000 Spotify Artists

This guide explains how to import albums from the top 10,000 most popular artists on Spotify.

## Quick Start

1. **Save your artist data to a file**
   - Copy all your artist data (ranks 1-10000) into a text file
   - The format should be: `rank TAB artist TAB listeners TAB change TAB peak_rank TAB peak_listeners`
   - Save it as `artists-raw.txt` in the `backend/scripts/` directory

2. **Generate the artist list**
   ```bash
   cd backend/scripts
   node create-artist-list.js artists-raw.txt
   ```
   
   This will create `artists-list.js` with all extracted artist names.

3. **Run the import script**
   ```bash
   cd backend
   node scripts/spotify-import-albums.js
   ```

## Data Format

Your input file should have lines in this format:
```
1	The Weeknd	123,302,686	-64,232	1	126,192,069
2	Bruno Mars	114,575,796	-62,453	1	151,079,821
3	Taylor Swift	105,718,624	-234,077	1	116,229,071
```

The script will automatically extract the artist names (the second column).

## Alternative: Paste from Clipboard

If you have the data in your clipboard, you can also pipe it directly:

```bash
# On macOS/Linux
pbpaste | node create-artist-list.js

# Or save to file first
pbpaste > artists-raw.txt
node create-artist-list.js artists-raw.txt
```

## What the Script Does

1. **Parses your artist data** - Extracts artist names from the tab-separated format
2. **Removes duplicates** - Ensures each artist appears only once
3. **Generates `artists-list.js`** - Creates a JavaScript module with all artists
4. **Imports albums** - The main script uses this list to fetch albums from Spotify

## Import Process

The import script will:
- Process all artists in the list (up to 10,000)
- Fetch studio albums only (excludes deluxe editions, compilations, etc.)
- Import track lists for each album
- Skip duplicates automatically
- Show progress every 100 artists

**Note:** With 10,000 artists, this process can take several days due to:
- Rate limiting (1 second between artists, 200ms between albums)
- API request limits
- Large number of albums to process

## Troubleshooting

### "artists-list.js not found"
- Run `create-artist-list.js` first to generate the file

### "No albums found for [artist]"
- Some artists may not have albums on Spotify
- This is normal and the script will continue

### Import is taking too long
- This is expected with 10,000 artists
- The script shows progress every 100 artists
- You can stop and restart - it will skip duplicates

### Rate limit errors
- The script includes rate limiting
- If you hit Spotify's rate limits, wait a few minutes and restart
- The script will continue from where it left off (skipping duplicates)

## Files

- `create-artist-list.js` - Parses artist data and generates `artists-list.js`
- `artists-list.js` - Generated file containing all artist names (auto-generated)
- `spotify-import-albums.js` - Main import script that uses the artist list

