function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <section className="panel state-card">
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
        {action ? <div className="state-action">{action}</div> : null}
      </div>
    </section>
  )
}

export default EmptyState
