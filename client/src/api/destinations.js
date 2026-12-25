import http from './http.js'

export async function fetchDestinations() {
  const response = await http.get('/destinations')
  return response.data
}

export async function createDestination(destination) {
  const response = await http.post('/destinations', destination)
  return response.data
}
