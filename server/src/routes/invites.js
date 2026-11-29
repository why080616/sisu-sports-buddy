import { Router } from 'express'
import db from '../db.js'
import {
  JOIN_THRESHOLD,
  LOCATION_SPORT_MAP,
  MAX_CHECKIN_ATTEMPTS,
  PUBLISH_THRESHOLD,
  REPORT_DELAY_MINUTES,
  REPORT_PENALTY,
  SPORT_LOCATIONS,
  SPORT_NAMES
} from '../constants.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import { asyncHandler, fail, parseMultiQuery, sendSuccess } from '../utils/http.js'
import {
  calculateWithdrawPenalty,
  changeReputation,
  getActiveCount,
  getInviteParticipants,
  getInviteStatus,
  serializeInvite
} from '../utils/format.js'

const router = Router()

function toText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// 口令统一为 0-99 的整数
function parseCode(value, label) {
  if (value === '' || value === null || value === undefined) fail(400, `请输入${label}（0-99）`)
  const code = Number(value)
  if (!Number.isInteger(code) || code < 0 || code > 99) fail(400, `${label}需为 0-99 的整数`)
  return code
}

function parseDayBoundary(value, isEnd) {
  if (!value) return null
  const time = isEnd ? '23:59:59.999' : '00:00:00.000'
  const date = new Date(`${value}T${time}`)
  if (Number.isNaN(date.getTime())) fail(400, '日期范围格式应为 YYYY-MM-DD')
  return date.getTime()
}

function penaltyBracket(hoursLeft) {
  if (hoursLeft >= 12) return '约定时间前 12 小时及以上'
  if (hoursLeft >= 5) return '约定时间前 5-12 小时'
  if (hoursLeft >= 1) return '约定时间前 1-5 小时'
  return '约定时间前 1 小时内或已超时'
}

// 邀约大厅 / 推荐列表
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const sportFilters = parseMultiQuery(req.query.sports)
  const locationFilters = parseMultiQuery(req.query.locations)
  const startAt = parseDayBoundary(toText(req.query.start), false)
  const endAt = parseDayBoundary(toText(req.query.end), true)
  const minSlots = Math.max(0, Number(req.query.minSlots) || 0)
  const sort = toText(req.query.sort) || 'time'
  const scope = toText(req.query.scope) || 'hall'

  if (sportFilters.some((item) => !SPORT_NAMES.includes(item))) {
    fail(400, '存在无效的运动项目筛选条件')
  }
  if (locationFilters.some((item) => !SPORT_LOCATIONS.includes(item))) {
    fail(400, '存在无效的约定地点筛选条件')
  }
  if (scope === 'recommended' && !req.user) {
    return sendSuccess(res, [])
  }

  const preferred = scope === 'recommended' ? JSON.parse(req.user.sports || '[]') : []
  const rows = db.prepare('SELECT * FROM invites').all()

  let list = rows.map((row) => {
    const activeCount = getActiveCount(row.id)
    const matchScore = scope === 'recommended'
      ? (preferred.includes(row.location) ? 2 : 0) +
        (preferred.some((item) => LOCATION_SPORT_MAP[item] === row.sport) ? 1 : 0)
      : 0
    return { ...row, matchScore }
  })

  list = list.filter((row) => {
    if (getInviteStatus(row) !== 'recruiting') return false
    if (scope === 'recommended' && row.matchScore === 0) return false
    if (sportFilters.length && !sportFilters.includes(row.sport)) return false
    if (locationFilters.length && !locationFilters.includes(row.location)) return false
    const time = new Date(row.scheduled_at).getTime()
    if (startAt !== null && time < startAt) return false
    if (endAt !== null && time > endAt) return false
    if (row.total_slots - getActiveCount(row.id) < minSlots) return false
    return true
  })

  if (scope === 'recommended') {
    list.sort((a, b) => b.matchScore - a.matchScore ||
      new Date(a.scheduled_at) - new Date(b.scheduled_at))
  } else if (sort === 'created') {
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } else {
    list.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
  }

  return sendSuccess(res, list.map((row) => serializeInvite(row, req.user?.id || null)))
}))

