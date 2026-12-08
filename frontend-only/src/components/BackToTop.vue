<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const visible = ref(false)

function onScroll() {
  visible.value = window.scrollY > 260
}

function backToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <transition name="float">
    <button v-if="visible" class="back-to-top" type="button" aria-label="返回顶部" @click="backToTop">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>顶部</span>
    </button>
  </transition>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: 22px;
  bottom: 28px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 52px;
  height: 56px;
  border: 1px solid rgba(0, 91, 172, 0.18);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  color: var(--sisu-blue);
  box-shadow: 0 8px 24px rgba(0, 63, 125, 0.16);
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.back-to-top:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 28px rgba(0, 63, 125, 0.24);
}

.back-to-top span {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 1px;
}

.float-enter-active,
.float-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.float-enter-from,
.float-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 768px) {
  .back-to-top {
    right: 12px;
    bottom: 16px;
    width: 46px;
    height: 50px;
  }
}
</style>
