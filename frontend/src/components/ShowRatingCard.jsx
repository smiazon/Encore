import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { showsAPI } from '../utils/api';
import { getImageUrl } from '../utils/format';

const SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// "Your rating" panel: tap a 1-10 score (saved instantly), then optionally tag your
// seat (section / row) and attach one photo of the view from your seat.
function ShowRatingCard({ showId, initial, loggedIn, onChange }) {
  const [current, setCurrent] = useState(initial || null);
  const [section, setSection] = useState(initial?.seat_section || '');
  const [row, setRow] = useState(initial?.seat_row || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    setCurrent(initial || null);
    setSection(initial?.seat_section || '');
    setRow(initial?.seat_row || '');
  }, [initial, showId]);

  const seatDirty =
    !!current &&
    ((section || '') !== (current.seat_section || '') || (row || '') !== (current.seat_row || ''));

  const apply = (rating, aggregate) => {
    setCurrent(rating);
    setSection(rating?.seat_section || '');
    setRow(rating?.seat_row || '');
    if (onChange) onChange(rating, aggregate);
  };

  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const rate = (value) =>
    run(async () => {
      const res = await showsAPI.rateShow(showId, { rating: value });
      apply(res.data.rating, res.data.aggregate);
    });

  const saveSeat = () =>
    run(async () => {
      const res = await showsAPI.rateShow(showId, { rating: current.rating, seat_section: section, seat_row: row });
      apply(res.data.rating, res.data.aggregate);
    });

  const remove = () =>
    run(async () => {
      const res = await showsAPI.removeRating(showId);
      apply(null, res.data.aggregate);
    });

  const removePhoto = () =>
    run(async () => {
      const res = await showsAPI.removeSeatPhoto(showId);
      apply(res.data.rating);
    });

  const uploadPhoto = (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file || !current) return;
    if (!section.trim()) {
      setError('Add your section before uploading a seat photo.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Images must be under 10 MB.');
      return;
    }
    run(async () => {
      const form = new FormData();
      form.append('image', file);
      form.append('seat_section', section.trim());
      form.append('seat_row', row.trim());
      const res = await showsAPI.uploadSeatPhoto(showId, form);
      apply(res.data.rating);
    });
  };

  if (!loggedIn) {
    return (
      <section className="ec-panel" id="your-rating">
        <div className="ec-panel-title">Your rating</div>
        <div className="ec-muted" style={{ marginTop: '0.25rem' }}>
          Were you there?{' '}
          <Link to="/login" style={{ color: 'var(--accent-blue)' }}>
            Log in
          </Link>{' '}
          to score this show and add it to your concert diary.
        </div>
        <div className="ec-scale" style={{ marginTop: '1rem', opacity: 0.5 }} aria-hidden="true">
          {SCALE.map((value) => (
            <button key={value} type="button" disabled tabIndex={-1}>
              {value}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="ec-panel" id="your-rating">
      <div className="ec-panel-header">
        <div>
          <div className="ec-panel-title">Your rating</div>
          <div className="ec-muted" style={{ marginTop: '0.25rem' }}>
            {current ? (
              <>
                You gave this show <span className="ec-strong">{current.rating}</span>/10.
              </>
            ) : (
              'Were you there? Tap a score.'
            )}
          </div>
        </div>
        {current && (
          <button type="button" className="ec-btn ec-btn-ghost ec-btn-sm ec-danger-text" onClick={remove} disabled={busy}>
            Remove
          </button>
        )}
      </div>

      <div className="ec-scale" style={{ marginTop: '1rem' }} role="radiogroup" aria-label="Score from 1 to 10">
        {SCALE.map((value) => {
          const selected = !!current && value === current.rating;
          const below = !!current && value < current.rating;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={selected ? 'is-selected' : below ? 'is-below' : ''}
              onClick={() => rate(value)}
              disabled={busy}
            >
              {value}
            </button>
          );
        })}
      </div>

      {current && (
        <div className="ec-seat-form">
          <div className="ec-seat-fields">
            <div className="ec-field">
              <label htmlFor={`seat-section-${showId}`}>Section</label>
              <input
                id={`seat-section-${showId}`}
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. Floor B or 114"
                maxLength={100}
              />
            </div>
            <div className="ec-field">
              <label htmlFor={`seat-row-${showId}`}>Row</label>
              <input
                id={`seat-row-${showId}`}
                value={row}
                onChange={(e) => setRow(e.target.value)}
                placeholder="e.g. 12"
                maxLength={50}
              />
            </div>
            {seatDirty && (
              <button type="button" className="ec-btn ec-btn-secondary ec-btn-sm" onClick={saveSeat} disabled={busy}>
                Save
              </button>
            )}
          </div>

          <div className="ec-seat-photo-row">
            {current.seat_photo_url ? (
              <>
                <img src={getImageUrl(current.seat_photo_url)} alt="Your seat view" className="ec-seat-thumb" />
                <div className="ec-muted" style={{ flex: 1, minWidth: 140, fontSize: '0.875rem' }}>
                  Your seat view
                  {current.seat_section ? ` · Section ${current.seat_section}` : ''}
                  {current.seat_row ? `, Row ${current.seat_row}` : ''}
                </div>
                <button type="button" className="ec-btn ec-btn-ghost ec-btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
                  Replace
                </button>
                <button type="button" className="ec-btn ec-btn-ghost ec-btn-sm ec-danger-text" onClick={removePhoto} disabled={busy}>
                  Delete
                </button>
              </>
            ) : (
              <>
                <div className="ec-muted" style={{ flex: 1, minWidth: 140, fontSize: '0.875rem' }}>
                  Add one photo of the view from your seat.
                </div>
                <button type="button" className="ec-btn ec-btn-secondary ec-btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
                  Add seat photo
                </button>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} />
          </div>
        </div>
      )}

      {error && (
        <div className="ec-notice ec-notice-error" style={{ marginTop: '0.75rem' }} role="alert">
          {error}
        </div>
      )}
    </section>
  );
}

export default ShowRatingCard;
