import axios from 'axios'

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api'

export class ApiError extends Error {
  constructor(message, { status, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function getApiErrorMessage(error, fallback = 'The request could not be completed.') {
  if (error instanceof ApiError) {
    return error.message
  }

  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.message || fallback
  }

  return error instanceof Error ? error.message : fallback
}

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error.response?.data
    return Promise.reject(new ApiError(
      data?.message || getApiErrorMessage(error, 'Unable to reach the HookRelay API.'),
      { status: error.response?.status, data },
    ))
  },
)

export default http