// 发布邀约
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  if (req.user.reputation < PUBLISH_THRESHOLD) {
    fail(403, `信誉分需达到 ${PUBLISH_THRESHOLD} 分才能发布邀约，当前 ${req.user.reputation} 分`)
  }

  const body = req.body || {}
  const location = toText(body.location)
  const scheduledAt = toText(body.scheduledAt)
  const note = toText(body.note)
  const totalSlots = Number(body.totalSlots)
  const creatorCode = parseCode(body.creatorCode, '发布者口令')

  if (!SPORT_LOCATIONS.includes(location)) fail(400, '请选择有效的约定地点')
  if (!scheduledAt || Number.isNaN(new Date(scheduledAt).getTime())) fail(400, '请选择有效的约定时间')
  if (new Date(scheduledAt).getTime() <= Date.now()) fail(400, '约定时间必须晚于当前时间')
  if (!Number.isInteger(totalSlots) || totalSlots < 2 || totalSlots > 50) {
    fail(400, '需求总人数需为 2-50 的整数')
  }
  if (note.length > 300) fail(400, '邀约备注不超过 300 字')

  const now = new Date().toISOString()
  const create = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO invites (creator_id, sport, location, scheduled_at, total_slots, note, status, creator_code, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'recruiting', ?, ?)
    `).run(
      req.user.id,
      LOCATION_SPORT_MAP[location],
      location,
      new Date(scheduledAt).toISOString(),
      totalSlots,
      note || null,
      creatorCode,
      now
    )
    const inviteId = Number(result.lastInsertRowid)
    db.prepare(`
      INSERT INTO participants (invite_id, user_id, role, joined_at, status)
      VALUES (?, ?, 'creator', ?, 'active')
    `).run(inviteId, req.user.id, now)
    return inviteId
  })

  const inviteId = create()
  const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(inviteId)
  return sendSuccess(res, serializeInvite(invite, req.user.id, { withParticipants: true }), '发布成功')
}))

// 邀约详情（联系人仅对同邀约参与用户可见）
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
  if (!invite) fail(404, '邀约不存在')
  return sendSuccess(res, serializeInvite(invite, req.user?.id || null, { withParticipants: true }))
}))

// 报名加入邀约
router.post('/:id/join', requireAuth, asyncHandler(async (req, res) => {
  if (req.user.reputation < JOIN_THRESHOLD) {
    fail(403, `信誉分需达到 ${JOIN_THRESHOLD} 分才能报名邀约，当前 ${req.user.reputation} 分`)
  }
  const passCode = parseCode(req.body?.passCode, '我的口令')

  const join = db.transaction(() => {
    const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
    if (!invite) fail(404, '邀约不存在')
    if (invite.status === 'cancelled') fail(400, '该邀约已取消')
    if (getInviteStatus(invite) === 'ended') fail(400, '该邀约已结束')
    if (invite.creator_id === req.user.id) fail(400, '不能报名自己发布的邀约')

    const participant = db.prepare('SELECT * FROM participants WHERE invite_id = ? AND user_id = ?')
      .get(invite.id, req.user.id)
    if (participant?.status === 'active') fail(400, '你已经报名该邀约')
    if (getActiveCount(invite.id) >= invite.total_slots) fail(400, '该邀约已满员')

    // 旧邀约没有发布者口令，报名者直接视为已打卡，避免无法完成
    const legacy = invite.creator_code === null
    if (participant?.status === 'quit') {
      db.prepare(`
        UPDATE participants
        SET status = 'active', joined_at = ?, quit_at = NULL, pass_code = ?, checked_in = ?, checkin_at = NULL
        WHERE id = ?
      `).run(new Date().toISOString(), passCode, legacy ? 1 : 0, participant.id)
    } else {
      db.prepare(`
        INSERT INTO participants (invite_id, user_id, role, joined_at, status, pass_code, checked_in)
        VALUES (?, ?, 'member', ?, 'active', ?, ?)
      `).run(invite.id, req.user.id, new Date().toISOString(), passCode, legacy ? 1 : 0)
    }
    return invite
  })

  const invite = join()
  return sendSuccess(res, serializeInvite(invite, req.user.id, { withParticipants: true }), '报名成功')
}))

// 补充设置报名口令（仅历史数据中未设置口令的报名者可用，已设置不可修改）
router.post('/:id/passcode', requireAuth, asyncHandler(async (req, res) => {
  const passCode = parseCode(req.body?.passCode, '我的口令')
  const result = db.transaction(() => {
    const participant = db.prepare('SELECT * FROM participants WHERE invite_id = ? AND user_id = ?')
      .get(req.params.id, req.user.id)
    if (!participant || participant.status !== 'active') fail(403, '你当前未参与该邀约')
    if (participant.role === 'creator') fail(400, '发布者口令在创建邀约时设置，不可修改')
    if (participant.pass_code !== null) fail(400, '口令已设置，为保证公平不可修改')
    db.prepare('UPDATE participants SET pass_code = ? WHERE id = ?').run(passCode, participant.id)
    return passCode
  })()
  return sendSuccess(res, { passCode: result }, '口令设置成功，仅你可见')
}))

// 到时口令打卡：报名者输入发布者口令；发布者输入任一报名者口令
router.post('/:id/checkin', requireAuth, asyncHandler(async (req, res) => {
  const code = parseCode(req.body?.code, '打卡口令')
  const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
  if (!invite) fail(404, '邀约不存在')
  if (invite.status === 'cancelled') fail(400, '已取消的邀约无需打卡')
  if (new Date(invite.scheduled_at).getTime() > Date.now()) fail(400, '约定时间到达后才可进行口令打卡')

  const participant = db.prepare('SELECT * FROM participants WHERE invite_id = ? AND user_id = ?')
    .get(invite.id, req.user.id)
  if (!participant || participant.status !== 'active') fail(403, '你不是该邀约的参与用户')
  if (participant.checked_in) return sendSuccess(res, { already: true }, '你已完成口令打卡')

  const used = participant.checkin_attempts || 0
  if (used >= MAX_CHECKIN_ATTEMPTS) {
    fail(400, `本次口令输入已达 ${MAX_CHECKIN_ATTEMPTS} 次上限，不能再输入本次口令`)
  }

  let valid = false
  if (participant.role === 'creator') {
    valid = Boolean(db.prepare(`
      SELECT 1 FROM participants
      WHERE invite_id = ? AND status = 'active' AND role = 'member' AND pass_code = ? LIMIT 1
    `).get(invite.id, code))
  } else {
    valid = invite.creator_code === code
  }

  if (!valid) {
    // 输错立即计次并落库（不放在事务里，避免抛错回滚导致次数丢失）
    db.prepare('UPDATE participants SET checkin_attempts = checkin_attempts + 1 WHERE id = ?')
      .run(participant.id)
    const nextUsed = used + 1
    if (nextUsed >= MAX_CHECKIN_ATTEMPTS) {
      fail(400, `口令错误，本次口令输入已达 ${MAX_CHECKIN_ATTEMPTS} 次上限，不能再输入本次口令`)
    }
    fail(400, `口令错误，请线下确认后再试；你还有 ${MAX_CHECKIN_ATTEMPTS - nextUsed} 次机会`)
  }

  db.prepare('UPDATE participants SET checked_in = 1, checkin_at = ? WHERE id = ?')
    .run(new Date().toISOString(), participant.id)
  return sendSuccess(res, { already: false }, '口令打卡成功')
}))

// 已报名用户主动放弃
router.post('/:id/quit', requireAuth, asyncHandler(async (req, res) => {
  const result = db.transaction(() => {
    const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
    if (!invite) fail(404, '邀约不存在')
    if (invite.status === 'cancelled') fail(400, '该邀约已取消，无法重复放弃')

    const participant = db.prepare('SELECT * FROM participants WHERE invite_id = ? AND user_id = ?')
      .get(invite.id, req.user.id)
    if (!participant || participant.status !== 'active') fail(400, '你当前未参与该邀约')
    if (participant.role === 'creator') fail(400, '发布者请使用「取消邀约」操作')

    const nowMs = Date.now()
    const hoursLeft = (new Date(invite.scheduled_at).getTime() - nowMs) / (60 * 60 * 1000)
    const penalty = calculateWithdrawPenalty(invite.scheduled_at, nowMs)
    const now = new Date(nowMs).toISOString()

    db.prepare(`UPDATE participants SET status = 'quit', quit_at = ? WHERE id = ?`)
      .run(now, participant.id)
    const reputation = changeReputation(
      req.user.id,
      -penalty,
      `邀约 #${invite.id} 主动放弃（${penaltyBracket(hoursLeft)}）`,
      invite.id,
      now
    )
    return { penalty, reputation }
  })()

  return sendSuccess(res, result, result.penalty ? `已放弃，扣除 ${result.penalty} 点信誉分` : '已放弃，未扣除信誉分')
}))

