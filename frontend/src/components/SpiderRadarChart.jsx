import { useState, useRef, useEffect, useCallback } from 'react';

const ASPECTS = [
  'Setlist Quality',
  'Energy/Performance',
  'Sound Quality',
  'Venue/Atmosphere',
  'Crowd Engagement',
  'Visuals/Stage Production'
];

function SpiderRadarChart({ ratings: initialRatings = {}, onRatingsChange, readOnly = false }) {
  const [ratings, setRatings] = useState(initialRatings);
  const [hoveredAspect, setHoveredAspect] = useState(null);
  const svgRef = useRef(null);
  const [isDragging, setIsDragging] = useState(null);

  const chartSize = 400;
  const padding = 100; // Extra space for labels
  const svgSize = chartSize + (padding * 2);
  const centerX = svgSize / 2;
  const centerY = svgSize / 2;
  const radius = 150;
  const numAspects = ASPECTS.length;
  const angleStep = (2 * Math.PI) / numAspects;

  // Initialize ratings to 5 if not set
  useEffect(() => {
    const updated = { ...ratings };
    let changed = false;
    ASPECTS.forEach((aspect, index) => {
      if (updated[aspect] === undefined) {
        updated[aspect] = 5;
        changed = true;
      }
    });
    if (changed) {
      setRatings(updated);
      if (onRatingsChange) {
        onRatingsChange(updated);
      }
    }
  }, []);

  const getAspectPosition = (index, rating = 5) => {
    const angle = (index * angleStep) - (Math.PI / 2); // Start from top
    const normalizedRating = Math.max(0, Math.min(10, rating)) / 10;
    const distance = radius * normalizedRating;
    return {
      x: centerX + distance * Math.cos(angle),
      y: centerY + distance * Math.sin(angle),
      angle
    };
  };

  const getAspectLabelPosition = (index) => {
    const angle = (index * angleStep) - (Math.PI / 2);
    const labelDistance = radius + 40;
    return {
      x: centerX + labelDistance * Math.cos(angle),
      y: centerY + labelDistance * Math.sin(angle),
      angle
    };
  };

  const getPointFromMouse = (e) => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Calculate relative position from center
    const relX = mouseX - centerX;
    const relY = mouseY - centerY;
    const distance = Math.sqrt(relX * relX + relY * relY);
    const angle = Math.atan2(relY, relX) + (Math.PI / 2);
    
    // Normalize angle to 0-2π
    let normalizedAngle = angle < 0 ? angle + 2 * Math.PI : angle;
    
    // Find which aspect this is closest to
    let closestIndex = 0;
    let minAngleDiff = Infinity;
    
    for (let i = 0; i < numAspects; i++) {
      const aspectAngle = i * angleStep;
      let diff = Math.abs(normalizedAngle - aspectAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      
      if (diff < minAngleDiff) {
        minAngleDiff = diff;
        closestIndex = i;
      }
    }
    
    // Calculate rating based on distance (0-10 scale)
    const normalizedDistance = Math.min(1, distance / radius);
    const rating = normalizedDistance * 10;
    
    return { aspectIndex: closestIndex, rating: Math.max(0, Math.min(10, rating)) };
  };

  const handleMouseDown = (e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    const point = getPointFromMouse(e);
    if (point) {
      const aspect = ASPECTS[point.aspectIndex];
      setRatings(prev => {
        const updated = { ...prev, [aspect]: point.rating };
        if (onRatingsChange) {
          onRatingsChange(updated);
        }
        return updated;
      });
      setIsDragging(point.aspectIndex);
    }
  };

  const handleCircleMouseDown = (aspectIndex, e) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(aspectIndex);
  };

  const handleMouseMove = useCallback((e) => {
    if (isDragging !== null && !readOnly) {
      // When dragging, calculate rating based on distance from center along the dragged aspect's axis
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      const relX = mouseX - centerX;
      const relY = mouseY - centerY;
      const distance = Math.sqrt(relX * relX + relY * relY);
      
      // Calculate rating based on distance (0-10 scale)
      const normalizedDistance = Math.min(1, distance / radius);
      const rating = normalizedDistance * 10;
      
      const aspect = ASPECTS[isDragging];
      setRatings(prev => {
        const updated = { ...prev, [aspect]: Math.max(0, Math.min(10, rating)) };
        if (onRatingsChange) {
          onRatingsChange(updated);
        }
        return updated;
      });
    } else if (!readOnly && isDragging === null) {
      // Show hover feedback only when not dragging
      const point = getPointFromMouse(e);
      if (point && point.aspectIndex !== null) {
        setHoveredAspect(point.aspectIndex);
      } else {
        setHoveredAspect(null);
      }
    }
  }, [isDragging, readOnly, onRatingsChange]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
  }, []);

  useEffect(() => {
    if (isDragging !== null && !readOnly) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, readOnly, handleMouseMove, handleMouseUp]);

  const interpolateColor = (rating) => {
    const clampedRating = Math.max(0, Math.min(10, rating));
    const colors = [
      { pos: 0, r: 239, g: 68, b: 68 },
      { pos: 2.5, r: 249, g: 115, b: 22 },
      { pos: 5.0, r: 234, g: 179, b: 8 },
      { pos: 7.5, r: 34, g: 197, b: 94 },
      { pos: 10, r: 22, g: 163, b: 74 }
    ];

    let color1 = colors[0];
    let color2 = colors[colors.length - 1];
    
    for (let i = 0; i < colors.length - 1; i++) {
      if (clampedRating >= colors[i].pos && clampedRating <= colors[i + 1].pos) {
        color1 = colors[i];
        color2 = colors[i + 1];
        break;
      }
    }

    const range = color2.pos - color1.pos;
    const ratio = range > 0 ? (clampedRating - color1.pos) / range : 0;
    
    const r = Math.round(color1.r + (color2.r - color1.r) * ratio);
    const g = Math.round(color1.g + (color2.g - color1.g) * ratio);
    const b = Math.round(color1.b + (color2.b - color1.b) * ratio);
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  // Calculate average rating
  const averageRating = Object.values(ratings).reduce((sum, rating) => sum + (rating || 0), 0) / ASPECTS.length;

  // Generate path for the filled area
  const getPolygonPath = () => {
    const points = ASPECTS.map((aspect, index) => {
      const rating = ratings[aspect] || 5;
      const pos = getAspectPosition(index, rating);
      return `${pos.x},${pos.y}`;
    });
    return `M ${points.join(' L ')} Z`;
  };

  // Get average color for the polygon
  const getPolygonColor = () => {
    const avgRating = averageRating;
    return interpolateColor(avgRating);
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '1.5rem',
      padding: '1.5rem'
    }}>
      <div style={{
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <svg
          ref={svgRef}
          width={svgSize}
          height={svgSize}
          style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border-color)',
            cursor: readOnly ? 'default' : 'crosshair'
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
        >
          {/* Grid circles (concentric) */}
          {[0.2, 0.4, 0.6, 0.8, 1.0].map((scale, i) => (
            <circle
              key={i}
              cx={centerX}
              cy={centerY}
              r={radius * scale}
              fill="none"
              stroke="var(--border-color)"
              strokeWidth="1"
              strokeDasharray={i === 4 ? "0" : "5,5"}
              opacity={0.3}
            />
          ))}

          {/* Axis lines */}
          {ASPECTS.map((aspect, index) => {
            const labelPos = getAspectLabelPosition(index);
            const axisEnd = getAspectPosition(index, 10);
            return (
              <g key={aspect}>
                <line
                  x1={centerX}
                  y1={centerY}
                  x2={axisEnd.x}
                  y2={axisEnd.y}
                  stroke="var(--border-color)"
                  strokeWidth="1"
                  opacity={0.3}
                />
                {/* Aspect labels */}
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fill="var(--text-primary)"
                  fontSize="12"
                  fontWeight="500"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  style={{ pointerEvents: 'none' }}
                >
                  {aspect}
                </text>
                {/* Rating labels on axis */}
                {[2, 4, 6, 8, 10].map(level => {
                  const pos = getAspectPosition(index, level);
                  return (
                    <text
                      key={level}
                      x={pos.x + (labelPos.x - centerX > 0 ? 15 : -15)}
                      y={pos.y + 5}
                      fill="var(--text-secondary)"
                      fontSize="10"
                      textAnchor={labelPos.x > centerX ? "start" : "end"}
                      style={{ pointerEvents: 'none' }}
                    >
                      {level}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {/* Filled polygon area */}
          <path
            d={getPolygonPath()}
            fill={getPolygonColor()}
            fillOpacity="0.3"
            stroke={getPolygonColor()}
            strokeWidth="2"
          />

          {/* Data points and lines */}
          {ASPECTS.map((aspect, index) => {
            const rating = ratings[aspect] || 5;
            const pos = getAspectPosition(index, rating);
            const isHovered = hoveredAspect === index;
            const isActive = isDragging === index;
            const color = interpolateColor(rating);

            return (
              <g key={aspect}>
                {/* Line from center to point */}
                <line
                  x1={centerX}
                  y1={centerY}
                  x2={pos.x}
                  y2={pos.y}
                  stroke={color}
                  strokeWidth="2"
                  opacity="0.6"
                />
                {/* Data point */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isHovered || isActive ? 8 : 6}
                  fill={color}
                  stroke="var(--text-primary)"
                  strokeWidth={isHovered || isActive ? 2 : 1}
                  cursor={readOnly ? "default" : "pointer"}
                  style={{ transition: isActive ? 'none' : 'all 0.2s ease' }}
                  onMouseDown={(e) => handleCircleMouseDown(index, e)}
                />
                {/* Rating value on hover */}
                {(isHovered || isActive) && (
                  <text
                    x={pos.x}
                    y={pos.y - 15}
                    fill={color}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    style={{ pointerEvents: 'none' }}
                  >
                    {rating.toFixed(1)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Center point */}
          <circle
            cx={centerX}
            cy={centerY}
            r={4}
            fill="var(--text-secondary)"
            opacity={0.5}
          />
        </svg>
      </div>

      {/* Overall rating display */}
      <div style={{
        padding: '0.75rem 1.5rem',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)'
      }}>
        <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
          Overall Rating
        </div>
        <div style={{
          fontSize: '1.5rem',
          fontWeight: 'bold',
          color: interpolateColor(averageRating),
          transition: 'color 0.3s ease'
        }}>
          {averageRating.toFixed(2)} / 10
        </div>
      </div>
    </div>
  );
}

export default SpiderRadarChart;

