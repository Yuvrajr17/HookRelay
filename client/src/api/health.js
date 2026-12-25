import http from './http.js'

export async function fetchHealth() {
  return http.get('/health')
}
