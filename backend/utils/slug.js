/**
 * Generate a URL-friendly slug from artist and name
 * Format: artist-albumname (lowercase, spaces to hyphens, special chars removed)
 */
function generateSlug(artist, name) {
  // Combine artist and name
  const combined = `${artist}-${name}`;
  
  // Convert to lowercase
  // Replace spaces and multiple hyphens with single hyphen
  // Remove special characters except hyphens
  // Trim hyphens from start and end
  return combined
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special chars except word chars, spaces, hyphens
    .replace(/[\s_]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}

module.exports = { generateSlug };

