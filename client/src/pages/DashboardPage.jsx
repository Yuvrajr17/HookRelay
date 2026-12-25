
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchEvents } from '../api/events.js'
import { fetchDestinations } from '../api/destinations.js'
import { fetchDeadLetterEvents } from '../api/dlq.js'
import LoadingState from '../components/ui/LoadingState.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'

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
  if (status === 'failed' || status === 'dead_lettered') return 'danger'
  if (status === 'processing' || status === 'retry_scheduled') return 'warning'
  return 'neutral'
}

function DashboardPage() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [destinations, setDestinations] = useState([])
  const [dlqEvents, setDlqEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true)
    else setRefreshing(true)

    setError('')

    try {
      const [eventData, destinationData, dlqData] = await Promise.all([
        fetchEvents(),
        fetchDestinations(),
        fetchDeadLetterEvents(),
      ])

      setEvents(Array.isArray(eventData) ? eventData : [])
      setDestinations(Array.isArray(destinationData) ? destinationData : [])
      setDlqEvents(Array.isArray(dlqData) ? dlqData : [])
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let isCurrent = true

    Promise.all([
      fetchEvents(),
      fetchDestinations(),
      fetchDeadLetterEvents(),
    ])
      .then(([eventData, destinationData, dlqData]) => {
        if (!isCurrent) return

        setEvents(Array.isArray(eventData) ? eventData : [])
        setDestinations(Array.isArray(destinationData) ? destinationData : [])
        setDlqEvents(Array.isArray(dlqData) ? dlqData : [])
      })
      .catch((err) => {
        if (isCurrent) {
          setError(err.message || 'Failed to load dashboard data.')
        }
      })
      .finally(() => {
        if (isCurrent) setLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [])

  const metrics = useMemo(() => {
    const delivered = events.filter((event) => event.status === 'delivered').length
    const pending = events.filter((event) =>
      ['queued', 'processing', 'retry_scheduled'].includes(event.status),
    ).length
    const failed = events.filter((event) => event.status === 'failed').length
    const total = events.length

    return {
      total,
      delivered,
      pending,
      failed,
      deadLettered: dlqEvents.length,
      successRate: total > 0
        ? ((delivered / total) * 100).toFixed(1)
        : '0.0',
      enabledDestinations: destinations.filter((destination) => destination.isEnabled).length,
      totalDestinations: destinations.length,
    }
  }, [events, destinations, dlqEvents])

  if (loading) {
    return <LoadingState label="Loading delivery overview..." />
  }

  if (error && events.length === 0 && destinations.length === 0) {
    return <ErrorState message={error} onRetry={() => loadDashboard()} />
  }

  return (
    <div className="page-content dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1>Delivery Overview</h1>
          <p>Monitor webhook deliveries, destination health and recovery activity.</p>
        </div>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => loadDashboard(false)}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Refresh Dashboard'}
        </button>
      </div>

      {error && (
        <ErrorState message={error} onRetry={() => loadDashboard(false)} />
      )}

      <section className="dashboard-metrics">
        <article className="panel metric-card">
          <span className="field-hint">Total Events</span>
          <strong>{metrics.total}</strong>
          <span className="metric-caption">Latest {metrics.total} events</span>
        </article>

        <article className="panel metric-card">
          <span className="field-hint">Delivered</span>
          <strong className="metric-success">{metrics.delivered}</strong>
          <span className="metric-caption">Successfully delivered</span>
        </article>

        <article className="panel metric-card">
          <span className="field-hint">Pending</span>
          <strong className="metric-warning">{metrics.pending}</strong>
          <span className="metric-caption">Awaiting delivery or retry</span>
        </article>

        <article className="panel metric-card">
          <span className="field-hint">Dead Lettered</span>
          <strong className="metric-danger">{metrics.deadLettered}</strong>
          <span className="metric-caption">Require manual recovery</span>
        </article>
      </section>

      <section className="dashboard-secondary-grid">
        <article className="panel dashboard-stat-panel">
          <h2>Delivery Success Rate</h2>
          <strong className="success-rate">{metrics.successRate}%</strong>
          <p>Delivered events divided by the latest {metrics.total} events.</p>
        </article>

        <article className="panel dashboard-stat-panel">
          <h2>Destination Health</h2>
          <strong>{metrics.enabledDestinations} / {metrics.totalDestinations}</strong>
          <p>Enabled destinations</p>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => navigate('/destinations')}
          >
            Manage Destinations
          </button>
        </article>
      </section>

      <section className="panel dashboard-recent-panel">
        <div className="section-heading">
          <div>
            <h2>Recent Events</h2>
            <p>Latest webhook delivery activity.</p>
          </div>

          <button
            type="button"
            className="button button-secondary"
            onClick={() => navigate('/events')}
          >
            View All Events
          </button>
        </div>

        {events.length === 0 ? (
          <p className="field-hint">No events available yet. Create your first event.</p>
        ) : (
          <div className="table-wrapper">
            <table className="event-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Event Type</th>
                  <th>Destination</th>
                  <th>Status</th>
                  <th>Attempts</th>
                </tr>
              </thead>

              <tbody>
                {events.slice(0, 6).map((event) => (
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
                    <td>{event.destinationId?.name || 'Unknown'}</td>
                    <td>
                      <span className={`status-badge status-badge--${getStatusClass(event.status)}`}>
                        {formatStatus(event.status)}
                      </span>
                    </td>
                    <td>{event.attemptsMade} / {event.maxAttempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="dashboard-quick-actions">
        <button
          type="button"
          className="button button-primary"
          onClick={() => navigate('/events')}
        >
          Create Event
        </button>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => navigate('/dlq')}
        >
          Inspect Dead Letter Queue ({metrics.deadLettered})
        </button>
      </section>
    </div>
  )
}

export default DashboardPage
