import { useState } from 'react'
import { createDestination } from '../../api/destinations.js'

const scenarios = [
  { value: 'always_success', label: 'Always succeed', description: 'Every simulated request is delivered successfully.' },
  { value: 'fail_first_n', label: 'Fail first attempts', description: 'Fail a selected number of attempts, then succeed.' },
  { value: 'always_fail', label: 'Always fail', description: 'Every simulated request fails until dead-lettered.' },
  { value: 'process_then_timeout', label: 'Process then timeout', description: 'The receiver processes the request but returns too late.' },
]

const initialForm = {
  name: '',
  description: '',
  scenario: 'always_success',
  failFirstNAttempts: '2',
  maxAttempts: '4',
  baseDelaySeconds: '3',
  maxDelaySeconds: '30',
}

function validate(form) {
  const errors = {}
  const name = form.name.trim()

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Enter a name between 2 and 100 characters.'
  }

  if (form.description.length > 300) {
    errors.description = 'Description cannot exceed 300 characters.'
  }

  const numericFields = [
    ['maxAttempts', 1, 10, 'Maximum attempts'],
    ['baseDelaySeconds', 1, 300, 'Base delay'],
    ['maxDelaySeconds', 1, 3600, 'Maximum delay'],
  ]

  if (form.scenario === 'fail_first_n') {
    numericFields.push(['failFirstNAttempts', 0, 20, 'Failed attempts'])
  }

  numericFields.forEach(([field, min, max, label]) => {
    const value = Number(form[field])
    if (!Number.isInteger(value) || value < min || value > max) {
      errors[field] = `${label} must be a whole number from ${min} to ${max}.`
    }
  })

  return errors
}

function DestinationForm({ onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedScenario = scenarios.find((scenario) => scenario.value === form.scenario)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSuccessMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    setSubmitError('')
    setSuccessMessage('')

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    const destination = {
      name: form.name.trim(),
      description: form.description.trim(),
      scenario: form.scenario,
      retryPolicy: {
        maxAttempts: Number(form.maxAttempts),
        baseDelaySeconds: Number(form.baseDelaySeconds),
        maxDelaySeconds: Number(form.maxDelaySeconds),
      },
    }

    if (form.scenario === 'fail_first_n') {
      destination.failFirstNAttempts = Number(form.failFirstNAttempts)
    }

    try {
      const created = await createDestination(destination)
      setSuccessMessage(`Created ${created.name}.`)
      setForm(initialForm)
      await onCreated()
    } catch (requestError) {
      setSubmitError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="panel destination-form" aria-labelledby="create-destination-heading">
      <div className="form-heading">
        <h2 id="create-destination-heading">New destination</h2>
        <p>Choose how the simulated receiver responds and set its retry policy.</p>
      </div>
      <form noValidate onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="destination-name">
          Name
          <input id="destination-name" name="name" value={form.name} onChange={updateField} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'destination-name-error' : undefined} />
          {errors.name ? <span className="field-error" id="destination-name-error">{errors.name}</span> : null}
        </label>

        <label className="field-label" htmlFor="destination-description">
          Description <span className="optional-label">Optional</span>
          <textarea id="destination-description" name="description" value={form.description} onChange={updateField} maxLength="300" rows="3" aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'destination-description-error' : undefined} />
          {errors.description ? <span className="field-error" id="destination-description-error">{errors.description}</span> : null}
        </label>

        <label className="field-label" htmlFor="destination-scenario">
          Delivery scenario
          <select id="destination-scenario" name="scenario" value={form.scenario} onChange={updateField}>
            {scenarios.map((scenario) => <option key={scenario.value} value={scenario.value}>{scenario.label}</option>)}
          </select>
          <span className="field-hint">{selectedScenario.description}</span>
        </label>

        {form.scenario === 'fail_first_n' ? (
          <NumberField field="failFirstNAttempts" label="Attempts to fail first" value={form.failFirstNAttempts} error={errors.failFirstNAttempts} min="0" max="20" onChange={updateField} />
        ) : null}

        <fieldset className="retry-policy">
          <legend>Retry policy</legend>
          <div className="retry-policy-grid">
            <NumberField field="maxAttempts" label="Maximum attempts" value={form.maxAttempts} error={errors.maxAttempts} min="1" max="10" onChange={updateField} />
            <NumberField field="baseDelaySeconds" label="Base delay (seconds)" value={form.baseDelaySeconds} error={errors.baseDelaySeconds} min="1" max="300" onChange={updateField} />
            <NumberField field="maxDelaySeconds" label="Maximum delay (seconds)" value={form.maxDelaySeconds} error={errors.maxDelaySeconds} min="1" max="3600" onChange={updateField} />
          </div>
        </fieldset>

        {submitError ? <p className="form-message form-message--error" role="alert">{submitError}</p> : null}
        {successMessage ? <p className="form-message form-message--success" role="status">{successMessage}</p> : null}
        <button className="button button-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating destination…' : 'Create destination'}
        </button>
      </form>
    </section>
  )
}

function NumberField({ field, label, value, error, min, max, onChange }) {
  const id = `destination-${field}`

  return (
    <label className="field-label" htmlFor={id}>
      {label}
      <input id={id} name={field} type="number" value={value} min={min} max={max} step="1" onChange={onChange} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      {error ? <span className="field-error" id={`${id}-error`}>{error}</span> : null}
    </label>
  )
}

export default DestinationForm
