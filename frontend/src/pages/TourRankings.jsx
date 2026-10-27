import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toursAPI } from '../utils/api';
import { generateSlug } from '../utils/slug';
import { getImageUrl, formatScore, pluralize } from '../utils/format';

const METRICS = [
  { key: 'overall', label: 'Overall' },
  { key: 'shows', label: 'Live shows' },
  { key: 'stage', label: 'Stage & visuals' },
  { key: 'sound', label: 'Sound' },
  { key: 'setlist', label: 'Setlist' },
  { key: 'energy', label: 'Energy' },
  { key: 'venue', label: 'Venue' },
  { key: 'crowd', label: 'Crowd' }
];

const EMPTY_HINTS = {
  shows: 'Open a tour, pick a show you attended and give it a score.',
  overall: 'Compare two tours to start the ranking.'
};

function TourRankings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const metricParam = searchParams.get('metric');
  const metric = METRICS.some((m) => m.key === metricParam) ? metricParam : 'overall';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    toursAPI
      .getRankings({ metric, limit: 50 })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setData({ items: [], label: '', description: '' });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metric]);

  const selectMetric = (key) => {
    const next = new URLSearchParams(searchParams);
    if (key === 'overall') next.delete('metric');
    else next.set('metric', key);
    setSearchParams(next);
  };

  const items = data?.items || [];
  const isElo = metric === 'overall';

  return (
    <div className="ec-page ec-fade-in">
      <div className="ec-section-header">
        <div>
          <h1 className="ec-page-title">Tour rankings</h1>
          <div className="ec-page-caption">{data?.description || 'How fans rank the tours.'}</div>
        </div>
        <Link to="/compare?type=tour" className="ec-btn ec-btn-primary">
          Rank tours
        </Link>
      </div>

      <div className="ec-segmented" style={{ marginTop: '1.25rem' }} role="tablist" aria-label="Ranking metric">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            role="tab"
            aria-selected={metric === m.key}
            className={metric === m.key ? 'is-active' : ''}
            onClick={() => selectMetric(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        {loading ? (
          <div className="ec-muted" style={{ padding: '3rem', textAlign: 'center' }}>
            Loading…
          </div>
        ) : items.length === 0 ? (
          <div className="ec-empty">
            <div className="ec-empty-icon" aria-hidden="true">🏆</div>
            <div className="ec-empty-title">No {data?.label ? data.label.toLowerCase() : ''} ratings yet</div>
            <div className="ec-empty-text">
              {EMPTY_HINTS[metric] || 'Open a tour and tap “Rate aspects” to score its stage, sound, setlist and more.'}
            </div>
          </div>
        ) : (
          <div className="ec-list">
            {items.map((tour) => {
              const cover = getImageUrl(tour.cover_image_url);
              const years = tour.year_start === tour.year_end ? tour.year_start : `${tour.year_start}–${tour.year_end}`;
              const countLabel = isElo
                ? pluralize(tour.count, 'comparison')
                : pluralize(tour.count, 'rating');
              return (
                <Link key={tour.id} to={`/tours/${tour.slug || generateSlug(tour.artist, tour.name)}`} className="ec-row">
                  <div className={`ec-rank${tour.rank <= 3 ? ' is-top' : ''}`}>{tour.rank}</div>
                  {cover ? <img src={cover} alt="" className="ec-thumb" /> : <div className="ec-thumb" aria-hidden="true">🎤</div>}
                  <div className="ec-row-main">
                    <div className="ec-row-title">{tour.name}</div>
                    <div className="ec-row-sub">
                      {tour.artist} · {years}
                      {tour.show_count ? ` · ${pluralize(tour.show_count, 'show')}` : ''}
                    </div>
                  </div>
                  <div className="ec-row-meta">
                    <div style={{ textAlign: 'right' }}>
                      <div className="ec-value">
                        {isElo ? Math.round(tour.value) : formatScore(tour.value)}
                        <small>{isElo ? 'Elo' : '/10'}</small>
                      </div>
                      <div className="ec-faint" style={{ fontSize: '0.75rem' }}>{countLabel}</div>
                    </div>
                    <span className="ec-chevron" aria-hidden="true">›</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TourRankings;
