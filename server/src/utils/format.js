import db from '../db.js'
import { SPORT_LOCATIONS } from '../constants.js'

// 学号脱敏：保留前 4 位与后 2 位
export function maskStudentId(studentId) {
  const value = String(studentId || '')
  if (value.length <= 4) return '****'
  if (value.length <= 6) return `${value.slice(0, 2)}****`
  return `${value.slice(0, 4)}${'*'.repeat(Math.min(6, value.length - 6))}${value.slice(-2)}`
}

export function getDisplayName(user) {
  return user?.nickname?.trim() || maskStudentId(user?.student_id)
}

export function parseSports(value) {
  if (!value) return []
  let list = value
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value)
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []
  return [...new Set(list.filter((item) => SPORT_LOCATIONS.includes(item)))]
}

export function serializeUser(user, { includeContact = false } = {}) {
  if (!user) return null
  const result = {
    id: user.id,
    studentId: maskStudentId(user.student_id),
    displayName: getDisplayName(user),
    nickname: user.nickname || null,
    gender: user.gender,
    college: user.college,
    sports: parseSports(user.sports),
    reputation: user.reputation,
    createdAt: user.created_at
  }
  if (includeContact) result.contact = user.contact || null
  return result
}

const participantStmt = db.prepare(`
  SELECT p.*, u.student_id, u.nickname, u.college, u.reputation, u.contact, u.gender
  FROM participants p
  JOIN users u ON u.id = p.user_id
  WHERE p.invite_id = ?
  ORDER BY CASE p.role WHEN 'creator' THEN 0 ELSE 1 END, p.joined_at ASC
`)

export function getInviteParticipants(inviteId) {
  return participantStmt.all(inviteId)
}

export function getActiveParticipants(inviteId) {
  return getInviteParticipants(inviteId).filter((item) => item.status === 'active')
}

export function getActiveCount(inviteId) {
  return getActiveParticipants(inviteId).length
}

export function getInviteStatus(invite, activeCount = getActiveCount(invite.id)) {
  if (invite.status === 'cancelled') return 'cancelled'
  if (new Date(invite.scheduled_at).getTime() <= Date.now()) return 'ended'
  if (activeCount >= invite.total_slots) return 'full'
  return 'recruiting'
}

export function serializeParticipant(participant, canSeeContact) {
  const user = {
    id: participant.user_id,
    student_id: participant.student_id,
    nickname: participant.nickname,
    college: participant.college,
    reputation: participant.reputation,
    gender: participant.gender,
    contact: participant.contact
  }
  return {
    ...serializeUser(user, { includeContact: canSeeContact }),
    role: participant.role,
    participantStatus: participant.status,
    joinedAt: participant.joined_at,
    quitAt: participant.quit_at || null
  }
}

export function serializeInvite(invite, viewerId = null, { withParticipants = false } = {}) {
  const creator = db.prepare('SELECT * FROM users WHERE id = ?').get(invite.creator_id)
  const participants = getInviteParticipants(invite.id)
  const activeCount = participants.filter((item) => item.status === 'active').length
  const viewerJoined = viewerId
    ? participants.some((item) => item.user_id === viewerId)
    : false
  const canSeeContact = viewerJoined || viewerId === invite.creator_id

  const result = {
    id: invite.id,
    sport: invite.sport,
    location: invite.location,
    scheduledAt: invite.scheduled_at,
    totalSlots: invite.total_slots,
    activeCount,
    remainingSlots: Math.max(0, invite.total_slots - activeCount),
    note: invite.note || '',
    status: getInviteStatus(invite, activeCount),
    createdAt: invite.created_at,
    creator: serializeUser(creator, { includeContact: canSeeContact })
  }

  if (withParticipants) {
    result.participants = participants.map((item) => serializeParticipant(item, canSeeContact))
  }
  if (typeof invite.matchScore === 'number') result.matchScore = invite.matchScore
  return result
}

// 根据约定时间计算主动放弃应扣信誉分
export function calculateWithdrawPenalty(scheduledAt, now = Date.now()) {
  const target = new Date(scheduledAt).getTime()
  if (Number.isNaN(target)) return 7
  const hoursLeft = (target - now) / (60 * 60 * 1000)
  if (hoursLeft >= 12) return 0
  if (hoursLeft >= 5) return 3
  if (hoursLeft >= 1) return 5
  return 7
}

// 信誉分变动统一入口：更新分数并写入明细
export function changeReputation(userId, delta, reason, inviteId = null, now = new Date().toISOString()) {
  if (!delta) {
    return db.prepare('SELECT reputation FROM users WHERE id = ?').get(userId)?.reputation ?? 0
  }
  db.prepare('UPDATE users SET reputation = reputation + ? WHERE id = ?').run(delta, userId)
  db.prepare(`
    INSERT INTO credit_logs (user_id, delta, reason, invite_id, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, delta, reason, inviteId, now)
  return db.prepare('SELECT reputation FROM users WHERE id = ?').get(userId).reputation
}
