// Shared formatting helpers for shows, dates and images.

// Uploads are served through the same origin (Vite proxies /uploads in dev); set VITE_API_ORIGIN to use a separate host.
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || '';

export function getImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${API_ORIGIN}${url}`;
}

// Parse a YYYY-MM-DD string as a local date (avoids the UTC shift of new Date('2023-03-17')).
export function parseISODate(value) {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

const format = (value, options) => {
  const date = parseISODate(value);
  return date ? date.toLocaleDateString('en-US', options) : '';
};

export const formatShowDate = (value) =>
  format(value, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const formatShortDate = (value) => format(value, { month: 'short', day: 'numeric', year: 'numeric' });
export const formatMonthDay = (value) => format(value, { month: 'short', day: 'numeric' });
export const formatMonthYear = (value) => format(value, { month: 'long', year: 'numeric' });

export function formatLocation(show) {
  if (!show) return '';
  const parts = [];
  if (show.city) parts.push(show.city);
  if (show.country_code === 'US' && show.state) parts.push(show.state);
  else if (show.country) parts.push(show.country);
  return parts.join(', ');
}

export function formatScore(value, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toFixed(digits);
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
