import { Router } from 'express'
import bcrypt from 'bcryptjs'
import db from '../db.js'
import { GENDERS, SPORT_LOCATIONS } from '../constants.js'
import { requireAuth, signToken } from '../middleware/auth.js'
import { asyncHandler, fail, sendSuccess } from '../utils/http.js'
import { parseSports, serializeUser } from '../utils/format.js'

const router = Router()

function toText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// 注册：所有个人信息字段均在校内场景下必要
router.post('/register', asyncHandler(async (req, res) => {
  const body = req.body || {}
  const studentId = toText(body.studentId)
  const password = toText(body.password)
  const gender = toText(body.gender)
  const college = toText(body.college)
  const sports = Array.isArray(body.sports) ? parseSports(body.sports) : []
  const nickname = toText(body.nickname)
  const contact = toText(body.contact)

  if (!/^[0-9A-Za-z]{6,20}$/.test(studentId)) {
    fail(400, '学号需为 6-20 位数字或字母')
  }
  if (password.length < 6) fail(400, '密码至少 6 位')
  if (!GENDERS.includes(gender)) fail(400, '请选择有效性别')
  if (!college || college.length > 50) fail(400, '请填写所属学院（不超过 50 字）')
  if (!sports.length) fail(400, '请至少选择一项喜好运动类型')
  if (nickname.length > 20) fail(400, '昵称不超过 20 字')
  if (contact.length > 60) fail(400, '联系方式不超过 60 字')

  const exists = db.prepare('SELECT id FROM users WHERE student_id = ?').get(studentId)
  if (exists) fail(409, '该学号已注册，请直接登录')

  const passwordHash = bcrypt.hashSync(password, 10)
  const createdAt = new Date().toISOString()
  const result = db.prepare(`
    INSERT INTO users (student_id, password_hash, gender, college, sports, nickname, contact, reputation, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 100, ?)
  `).run(studentId, passwordHash, gender, college, JSON.stringify(sports), nickname || null, contact || null, createdAt)

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid)
  return sendSuccess(res, { token: signToken(user), user: serializeUser(user, { includeContact: true }) }, '注册成功')
}))

// 登录
router.post('/login', asyncHandler(async (req, res) => {
  const studentId = toText(req.body?.studentId)
  const password = toText(req.body?.password)
  if (!studentId || !password) fail(400, '请输入学号和密码')

  const user = db.prepare('SELECT * FROM users WHERE student_id = ?').get(studentId)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    fail(401, '学号或密码错误')
  }

  return sendSuccess(res, { token: signToken(user), user: serializeUser(user, { includeContact: true }) }, '登录成功')
}))

// 当前用户信息
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  return sendSuccess(res, serializeUser(req.user, { includeContact: true }))
}))

// 可选项配置，供前端表单复用
router.get('/options', asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    locations: SPORT_LOCATIONS,
    sports: SPORT_LOCATIONS,
    genders: GENDERS
  })
}))

export default router