// 发布者取消整场邀约：仅发布者按规则扣分
router.post('/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  const result = db.transaction(() => {
    const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
    if (!invite) fail(404, '邀约不存在')
    if (invite.creator_id !== req.user.id) fail(403, '只有发布者可以取消整场邀约')
    if (invite.status === 'cancelled') fail(400, '该邀约已取消')
    if (getInviteStatus(invite) === 'ended') fail(400, '邀约已结束，无法取消')

    const nowMs = Date.now()
    const hoursLeft = (new Date(invite.scheduled_at).getTime() - nowMs) / (60 * 60 * 1000)
    const penalty = calculateWithdrawPenalty(invite.scheduled_at, nowMs)
    const now = new Date(nowMs).toISOString()

    db.prepare(`UPDATE invites SET status = 'cancelled' WHERE id = ?`).run(invite.id)
    db.prepare(`UPDATE participants SET status = 'cancelled', quit_at = ? WHERE invite_id = ?`)
      .run(now, invite.id)
    const reputation = changeReputation(
      req.user.id,
      -penalty,
      `取消邀约 #${invite.id}（${penaltyBracket(hoursLeft)}）`,
      invite.id,
      now
    )
    return { penalty, reputation }
  })()

  return sendSuccess(res, result, result.penalty ? `邀约已取消，扣除 ${result.penalty} 点信誉分` : '邀约已取消，未扣除信誉分')
}))

