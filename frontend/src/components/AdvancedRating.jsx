import { useState, useRef, useEffect } from 'react';
import { getUser } from '../utils/auth';
import { trackRatingsAPI } from '../utils/api';

function AdvancedRating({ album, onClose = () => {}, readOnly = false, initialRatings = null }) {
  const user = getUser();
  const [ratings, setRatings] = useState({});
  const [ratedTracks, setRatedTracks] = useState(new Set()); // Track which tracks have been rated
  const [hoveredTrack, setHoveredTrack] = useState(null);
  const [hoveredRating, setHoveredRating] = useState(null);
  const chartRef = useRef(null);
  const [isDragging, setIsDragging] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Default track count - in the future this could come from album data
  // For Abbey Road, it's 17 tracks
  const trackCount = 17; // This could be album.track_count or similar
  const chartHeight = readOnly ? 300 : 400;
  const chartWidth = Math.max(readOnly ? 500 : 600, trackCount * (readOnly ? 30 : 40));
  const padding = readOnly 
    ? { top: 30, right: 30, bottom: 45, left: 50 }
    : { top: 40, right: 40, bottom: 60, left: 60 };

  // Load existing ratings on mount
  useEffect(() => {
    if (initialRatings && Object.keys(initialRatings).length > 0) {
      // Use provided initial ratings (for both read-only and edit mode when switching)
      setRatings(initialRatings);
      const rated = new Set(Object.keys(initialRatings).map(Number));
      setRatedTracks(rated);
    } else if (!readOnly && user && album?.id) {
      // Only load from API if we don't have initialRatings and we're in edit mode
      loadRatings();
    } else if (!readOnly && !initialRatings) {
      // Initialize ratings to 5 (middle) for all tracks, but don't mark as rated
      setRatings(prev => {
        const updated = { ...prev };
        let changed = false;
        for (let i = 1; i <= trackCount; i++) {
          if (!updated[i]) {
            updated[i] = 5;
            changed = true;
          }
        }
        return changed ? updated : prev;
      });
    }
  }, [album?.id, trackCount, readOnly]);

  const loadRatings = async () => {
    if (!user || !album?.id || readOnly || (initialRatings && Object.keys(initialRatings).length > 0)) return;
    try {
      setLoading(true);
      const response = await trackRatingsAPI.getRatings(album.id);
      if (response.data.ratings && Object.keys(response.data.ratings).length > 0) {
        const loadedRatings = response.data.ratings;
        setRatings(loadedRatings);
        // Mark tracks as rated if they have a saved rating
        const rated = new Set(Object.keys(loadedRatings).map(Number));
        setRatedTracks(rated);
      } else {
        // Initialize to 5 if no ratings exist, but don't mark as rated
        const defaultRatings = {};
        for (let i = 1; i <= trackCount; i++) {
          defaultRatings[i] = 5;
        }
        setRatings(defaultRatings);
        setRatedTracks(new Set());
      }
    } catch (error) {
      console.error('Error loading ratings:', error);
      // Initialize to 5 if error, but don't mark as rated
      const defaultRatings = {};
      for (let i = 1; i <= trackCount; i++) {
        defaultRatings[i] = 5;
      }
      setRatings(defaultRatings);
      setRatedTracks(new Set());
    } finally {
      setLoading(false);
    }
  };

  const getYPosition = (rating) => {
    // Rating 0 = bottom, Rating 10 = top
    const availableHeight = chartHeight - padding.top - padding.bottom;
    return padding.top + availableHeight - (rating / 10) * availableHeight;
  };

  const getXPosition = (trackNumber) => {
    const availableWidth = chartWidth - padding.left - padding.right;
    return padding.left + ((trackNumber - 1) / (trackCount - 1)) * availableWidth;
  };

  const handleSave = async () => {
    if (!user || !album?.id || ratedTracks.size === 0) return;
    try {
      setSaving(true);
      // Only save tracks that have been rated (moved from default position)
      const ratingsToSave = {};
      ratedTracks.forEach(trackNumber => {
        if (ratings[trackNumber] !== undefined) {
          ratingsToSave[trackNumber] = ratings[trackNumber];
        }
      });
      await trackRatingsAPI.saveRatings(album.id, ratingsToSave);
      onClose();
    } catch (error) {
      console.error('Error saving ratings:', error);
      const errorMessage = error.response?.data?.details || error.response?.data?.error || error.message || 'Failed to save ratings. Please try again.';
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const getRatingFromY = (y) => {
    const availableHeight = chartHeight - padding.top - padding.bottom;
    const relativeY = y - padding.top;
    const rating = 10 - (relativeY / availableHeight) * 10;
    return Math.max(0, Math.min(10, rating));
  };

  const handleMouseDown = (trackNumber, e) => {
    if (readOnly || !chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const newRating = getRatingFromY(y);
    setRatings(prev => ({ ...prev, [trackNumber]: newRating }));
    setRatedTracks(prev => new Set([...prev, trackNumber]));
    setIsDragging(trackNumber);
  };


  const handleMouseUp = () => {
    setIsDragging(null);
  };

  const handleMouseEnter = (trackNumber, rating) => {
    setHoveredTrack(trackNumber);
    setHoveredRating(rating);
  };

  const handleMouseLeave = () => {
    setHoveredTrack(null);
    setHoveredRating(null);
  };

  useEffect(() => {
    if (isDragging !== null && !readOnly) {
      const moveHandler = (e) => {
        if (!chartRef.current) return;
        const rect = chartRef.current.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const availableHeight = chartHeight - padding.top - padding.bottom;
        const relativeY = y - padding.top;
        const rating = 10 - (relativeY / availableHeight) * 10;
        const newRating = Math.max(0, Math.min(10, rating));
        setRatings(prev => ({ ...prev, [isDragging]: newRating }));
        setRatedTracks(prev => new Set([...prev, isDragging]));
      };
      
      const upHandler = () => {
        setIsDragging(null);
      };

      document.addEventListener('mousemove', moveHandler);
      document.addEventListener('mouseup', upHandler);
      return () => {
        document.removeEventListener('mousemove', moveHandler);
        document.removeEventListener('mouseup', upHandler);
      };
    }
  }, [isDragging, chartHeight, padding]);

  // Calculate average only from rated tracks
  const averageRating = ratedTracks.size > 0
    ? Array.from(ratedTracks).reduce((sum, trackNum) => sum + (ratings[trackNum] || 0), 0) / ratedTracks.size
    : 0;

  // Smooth color interpolation for ratings (0-10 scale)
  const interpolateColor = (rating) => {
    // Clamp rating between 0 and 10
    const clampedRating = Math.max(0, Math.min(10, rating));
    
    // Define color stops
    const colors = [
      { pos: 0, r: 239, g: 68, b: 68 },   // Red (#ef4444)
      { pos: 2.5, r: 249, g: 115, b: 22 }, // Orange (#f97316)
      { pos: 5.0, r: 234, g: 179, b: 8 },  // Yellow (#eab308)
      { pos: 7.5, r: 34, g: 197, b: 94 },  // Green (#22c55e)
      { pos: 10, r: 22, g: 163, b: 74 }   // Bright Green (#16a34a)
    ];

    // Find the two colors to interpolate between
    let color1 = colors[0];
    let color2 = colors[colors.length - 1];
    
    for (let i = 0; i < colors.length - 1; i++) {
      if (clampedRating >= colors[i].pos && clampedRating <= colors[i + 1].pos) {
        color1 = colors[i];
        color2 = colors[i + 1];
        break;
      }
    }

    // Interpolate between the two colors
    const range = color2.pos - color1.pos;
    const ratio = range > 0 ? (clampedRating - color1.pos) / range : 0;
    
    const r = Math.round(color1.r + (color2.r - color1.r) * ratio);
    const g = Math.round(color1.g + (color2.g - color1.g) * ratio);
    const b = Math.round(color1.b + (color2.b - color1.b) * ratio);
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  // Get color based on rating (smooth gradient)
  const getRatingColor = (rating) => {
    return interpolateColor(rating);
  };

  // Get gradient color for display (smooth transition)
  const getRatingGradient = (rating) => {
    const color1 = interpolateColor(rating);
    const color2 = interpolateColor(Math.min(10, rating + 1));
    return `linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`;
  };

  if (!user && !readOnly) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <div className="card" style={{
          padding: '2rem',
          maxWidth: '500px',
          textAlign: 'center'
        }}>
          <p style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>
            Please log in to use Advanced Rating
          </p>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  if (loading && !readOnly) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        color: 'var(--text-secondary)'
      }}>
        Loading ratings...
      </div>
    );
  }

  // Render the chart SVG
  const renderChart = () => (
    <svg
      ref={chartRef}
      width={chartWidth}
      height={chartHeight + 20}
      style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)'
      }}
    >
      {/* Grid lines - rendered first (bottom layer) */}
      {[0, 2, 4, 6, 8, 10].map(rating => {
        const y = getYPosition(rating);
        return (
          <line
            key={rating}
            x1={padding.left}
            y1={y}
            x2={chartWidth - padding.right}
            y2={y}
            stroke="var(--border-color)"
            strokeWidth="1"
            strokeDasharray={rating === 5 ? "0" : "5,5"}
            opacity={0.5}
          />
        );
      })}

      {/* Y-axis line */}
      <line
        x1={padding.left}
        y1={padding.top}
        x2={padding.left}
        y2={chartHeight - padding.bottom}
        stroke="var(--border-color)"
        strokeWidth="2"
      />

      {/* X-axis line */}
      <line
        x1={padding.left}
        y1={chartHeight - padding.bottom}
        x2={chartWidth - padding.right}
        y2={chartHeight - padding.bottom}
        stroke="var(--border-color)"
        strokeWidth="2"
      />

      {/* Y-axis labels */}
      {[0, 5, 10].map(rating => {
        const y = getYPosition(rating);
        return (
          <text
            key={rating}
            x={padding.left - 10}
            y={y + 5}
            fill="var(--text-secondary)"
            fontSize="12"
            textAnchor="end"
          >
            {rating}
          </text>
        );
      })}

      {/* X-axis labels (track numbers) */}
      {Array.from({ length: trackCount }, (_, i) => i + 1).map(trackNumber => {
        const x = getXPosition(trackNumber);
        return (
          <text
            key={trackNumber}
            x={x}
            y={chartHeight - padding.bottom + 20}
            fill="var(--text-secondary)"
            fontSize="11"
            textAnchor="middle"
          >
            {trackNumber}
          </text>
        );
      })}

      {/* Connecting lines */}
      {Array.from({ length: trackCount - 1 }, (_, i) => {
        const trackNumber1 = i + 1;
        const trackNumber2 = i + 2;
        const isRated1 = ratedTracks.has(trackNumber1);
        const isRated2 = ratedTracks.has(trackNumber2);
        
        const rating1 = ratings[trackNumber1] || 5;
        const rating2 = ratings[trackNumber2] || 5;
        const x1 = getXPosition(trackNumber1);
        const y1 = getYPosition(rating1);
        const x2 = getXPosition(trackNumber2);
        const y2 = getYPosition(rating2);
        
        const avgRating = (rating1 + rating2) / 2;
        const color = (isRated1 || isRated2) ? getRatingColor(avgRating) : '#ffffff';
        
        return (
          <line
            key={`line-${trackNumber1}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeWidth="2"
            opacity="0.6"
          />
        );
      })}

      {/* Data points */}
      {Array.from({ length: trackCount }, (_, i) => {
        const trackNumber = i + 1;
        const x = getXPosition(trackNumber);
        const y = getYPosition(ratings[trackNumber] || 5);
        const rating = ratings[trackNumber] || 5;
        const isHovered = hoveredTrack === trackNumber;
        const isActive = isDragging === trackNumber;
        const isRated = ratedTracks.has(trackNumber);
        const pointColor = isRated ? getRatingColor(rating) : '#ffffff';

        return (
          <g key={trackNumber}>
            <circle
              cx={x}
              cy={y}
              r={isHovered || isActive ? 8 : 6}
              fill={pointColor}
              stroke={isRated ? "var(--text-primary)" : "var(--border-color)"}
              strokeWidth={isHovered || isActive ? 2 : 1}
              cursor={readOnly ? "default" : "pointer"}
              style={{ transition: isActive ? 'none' : 'all 0.2s ease' }}
              onMouseDown={(e) => handleMouseDown(trackNumber, e)}
              onMouseEnter={() => handleMouseEnter(trackNumber, rating)}
              onMouseLeave={handleMouseLeave}
            />
            {(isHovered || isActive) && (
              <g>
                {isRated && (
                  <text
                    x={x}
                    y={y - 15}
                    fill={pointColor}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    style={{ pointerEvents: 'none' }}
                  >
                    {rating.toFixed(1)}
                  </text>
                )}
                <text
                  x={x}
                  y={isRated ? y - 30 : y - 15}
                  fill="var(--text-secondary)"
                  fontSize="10"
                  textAnchor="middle"
                  style={{ pointerEvents: 'none' }}
                >
                  (song {trackNumber})
                </text>
                <text
                  x={x}
                  y={isRated ? y - 45 : y - 30}
                  fill="var(--text-secondary)"
                  fontSize="10"
                  textAnchor="middle"
                  style={{ pointerEvents: 'none' }}
                >
                  {isRated ? '(score)' : '(unrated)'}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );

  // If readOnly, render inline without modal overlay
  if (readOnly) {
    return (
      <div style={{
        padding: '0'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.75rem'
        }}>
          <div style={{
            padding: '0.5rem 0.75rem',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            display: 'inline-block'
          }}>
            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', marginBottom: '0.125rem' }}>
              Overall
            </div>
            <div style={{
              fontSize: '1.25rem',
              fontWeight: 'bold',
              color: ratedTracks.size > 0 ? getRatingColor(averageRating) : 'var(--text-secondary)',
              transition: 'color 0.3s ease'
            }}>
              {ratedTracks.size > 0 ? averageRating.toFixed(2) : '—'}
            </div>
          </div>
        </div>
        <div style={{
          overflowX: 'auto',
          marginBottom: '0'
        }}>
          {renderChart()}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: '100%'
    }}>
        <div style={{
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap'
        }}>
          <div style={{
            padding: '0.5rem 0.75rem',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            display: 'inline-block'
          }}>
            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', marginBottom: '0.125rem' }}>
              Overall
            </div>
            <div style={{
              fontSize: '1.25rem',
              fontWeight: 'bold',
              color: ratedTracks.size > 0 ? getRatingColor(averageRating) : 'var(--text-secondary)',
              transition: 'color 0.3s ease'
            }}>
              {ratedTracks.size > 0 ? averageRating.toFixed(2) : '—'}
            </div>
          </div>
          <div style={{
            display: 'flex',
            gap: '0.5rem'
          }}>
            <button
              onClick={onClose}
              className="secondary"
              style={{ 
                padding: '0.4rem 0.875rem',
                fontSize: '0.8rem'
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || ratedTracks.size === 0}
              style={{ 
                padding: '0.4rem 0.875rem',
                fontSize: '0.8rem',
                opacity: (saving || ratedTracks.size === 0) ? 0.5 : 1,
                cursor: (saving || ratedTracks.size === 0) ? 'not-allowed' : 'pointer'
              }}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        <div style={{
          overflowX: 'auto',
          overflowY: 'auto',
          maxHeight: 'calc(85vh - 200px)'
        }}>
          {renderChart()}
        </div>
      </div>
  );
}

export default AdvancedRating;

