// lib/axios.ts
import axios from 'axios'

export const API_ENDPOINT = process.env.NEXT_PUBLIC_URL || ''

const axiosInstance = axios.create({
  // Always use same-origin relative URLs in the browser so HTTP-only Payload auth cookies
  // are shared seamlessly between the frontend and /admin.
  baseURL: typeof window !== 'undefined' ? '' : API_ENDPOINT,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export { axiosInstance as axios }
