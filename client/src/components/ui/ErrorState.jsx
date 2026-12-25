function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <section className="panel state-card" role="alert">
      <div>
        <h2>Unable to load this view</h2>
        <p>{message}</p>
        {onRetry ? (
          <button className="button button-secondary state-action" type="button" onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    </section>
  )
}

export default ErrorState
