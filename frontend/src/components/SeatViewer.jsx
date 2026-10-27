import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils/format';

// Photos fans took from their seats, tagged by section and row. Empty until someone adds one.
function SeatViewer({ photos = [], loggedIn, hasRated, onAdd }) {
  if (!photos.length) {
    let text = 'Photos from fans’ seats will appear here.';
    if (hasRated) text = 'Be the first to show the view from your seat.';
    else if (loggedIn) text = 'Rate this show to add a photo from your seat.';
    return (
      <div className="ec-empty">
        <div className="ec-empty-icon" aria-hidden="true">🪑</div>
        <div className="ec-empty-title">No seat views yet</div>
        <div className="ec-empty-text">{text}</div>
        {hasRated && onAdd && (
          <button type="button" className="ec-btn ec-btn-secondary ec-btn-sm" style={{ marginTop: '1rem' }} onClick={onAdd}>
            Add your seat photo
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="ec-seat-grid">
      {photos.map((photo) => (
        <figure key={`${photo.user_id}-${photo.url}`} className="ec-seat-card">
          <a href={getImageUrl(photo.url)} target="_blank" rel="noreferrer">
            <img
              className="ec-seat-photo"
              src={getImageUrl(photo.url)}
              alt={`View from section ${photo.seat_section}${photo.seat_row ? `, row ${photo.seat_row}` : ''}`}
              loading="lazy"
            />
          </a>
          <figcaption className="ec-seat-caption">
            <div style={{ fontWeight: 600 }}>
              Section {photo.seat_section}
              {photo.seat_row ? ` · Row ${photo.seat_row}` : ''}
            </div>
            <div className="ec-muted">
              <Link to={`/profile/${photo.user_id}`}>{photo.username}</Link>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default SeatViewer;
