import { useState, useEffect } from 'react';
import { usersAPI } from '../utils/api';

function LeaderboardPage() {
  const [metric, setMetric] = useState('votes');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [metric]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getLeaderboard({ metric, limit: 50 });
      setLeaderboard(response.data.users);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMetricTitle = () => {
    switch (metric) {
      case 'votes':
        return 'Most Votes';
      case 'accuracy':
        return 'Highest Accuracy';
      case 'recent':
        return 'Most Active (Last 7 Days)';
      default:
        return 'Leaderboard';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div style={{ 
      padding: '3rem 2rem', 
      maxWidth: '1000px', 
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      background: 'var(--gradient-dark)'
    }}>
      <h1 style={{
        fontSize: '2.5rem',
        fontWeight: 'bold',
        marginBottom: '0.5rem',
        background: 'var(--gradient-purple)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        Leaderboard
      </h1>

      {/* Metric Selector */}
      <div style={{ marginTop: '1rem', marginBottom: '2rem' }}>
        <label style={{ marginRight: '1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>Rank by:</label>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          style={{ padding: '0.5rem 1rem', fontSize: '1rem' }}
        >
          <option value="votes">Total Votes</option>
          <option value="accuracy">Accuracy</option>
          <option value="recent">Recent Activity</option>
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading leaderboard...</div>
      ) : leaderboard.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No users found. Be the first to start comparing!</p>
        </div>
      ) : (
        <div>
          <h2 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>{getMetricTitle()}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {leaderboard.map((user, index) => (
              <div
                key={user.id}
                className="card"
                style={{
                  padding: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  border: index < 3 ? '2px solid var(--accent-green)' : undefined
                }}
              >
                {/* Rank */}
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    background: index === 0 ? 'var(--gradient-green)' : index === 1 ? 'var(--gradient-purple)' : index === 2 ? 'var(--gradient-blue)' : 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '1.25rem'
                  }}
                >
                  {index + 1}
                </div>

                {/* Avatar */}
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url.startsWith('http') ? user.avatar_url : `${user.avatar_url}`}
                    alt={user.username}
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid var(--border-color)',
                      flexShrink: 0
                    }}
                  />
                ) : (
                  <div style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    background: 'var(--gradient-green)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem',
                    fontWeight: 'bold',
                    color: 'var(--text-primary)',
                    flexShrink: 0
                  }}>
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}

                {/* Username */}
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{user.username}</strong>
                </div>

                {/* Metrics */}
                <div className="lb-stats" style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                  {metric === 'votes' && (
                    <>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', background: 'var(--gradient-blue)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                          {user.total_votes}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Total Votes</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          {user.album_votes} albums, {user.tour_votes} tours
                        </div>
                      </div>
                      {user.first_vote && (
                        <div style={{ textAlign: 'right', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                          <div>First: {formatDate(user.first_vote)}</div>
                          <div>Last: {formatDate(user.last_vote)}</div>
                        </div>
                      )}
                    </>
                  )}

                  {metric === 'accuracy' && (
                    <>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', background: 'var(--gradient-green)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                          {user.accuracy_percentage}%
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Accuracy</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          {user.correct_picks} / {user.total_votes} correct
                        </div>
                      </div>
                    </>
                  )}

                  {metric === 'recent' && (
                    <>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', background: 'var(--gradient-purple)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                          {user.recent_votes}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Votes (7 days)</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                          {user.active_days} active days
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default LeaderboardPage;

