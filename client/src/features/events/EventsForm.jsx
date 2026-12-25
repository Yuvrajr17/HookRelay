
import { useState } from 'react'
import { createEvent } from '../../api/events.js'

function EventsForm({
  destinations,
  destinationsLoading,
  destinationError,
  onCreated,
  onRefreshDestinations
}) {
  const [selectedDestinationId, setSelectedDestinationId] = useState('')
  const [eventType, setEventType] = useState('')
  const [payload, setPayload] = useState('{\n  "message": "Hello HookRelay"\n}')
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldError, setFieldError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldError('')
    setSuccessMessage('')

    if (!selectedDestinationId) {
      setFieldError('Please select a destination.')
      return
    }

    if (!eventType.trim()) {
      setFieldError('Event type is required.')
      return
    }

    let parsedPayload

    try {
      parsedPayload = JSON.parse(payload)
    } catch {
      setFieldError('Payload must contain valid JSON.')
      return
    }

    if (
      typeof parsedPayload !== 'object' ||
      parsedPayload === null ||
      Array.isArray(parsedPayload)
    ) {
      setFieldError('Payload must be a JSON object, not an array or primitive.')
      return
    }

    const eventData = {
      destinationId: selectedDestinationId,
      eventType: eventType.trim(),
      payload: parsedPayload,
      ...(idempotencyKey.trim() && {
        idempotencyKey: idempotencyKey.trim()
      })
    }

    setIsSubmitting(true)

    try {
      await createEvent(eventData)

      setSuccessMessage('Event queued successfully.')

      setEventType('')
      setPayload('{\n  "message": "Hello HookRelay"\n}')
      setIdempotencyKey('')

      await onCreated()
    } catch (err) {
      setFieldError(err.message || 'Failed to create event.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="panel event-form-panel">
      <div className="form-heading">
        <h2>Create New Event</h2>
        <p>Select a destination and submit an event with a JSON payload.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label className="field-label" htmlFor="destination-select">
          Destination

          <select
            id="destination-select"
            value={selectedDestinationId}
            onChange={(e) => setSelectedDestinationId(e.target.value)}
            disabled={isSubmitting || destinationsLoading}
          >
            <option value="">Select a destination</option>

            {destinations.map((destination) => (
              <option
                key={destination._id}
                value={destination._id}
              >
                {destination.name}
              </option>
            ))}
          </select>
        </label>

        {destinationsLoading && <p>Loading destinations...</p>}

        {destinationError && (
          <div className="form-error" role="alert">
            {destinationError}
            <button
              type="button"
              className="button button-secondary"
              onClick={onRefreshDestinations}
            >
              Retry loading destinations
            </button>
          </div>
        )}

        {destinations.length === 0 && !destinationsLoading && (
          <p className="field-hint">
            No destinations available. Create a destination first.
          </p>
        )}

        <label className="field-label" htmlFor="event-type">
          Event Type

          <input
            id="event-type"
            type="text"
            placeholder="e.g. order.created"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            disabled={isSubmitting}
            maxLength={100}
          />
        </label>

        <label className="field-label" htmlFor="payload-editor">
          JSON Payload

          <textarea
            id="payload-editor"
            rows={8}
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            disabled={isSubmitting}
            spellCheck={false}
          />

          <span className="field-hint">
            Enter a valid JSON object. Arrays and primitive values are not accepted.
          </span>
        </label>

        <label className="field-label" htmlFor="idempotency-key">
          Idempotency Key (optional)

          <input
            id="idempotency-key"
            type="text"
            placeholder="e.g. order-123"
            value={idempotencyKey}
            onChange={(e) => setIdempotencyKey(e.target.value)}
            disabled={isSubmitting}
          />
        </label>

        {fieldError && (
          <div className="form-error" role="alert">
            {fieldError}
          </div>
        )}

        {successMessage && (
          <div className="form-success" role="status">
            {successMessage}
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="button button-primary"
            disabled={
              isSubmitting ||
              destinationsLoading ||
              destinations.length === 0
            }
          >
            {isSubmitting ? 'Creating Event...' : 'Create Event'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default EventsForm
