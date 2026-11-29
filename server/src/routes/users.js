import { Router } from 'express'
import db from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler, fail, sendSuccess } from '../utils/http.js'
import { parseSports, serializeInvite, serializeUser } from '../utils/format.js'

const router = Router()

function toText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// 修改昵称与常用场地（常用场地沿用 sports 字段，与注册选项一致）
router.patch('/me', requireAuth, asyncHandler(async (req, res) => {
  const body = req.body || {}
  const fields = []
  const values = []

  if (Object.prototype.hasOwnProperty.call(body, 'nickname')) {
    const nickname = toText(body.nickname)
    if (nickname.length > 20) fail(400, '昵称不超过 20 字')
    fields.push('nickname = ?')
    values.push(nickname || null)
  }

  if (Object.prototype.hasOwnProperty.call(body, 'sports')) {
    if (!Array.isArray(body.sports)) fail(400, '常用场地需为列表')
    const sports = parseSports(body.sports)
    if (!sports.length) fail(400, '请至少保留一项常用场地')
    fields.push('sports = ?')
    values.push(JSON.stringify(sports))
  }

  if (!fields.length) fail(400, '没有需要更新的资料')

  values.push(req.user.id)
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  return sendSuccess(res, serializeUser(user, { includeContact: true }), '资料已更新')
}))

// 个人中心：我发布的 / 我报名的邀约
router.get('/me/invites', requireAuth, asyncHandler(async (req, res) => {
  const publishedRows = db.prepare('SELECT * FROM invites WHERE creator_id = ? ORDER BY created_at DESC')
    .all(req.user.id)
  const joinedRows = db.prepare(`
    SELECT i.*, p.status AS my_participant_status, p.role AS my_role
    FROM participants p
    JOIN invites i ON i.id = p.invite_id
    WHERE p.user_id = ? AND p.role = 'member'
    ORDER BY i.scheduled_at ASC
  `).all(req.user.id)

  return sendSuccess(res, {
    published: publishedRows.map((row) => serializeInvite(row, req.user.id)),
    joined: joinedRows.map((row) => ({
      ...serializeInvite(row, req.user.id),
      myParticipantStatus: row.my_participant_status
    }))
  })
}))

// 信誉分明细
router.get('/me/credits', requireAuth, asyncHandler(async (req, res) => {
  const rows = db.prepare(`
    SELECT c.*, i.sport, i.location, i.scheduled_at
    FROM credit_logs c
    LEFT JOIN invites i ON i.id = c.invite_id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC, c.id DESC
  `).all(req.user.id)

  return sendSuccess(res, rows.map((row) => ({
    id: row.id,
    delta: row.delta,
    reason: row.reason,
    inviteId: row.invite_id,
    inviteSummary: row.invite_id
      ? `${row.sport} · ${row.location} · ${new Date(row.scheduled_at).toLocaleString('zh-CN')}`
      : null,
    createdAt: row.created_at
  })))
}))

// 个人中心概览
router.get('/me/summary', requireAuth, asyncHandler(async (req, res) => {
  const published = db.prepare('SELECT COUNT(*) AS count FROM invites WHERE creator_id = ?').get(req.user.id).count
  const joined = db.prepare(`
    SELECT COUNT(*) AS count FROM participants
    WHERE user_id = ? AND role = 'member' AND status = 'active'
  `).get(req.user.id).count
  const credits = db.prepare('SELECT COUNT(*) AS count FROM credit_logs WHERE user_id = ?').get(req.user.id).count
  return sendSuccess(res, {
    user: serializeUser(req.user, { includeContact: true }),
    counts: { published, joined, credits }
  })
}))

export default router
