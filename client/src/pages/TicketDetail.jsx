import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import AdminTicketControls from '../components/AdminTicketControls';

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [users, setUsers] = useState([]);
  const [assignmentError, setAssignmentError] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);

  const fetchTicket = async () => {
    try {
      const res = await apiClient.get(`/tickets/${id}`);
      setTicket(res.data);
      setComments(res.data.comments || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await apiClient.get('/users');
      setUsers(res.data);
    } catch (err) {
      setAssignmentError(err.response?.data?.message || err.message || 'Failed to load users');
    }
  };

  const handleAssignmentChange = async (event) => {
    const assignedTo = event.target.value || null;
    setSavingAssignment(true);
    setAssignmentError('');
    try {
      const res = await apiClient.patch(`/tickets/${id}`, { assignedTo });
      setTicket(res.data);
    } catch (err) {
      setAssignmentError(err.response?.data?.message || err.message || 'Failed to assign ticket');
    } finally {
      setSavingAssignment(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    const content = comment.trim();
    if (!content) {
      setCommentError('Comment is required');
      return;
    }
    setSubmittingComment(true);
    setCommentError('');
    try {
      const res = await apiClient.post(`/tickets/${id}/comments`, { content });
      setComments(res.data);
      setComment('');
    } catch (err) {
      setCommentError(err.response?.data?.message || err.message || 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  useEffect(() => {
    if (id) fetchTicket();
    if (user?.role === 'admin') fetchUsers();
  }, [id, user?.role]);

  if (!id) {
    return <p>Invalid ticket ID</p>;
  }

  if (loading) return <p>Loading ticket...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!ticket) return <p>Ticket not found</p>;

  const isAdmin = user?.role === 'admin';
  const isCreator = user?.role === 'employee' && ticket.createdBy._id.toString() === user._id.toString();
  const canEdit = isAdmin || isCreator;
  const assignedToId = ticket.assignedTo?._id || ticket.assignedTo || '';
  const assignedToName = ticket.assignedTo?.name
    || users.find((item) => item._id === ticket.assignedTo)?.name
    || 'Unassigned';

  return (
    <div className="page ticket-detail">
      <button className="back-link" onClick={() => navigate('/tickets')}>← Back to tickets</button>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">Ticket details</span>
          <h1>{ticket.title}</h1>
          <div className="detail-badges">
            <span className={`status-badge ${ticket.status}`}>{ticket.status.replace('-', ' ')}</span>
            <span className={`priority-badge priority-${ticket.priority}`}>{ticket.priority} priority</span>
          </div>
        </div>
        {canEdit && (
          <button className="button-secondary" onClick={() => navigate(`/tickets/${id}/edit`)}>Edit ticket</button>
        )}
      </div>

      <div className="detail-grid">
        <article className="detail-card">
          <h2>Description</h2>
          <p>{ticket.description || 'No description provided.'}</p>
          <dl className="ticket-meta">
            <div><dt>Created by</dt><dd>{ticket.createdBy.name}</dd></div>
            <div><dt>Assigned to</dt><dd>{assignedToName}</dd></div>
          </dl>
        </article>

        <aside>
          {isAdmin && (
            <AdminTicketControls ticket={ticket} onUpdated={setTicket} />
          )}
          {isAdmin && (
            <section className="admin-controls" aria-labelledby="assign-ticket-title">
              <h3 id="assign-ticket-title">Assign to</h3>
              {assignmentError && <p className="error" role="alert">{assignmentError}</p>}
              <label htmlFor="assign-ticket">User</label>
              <select
                id="assign-ticket"
                value={assignedToId}
                onChange={handleAssignmentChange}
                disabled={savingAssignment}
              >
                <option value="">Unassigned</option>
                {users.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} ({item.email})
                  </option>
                ))}
              </select>
            </section>
          )}
        </aside>
      </div>

      <div className="comments-section detail-card">
        <h2>Comments</h2>
        {comments.length === 0 && <p className="muted">No comments yet.</p>}
        <ul className="comment-list">
          {comments.map((c, idx) => (
            <li key={c._id || idx}>
              <div className="comment-avatar">{c.author?.name?.[0]?.toUpperCase() || 'U'}</div>
              <div>
                <strong>{c.author?.name || 'User'}</strong>
                <p>{c.content}</p>
              </div>
            </li>
          ))}
        </ul>
        <form onSubmit={handleCommentSubmit}>
          {commentError && <p className="error" role="alert">{commentError}</p>}
          <label htmlFor="comment">Add a comment</label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write a helpful update..."
            disabled={submittingComment}
            rows="3"
            required
          />
          <button type="submit" disabled={submittingComment}>
            {submittingComment ? 'Adding...' : 'Add comment'}
          </button>
        </form>
      </div>
    </div>
  );
}