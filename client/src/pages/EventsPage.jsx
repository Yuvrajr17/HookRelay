
import { useCallback, useEffect, useState } from 'react'
import { fetchEvents } from '../api/events.js'
import { fetchDestinations } from '../api/destinations.js'
import EventsTable from '../features/events/EventsTable.jsx'
import EventsForm from '../features/events/EventsForm.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import LoadingState from '../components/ui/LoadingState.jsx'
import PagePlaceholder from './PagePlaceholder.jsx'

function EventsPage() {
  const [events, setEvents] = useState([])
  const [destinations, setDestinations] = useState([])

  const [loading, setLoading] = useState(true)
  const [destinationsLoading, setDestinationsLoading] = useState(true)

  const [error, setError] = useState('')
  const [destinationError, setDestinationError] = useState('')

  const loadEvents = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await fetchEvents()
      setEvents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load events')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDestinations = useCallback(async () => {
    setDestinationsLoading(true)
    setDestinationError('')

    try {
      const data = await fetchDestinations()

      console.log('Destinations received by EventsPage:', data)

      setDestinations(Array.isArray(data) ? data : [])
    } catch (err) {
      setDestinationError(
        err.message || 'Failed to load destinations'
      )
    } finally {
      setDestinationsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isCurrent = true

    fetchEvents()
      .then((data) => {
        if (isCurrent) {
          setEvents(Array.isArray(data) ? data : [])
        }
      })
      .catch((err) => {
        if (isCurrent) {
          setError(err.message || 'Failed to load events')
        }
      })
      .finally(() => {
        if (isCurrent) {
          setLoading(false)
        }
      })

    fetchDestinations()
      .then((data) => {
        if (isCurrent) {
          console.log('Initial destinations response:', data)
          setDestinations(Array.isArray(data) ? data : [])
        }
      })
      .catch((err) => {
        if (isCurrent) {
          setDestinationError(
            err.message || 'Failed to load destinations'
          )
        }
      })
      .finally(() => {
        if (isCurrent) {
          setDestinationsLoading(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [])

  const handleEventCreated = async () => {
    await loadEvents()
  }

  return (
    <PagePlaceholder
      title="Events"
      description="Queue outbound events and inspect delivery progress."
    >
      <div className="events-container">
        <EventsForm
          destinations={destinations}
          destinationsLoading={destinationsLoading}
          destinationError={destinationError}
          onCreated={handleEventCreated}
          onRefreshDestinations={loadDestinations}
        />

        <section className="events-list-section">
          <div className="section-heading">
            <div>
              <h2>Recent Events</h2>
              <p>Latest events and their delivery status.</p>
            </div>

            <button
              type="button"
              className="button button-secondary"
              onClick={loadEvents}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh Events'}
            </button>
          </div>

          {loading ? (
            <LoadingState label="Loading events..." />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={loadEvents}
            />
          ) : (
            <EventsTable events={events} />
          )}
        </section>
      </div>
    </PagePlaceholder>
  )
}

export default EventsPage
