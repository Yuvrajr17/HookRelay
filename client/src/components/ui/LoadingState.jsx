function LoadingState({ label = 'Loading data…' }) {
  return (
    <section className="panel state-card" aria-live="polite" aria-busy="true">
      <div>
        <span className="loading-spinner" aria-hidden="true" />
        <h2>{label}</h2>
        <p>Please wait while HookRelay retrieves the latest data.</p>
      </div>
    </section>
  )
}

export default LoadingState
