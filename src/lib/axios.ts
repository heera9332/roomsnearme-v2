// lib/axios.ts
import axios from 'axios'

export const API_ENDPOINT = process.env.NEXT_PUBLIC_URL || ''

const axiosInstance = axios.create({
  baseURL: API_ENDPOINT,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to attach JWT token from localStorage if present
axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    try {
      const storedAuth = localStorage.getItem('rooms-auth-storage')
      if (storedAuth) {
        const parsed = JSON.parse(storedAuth)
        const token = parsed?.state?.token
        if (token && !config.headers.Authorization) {
          config.headers.Authorization = `JWT ${token}`
        }
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return config
})

export { axiosInstance as axios }
