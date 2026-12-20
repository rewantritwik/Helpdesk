import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import TicketCard from '../components/TicketCard';

export default function TicketListPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  useEffect(() => {
    const fetchTickets = async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        if (priorityFilter) params.priority = priorityFilter;
        const res = await apiClient.get('/tickets', { params });
        setTickets(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load tickets');
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, [statusFilter, priorityFilter]);

  return (
    <div className="page ticket-list-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Support workspace</span>
          <h1>Tickets</h1>
          <p>Track requests, priorities, and resolution progress in one place.</p>
        </div>
        <button onClick={() => navigate('/tickets/create')}>Create ticket</button>
      </div>

      <div className="filter-panel">
        <div>
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in-progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <div>
          <label htmlFor="priority-filter">Priority</label>
          <select id="priority-filter" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      {loading && <div className="state-message">Loading tickets...</div>}
      {error && <div className="error state-message" role="alert">{error}</div>}
      {!loading && !error && tickets.length === 0 && (
        <div className="empty-state">
          <strong>No tickets found</strong>
          <p>Try changing the filters or create a new ticket.</p>
        </div>
      )}

      <ul className="ticket-grid">
        {tickets.map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}
      </ul>
    </div>
  );
}