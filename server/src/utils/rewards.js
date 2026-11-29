import db from '../db.js'
import {
  COMPLETE_CREATOR_REWARD,
  COMPLETE_MEMBER_REWARD,
  WEEKLY_RESTORE_REWARD
} from '../constants.js'
import { changeReputation } from './format.js'

// 以北京时间计算日期 key，用于「每周日恢复」的幂等判断
function beijingNow(now = new Date()) {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000)
}

function beijingDateKey(now = new Date()) {
  return beijingNow(now).toISOString().slice(0, 10)
}

function isBeijingSunday(now = new Date()) {
  return beijingNow(now).getUTCDay() === 0
}

/**
 * 结算已成功完成的邀约奖励：
 * - 约定时间已过、且未被取消（status != 'cancelled'）的邀约视为「成功完成」
 * - 发布者 +2；每位未放弃、完成口令打卡且未被举报的参与者 +1
 * - 通过 invites.reward_settled 标记保证只结算一次；加分统一在 changeReputation 封顶 100
 */
export function settleCompletedInvites(now = new Date()) {
  const nowIso = now.toISOString()
  // 约定时间后预留 2 小时打卡/举报窗口，窗口结束后再结算奖励
  const cutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString()
  const expired = db.prepare(`
    SELECT id, creator_id FROM invites
    WHERE reward_settled = 0 AND status != 'cancelled' AND scheduled_at < ?
  `).all(cutoff)
  if (!expired.length) return 0

  const settle = db.transaction(() => {
    const markStmt = db.prepare('UPDATE invites SET reward_settled = 1 WHERE id = ?')
    const reportedStmt = db.prepare('SELECT 1 FROM code_reports WHERE invite_id = ? AND reported_id = ?')
    const legacyReportedStmt = db.prepare('SELECT 1 FROM reports WHERE invite_id = ? AND reported_id = ?')
    const creatorStmt = db.prepare(`
      SELECT 1 FROM participants WHERE invite_id = ? AND role = 'creator' AND status = 'active' AND checked_in = 1
    `)
    const memberStmt = db.prepare(`
      SELECT user_id FROM participants
      WHERE invite_id = ? AND role = 'member' AND status = 'active' AND checked_in = 1
    `)

    for (const invite of expired) {
      // 发布者奖励：需完成口令打卡
      if (creatorStmt.get(invite.id)) {
        changeReputation(
          invite.creator_id,
          COMPLETE_CREATOR_REWARD,
          `邀约 #${invite.id} 成功完成（发布奖励）`,
          invite.id,
          nowIso
        )
      }
      // 参与者奖励：需实际参与到底、完成口令打卡，且未被举报
      const members = memberStmt.all(invite.id)
      for (const member of members) {
        if (reportedStmt.get(invite.id, member.user_id) || legacyReportedStmt.get(invite.id, member.user_id)) continue
        changeReputation(
          member.user_id,
          COMPLETE_MEMBER_REWARD,
          `邀约 #${invite.id} 成功完成（参与奖励）`,
          invite.id,
          nowIso
        )
      }
      markStmt.run(invite.id)
    }
    return expired.length
  })

  return settle()
}

/**
 * 每周日信誉分恢复：北京时间每周日为所有用户恢复 3 分。
 * 通过 users.weekly_restore_at 记录上次发放日期，保证每周只发放一次；
 * 批量发放给所有用户，只要周日有人访问即可全员恢复。
 */
export function grantWeeklyRestore(now = new Date()) {
  if (!isBeijingSunday(now)) return 0
  const key = beijingDateKey(now)
  const nowIso = now.toISOString()
  const users = db.prepare(`
    SELECT id FROM users
    WHERE weekly_restore_at IS NULL OR weekly_restore_at != ?
  `).all(key)
  if (!users.length) return 0

  const grant = db.transaction(() => {
    const updateStmt = db.prepare('UPDATE users SET weekly_restore_at = ? WHERE id = ?')
    for (const user of users) {
      changeReputation(user.id, WEEKLY_RESTORE_REWARD, '每周日信誉分恢复', null, nowIso)
      updateStmt.run(key, user.id)
    }
    return users.length
  })

  return grant()
}

// 轻量节流：避免每个请求都扫描，10 秒内只跑一次；规则本身幂等，节流失效也安全
let lastRunAt = 0
const THROTTLE_MS = 10 * 1000

export function runScheduledRewards(force = false) {
  const now = Date.now()
  if (!force && now - lastRunAt < THROTTLE_MS) return
  lastRunAt = now
  try {
    settleCompletedInvites()
    grantWeeklyRestore()
  } catch (error) {
    console.error('[SISU rewards] 奖励结算失败:', error?.message || error)
  }
}
