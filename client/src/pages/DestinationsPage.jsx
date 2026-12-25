import { useCallback, useEffect, useState } from 'react'
import { fetchDestinations } from '../api/destinations.js'
import ErrorState from '../components/ui/ErrorState.jsx'
import LoadingState from '../components/ui/LoadingState.jsx'
import DestinationForm from '../features/destinations/DestinationForm.jsx'
import DestinationsTable from '../features/destinations/DestinationsTable.jsx'
import PagePlaceholder from './PagePlaceholder.jsx'

function DestinationsPage() {
  const [destinations, setDestinations] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadDestinations = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      setDestinations(await fetchDestinations())
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isCurrent = true

    fetchDestinations()
      .then((data) => {
        if (isCurrent) {
          setDestinations(data)
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [])

  return (
    <PagePlaceholder
      title="Destinations"
      description="Configure simulated webhook receivers and their delivery behavior."
    >
      <div className="destination-layout">
        <DestinationForm onCreated={loadDestinations} />
        <section aria-labelledby="destination-list-heading">
          <div className="section-heading">
            <div>
              <h2 id="destination-list-heading">Configured receivers</h2>
              <p>{destinations.length} destination{destinations.length === 1 ? '' : 's'} available</p>
            </div>
            <button className="button button-secondary" type="button" onClick={loadDestinations} disabled={isLoading}>
              Refresh
            </button>
          </div>
          {isLoading ? <LoadingState label="Loading destinations…" /> : null}
          {!isLoading && error ? <ErrorState message={error} onRetry={loadDestinations} /> : null}
          {!isLoading && !error ? <DestinationsTable destinations={destinations} /> : null}
        </section>
      </div>
    </PagePlaceholder>
  )
}

export default DestinationsPage
