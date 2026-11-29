import bcrypt from 'bcryptjs'
import db from '../src/db.js'
import { LOCATION_SPORT_MAP } from '../src/constants.js'

// 演示数据脚本：仅在用户表为空时写入，避免覆盖真实数据
const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get()
if (existing.count > 0) {
  console.log('检测到已有用户数据，跳过演示数据写入。')
  process.exit(0)
}

const isoAfter = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
const passwordHash = bcrypt.hashSync('123456', 10)

const seed = db.transaction(() => {
  const insertUser = db.prepare(`
    INSERT INTO users (student_id, password_hash, gender, college, sports, nickname, contact, reputation, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 100, ?)
  `)
  const now = new Date().toISOString()
  const users = [
    ['202110001', '男', '英语学院', ['上外足球场', '室外篮球场', '羽毛球场'], '小林', 'wx_xiaolin'],
    ['202110002', '女', '国际教育学院', ['室外篮球场', '网球场', '匹克球场'], 'Aria', 'wx_aria_02'],
    ['202110003', '男', '新闻传播学院', ['羽毛球场', '乒乓球场', '上外足球场'], '阿哲', 'qq_20311'],
    ['202110004', '女', '经济贸易学院', ['排球场', '沙滩排球场', '乒乓球场'], 'Momo', 'wx_momo']
  ]
  const userIds = users.map((row) => Number(insertUser.run(row[0], passwordHash, row[1], row[2], JSON.stringify(row[3]), row[4], row[5], now).lastInsertRowid))

  const insertInvite = db.prepare(`
    INSERT INTO invites (creator_id, sport, location, scheduled_at, total_slots, note, status, creator_code, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'recruiting', ?, ?)
  `)
  const insertParticipant = db.prepare(`
    INSERT INTO participants (invite_id, user_id, role, joined_at, status, pass_code, checked_in)
    VALUES (?, ?, ?, ?, 'active', ?, ?)
  `)

  const invites = [
    [userIds[0], '上外足球场', isoAfter(3), 6, '五人制，水平不限，带好球鞋和水。'],
    [userIds[1], '室外篮球场', isoAfter(26), 4, '半场 4v4，希望有一定基础。'],
    [userIds[2], '羽毛球场', isoAfter(8), 4, '双打为主，球可共享。'],
    [userIds[3], '乒乓球场', isoAfter(50), 5, '娱乐局，欢迎新手。'],
    [userIds[0], '排球场', isoAfter(-2), 4, '历史邀约示例，可用于体验失约举报。']
  ]
  const creatorCodes = [12, 34, 56, 78, 90]
  const inviteIds = invites.map((row, index) => Number(insertInvite.run(
    row[0], LOCATION_SPORT_MAP[row[1]], row[1], row[2], row[3], row[4], creatorCodes[index], now
  ).lastInsertRowid))

  // 发布者自身也作为参与用户，方便演示打卡
  invites.forEach((row, index) => {
    insertParticipant.run(inviteIds[index], row[0], 'creator', isoAfter(-11), null, 0)
  })

  const relationships = [
    [0, 1, 21], [0, 2, 22], [0, 3, 23],
    [1, 0, 41], [1, 3, 42],
    [2, 0, 61],
    [4, 1, 81], [4, 2, 82], [4, 3, 83]
  ]
  for (const [inviteIndex, userIndex, code] of relationships) {
    insertParticipant.run(inviteIds[inviteIndex], userIds[userIndex], 'member', isoAfter(-10), code, 0)
  }
})

seed()
console.log('演示数据写入完成：')
console.log('账号 202110001 / 202110002 / 202110003 / 202110004，密码统一为 123456')
db.close()
