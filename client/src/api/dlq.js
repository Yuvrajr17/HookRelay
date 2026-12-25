
import http from './http.js'

export async function fetchDeadLetterEvents() {
  const response = await http.get('/dlq')
  return response.data
}

export async function fetchDeadLetterAttempts(eventId) {
  const response = await http.get(`/dlq/${eventId}/attempts`)
  return response.data
}

export async function retryDeadLetterEvent(eventId) {
  const response = await http.post(`/dlq/${eventId}/retry`)
  return response.data
}
