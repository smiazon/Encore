import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUser } from '../utils/auth';
import { commentsAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';

function CommentsSection({ itemId, itemType }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const user = getUser();
  const navigate = useNavigate();

  useEffect(() => {
    fetchComments();
  }, [itemId, itemType]);

  const fetchComments = async () => {
    try {
      setLoading(true);
      const response = await commentsAPI.getComments(itemId, itemType);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    if (!newComment.trim()) {
      return;
    }

    try {
      setSubmitting(true);
      await commentsAPI.createComment(itemId, itemType, newComment);
      setNewComment('');
      await fetchComments();
    } catch (error) {
      console.error('Error creating comment:', error);
      alert('Error posting comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (comment) => {
    setEditingId(comment.id);
    setEditContent(comment.content);
  };

  const handleUpdate = async (commentId) => {
    if (!editContent.trim()) {
      setEditingId(null);
      return;
    }

    try {
      await commentsAPI.updateComment(commentId, editContent);
      setEditingId(null);
      setEditContent('');
      await fetchComments();
    } catch (error) {
      console.error('Error updating comment:', error);
      alert('Error updating comment. Please try again.');
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      await commentsAPI.deleteComment(commentId);
      await fetchComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      alert('Error deleting comment. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isOwnComment = (comment) => {
    return user && parseInt(user.id) === parseInt(comment.user_id);
  };

  return (
    <div style={{ 
      marginTop: '3rem', 
      padding: '2rem 0', 
      borderTop: '2px solid var(--border-color)'
    }}>
      <h2 style={{
        fontSize: '2rem',
        fontWeight: 'bold',
        marginBottom: '2rem',
        color: 'var(--text-primary)'
      }}>
        Comments ({comments.length})
      </h2>

      {/* Add Comment Form */}
      {user ? (
        <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            rows="4"
            style={{
              width: '100%',
              padding: '1rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              fontSize: '1rem',
              fontFamily: 'inherit',
              resize: 'vertical',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              marginBottom: '1rem'
            }}
          />
          <button
            type="submit"
            disabled={submitting || !newComment.trim()}
            style={{
              padding: '0.75rem 2rem',
              fontSize: '0.875rem'
            }}
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      ) : (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Please <a href="/login" style={{ color: 'var(--accent-green)' }}>login</a> to post a comment.
          </p>
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div style={{ 
          padding: '2rem', 
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          Loading comments...
        </div>
      ) : comments.length === 0 ? (
        <div style={{ 
          padding: '2rem', 
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          No comments yet. Be the first to comment!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="card"
              style={{
                padding: '1.5rem'
              }}
            >
              {editingId === comment.id ? (
                <div>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows="3"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '1rem',
                      fontFamily: 'inherit',
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      marginBottom: '0.75rem'
                    }}
                  />
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleUpdate(comment.id)}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setEditContent('');
                      }}
                      className="secondary"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'start', 
                    marginBottom: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <Link 
                        to={`/profile/${comment.user_id}`}
                        style={{ textDecoration: 'none', display: 'flex', gap: '0.75rem', alignItems: 'center' }}
                      >
                        {comment.avatar_url ? (
                          <img
                            src={comment.avatar_url.startsWith('http') ? comment.avatar_url : `http://localhost:3001${comment.avatar_url}`}
                            alt={comment.username}
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '2px solid var(--border-color)',
                              flexShrink: 0,
                              cursor: 'pointer',
                              transition: 'var(--transition)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.transform = 'scale(1.1)';
                              e.target.style.borderColor = 'var(--accent-green)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.transform = 'scale(1)';
                              e.target.style.borderColor = 'var(--border-color)';
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: 'var(--gradient-green)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.1rem',
                            fontWeight: 'bold',
                            color: 'var(--text-primary)',
                            flexShrink: 0,
                            cursor: 'pointer',
                            transition: 'var(--transition)'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.transform = 'scale(1.1)';
                            e.target.style.boxShadow = '0 0 10px rgba(29, 185, 84, 0.5)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.transform = 'scale(1)';
                            e.target.style.boxShadow = 'none';
                          }}
                          >
                            {comment.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <strong style={{ 
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            transition: 'var(--transition)'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.color = 'var(--accent-green)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.color = 'var(--text-primary)';
                          }}
                          >
                            {comment.username}
                          </strong>
                          <span style={{ 
                            marginLeft: '0.5rem', 
                            color: 'var(--text-tertiary)', 
                            fontSize: '0.875rem' 
                          }}>
                            {formatDate(comment.created_at)}
                            {comment.updated_at !== comment.created_at && ' (edited)'}
                          </span>
                        </div>
                      </Link>
                    </div>
                    {isOwnComment(comment) && (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleEdit(comment)}
                          className="secondary"
                          style={{
                            padding: '0.5rem 1rem',
                            fontSize: '0.875rem'
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(comment.id)}
                          className="danger"
                          style={{
                            padding: '0.5rem 1rem',
                            fontSize: '0.875rem'
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                  <div style={{ 
                    whiteSpace: 'pre-wrap', 
                    lineHeight: '1.6',
                    color: 'var(--text-secondary)'
                  }}>
                    {comment.content}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CommentsSection;

