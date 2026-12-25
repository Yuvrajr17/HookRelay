import http from './http.js'

export async function fetchEvents() {
  const response = await http.get('/events')
  return response.data
}

export async function createEvent(event) {
  const response = await http.post('/events', event)
  return response.data
}

export async function fetchEvent(eventId) {
  const response = await http.get(`/events/${eventId}`)
  return response.data
}

export async function fetchEventAttempts(eventId) {
  const response = await http.get(`/events/${eventId}/attempts`)
  return response.data
}

export async function replayEvent(eventId) {
  const response = await http.post(`/events/${eventId}/replay`)
  return response.data
}
