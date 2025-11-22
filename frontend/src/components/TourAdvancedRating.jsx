import { useState, useEffect } from 'react';
import { getUser } from '../utils/auth';
import { tourRatingsAPI } from '../utils/api';
import ArenaSeatSelection from './ArenaSeatSelection';
import SpiderRadarChart from './SpiderRadarChart';

const ASPECTS = [
  'Setlist Quality',
  'Energy/Performance',
  'Sound Quality',
  'Venue/Atmosphere',
  'Crowd Engagement',
  'Visuals/Stage Production'
];

function TourAdvancedRating({ tour, onClose = () => {}, readOnly = false, initialRatings = null, initialSeatSection = null }) {
  const user = getUser();
  const [step, setStep] = useState(1); // 1 = seat selection, 2 = rating
  const [seatSection, setSeatSection] = useState(initialSeatSection);
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load existing ratings on mount
  useEffect(() => {
    if (initialRatings && Object.keys(initialRatings).length > 0) {
      setRatings(initialRatings);
      if (initialSeatSection) {
        setSeatSection(initialSeatSection);
        setStep(2); // If we have ratings, go to step 2
      }
    } else if (!readOnly && user && tour?.id) {
      loadRatings();
    } else if (!readOnly && !initialRatings) {
      // Initialize ratings to 5 for all aspects
      const defaultRatings = {};
      ASPECTS.forEach(aspect => {
        defaultRatings[aspect] = 5;
      });
      setRatings(defaultRatings);
    }
  }, [tour?.id, readOnly]);

  const loadRatings = async () => {
    if (!user || !tour?.id || readOnly || (initialRatings && Object.keys(initialRatings).length > 0)) return;
    try {
      setLoading(true);
      const response = await tourRatingsAPI.getRatings(tour.id);
      if (response.data.ratings && Object.keys(response.data.ratings).length > 0) {
        // Convert from date_number format to aspect format
        // For now, we'll use the first rating's data
        const loadedRatings = response.data.ratings;
        // If we have saved ratings, convert them
        // For simplicity, we'll use the first date's ratings
        const firstDate = Object.keys(loadedRatings)[0];
        if (firstDate) {
          // For now, we'll need to restructure - but let's initialize to defaults
          const defaultRatings = {};
          ASPECTS.forEach(aspect => {
            defaultRatings[aspect] = 5;
          });
          setRatings(defaultRatings);
        }
        // Load seat section if available
        if (response.data.seat_section) {
          setSeatSection(response.data.seat_section);
          setStep(2);
        }
      } else {
        const defaultRatings = {};
        ASPECTS.forEach(aspect => {
          defaultRatings[aspect] = 5;
        });
        setRatings(defaultRatings);
      }
    } catch (error) {
      console.error('Error loading ratings:', error);
      const defaultRatings = {};
      ASPECTS.forEach(aspect => {
        defaultRatings[aspect] = 5;
      });
      setRatings(defaultRatings);
    } finally {
      setLoading(false);
    }
  };

  const handleSeatSelected = (section) => {
    setSeatSection(section);
    setStep(2); // Move to rating step
  };

  const handleRatingsChange = (newRatings) => {
    setRatings(newRatings);
  };

  const handleSave = async () => {
    if (!user || !tour?.id || !seatSection) return;
    
    // Check if at least one aspect has been rated (not default 5)
    const hasRatings = Object.values(ratings).some(rating => rating !== 5);
    if (!hasRatings) {
      alert('Please rate at least one aspect before saving.');
      return;
    }

    try {
      setSaving(true);
      // Save ratings directly as aspect names (API will convert to date_number format)
      await tourRatingsAPI.saveRatings(tour.id, ratings, seatSection);
      onClose();
    } catch (error) {
      console.error('Error saving ratings:', error);
      const errorMessage = error.response?.data?.details || error.response?.data?.error || error.message || 'Failed to save ratings. Please try again.';
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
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

  // If readOnly, show both components in a compact view
  if (readOnly) {
    return (
      <div style={{
        padding: '0'
      }}>
        {seatSection && (
          <div style={{
            marginBottom: '1rem',
            padding: '0.5rem 0.75rem',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            display: 'inline-block'
          }}>
            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', marginBottom: '0.125rem' }}>
              Seat Section
            </div>
            <div style={{
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-primary)'
            }}>
              {seatSection}
            </div>
          </div>
        )}
        <SpiderRadarChart 
          ratings={ratings} 
          onRatingsChange={handleRatingsChange}
          readOnly={true}
        />
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem',
      width: '100%'
    }}>
      {/* Step indicator */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '1rem',
        marginBottom: '0.5rem'
      }}>
        <div style={{
          padding: '0.5rem 1rem',
          background: step === 1 ? 'var(--gradient-purple)' : 'var(--bg-secondary)',
          borderRadius: 'var(--radius-full)',
          color: 'var(--text-primary)',
          fontSize: '0.9rem',
          fontWeight: 500
        }}>
          Step 1: Select Seat
        </div>
        <div style={{
          padding: '0.5rem 1rem',
          background: step === 2 ? 'var(--gradient-purple)' : 'var(--bg-secondary)',
          borderRadius: 'var(--radius-full)',
          color: 'var(--text-primary)',
          fontSize: '0.9rem',
          fontWeight: 500
        }}>
          Step 2: Rate Aspects
        </div>
      </div>

      {/* Step 1: Seat Selection */}
      {step === 1 && (
        <div>
          <ArenaSeatSelection 
            onSeatSelected={handleSeatSelected}
            selectedSection={seatSection}
          />
        </div>
      )}

      {/* Step 2: Rating */}
      {step === 2 && (
        <div>
          {seatSection && (
            <div style={{
              marginBottom: '1rem',
              padding: '0.75rem 1rem',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  Selected Seat
                </div>
                <div style={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)'
                }}>
                  {seatSection}
                </div>
              </div>
              <button
                onClick={() => setStep(1)}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--bg-hover)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                Change
              </button>
            </div>
          )}
          
          <SpiderRadarChart 
            ratings={ratings} 
            onRatingsChange={handleRatingsChange}
            readOnly={false}
          />
        </div>
      )}

      {/* Action buttons */}
      <div style={{
        display: 'flex',
        gap: '0.75rem',
        justifyContent: 'flex-end',
        alignItems: 'center',
        flexWrap: 'wrap',
        marginTop: '1rem'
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
        {step === 2 && (
          <button
            onClick={handleSave}
            disabled={saving || !seatSection}
            style={{ 
              padding: '0.4rem 0.875rem',
              fontSize: '0.8rem',
              opacity: (saving || !seatSection) ? 0.5 : 1,
              cursor: (saving || !seatSection) ? 'not-allowed' : 'pointer'
            }}
          >
            {saving ? 'Saving...' : 'Save Rating'}
          </button>
        )}
      </div>
    </div>
  );
}

export default TourAdvancedRating;
