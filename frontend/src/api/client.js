import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5249/api'
export const FILE_BASE_URL = import.meta.env.VITE_FILE_BASE_URL || 'http://localhost:5249'

const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('lms_token')
      localStorage.removeItem('lms_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong.'

export default api
