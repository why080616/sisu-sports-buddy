import jwt from 'jsonwebtoken'
import db from '../db.js'
import { fail } from '../utils/http.js'

function extractToken(req) {
  // 优先从 Cookie 读取：部分部署平台网关会覆盖 Authorization 头，
  // 导致前端 JWT 无法透传，Cookie 不受影响。
  const cookieHeader = req.headers.cookie || ''
  const cookieMatch = cookieHeader.match(/(?:^|;\s*)sisu_token=([^;]+)/)
  if (cookieMatch) {
    try { return decodeURIComponent(cookieMatch[1]) } catch { return cookieMatch[1] }
  }
  // 兜底：标准 Authorization Bearer 头
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) return header.slice(7).trim()
  return null
}

// 内置固定签名密钥：写死在代码里，绝不使用部署平台可能注入的多变环境变量。
// token 自包含用户 id 与有效期，任何实例都能独立验证，无需共享数据库会话。
const TOKEN_SECRET = 'sisu-sports-buddy-auth-secret-fixed-2026-v2'

function userFromToken(token) {
  try {
    const payload = jwt.verify(token, TOKEN_SECRET)
    return db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub) || null
  } catch {
    return null
  }
}

function verify(req, optional) {
  const token = extractToken(req)
  if (!token) {
    if (optional) return null
    fail(401, '请先登录后再操作')
  }
  const user = userFromToken(token)
  if (!user) {
    if (optional) return null
    fail(401, '登录状态已失效，请重新登录')
  }
  return user
}

// 必填鉴权
export function requireAuth(req, _res, next) {
  try {
    req.user = verify(req, false)
    next()
  } catch (error) {
    next(error)
  }
}

// 可选鉴权：未登录也能浏览公开内容，登录后可获得联系人等额外信息
export function optionalAuth(req, _res, next) {
  try {
    req.user = verify(req, true)
    next()
  } catch (error) {
    next(error)
  }
}

export function signToken(user) {
  // 自包含 token：用代码内置固定密钥签名，任何实例均可独立验证
  return jwt.sign({ sub: user.id, studentId: user.student_id }, TOKEN_SECRET, {
    expiresIn: '30d'
  })
}
