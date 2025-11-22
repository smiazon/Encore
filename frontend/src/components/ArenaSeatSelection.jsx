import { useState, useRef } from 'react';

function ArenaSeatSelection({ onSeatSelected, selectedSection: initialSection = null }) {
  const [selectedSection, setSelectedSection] = useState(initialSection);
  const [hoveredSection, setHoveredSection] = useState(null);
  const svgRef = useRef(null);
  
  const arenaWidth = 700;
  const arenaHeight = 500;
  const centerX = arenaWidth / 2;
  const centerY = arenaHeight / 2;
  
  // Floor and Stage dimensions
  const floorWidth = 180;
  const floorHeight = 100;
  const stageWidth = 80;
  const stageHeight = 120;
  const floorX = centerX - 120; // Positioned center-left
  const floorY = centerY - floorHeight / 2;
  const stageX = centerX - 20; // To the right of floor
  const stageY = centerY - stageHeight / 2;
  
  // Define zones for the arena (oval/elliptical shape)
  // Based on the image: Floor, Lower Bowl (100s), Upper Bowl (200s/300s), Nosebleeds (400s)
  const zones = [
    {
      name: 'Floor',
      type: 'floor',
      color: 'rgba(139, 92, 246, 0.4)', // Dark purple
      hoverColor: 'rgba(139, 92, 246, 0.6)'
    },
    {
      name: 'Lower Bowl',
      type: 'oval',
      innerRadiusX: 140,
      innerRadiusY: 100,
      outerRadiusX: 200,
      outerRadiusY: 150,
      color: 'rgba(239, 68, 68, 0.3)', // Red
      hoverColor: 'rgba(239, 68, 68, 0.5)'
    },
    {
      name: 'Upper Bowl',
      type: 'oval',
      innerRadiusX: 200,
      innerRadiusY: 150,
      outerRadiusX: 260,
      outerRadiusY: 200,
      color: 'rgba(59, 130, 246, 0.3)', // Blue
      hoverColor: 'rgba(59, 130, 246, 0.5)'
    },
    {
      name: 'Nosebleeds',
      type: 'oval',
      innerRadiusX: 260,
      innerRadiusY: 200,
      outerRadiusX: 320,
      outerRadiusY: 240,
      color: 'rgba(168, 85, 247, 0.3)', // Purple
      hoverColor: 'rgba(168, 85, 247, 0.5)'
    }
  ];

  // Create oval/elliptical path for seating tiers
  const createOvalPath = (innerRadiusX, innerRadiusY, outerRadiusX, outerRadiusY) => {
    // Create outer ellipse
    const outerPath = `M ${centerX} ${centerY - outerRadiusY}
      A ${outerRadiusX} ${outerRadiusY} 0 0 1 ${centerX + outerRadiusX} ${centerY}
      A ${outerRadiusX} ${outerRadiusY} 0 0 1 ${centerX} ${centerY + outerRadiusY}
      A ${outerRadiusX} ${outerRadiusY} 0 0 1 ${centerX - outerRadiusX} ${centerY}
      A ${outerRadiusX} ${outerRadiusY} 0 0 1 ${centerX} ${centerY - outerRadiusY} Z`;
    
    // Create inner ellipse (to cut out)
    const innerPath = `M ${centerX} ${centerY - innerRadiusY}
      A ${innerRadiusX} ${innerRadiusY} 0 0 0 ${centerX + innerRadiusX} ${centerY}
      A ${innerRadiusX} ${innerRadiusY} 0 0 0 ${centerX} ${centerY + innerRadiusY}
      A ${innerRadiusX} ${innerRadiusY} 0 0 0 ${centerX - innerRadiusX} ${centerY}
      A ${innerRadiusX} ${innerRadiusY} 0 0 0 ${centerX} ${centerY - innerRadiusY} Z`;
    
    return { outerPath, innerPath };
  };

  const handleZoneClick = (zoneName) => {
    setSelectedSection(zoneName);
    if (onSeatSelected) {
      onSeatSelected(zoneName);
    }
  };

  const detectZone = (x, y) => {
    // Check if point is in Floor area
    if (x >= floorX && x <= floorX + floorWidth && 
        y >= floorY && y <= floorY + floorHeight) {
      return 'Floor';
    }
    
    // Check if point is in Stage area (don't allow selection)
    if (x >= stageX && x <= stageX + stageWidth && 
        y >= stageY && y <= stageY + stageHeight) {
      return null;
    }
    
    // Calculate relative position from center
    const relX = x - centerX;
    const relY = y - centerY;
    
    // Calculate distance using elliptical formula
    // For each zone, check if point is within the oval ring
    for (const zone of zones) {
      if (zone.type === 'oval') {
        // Check if point is outside inner ellipse and inside outer ellipse
        const innerDist = (relX * relX) / (zone.innerRadiusX * zone.innerRadiusX) + 
                         (relY * relY) / (zone.innerRadiusY * zone.innerRadiusY);
        const outerDist = (relX * relX) / (zone.outerRadiusX * zone.outerRadiusX) + 
                         (relY * relY) / (zone.outerRadiusY * zone.outerRadiusY);
        
        if (innerDist >= 1 && outerDist <= 1) {
          return zone.name;
        }
      }
    }
    
    return null;
  };

  const handleMouseMove = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const detectedZone = detectZone(x, y);
    setHoveredSection(detectedZone);
  };

  const handleSvgClick = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const detectedZone = detectZone(x, y);
    if (detectedZone) {
      handleZoneClick(detectedZone);
    }
  };

  const handleZoneMouseEnter = (zoneName) => {
    setHoveredSection(zoneName);
  };

  const handleZoneMouseLeave = () => {
    setHoveredSection(null);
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
        color: 'var(--text-primary)',
        fontSize: '1.1rem',
        fontWeight: 500,
        marginBottom: '0.5rem'
      }}>
        Click on the arena to select where you were sitting
      </div>
      
      <div style={{ position: 'relative' }}>
        <svg
          ref={svgRef}
          width={arenaWidth}
          height={arenaHeight}
          style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border-color)',
            cursor: 'crosshair'
          }}
          onMouseMove={handleMouseMove}
          onClick={handleSvgClick}
        >
          {/* Draw seating tiers from outer to inner (so inner zones appear on top) */}
          {zones.slice().reverse().map((zone) => {
            const isSelected = selectedSection === zone.name;
            const isHovered = hoveredSection === zone.name;
            const fillColor = isSelected 
              ? zone.hoverColor 
              : isHovered 
                ? zone.hoverColor 
                : zone.color;
            
            if (zone.type === 'floor') {
              // Floor area
              return (
                <g key={zone.name}>
                  <rect
                    x={floorX}
                    y={floorY}
                    width={floorWidth}
                    height={floorHeight}
                    fill={fillColor}
                    stroke={isSelected ? 'var(--text-primary)' : 'var(--border-color)'}
                    strokeWidth={isSelected ? 3 : 1}
                    rx={8}
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => handleZoneClick(zone.name)}
                    onMouseEnter={() => handleZoneMouseEnter(zone.name)}
                    onMouseLeave={handleZoneMouseLeave}
                  />
                  <text
                    x={floorX + floorWidth / 2}
                    y={floorY + floorHeight / 2}
                    fill="var(--text-primary)"
                    fontSize="16"
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    style={{ pointerEvents: 'none' }}
                  >
                    FLOOR
                  </text>
                  {(isHovered || isSelected) && (
                    <text
                      x={floorX + floorWidth / 2}
                      y={floorY - 10}
                      fill="var(--text-primary)"
                      fontSize="14"
                      fontWeight="600"
                      textAnchor="middle"
                      style={{ pointerEvents: 'none' }}
                    >
                      {zone.name}
                    </text>
                  )}
                </g>
              );
            } else {
              // Oval seating tier
              const { outerPath, innerPath } = createOvalPath(
                zone.innerRadiusX, zone.innerRadiusY,
                zone.outerRadiusX, zone.outerRadiusY
              );
              
              return (
                <g key={zone.name}>
                  <defs>
                    <clipPath id={`clip-${zone.name}`}>
                      <path d={outerPath} />
                    </clipPath>
                    <mask id={`mask-${zone.name}`}>
                      <path d={outerPath} fill="white" />
                      <path d={innerPath} fill="black" />
                    </mask>
                  </defs>
                  
                  {/* Draw the oval ring using mask */}
                  <path
                    d={outerPath}
                    fill={fillColor}
                    stroke={isSelected ? 'var(--text-primary)' : 'var(--border-color)'}
                    strokeWidth={isSelected ? 3 : 1}
                    mask={`url(#mask-${zone.name})`}
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => handleZoneClick(zone.name)}
                    onMouseEnter={() => handleZoneMouseEnter(zone.name)}
                    onMouseLeave={handleZoneMouseLeave}
                  />
                  
                  {/* Zone label */}
                  {(isHovered || isSelected) && (
                    <text
                      x={centerX + zone.outerRadiusX * 0.6}
                      y={centerY}
                      fill="var(--text-primary)"
                      fontSize="16"
                      fontWeight="bold"
                      textAnchor="middle"
                      style={{ pointerEvents: 'none' }}
                    >
                      {zone.name}
                    </text>
                  )}
                </g>
              );
            }
          })}

          {/* Stage area */}
          <rect
            x={stageX}
            y={stageY}
            width={stageWidth}
            height={stageHeight}
            fill="var(--gradient-purple)"
            opacity={0.7}
            rx={8}
            style={{ pointerEvents: 'none' }}
          />
          <text
            x={stageX + stageWidth / 2}
            y={stageY + stageHeight / 2}
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            dominantBaseline="middle"
            style={{ pointerEvents: 'none' }}
          >
            STAGE
          </text>
          
          {/* Stage spotlights */}
          {[0, 1, 2, 3].map((i) => (
            <line
              key={i}
              x1={stageX}
              y1={stageY + 20 + (i * 30)}
              x2={stageX - 15}
              y2={stageY + 20 + (i * 30)}
              stroke="var(--text-primary)"
              strokeWidth="2"
              opacity={0.6}
              style={{ pointerEvents: 'none' }}
            />
          ))}
        </svg>
        
        {/* Hover/Selection feedback */}
        {(hoveredSection || selectedSection) && (
          <div style={{
            position: 'absolute',
            bottom: '-3rem',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '0.5rem 1rem',
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            fontSize: '0.9rem',
            fontWeight: 500,
            whiteSpace: 'nowrap'
          }}>
            {selectedSection ? `Selected: ${selectedSection}` : `Hovering: ${hoveredSection}`}
          </div>
        )}
      </div>

      {selectedSection && (
        <button
          onClick={() => onSeatSelected && onSeatSelected(selectedSection)}
          style={{
            padding: '0.75rem 2rem',
            background: 'var(--gradient-purple)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            color: 'var(--text-primary)',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'var(--transition)'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = 'none';
          }}
        >
          Confirm: {selectedSection}
        </button>
      )}
    </div>
  );
}

export default ArenaSeatSelection;
