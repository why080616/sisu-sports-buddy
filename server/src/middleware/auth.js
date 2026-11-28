import jwt from 'jsonwebtoken'
import db from '../db.js'
import { config } from '../config.js'
import { fail } from '../utils/http.js'

function extractToken(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) return header.slice(7).trim()
  return null
}

function verify(req, optional) {
  const token = extractToken(req)
  if (!token) {
    if (optional) return null
    fail(401, '请先登录后再操作')
  }
  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret)
  } catch {
    fail(401, '登录状态已失效，请重新登录')
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub)
  if (!user) {
    if (optional) return null
    fail(401, '用户不存在，请重新登录')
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
  return jwt.sign({ sub: user.id, studentId: user.student_id }, config.jwtSecret, {
    expiresIn: '30d'
  })
}
