import { Link } from 'react-router-dom';

const formatStatus = (status) => status.replace('-', ' ');

export default function TicketCard({ ticket }) {
  return (
    <li className="ticket-card">
      <Link to={`/tickets/${ticket._id}`} className="ticket-card-link">
        <div className="ticket-card-top">
          <span className={`status-badge ${ticket.status}`}>
            {formatStatus(ticket.status)}
          </span>
          <span className={`priority-badge priority-${ticket.priority}`}>
            {ticket.priority} priority
          </span>
        </div>
        <h3>{ticket.title}</h3>
        <p>{ticket.description || 'No description provided.'}</p>
        <div className="ticket-card-footer">
          <span>{ticket.assignedTo ? `Assigned to ${ticket.assignedTo.name}` : 'Unassigned'}</span>
          <span>View ticket →</span>
        </div>
      </Link>
    </li>
  );
}