// 口令打卡举报：约定时间开始 20 分钟后，同邀约参与者可举报未完成口令打卡（未输入或输错）者
router.post('/:id/report', requireAuth, asyncHandler(async (req, res) => {
  const reportedId = Number(req.body?.reportedId)
  if (!Number.isInteger(reportedId)) fail(400, '请选择被举报用户')

  const result = db.transaction(() => {
    const invite = db.prepare('SELECT * FROM invites WHERE id = ?').get(req.params.id)
    if (!invite) fail(404, '邀约不存在')
    if (invite.status === 'cancelled') fail(400, '已取消的邀约不可举报')
    if (Date.now() < new Date(invite.scheduled_at).getTime() + REPORT_DELAY_MINUTES * 60 * 1000) {
      fail(400, `约定时间开始 ${REPORT_DELAY_MINUTES} 分钟后才可发起举报`)
    }
    if (reportedId === req.user.id) fail(400, '不能举报自己')

    const all = getInviteParticipants(invite.id)
    const reporter = all.find((item) => item.user_id === req.user.id && item.status === 'active')
    const target = all.find((item) => item.user_id === reportedId && item.status === 'active')
    if (!reporter) fail(403, '只有实际参与该邀约的用户可以举报')
    if (!target) fail(400, '被举报用户未参与或已放弃该邀约')
    if (target.checked_in) fail(400, '该用户已完成口令打卡，不可举报')

    const reportedBefore = db.prepare(`
      SELECT id FROM code_reports WHERE invite_id = ? AND reporter_id = ? AND reported_id = ?
    `).get(invite.id, req.user.id, reportedId)
    if (reportedBefore) fail(400, '你已经举报过该用户')

    const now = new Date().toISOString()
    db.prepare(`
      INSERT INTO code_reports (invite_id, reporter_id, reported_id, reason, created_at)
      VALUES (?, ?, ?, '未输入口令或口令错误，未完成打卡', ?)
    `).run(invite.id, req.user.id, reportedId, now)

    const reputation = changeReputation(
      reportedId,
      -REPORT_PENALTY,
      `邀约 #${invite.id} 未完成口令打卡被举报`,
      invite.id,
      now
    )
    return { reputation, penalty: REPORT_PENALTY }
  })()

  return sendSuccess(res, result, `举报成功，被举报用户扣除 ${REPORT_PENALTY} 点信誉分`)
}))

export default router
