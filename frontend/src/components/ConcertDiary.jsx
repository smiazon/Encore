import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { showsAPI } from '../utils/api';
import { parseISODate, formatLocation, formatScore, getImageUrl } from '../utils/format';

// A user's attended shows (every show they've rated), with totals, grouped by year.
function ConcertDiary({ userId = 'me', isOwn = false, username = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    showsAPI
      .getUserShows(userId)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load concerts.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="ec-muted" style={{ padding: '2rem', textAlign: 'center' }}>
        Loading…
      </div>
    );
  }
  if (error || !data) {
    return <div className="ec-notice ec-notice-error">{error || 'Could not load concerts.'}</div>;
  }

  const { counts, shows } = data;
  const name = username || data.user?.username || 'This user';

  if (!shows.length) {
    return (
      <div className="ec-empty">
        <div className="ec-empty-icon" aria-hidden="true">🎟️</div>
        <div className="ec-empty-title">{isOwn ? 'Your concert diary is empty' : `${name} hasn't logged any shows yet`}</div>
        <div className="ec-empty-text">
          {isOwn
            ? 'Open a tour, pick a show you attended and give it a score. It will show up here with your seat view.'
            : 'Attended shows will appear here once they rate one.'}
        </div>
        {isOwn && (
          <Link to="/home" className="ec-btn ec-btn-secondary ec-btn-sm" style={{ marginTop: '1rem' }}>
            Browse tours
          </Link>
        )}
      </div>
    );
  }

  const tiles = [
    ['Shows', counts.shows],
    ['Tours', counts.tours],
    ['Artists', counts.artists],
    ['Countries', counts.countries],
    ['Avg score', counts.avg_rating !== null && counts.avg_rating !== undefined ? formatScore(counts.avg_rating) : '—']
  ];

  const years = [];
  shows.forEach((show) => {
    const year = show.event_date.slice(0, 4);
    const last = years[years.length - 1];
    if (!last || last.year !== year) years.push({ year, shows: [show] });
    else last.shows.push(show);
  });

  return (
    <div className="ec-fade-in">
      <div className="ec-stats">
        {tiles.map(([label, value]) => (
          <div key={label} className="ec-stat">
            <div className="ec-stat-value">{value}</div>
            <div className="ec-stat-label">{label}</div>
          </div>
        ))}
      </div>

      {years.map((group) => (
        <div key={group.year} className="ec-section" style={{ marginTop: '2rem' }}>
          <div className="ec-section-header">
            <h3 className="ec-section-title" style={{ fontSize: '1.125rem' }}>{group.year}</h3>
            <span className="ec-muted" style={{ fontSize: '0.875rem' }}>
              {group.shows.length} {group.shows.length === 1 ? 'show' : 'shows'}
            </span>
          </div>
          <div className="ec-list">
            {group.shows.map((show) => {
              const date = parseISODate(show.event_date);
              return (
                <Link key={show.show_id} to={`/shows/${show.show_id}`} className="ec-row">
                  <div className="ec-row-date">
                    <div className="ec-row-date-month">{date ? date.toLocaleDateString('en-US', { month: 'short' }) : ''}</div>
                    <div className="ec-row-date-day">{date ? date.getDate() : ''}</div>
                  </div>
                  <div className="ec-row-main">
                    <div className="ec-row-title">
                      {show.artist} · {show.tour_name}
                    </div>
                    <div className="ec-row-sub">
                      {show.venue_name ? `${show.venue_name} · ` : ''}
                      {formatLocation(show)}
                      {show.seat_section ? ` · Section ${show.seat_section}${show.seat_row ? `, Row ${show.seat_row}` : ''}` : ''}
                    </div>
                  </div>
                  <div className="ec-row-meta">
                    {show.seat_photo_url && (
                      <img src={getImageUrl(show.seat_photo_url)} alt="" className="ec-row-thumb" />
                    )}
                    <span className="ec-score" title="Your score">{show.rating}</span>
                    <span className="ec-chevron" aria-hidden="true">›</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default ConcertDiary;
