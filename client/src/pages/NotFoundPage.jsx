import { Link } from 'react-router-dom'
import PagePlaceholder from './PagePlaceholder.jsx'

function NotFoundPage() {
  return (
    <PagePlaceholder title="Page not found" description="The page you requested is not available in HookRelay.">
      <Link className="button button-primary page-action" to="/">Return to overview</Link>
    </PagePlaceholder>
  )
}

export default NotFoundPage
