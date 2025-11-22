#!/bin/bash
# Quick setup script for artist extraction

cd "$(dirname "$0")"

echo "🎵 Artist List Setup"
echo "==================="
echo ""

# Check if file exists
if [ -f "artists-raw.txt" ]; then
    echo "✅ Found artists-raw.txt"
    echo "📊 Extracting artists..."
    echo ""
    node paste-and-extract.js artists-raw.txt
    exit 0
fi

# Try clipboard
if command -v pbpaste > /dev/null 2>&1; then
    CLIPBOARD=$(pbpaste 2>/dev/null | head -5)
    if [ -n "$CLIPBOARD" ] && echo "$CLIPBOARD" | grep -qE "^\d+\s+\w"; then
        echo "✅ Found data in clipboard!"
        echo "📊 Extracting artists..."
        echo ""
        pbpaste | node paste-and-extract.js
        exit 0
    fi
fi

# No data found
echo "📝 No artist data found yet."
echo ""
echo "To extract artists, you have 2 options:"
echo ""
echo "Option 1 - If data is in clipboard:"
echo "  pbpaste > artists-raw.txt"
echo "  node paste-and-extract.js artists-raw.txt"
echo ""
echo "Option 2 - Create file manually:"
echo "  1. Create: backend/scripts/artists-raw.txt"
echo "  2. Paste ALL your artist data (all 4 chunks)"
echo "  3. Run: node paste-and-extract.js artists-raw.txt"
echo ""

