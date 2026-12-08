import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from '../store/user'
import Home from '../views/Home.vue'
import Hall from '../views/Hall.vue'
import Publish from '../views/Publish.vue'
import Profile from '../views/Profile.vue'
import Auth from '../views/Auth.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Home, meta: { title: '首页' } },
    { path: '/hall', name: 'hall', component: Hall, meta: { title: '邀约大厅' } },
    { path: '/publish', name: 'publish', component: Publish, meta: { title: '发布邀约', requiresAuth: true } },
    { path: '/profile', name: 'profile', component: Profile, meta: { title: '个人中心', requiresAuth: true } },
    { path: '/auth', name: 'auth', component: Auth, meta: { title: '登录 / 注册' } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach((to, from, next) => {
  const store = useUserStore()
  document.title = `${to.meta.title || '首页'} | SISU Sports Buddy`
  if (to.meta.requiresAuth && !store.isLoggedIn) {
    return next({ name: 'auth', query: { redirect: to.fullPath } })
  }
  return next()
})

export default router
