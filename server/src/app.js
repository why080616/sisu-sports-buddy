import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import './db.js' // 启动时自动初始化数据库
import { config } from './config.js'
import authRoutes from './routes/auth.js'
import inviteRoutes from './routes/invites.js'
import userRoutes from './routes/users.js'
import { HttpError, sendSuccess } from './utils/http.js'
import { runScheduledRewards, settleCompletedInvites } from './utils/rewards.js'

const app = express()

app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(express.json({ limit: '1mb' }))

// 每次 API 请求惰性触发信誉分结算（节流 + 幂等），无需常驻定时任务
app.use('/api', (_req, _res, next) => {
  runScheduledRewards()
  next()
})

app.get('/api/health', (_req, res) => {
  return sendSuccess(res, { status: 'ok', time: new Date().toISOString() })
})

// 手动触发结算（供调试/补偿；正常访问会自动结算）
app.post('/api/rewards/settle', (_req, res) => {
  const settled = settleCompletedInvites()
  return sendSuccess(res, { settled }, `已结算 ${settled} 个已结束邀约`)
})

app.use('/api/auth', authRoutes)
app.use('/api/invites', inviteRoutes)
app.use('/api/users', userRoutes)

// 未匹配的 API 返回 JSON 404，避免被前端静态页兜底
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: '接口不存在' })
})

// 生产模式：若前端已构建，则由 Express 同时提供静态资源
const clientDist = path.resolve(config.serverRoot, '../client/dist')
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist))
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

// 统一错误处理
app.use((error, _req, res, _next) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ success: false, message: error.message })
  }
  if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ success: false, message: '数据已存在，请勿重复提交' })
  }
  console.error('[SISU Sports Buddy] 未处理错误:', error)
  return res.status(500).json({ success: false, message: '服务器内部错误' })
})

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isEntry) {
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`SISU Sports Buddy API 已启动: http://localhost:${config.port}`)
    console.log(`数据库路径: ${config.dbPath}`)
  })
}

export default app
