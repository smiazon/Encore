import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { parseISODate, formatLocation, formatMonthYear, formatScore } from '../utils/format';

function DateBlock({ value }) {
  const date = parseISODate(value);
  if (!date) return <div className="ec-row-date" />;
  return (
    <div className="ec-row-date">
      <div className="ec-row-date-month">{date.toLocaleDateString('en-US', { month: 'short' })}</div>
      <div className="ec-row-date-day">{date.getDate()}</div>
    </div>
  );
}

// Inset grouped list of a tour's shows, grouped by month, each row linking to the show page.
function ShowList({ shows = [], limit = 10, highlightId = null }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? shows : shows.slice(0, limit);
  let lastMonth = null;

  return (
    <div>
      <div className="ec-list">
        {visible.map((show) => {
          const month = formatMonthYear(show.event_date);
          const showHeader = month !== lastMonth;
          lastMonth = month;
          const hasAverage = show.avg_rating !== null && show.avg_rating !== undefined;
          const hasOwn = show.user_rating !== null && show.user_rating !== undefined;
          return (
            <Fragment key={show.id}>
              {showHeader && <div className="ec-set-name">{month}</div>}
              <Link to={`/shows/${show.id}`} className={`ec-row${highlightId === show.id ? ' is-highlight' : ''}`}>
                <DateBlock value={show.event_date} />
                <div className="ec-row-main">
                  <div className="ec-row-title">{show.venue_name || formatLocation(show) || 'Show'}</div>
                  <div className="ec-row-sub">
                    {formatLocation(show)}
                    {show.song_count ? ` · ${show.song_count} songs` : ''}
                  </div>
                </div>
                <div className="ec-row-meta">
                  {hasOwn && (
                    <span className="ec-score ec-score-you" title="Your rating">
                      You {show.user_rating}
                    </span>
                  )}
                  <span
                    className={`ec-score${hasAverage ? '' : ' ec-score-empty'}`}
                    title={show.rating_count ? `${show.rating_count} fan ratings` : 'No ratings yet'}
                  >
                    {hasAverage ? formatScore(show.avg_rating) : '—'}
                  </span>
                  <span className="ec-chevron" aria-hidden="true">›</span>
                </div>
              </Link>
            </Fragment>
          );
        })}
      </div>
      {shows.length > limit && (
        <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
          <button type="button" className="ec-btn ec-btn-ghost" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show fewer' : `Show all ${shows.length} shows`}
          </button>
        </div>
      )}
    </div>
  );
}

export default ShowList;
