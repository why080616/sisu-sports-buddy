<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from './store/user'
import SisuBuilding from './components/SisuBuilding.vue'
import BackToTop from './components/BackToTop.vue'
import CreditBadge from './components/CreditBadge.vue'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const scrolled = ref(false)

function onScroll() {
  scrolled.value = window.scrollY > 40
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})

function handleLogout() {
  store.logout()
  ElMessage.success('已退出登录')
  router.push('/')
}
</script>

<template>
  <div class="site-watermark" aria-hidden="true">
    <div class="watermark-glow"></div>
    <div class="watermark-building"><SisuBuilding :width="980" :light="false" /></div>
  </div>

  <div class="app-shell">
    <header class="site-header" :class="{ 'is-scrolled': scrolled }">
      <div class="header-inner">
        <router-link to="/" class="brand">
          <span class="brand-mark">S</span>
          <span class="brand-text">
            <strong>SISU Sports Buddy</strong>
            <small>上外松江体育搭子</small>
          </span>
        </router-link>

        <nav class="nav-links">
          <router-link to="/" class="nav-link" :class="{ active: route.name === 'home' }">首页</router-link>
          <router-link to="/hall" class="nav-link" :class="{ active: route.name === 'hall' }">邀约大厅</router-link>
          <router-link to="/publish" class="nav-link" :class="{ active: route.name === 'publish' }">发布邀约</router-link>
          <router-link to="/profile" class="nav-link" :class="{ active: route.name === 'profile' }">个人中心</router-link>
        </nav>

        <div class="header-actions">
          <template v-if="store.isLoggedIn">
            <CreditBadge class="credit-badge" :score="store.reputation" :size="30" />
            <span class="user-name">{{ store.user.displayName }}</span>
            <el-button size="small" plain @click="handleLogout">退出</el-button>
          </template>
          <template v-else>
            <el-button type="primary" size="small" @click="router.push('/auth')">登录 / 注册</el-button>
          </template>
        </div>
      </div>
    </header>

    <main class="site-main">
      <router-view />
    </main>

    <footer class="site-footer">
      <div class="footer-building" aria-hidden="true"><SisuBuilding :width="340" :light="false" /></div>
      <div class="footer-inner">
        <span>SISU Sports Buddy · 上海外国语大学松江校区</span>
        <span class="footer-note">文明约球，诚信履约，共同维护校园运动社区</span>
      </div>
    </footer>
  </div>

  <BackToTop />
</template>

<style scoped>
/* 全站淡淡的图文信息中心水印：不拦截交互，只做背景氛围 */
.site-watermark {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.watermark-glow {
  position: absolute;
  top: -180px;
  right: -120px;
  width: 620px;
  height: 620px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 163, 224, 0.10) 0%, rgba(0, 91, 172, 0.03) 55%, rgba(255, 255, 255, 0) 72%);
}

.watermark-building {
  position: absolute;
  right: -120px;
  top: 38vh;
  opacity: 0.13;
  transform: rotate(-1.5deg);
}

.app-shell {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: rgba(255, 255, 255, 0.96);
  border-bottom: 1px solid var(--border-color);
  backdrop-filter: blur(10px);
  transition: background 0.3s ease, box-shadow 0.3s ease, backdrop-filter 0.3s ease;
}

/* 滚动后更透的毛玻璃导航条 */
.site-header.is-scrolled {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow: 0 4px 20px rgba(0, 63, 125, 0.1);
  border-bottom-color: rgba(0, 91, 172, 0.18);
}

.header-inner {
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  min-height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--sisu-blue), var(--sisu-accent));
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.brand-text strong {
  font-size: 16px;
  color: var(--sisu-blue-dark);
}

.brand-text small {
  font-size: 11px;
  color: var(--text-muted);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.nav-link {
  padding: 8px 14px;
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 14px;
  transition: all 0.2s ease;
}

.nav-link:hover,
.nav-link.active {
  color: var(--sisu-blue);
  background: var(--sisu-blue-light);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.credit-badge {
  flex-shrink: 0;
}

.user-name {
  font-size: 14px;
  color: var(--text-main);
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.site-main {
  flex: 1;
}

.site-footer {
  position: relative;
  border-top: 1px solid var(--border-color);
  background: linear-gradient(180deg, #f4f9ff 0%, #eaf3fd 100%);
  color: var(--text-muted);
  font-size: 13px;
  overflow: hidden;
}

.footer-building {
  position: absolute;
  left: 50%;
  bottom: -6px;
  transform: translateX(-50%);
  opacity: 0.16;
  pointer-events: none;
}

.footer-inner {
  position: relative;
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  min-height: 78px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

@media (max-width: 900px) {
  .header-inner {
    flex-wrap: wrap;
    padding: 10px 0;
    gap: 10px;
  }

  .header-actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .nav-links {
    order: 3;
    width: 100%;
    overflow-x: auto;
    flex-wrap: nowrap;
  }

  .nav-link {
    white-space: nowrap;
  }

  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    padding: 14px 0;
  }
}
</style>
