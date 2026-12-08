import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import api from '../api/request'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('sisu_user') || 'null')
  } catch {
    return null
  }
}

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('sisu_token') || '')
  const user = ref(readStoredUser())

  // 若 localStorage 有登录态但 Cookie 缺失（刷新/清 Cookie 场景），补写 Cookie
  if (token.value && typeof document !== 'undefined') {
    const hasCookie = document.cookie.split(';').some((c) => c.trim().startsWith('sisu_token='))
    if (!hasCookie) {
      document.cookie = `sisu_token=${encodeURIComponent(token.value)}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`
    }
  }

  const isLoggedIn = computed(() => Boolean(token.value && user.value))
  const reputation = computed(() => user.value?.reputation ?? 0)
  const canPublish = computed(() => reputation.value >= 90)
  const canJoin = computed(() => reputation.value >= 85)

  // 同时把 token 写入 Cookie：部分部署平台网关会覆盖 Authorization 头，
  // 导致 Bearer token 无法透传；Cookie 不受网关影响，后端优先从 Cookie 读取。
  function writeTokenCookie(tokenValue) {
    const maxAge = 30 * 24 * 60 * 60
    document.cookie = `sisu_token=${encodeURIComponent(tokenValue)}; path=/; max-age=${maxAge}; SameSite=Lax`
  }

  function setAuth(payload) {
    token.value = payload.token
    user.value = payload.user
    localStorage.setItem('sisu_token', payload.token)
    localStorage.setItem('sisu_user', JSON.stringify(payload.user))
    writeTokenCookie(payload.token)
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('sisu_token')
    localStorage.removeItem('sisu_user')
    document.cookie = 'sisu_token=; path=/; max-age=0; SameSite=Lax'
  }

  async function refreshUser() {
    if (!token.value) return null
    user.value = await api.get('/auth/me')
    localStorage.setItem('sisu_user', JSON.stringify(user.value))
    return user.value
  }

  return {
    token,
    user,
    isLoggedIn,
    reputation,
    canPublish,
    canJoin,
    setAuth,
    logout,
    refreshUser
  }
})
