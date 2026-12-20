import { useEffect, useState } from 'react';
import apiClient from '../api/client';

const STATUS_STEPS = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' }
];
const NEXT_STATUS = {
  open: 'in-progress',
  'in-progress': 'resolved'
};
const NEXT_LABEL = {
  'in-progress': 'Start progress',
  resolved: 'Resolve ticket'
};

export default function AdminTicketControls({ ticket, onUpdated }) {
  const [status, setStatus] = useState(ticket.status);
  const [error, setError] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    setStatus(ticket.status);
  }, [ticket.status]);

  const updateTicket = async (payload, setSaving) => {
    setSaving(true);
    setError('');
    try {
      const res = await apiClient.patch(`/tickets/${ticket._id}`, payload);
      onUpdated(res.data);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update ticket');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = () => {
    const nextStatus = NEXT_STATUS[status];
    if (!nextStatus) return;
    setStatus(nextStatus);
    updateTicket({ status: nextStatus }, setSavingStatus).then((success) => {
      if (!success) setStatus(ticket.status);
    });
  };

  return (
    <section className="admin-controls" aria-labelledby="admin-controls-title">
      <h3 id="admin-controls-title">Admin controls</h3>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="status-workflow" aria-label="Ticket status workflow">
        {STATUS_STEPS.map((step, index) => {
          const currentIndex = STATUS_STEPS.findIndex((item) => item.value === status);
          const state = index < currentIndex
            ? 'complete'
            : index === currentIndex
              ? 'current'
              : 'upcoming';

          return (
            <div className={`workflow-step ${state}`} key={step.value}>
              <span className="workflow-marker">{index < currentIndex ? '✓' : index + 1}</span>
              <span>{step.label}</span>
            </div>
          );
        })}
      </div>

      {NEXT_STATUS[status] && (
        <button
          className="workflow-action"
          type="button"
          onClick={handleStatusChange}
          disabled={savingStatus}
        >
          {savingStatus ? 'Updating...' : NEXT_LABEL[NEXT_STATUS[status]]}
        </button>
      )}
      {status === 'resolved' && (
        <p className="workflow-complete">This ticket has been resolved.</p>
      )}

    </section>
  );
}
