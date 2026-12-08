import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 纯前端静态站点：无后端代理，构建产物可直接部署到任意静态托管。
export default defineConfig({
  plugins: [vue()],
  base: './',
  build: {
    outDir: 'dist'
  },
  server: {
    port: 5173
  }
})
