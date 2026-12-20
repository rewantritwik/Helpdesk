import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';

export default function TicketEditPage() {
  const { id } = useParams();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchTicket = async () => {
    try {
      const res = await apiClient.get(`/tickets/${id}`);
      const ticket = res.data;
      setTitle(ticket.title);
      setDescription(ticket.description);
      setPriority(ticket.priority);
    } catch (err) {
      setError(err.message || 'Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchTicket();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    try {
      await apiClient.patch(`/tickets/${id}`, {
        title: title.trim(),
        description: description,
        priority,
      });
      navigate(`/tickets/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to update ticket');
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="page edit-ticket-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Update request</span>
          <h1>Edit ticket</h1>
          <p>Keep ticket information accurate and useful.</p>
        </div>
      </div>
      <form className="form-card" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="title">Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="4"
          />
        </div>
        <div>
          <label htmlFor="priority">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <button type="submit">Update Ticket</button>
      </form>
    </div>
  );
}