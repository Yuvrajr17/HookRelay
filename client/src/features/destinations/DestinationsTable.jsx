import EmptyState from '../../components/ui/EmptyState.jsx'

const scenarioLabels = {
  always_success: 'Always succeed',
  fail_first_n: 'Fail first attempts',
  always_fail: 'Always fail',
  process_then_timeout: 'Process then timeout',
}

function formatDate(date) {
  if (!date) {
    return '—'
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))
}

function DestinationsTable({ destinations }) {
  if (destinations.length === 0) {
    return <EmptyState title="No destinations yet" description="Create a simulated receiver to start queueing delivery events." />
  }

  return (
    <div className="table-wrapper panel">
      <table className="destination-table">
        <thead>
          <tr>
            <th scope="col">Destination</th>
            <th scope="col">Scenario</th>
            <th scope="col">Retry policy</th>
            <th scope="col">Created</th>
          </tr>
        </thead>
        <tbody>
          {destinations.map((destination) => (
            <tr key={destination._id}>
              <td>
                <strong>{destination.name}</strong>
                {destination.description ? <span className="table-subtext">{destination.description}</span> : null}
              </td>
              <td>
                <span className="status-badge status-badge--neutral">{scenarioLabels[destination.scenario] || destination.scenario}</span>
                {destination.scenario === 'fail_first_n' ? <span className="table-subtext">Fails first {destination.failFirstNAttempts} attempts</span> : null}
              </td>
              <td>
                <span>{destination.retryPolicy.maxAttempts} attempts</span>
                <span className="table-subtext">{destination.retryPolicy.baseDelaySeconds}s → {destination.retryPolicy.maxDelaySeconds}s</span>
              </td>
              <td>{formatDate(destination.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default DestinationsTable
