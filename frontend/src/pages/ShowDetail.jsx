import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { showsAPI } from '../utils/api';
import { getUser } from '../utils/auth';
import { formatShowDate, formatLocation, formatScore, formatMonthDay } from '../utils/format';
import ShowRatingCard from '../components/ShowRatingCard';
import ShowSetlist from '../components/ShowSetlist';
import SeatViewer from '../components/SeatViewer';

function ShowDetail() {
  const { showId } = useParams();
  const user = getUser();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busySongId, setBusySongId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await showsAPI.getShow(showId);
      setData(res.data);
    } catch (err) {
      setError(err.response?.status === 404 ? 'Show not found' : 'Could not load this show.');
    } finally {
      setLoading(false);
    }
  }, [showId]);

  useEffect(() => {
    load();
    window.scrollTo(0, 0);
  }, [load]);

  // Quiet refresh after a rating / seat change so scores, histogram and seat views stay in sync
  const refresh = async () => {
    try {
      const res = await showsAPI.getShow(showId);
      setData(res.data);
    } catch (err) {
      console.error('Refresh show error:', err);
    }
  };

  const handleReact = async (song, reaction) => {
    setBusySongId(song.id);
    try {
      const res = await showsAPI.reactToSong(song.id, reaction);
      setData((prev) => ({
        ...prev,
        songs: prev.songs.map((s) =>
          s.id === song.id ? { ...s, reactions: res.data.reactions, user_reaction: res.data.user_reaction } : s
        )
      }));
    } catch (err) {
      console.error('Save reaction error:', err);
    } finally {
      setBusySongId(null);
    }
  };

  const handleRatingChange = (rating, aggregate) => {
    setData((prev) => ({
      ...prev,
      user_rating: rating,
      aggregate: aggregate ? { ...prev.aggregate, ...aggregate } : prev.aggregate
    }));
    refresh();
  };

  if (loading && !data) {
    return (
      <div className="ec-page ec-muted" style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
        Loading…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="ec-page" style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
        <div className="ec-empty-title">{error || 'Show not found'}</div>
        <Link to="/home" className="ec-back" style={{ marginTop: '1rem' }}>
          ‹ Back to Home
        </Link>
      </div>
    );
  }

  const { show, tour, aggregate, songs, user_rating: userRating, seat_photos: seatPhotos, prev, next } = data;
  const maxCount = Math.max(1, ...aggregate.distribution.map((d) => d.count));
  const location = formatLocation(show);

  return (
    <div className="ec-page ec-fade-in">
      <Link to={`/tours/${tour.slug}`} className="ec-back">
        ‹ {tour.name}
      </Link>

      <header className="ec-show-header">
        <div style={{ minWidth: 0 }}>
          <div className="ec-eyebrow">
            {tour.artist}
            {show.show_number ? ` · Show ${show.show_number} of ${show.total_shows}` : ''}
            {show.is_sample ? ' · Sample data' : ''}
          </div>
          <h1 className="ec-title" style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)' }}>
            {show.venue_name || location}
          </h1>
          <div className="ec-subtitle">
            {formatShowDate(show.event_date)}
            {location ? ` · ${location}` : ''}
          </div>
          {show.setlistfm_url && (
            <a className="ec-inline-link" href={show.setlistfm_url} target="_blank" rel="noreferrer">
              View on setlist.fm ↗
            </a>
          )}
        </div>
        <nav className="ec-pager" aria-label="Other shows on this tour">
          {prev && (
            <Link className="ec-btn ec-btn-secondary ec-btn-sm" to={`/shows/${prev.id}`}>
              ‹ {formatMonthDay(prev.event_date)} · {prev.city}
            </Link>
          )}
          {next && (
            <Link className="ec-btn ec-btn-secondary ec-btn-sm" to={`/shows/${next.id}`}>
              {formatMonthDay(next.event_date)} · {next.city} ›
            </Link>
          )}
        </nav>
      </header>

      <div className="ec-two-col">
        <section className="ec-panel">
          <div className="ec-panel-title">Fan score</div>
          {aggregate.rating_count > 0 ? (
            <>
              <div className="ec-big-score">
                <span className="ec-big-score-value">{formatScore(aggregate.avg_rating)}</span>
                <span className="ec-big-score-max">/10</span>
              </div>
              <div className="ec-muted">
                {aggregate.rating_count} {aggregate.rating_count === 1 ? 'rating' : 'ratings'}
              </div>
              <div className="ec-dist" aria-hidden="true">
                {aggregate.distribution.map((d) => (
                  <div key={d.rating} className="ec-dist-col">
                    <div
                      className={`ec-dist-bar${d.count === 0 ? ' is-zero' : ''}`}
                      style={{ height: `${Math.max(3, (d.count / maxCount) * 100)}%` }}
                    />
                    <div className="ec-dist-label">{d.rating}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="ec-muted" style={{ marginTop: '0.25rem' }}>
              No fan ratings yet. Be the first.
            </div>
          )}
        </section>

        <ShowRatingCard showId={show.id} initial={userRating} loggedIn={!!user} onChange={handleRatingChange} />
      </div>

      <section className="ec-section">
        <div className="ec-section-header">
          <div>
            <h2 className="ec-section-title">Setlist</h2>
            <div className="ec-section-caption">
              {songs.length
                ? `${songs.length} songs${user ? ' · Leave a note on any song with a face' : ''}`
                : 'Powered by setlist.fm'}
            </div>
          </div>
        </div>
        <ShowSetlist songs={songs} loggedIn={!!user} onReact={handleReact} busySongId={busySongId} />
      </section>

      <section className="ec-section">
        <div className="ec-section-header">
          <div>
            <h2 className="ec-section-title">Seat views</h2>
            <div className="ec-section-caption">Photos from fans’ seats, tagged by section and row.</div>
          </div>
        </div>
        <SeatViewer
          photos={seatPhotos}
          loggedIn={!!user}
          hasRated={!!userRating}
          onAdd={() => document.getElementById('your-rating')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        />
      </section>
    </div>
  );
}

export default ShowDetail;
