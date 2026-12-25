function PagePlaceholder({ title, description, children }) {
  return (
    <div className="page-container">
      <header className="page-header">
        <h1 className="page-heading">{title}</h1>
        <p className="page-description">{description}</p>
      </header>
      {children}
    </div>
  )
}

export default PagePlaceholder
