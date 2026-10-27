import { useEffect, useMemo, useRef, useState } from 'react';
import { formatMonthDay, formatShortDate, formatScore } from '../utils/format';

// Line chart of the average fan score for every show on a tour, in tour order.
// Pure SVG, sized to its container; the current user's own ratings are overlaid in orange.

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => setWidth(element.getBoundingClientRect().width);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const PAD = { top: 18, right: 18, bottom: 34, left: 34 };
const GRID = [2, 4, 6, 8, 10];
const FAN_COLOR = '#0a84ff';
const YOU_COLOR = '#ff9f0a';

const hasValue = (value) => value !== null && value !== undefined;

function TourTrajectoryChart({ shows = [], onSelect, height = 240 }) {
  const containerRef = useRef(null);
  const width = useElementWidth(containerRef);
  const [hoverIndex, setHoverIndex] = useState(null);

  const count = shows.length;
  const innerWidth = Math.max(0, width - PAD.left - PAD.right);
  const innerHeight = height - PAD.top - PAD.bottom;
  const baseline = PAD.top + innerHeight;

  const xAt = (index) => PAD.left + (count > 1 ? (index / (count - 1)) * innerWidth : innerWidth / 2);
  const yAt = (value) => PAD.top + (1 - (Math.min(10, Math.max(1, value)) - 1) / 9) * innerHeight;

  const indexed = useMemo(() => shows.map((show, index) => ({ ...show, index })), [shows]);
  const rated = useMemo(() => indexed.filter((show) => hasValue(show.avg_rating)), [indexed]);
  const mine = useMemo(() => indexed.filter((show) => hasValue(show.user_rating)), [indexed]);

  const linePath = rated
    .map((show, k) => `${k === 0 ? 'M' : 'L'}${xAt(show.index).toFixed(1)} ${yAt(show.avg_rating).toFixed(1)}`)
    .join(' ');
  const areaPath =
    rated.length > 1
      ? `${linePath} L${xAt(rated[rated.length - 1].index).toFixed(1)} ${baseline} L${xAt(rated[0].index).toFixed(1)} ${baseline} Z`
      : '';

  const labelStep = count > 0 ? Math.max(1, Math.ceil(count / Math.max(1, Math.floor(innerWidth / 80)))) : 1;
  const showLabel = (index) => index === count - 1 || (index % labelStep === 0 && xAt(count - 1) - xAt(index) > 48);

  const handleMove = (event) => {
    if (!count || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < count; i += 1) {
      const distance = Math.abs(xAt(i) - px);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    setHoverIndex(best);
  };

  const hovered = hoverIndex !== null ? shows[hoverIndex] : null;
  const hoveredValue = hovered ? (hasValue(hovered.avg_rating) ? hovered.avg_rating : hovered.user_rating) : null;
  const pointY = hasValue(hoveredValue) ? yAt(hoveredValue) : PAD.top + innerHeight / 2;
  const tooltipBelow = pointY < 72;
  const tooltipLeft = hoverIndex !== null ? Math.min(Math.max(xAt(hoverIndex), 96), Math.max(96, width - 96)) : 0;

  return (
    <div className="ec-chart" ref={containerRef} style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Average fan score for each show, in tour order"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
          onClick={() => hovered && onSelect && onSelect(hovered)}
          style={{ cursor: onSelect && hovered ? 'pointer' : 'default' }}
        >
          <defs>
            <linearGradient id="ec-trajectory-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={FAN_COLOR} stopOpacity="0.32" />
              <stop offset="100%" stopColor={FAN_COLOR} stopOpacity="0" />
            </linearGradient>
          </defs>

          {GRID.map((value) => (
            <g key={value}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={yAt(value)}
                y2={yAt(value)}
                stroke="rgba(235,235,245,0.08)"
                strokeDasharray={value === 10 ? undefined : '2 4'}
              />
              <text x={PAD.left - 8} y={yAt(value) + 3.5} textAnchor="end" fontSize="10" fill="rgba(235,235,245,0.4)">
                {value}
              </text>
            </g>
          ))}
          <line x1={PAD.left} x2={width - PAD.right} y1={baseline} y2={baseline} stroke="rgba(235,235,245,0.16)" />

          {indexed.map((show) => (
            <g key={show.id}>
              <line x1={xAt(show.index)} x2={xAt(show.index)} y1={baseline} y2={baseline + 4} stroke="rgba(235,235,245,0.25)" />
              {showLabel(show.index) && (
                <text x={xAt(show.index)} y={baseline + 18} textAnchor="middle" fontSize="10" fill="rgba(235,235,245,0.45)">
                  {formatMonthDay(show.event_date)}
                </text>
              )}
            </g>
          ))}

          {hoverIndex !== null && (
            <line x1={xAt(hoverIndex)} x2={xAt(hoverIndex)} y1={PAD.top} y2={baseline} stroke="rgba(235,235,245,0.22)" />
          )}

          {areaPath && <path d={areaPath} fill="url(#ec-trajectory-area)" />}
          {rated.length > 1 && (
            <path d={linePath} fill="none" stroke={FAN_COLOR} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
          )}
          {rated.map((show) => (
            <circle
              key={`avg-${show.id}`}
              cx={xAt(show.index)}
              cy={yAt(show.avg_rating)}
              r={hoverIndex === show.index ? 6 : 3.5}
              fill={FAN_COLOR}
              stroke="#000"
              strokeWidth={hoverIndex === show.index ? 2 : 0}
            />
          ))}
          {mine.map((show) => (
            <circle
              key={`me-${show.id}`}
              cx={xAt(show.index)}
              cy={yAt(show.user_rating)}
              r={hoverIndex === show.index ? 5.5 : 4}
              fill={YOU_COLOR}
              stroke="#000"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      )}

      {width > 0 && rated.length === 0 && (
        <div className="ec-chart-empty">
          <div className="ec-empty-title">No show ratings yet</div>
          <div className="ec-empty-text">Rate a show you attended and the trajectory will start here.</div>
        </div>
      )}

      {hovered && (
        <div
          className={`ec-chart-tooltip${tooltipBelow ? ' is-below' : ''}`}
          style={{ left: tooltipLeft, top: tooltipBelow ? pointY + 14 : pointY - 14 }}
        >
          <div style={{ fontWeight: 600 }}>
            {formatShortDate(hovered.event_date)} · {hovered.city}
          </div>
          <div className="ec-muted">{hovered.venue_name}</div>
          <div style={{ marginTop: 4 }}>
            {hasValue(hovered.avg_rating) ? (
              <>
                Fans <strong>{formatScore(hovered.avg_rating)}</strong> · {hovered.rating_count}{' '}
                {hovered.rating_count === 1 ? 'rating' : 'ratings'}
              </>
            ) : (
              <span className="ec-muted">No ratings yet</span>
            )}
            {hasValue(hovered.user_rating) && (
              <>
                {' '}· You <strong style={{ color: YOU_COLOR }}>{hovered.user_rating}</strong>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TourTrajectoryChart;
