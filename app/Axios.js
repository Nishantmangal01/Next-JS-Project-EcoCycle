
import axios from 'axios'


const api = axios.create({
  baseURL: '',
})


export function getStoredUser() {
  try {
    const savedUser = localStorage.getItem('ecoUser')
    return savedUser ? JSON.parse(savedUser) : null
  } catch {
    return null
  }
}


api.interceptors.request.use((config) => {
  const user = getStoredUser()
  if (user && user.id) {
    config.headers['x-user-id'] = user.id
  }
  return config
})


export function getErrorMessage(error) {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message
  }
  return 'Could not reach the server. Is it running?'
}

export default api
