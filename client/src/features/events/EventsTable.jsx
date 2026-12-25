
import { useNavigate } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState.jsx'

function formatStatus(status) {
  const labels = {
    queued: 'Queued',
    processing: 'Processing',
    retry_scheduled: 'Retry Scheduled',
    delivered: 'Delivered',
    failed: 'Failed',
    dead_lettered: 'Dead Lettered',
  }

  return labels[status] || status
}

function getStatusClass(status) {
  if (status === 'delivered') return 'success'
  if (status === 'dead_lettered' || status === 'failed') return 'danger'
  if (status === 'retry_scheduled' || status === 'processing') return 'warning'
  return 'neutral'
}

function EventsTable({ events }) {
  const navigate = useNavigate()

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="Create your first event to see its delivery lifecycle here."
      />
    )
  }

  return (
    <div className="table-wrapper panel">
      <table className="event-table">
        <thead>
          <tr>
            <th>Event ID</th>
            <th>Event Type</th>
            <th>Destination</th>
            <th>Status</th>
            <th>Attempts</th>
            <th>Created</th>
          </tr>
        </thead>

        <tbody>
          {events.map((event) => (
            <tr key={event._id}>
              <td>
                <button
                  type="button"
                  className="event-id-link"
                  onClick={() => navigate(`/events/${event._id}`)}
                >
                  {event.eventId}
                </button>
              </td>

              <td>{event.eventType}</td>

              <td>{event.destinationId?.name || 'Unknown destination'}</td>

              <td>
                <span className={`status-badge status-badge--${getStatusClass(event.status)}`}>
                  {formatStatus(event.status)}
                </span>
              </td>

              <td>{event.attemptsMade} / {event.maxAttempts}</td>

              <td>
                {event.createdAt
                  ? new Date(event.createdAt).toLocaleString()
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default EventsTable
