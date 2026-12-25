
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  fetchDeadLetterEvents,
  fetchDeadLetterAttempts,
  retryDeadLetterEvent,
} from '../api/dlq.js'
import LoadingState from '../components/ui/LoadingState.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

function formatStatus(status) {
  const labels = {
    success: 'Success',
    failure: 'Failure',
    timeout: 'Timeout',
  }

  return labels[status] || status
}

function DeadLetterQueuePage() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [expandedEventId, setExpandedEventId] = useState(null)
  const [attempts, setAttempts] = useState({})
  const [attemptErrors, setAttemptErrors] = useState({})
  const [loadingAttempts, setLoadingAttempts] = useState({})
  const [retryingId, setRetryingId] = useState(null)
  const [actionMessage, setActionMessage] = useState('')

  const loadEvents = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true)
    else setRefreshing(true)

    setError('')

    try {
      const data = await fetchDeadLetterEvents()
      setEvents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load dead-lettered events.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

useEffect(() => {
  let isCurrent = true

  fetchDeadLetterEvents()
    .then((data) => {
      if (isCurrent) {
        setEvents(Array.isArray(data) ? data : [])
      }
    })
    .catch((err) => {
      if (isCurrent) {
        setError(err.message || 'Failed to load dead-lettered events.')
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
}, [])

  const handleToggleAttempts = async (eventId) => {
    if (expandedEventId === eventId) {
      setExpandedEventId(null)
      return
    }

    setExpandedEventId(eventId)

    if (attempts[eventId]) return

    setLoadingAttempts((previous) => ({
      ...previous,
      [eventId]: true,
    }))

    setAttemptErrors((previous) => ({
      ...previous,
      [eventId]: '',
    }))

    try {
      const data = await fetchDeadLetterAttempts(eventId)
      setAttempts((previous) => ({
        ...previous,
        [eventId]: Array.isArray(data) ? data : [],
      }))
    } catch (err) {
      setAttemptErrors((previous) => ({
        ...previous,
        [eventId]: err.message || 'Failed to load delivery history.',
      }))
    } finally {
      setLoadingAttempts((previous) => ({
        ...previous,
        [eventId]: false,
      }))
    }
  }

  const handleRetry = async (event) => {
    const confirmed = window.confirm(
      `Retry ${event.eventId}? This will queue the existing event for another delivery cycle.`,
    )

    if (!confirmed) return

    setRetryingId(event._id)
    setActionMessage('')

    try {
      await retryDeadLetterEvent(event._id)
      setActionMessage(`Event ${event.eventId} has been queued for retry.`)

      setEvents((previous) =>
        previous.filter((item) => item._id !== event._id),
      )

      setExpandedEventId(null)
    } catch (err) {
      setActionMessage(err.message || 'Failed to retry event.')
    } finally {
      setRetryingId(null)
    }
  }

  if (loading) {
    return <LoadingState label="Loading dead-letter queue..." />
  }

  if (error && events.length === 0) {
    return <ErrorState message={error} onRetry={() => loadEvents()} />
  }

  return (
    <div className="page-content dlq-page">
      <div className="dlq-header">
        <div>
          <h1>Dead Letter Queue</h1>
          <p>
            Investigate failed events and recover them through manual retry.
          </p>
        </div>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => loadEvents(false)}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Refresh Queue'}
        </button>
      </div>

      <div className="dlq-summary panel">
        <div>
          <span className="field-hint">Dead-lettered events</span>
          <strong className="dlq-count">{events.length}</strong>
        </div>
        <p>
          These events exhausted their configured delivery attempts.
          Inspect their history before retrying.
        </p>
      </div>

      {actionMessage && (
        <div className="form-success" role="status">
          {actionMessage}
        </div>
      )}

      {error && (
        <ErrorState message={error} onRetry={() => loadEvents(false)} />
      )}

      {events.length === 0 ? (
        <EmptyState
          title="Dead letter queue is empty"
          description="No events have exhausted their delivery attempts. Failed events will appear here automatically."
        />
      ) : (
        <div className="dlq-event-list">
          {events.map((event) => (
            <article className="panel dlq-event-card" key={event._id}>
              <div className="dlq-event-header">
                <div>
                  <h2>{event.eventType}</h2>
                  <code>{event.eventId}</code>
                </div>

                <span className="status-badge status-badge--danger">
                  Dead Lettered
                </span>
              </div>

              <div className="event-metadata-grid">
                <div>
                  <span className="field-hint">Destination</span>
                  <strong>
                    {event.destinationId?.name || 'Unknown destination'}
                  </strong>
                </div>

                <div>
                  <span className="field-hint">Attempts</span>
                  <strong>
                    {event.attemptsMade} / {event.maxAttempts}
                  </strong>
                </div>

                <div>
                  <span className="field-hint">Last Updated</span>
                  <strong>{formatDate(event.updatedAt)}</strong>
                </div>
              </div>

              {event.lastError && (
                <div className="form-error dlq-last-error">
                  <strong>Last Error:</strong> {event.lastError}
                </div>
              )}

              <div className="dlq-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => handleToggleAttempts(event._id)}
                >
                  {expandedEventId === event._id
                    ? 'Hide Attempts'
                    : 'View Attempts'}
                </button>

                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => navigate(`/events/${event._id}`)}
                >
                  View Event
                </button>

                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => handleRetry(event)}
                  disabled={retryingId === event._id}
                >
                  {retryingId === event._id ? 'Retrying...' : 'Retry Event'}
                </button>
              </div>

              {expandedEventId === event._id && (
                <div className="dlq-attempt-history">
                  <h3>Delivery History</h3>

                  {loadingAttempts[event._id] ? (
                    <LoadingState label="Loading attempts..." />
                  ) : attemptErrors[event._id] ? (
                    <ErrorState
                      message={attemptErrors[event._id]}
                      onRetry={() => {
                        setAttempts((previous) => {
                          const next = { ...previous }
                          delete next[event._id]
                          return next
                        })
                        handleToggleAttempts(event._id)
                      }}
                    />
                  ) : (
                    (attempts[event._id] || []).map((attempt) => (
                      <div className="dlq-attempt-row" key={attempt._id}>
                        <div>
                          <strong>
                            Attempt #{attempt.attemptNumber}
                          </strong>
                          <span className="field-hint">
                            {formatDate(attempt.startedAt)}
                          </span>
                        </div>

                        <span
                          className={`status-badge status-badge--${
                            attempt.outcome === 'success'
                              ? 'success'
                              : 'danger'
                          }`}
                        >
                          {formatStatus(attempt.outcome)}
                        </span>

                        <div>
                          <span className="field-hint">Response</span>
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

                        {attempt.errorMessage && (
                          <p className="dlq-attempt-error">
                            {attempt.errorMessage}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default DeadLetterQueuePage
