import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toursAPI, recommendationsAPI, showsAPI } from '../utils/api';
import { getUser } from '../utils/auth';
import CommentsSection from '../components/CommentsSection';
import FavoriteButton from '../components/FavoriteButton';
import TourAdvancedRating from '../components/TourAdvancedRating';
import TourTrajectoryChart from '../components/TourTrajectoryChart';
import ShowList from '../components/ShowList';
import { generateSlug } from '../utils/slug';
import { shareItem } from '../utils/share';
import { getImageUrl, formatScore, formatShortDate, pluralize } from '../utils/format';

const MAX_SYNC_POLLS = 12;

function ShowsEmptyState({ sync, isAdmin }) {
  const style = { background: 'transparent', padding: '2rem 1rem' };
  if (sync.syncing) {
    return (
      <div className="ec-empty" style={style}>
        <div className="ec-empty-icon" aria-hidden="true">⏳</div>
        <div className="ec-empty-title">Importing shows from setlist.fm…</div>
        <div className="ec-empty-text">This takes a few seconds the first time a tour is opened.</div>
      </div>
    );
  }
  if (!sync.configured) {
    return (
      <div className="ec-empty" style={style}>
        <div className="ec-empty-icon" aria-hidden="true">🎶</div>
        <div className="ec-empty-title">Shows aren't available yet</div>
        <div className="ec-empty-text">
          {isAdmin
            ? 'Add SETLISTFM_API_KEY to backend/.env and reopen this page to import every show and setlist.'
            : 'Show-by-show scores and setlists will appear here once this tour is connected to setlist.fm.'}
        </div>
      </div>
    );
  }
  return (
    <div className="ec-empty" style={style}>
      <div className="ec-empty-icon" aria-hidden="true">🔍</div>
      <div className="ec-empty-title">No shows found</div>
      <div className="ec-empty-text">setlist.fm doesn't list any shows for this tour yet.</div>
    </div>
  );
}

function TourDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState([]);
  const [showAdvancedRating, setShowAdvancedRating] = useState(false);
  const [showsData, setShowsData] = useState(null);
  const [showsLoading, setShowsLoading] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchTour();
    return () => clearTimeout(pollRef.current);
  }, [slug]);

  useEffect(() => {
    if (tour) {
      fetchRecommendations();
      fetchShows(tour.id);
    }
  }, [tour]);

  const fetchTour = async () => {
    clearTimeout(pollRef.current);
    setLoading(true);
    setTour(null);
    setShowsData(null);
    try {
      const response = await toursAPI.getBySlug(slug);
      setTour(response.data);
    } catch (error) {
      console.error('Error fetching tour:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await recommendationsAPI.getUsersWhoLiked(tour.id, { itemType: 'tour', limit: 6 });
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
  };

  // Loads the tour's shows; while setlist.fm is importing in the background, polls until done.
  const fetchShows = async (tourId, attempt = 0) => {
    if (attempt === 0) setShowsLoading(true);
    try {
      const response = await showsAPI.getTourShows(tourId);
      setShowsData(response.data);
      if (response.data.sync?.syncing && attempt < MAX_SYNC_POLLS) {
        pollRef.current = setTimeout(() => fetchShows(tourId, attempt + 1), 2500);
      }
    } catch (error) {
      console.error('Error fetching shows:', error);
      setShowsData({ shows: [], summary: {}, sync: { configured: false, syncing: false } });
    } finally {
      if (attempt === 0) setShowsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="ec-page ec-muted" style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
        Loading…
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="ec-page" style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
        <div className="ec-empty-title">Tour not found</div>
        <Link to="/home" className="ec-back" style={{ marginTop: '1rem' }}>
          ‹ Back to Home
        </Link>
      </div>
    );
  }

  const yearRange = tour.year_start === tour.year_end ? tour.year_start : `${tour.year_start}–${tour.year_end}`;
  const shows = showsData?.shows || [];
  const summary = showsData?.summary || {};
  const sync = showsData?.sync || {};
  const cover = getImageUrl(tour.cover_image_url);

  return (
    <div className="ec-page ec-fade-in">
      <Link to="/home" className="ec-back">
        ‹ Home
      </Link>

      <header className="ec-hero">
        {cover ? (
          <img src={cover} alt={`${tour.name} cover`} className="ec-cover" />
        ) : (
          <div className="ec-cover" aria-hidden="true">🎤</div>
        )}
        <div className="ec-hero-body">
          <div className="ec-eyebrow">
            Tour · {yearRange}
            {tour.region ? ` · ${tour.region}` : ''}
          </div>
          <h1 className="ec-title">{tour.name}</h1>
          <div className="ec-subtitle">
            <Link to={`/artists/${encodeURIComponent(tour.artist)}`}>{tour.artist}</Link>
          </div>
          <div className="ec-meta">
            <span>
              <strong>{parseFloat(tour.score).toFixed(0)}</strong> Elo
            </span>
            {shows.length > 0 && (
              <span>
                <strong>{shows.length}</strong> {shows.length === 1 ? 'show' : 'shows'}
              </span>
            )}
            {summary.avg_rating !== null && summary.avg_rating !== undefined && (
              <span>
                Fan average <strong>{formatScore(summary.avg_rating)}</strong>/10
              </span>
            )}
            {summary.user_rated_count > 0 && (
              <span>
                You attended <strong>{summary.user_rated_count}</strong>
              </span>
            )}
          </div>
          {tour.description && <p className="ec-description">{tour.description}</p>}
          <div className="ec-actions">
            <Link to={`/compare?type=tour&artist=${encodeURIComponent(tour.artist)}`} className="ec-btn ec-btn-primary">
              Rank tours
            </Link>
            <button type="button" className="ec-btn ec-btn-secondary" onClick={() => setShowAdvancedRating(true)}>
              Rate aspects
            </button>
            <FavoriteButton itemId={tour.id} itemType="tour" />
            <button type="button" className="ec-btn ec-btn-secondary" onClick={() => shareItem(tour, 'tour')}>
              Share
            </button>
          </div>
        </div>
      </header>

      <section className="ec-section">
        <div className="ec-section-header">
          <div>
            <h2 className="ec-section-title">Rating trajectory</h2>
            <div className="ec-section-caption">
              Average fan score for every show, in tour order.
              {summary.user_rated_count > 0 ? ' Orange marks the shows you rated.' : ''}
            </div>
          </div>
          {summary.rated_show_count > 0 && (
            <span className="ec-muted" style={{ fontSize: '0.875rem' }}>
              {pluralize(summary.rating_count, 'rating')} across {pluralize(summary.rated_show_count, 'show')}
            </span>
          )}
        </div>
        <div className="ec-panel">
          {showsLoading && !showsData ? (
            <div className="ec-muted" style={{ padding: '3rem', textAlign: 'center' }}>
              Loading shows…
            </div>
          ) : shows.length > 0 ? (
            <>
              <TourTrajectoryChart shows={shows} onSelect={(show) => navigate(`/shows/${show.id}`)} />
              <div className="ec-legend">
                <span>
                  <span className="ec-legend-dot" style={{ background: '#0a84ff' }} />
                  Fan average
                </span>
                {user && (
                  <span>
                    <span className="ec-legend-dot" style={{ background: '#ff9f0a' }} />
                    Your ratings
                  </span>
                )}
                <span className="ec-faint">Tap a point to open that show</span>
              </div>
            </>
          ) : (
            <ShowsEmptyState sync={sync} isAdmin={!!user?.is_admin} />
          )}
        </div>
      </section>

      {shows.length > 0 && (
        <section className="ec-section">
          <div className="ec-section-header">
            <div>
              <h2 className="ec-section-title">Shows</h2>
              <div className="ec-section-caption">
                {summary.first_date && summary.last_date
                  ? `${formatShortDate(summary.first_date)} – ${formatShortDate(summary.last_date)}`
                  : ''}
                {shows[0]?.is_sample ? ' · Sample data until setlist.fm is connected' : ' · Setlists via setlist.fm'}
              </div>
            </div>
          </div>
          <ShowList shows={shows} highlightId={summary.rated_show_count >= 2 ? summary.best_show_id : null} />
        </section>
      )}

      {showAdvancedRating && (
        <div
          className="ec-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAdvancedRating(false);
          }}
        >
          <div className="ec-modal" role="dialog" aria-modal="true" aria-label={`Rate aspects of ${tour.name}`}>
            <div className="ec-modal-header">
              <div>
                <h2 className="ec-section-title" style={{ fontSize: '1.25rem' }}>Rate aspects</h2>
                <div className="ec-section-caption" style={{ marginTop: 0 }}>{tour.name}</div>
              </div>
              <button type="button" className="ec-close" onClick={() => setShowAdvancedRating(false)} aria-label="Close">
                ×
              </button>
            </div>
            <TourAdvancedRating tour={tour} onClose={() => setShowAdvancedRating(false)} />
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <section className="ec-section">
          <div className="ec-section-header">
            <div>
              <h2 className="ec-section-title">Fans also liked</h2>
              <div className="ec-section-caption">Tours favored by people who liked this one.</div>
            </div>
          </div>
          <div className="ec-rec-grid">
            {recommendations.map((rec) => {
              const recSlug = rec.slug || generateSlug(rec.artist, rec.name);
              const recYears = rec.year_start === rec.year_end ? rec.year_start : `${rec.year_start}–${rec.year_end}`;
              const recCover = getImageUrl(rec.cover_image_url);
              return (
                <Link key={rec.id} to={`/tours/${recSlug}`} className="ec-rec">
                  {recCover ? (
                    <img src={recCover} alt={rec.name} className="ec-rec-img" />
                  ) : (
                    <div className="ec-rec-img" aria-hidden="true">🎤</div>
                  )}
                  <div className="ec-rec-title">{rec.name}</div>
                  <div className="ec-rec-sub">
                    {rec.artist} · {recYears}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="ec-section">
        <CommentsSection itemId={tour.id} itemType="tour" />
      </section>
    </div>
  );
}

export default TourDetail;
