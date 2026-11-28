import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 开发环境下将 /api 请求代理到本地 Express 服务
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
})
