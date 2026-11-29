import axios from 'axios'

// 统一请求层：自动携带 Token、统一解包 data、统一错误提示文案
const request = axios.create({
  baseURL: '/api',
  timeout: 12000,
  // 同源部署下携带 Cookie，兼容网关覆盖 Authorization 头的环境
  withCredentials: true
})

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('sisu_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

request.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (payload && payload.success === false) {
      return Promise.reject(new Error(payload.message || '请求失败'))
    }
    return payload?.data ?? payload
  },
  (error) => {
    const status = error.response?.status
    const message = error.response?.data?.message || error.message || '网络异常'
    if (status === 401) {
      localStorage.removeItem('sisu_token')
      localStorage.removeItem('sisu_user')
    }
    return Promise.reject(new Error(message))
  }
)

export default request
