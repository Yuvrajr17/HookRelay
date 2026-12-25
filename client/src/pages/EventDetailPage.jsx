
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  fetchEvent,
  fetchEventAttempts,
  replayEvent,
} from '../api/events.js'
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
  if (status === 'delivered' || status === 'success') return 'success'
  if (status === 'failed' || status === 'dead_lettered' || status === 'failure' || status === 'timeout') return 'danger'
  if (status === 'processing' || status === 'retry_scheduled') return 'warning'
  return 'neutral'
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [replaying, setReplaying] = useState(false)
  const [actionMessage, setActionMessage] = useState('')

  const loadEventDetails = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true)
    else setRefreshing(true)

    setError('')

    try {
      const [eventData, attemptData] = await Promise.all([
        fetchEvent(id),
        fetchEventAttempts(id),
      ])

      setEvent(eventData)
      setAttempts(Array.isArray(attemptData) ? attemptData : [])
    } catch (err) {
      setError(err.message || 'Failed to load event details.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [id])

 useEffect(() => {
  let isCurrent = true

  Promise.all([
    fetchEvent(id),
    fetchEventAttempts(id),
  ])
    .then(([eventData, attemptData]) => {
      if (isCurrent) {
        setEvent(eventData)
        setAttempts(Array.isArray(attemptData) ? attemptData : [])
      }
    })
    .catch((err) => {
      if (isCurrent) {
        setError(err.message || 'Failed to load event details.')
      }
    })
    .finally(() => {
      if (isCurrent) {
        setLoading(false)
      }
    })

  return () => {
    isCurrent = false
  }
}, [id])

  const handleReplay = async () => {
    const confirmed = window.confirm(
      'Replay this event? A new event will be created using the original payload.',
    )

    if (!confirmed) return

    setReplaying(true)
    setActionMessage('')

    try {
      const replayedEvent = await replayEvent(id)
      navigate(`/events/${replayedEvent._id}`)
    } catch (err) {
      setActionMessage(err.message || 'Failed to replay event.')
    } finally {
      setReplaying(false)
    }
  }

  if (loading) {
    return <LoadingState label="Loading event details..." />
  }

  if (error && !event) {
    return <ErrorState message={error} onRetry={() => loadEventDetails()} />
  }

  if (!event) return null

  return (
    <div className="page-content event-detail-page">
      <div className="event-detail-header">
        <div>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => navigate('/events')}
          >
            ← Back to Events
          </button>

          <h1>Event Details</h1>
          <p>Inspect the delivery lifecycle and individual attempts.</p>
        </div>

        <div className="event-detail-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => loadEventDetails(false)}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            className="button button-primary"
            onClick={handleReplay}
            disabled={replaying}
          >
            {replaying ? 'Replaying...' : 'Replay Event'}
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadEventDetails(false)} />}

      {actionMessage && (
        <div className="form-error" role="alert">{actionMessage}</div>
      )}

      <section className="panel event-overview">
        <div className="section-heading">
          <div>
            <h2>{event.eventType}</h2>
            <p>{event.eventId}</p>
          </div>

          <span className={`status-badge status-badge--${getStatusClass(event.status)}`}>
            {formatStatus(event.status)}
          </span>
        </div>

        <div className="event-metadata-grid">
          <div>
            <span className="field-hint">Destination</span>
            <strong>{event.destinationId?.name || 'Unknown destination'}</strong>
          </div>

          <div>
            <span className="field-hint">Attempts</span>
            <strong>{event.attemptsMade} / {event.maxAttempts}</strong>
          </div>

          <div>
            <span className="field-hint">Created At</span>
            <strong>{formatDate(event.createdAt)}</strong>
          </div>

          <div>
            <span className="field-hint">Delivered At</span>
            <strong>{formatDate(event.deliveredAt)}</strong>
          </div>

          <div>
            <span className="field-hint">Next Attempt</span>
            <strong>{formatDate(event.nextAttemptAt)}</strong>
          </div>

          <div>
            <span className="field-hint">Idempotency Key</span>
            <strong>{event.idempotencyKey || '—'}</strong>
          </div>
        </div>

        {event.lastError && (
          <div className="form-error event-last-error">
            <strong>Last Error:</strong> {event.lastError}
          </div>
        )}
      </section>

      <section className="panel event-payload-panel">
        <h2>Event Payload</h2>
        <pre className="json-viewer">
          {JSON.stringify(event.payload, null, 2)}
        </pre>
      </section>

      <section className="panel attempts-panel">
        <div className="section-heading">
          <div>
            <h2>Delivery Attempts</h2>
            <p>{attempts.length} recorded attempt(s)</p>
          </div>
        </div>

        {attempts.length === 0 ? (
          <p className="field-hint">
            No delivery attempts recorded yet. Refresh after the worker processes this event.
          </p>
        ) : (
          <div className="attempt-timeline">
            {attempts.map((attempt) => (
              <article className="attempt-card" key={attempt._id}>
                <div className="attempt-card-header">
                  <div>
                    <h3>Attempt #{attempt.attemptNumber}</h3>
                    <span className="field-hint">
                      {attempt.trigger === 'manual' ? 'Manual' : 'Automatic'} delivery
                    </span>
                  </div>

                  <span className={`status-badge status-badge--${getStatusClass(attempt.outcome)}`}>
                    {attempt.outcome}
                  </span>
                </div>

                <div className="event-metadata-grid">
                  <div>
                    <span className="field-hint">Started</span>
                    <strong>{formatDate(attempt.startedAt)}</strong>
                  </div>

                  <div>
                    <span className="field-hint">Completed</span>
                    <strong>{formatDate(attempt.completedAt)}</strong>
                  </div>

                  <div>
                    <span className="field-hint">Response Time</span>
                    <strong>
                      {attempt.responseTimeMs != null
                        ? `${attempt.responseTimeMs} ms`
                        : '—'}
                    </strong>
                  </div>

                  <div>
                    <span className="field-hint">Status Code</span>
                    <strong>{attempt.statusCode ?? '—'}</strong>
                  </div>
                </div>

                {attempt.errorMessage && (
                  <div className="form-error attempt-error">
                    {attempt.errorMessage}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default EventDetailPage
