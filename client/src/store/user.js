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

  const isLoggedIn = computed(() => Boolean(token.value && user.value))
  const reputation = computed(() => user.value?.reputation ?? 0)
  const canPublish = computed(() => reputation.value >= 90)
  const canJoin = computed(() => reputation.value >= 85)

  function setAuth(payload) {
    token.value = payload.token
    user.value = payload.user
    localStorage.setItem('sisu_token', payload.token)
    localStorage.setItem('sisu_user', JSON.stringify(payload.user))
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('sisu_token')
    localStorage.removeItem('sisu_user')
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
