// 纯前端数据层：用 localStorage 模拟原后端接口，数据保存在当前浏览器，不依赖服务器。
// 对外暴露与 axios 实例一致的方法：get / post / patch，返回值与后端 sendSuccess 的 data 一致。

const DB_KEY = 'sisu_frontend_db_v1'

const SPORT_LOCATIONS = [
  '上外足球场', '室外篮球场', '棒球场', '排球场', '匹克球场', '沙滩排球场',
  '乒乓球场', '师活篮球场', '旱地冰球场', '羽毛球场', '网球场'
]
const LOCATION_SPORT_MAP = {
  上外足球场: '足球', 室外篮球场: '篮球', 棒球场: '棒球', 排球场: '排球',
  匹克球场: '匹克球', 沙滩排球场: '沙滩排球', 乒乓球场: '乒乓球',
  师活篮球场: '篮球', 旱地冰球场: '旱地冰球', 羽毛球场: '羽毛球', 网球场: '网球'
}
const SPORT_NAMES = [...new Set(Object.values(LOCATION_SPORT_MAP))]
const GENDERS = ['男', '女']
const PUBLISH_THRESHOLD = 90
const JOIN_THRESHOLD = 85
const REPUTATION_MAX = 100
const REPORT_PENALTY = 10
const REPORT_DELAY_MINUTES = 20
const MAX_CHECKIN_ATTEMPTS = 3
const COMPLETE_CREATOR_REWARD = 2
const COMPLETE_MEMBER_REWARD = 1
const WEEKLY_RESTORE_REWARD = 3

// ---------- 基础工具 ----------
const uid = (prefix) => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
const nowIso = () => new Date().toISOString()
const sleep = (ms = 90) => new Promise((resolve) => setTimeout(resolve, ms))
function fail(status, message) {
  const error = new Error(message)
  error.status = status
  throw error
}
function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}
function code(value, label) {
  if (!Number.isInteger(value) || value < 0 || value > 99) fail(400, `${label}需为 0-99 的整数`)
  return value
}

function emptyDb() {
  return { users: [], invites: [], participants: [], creditLogs: [], reports: [], meta: {} }
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.users)) return null
    return parsed
  } catch {
    return null
  }
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function seedDb() {
  const db = emptyDb()
  const after = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
  const createdAt = nowIso()
  const users = [
    ['202110001', '男', '英语学院', ['上外足球场', '室外篮球场', '羽毛球场'], '小林', 'wx_xiaolin'],
    ['202110002', '女', '国际教育学院', ['室外篮球场', '网球场', '匹克球场'], 'Aria', 'wx_aria_02'],
    ['202110003', '男', '新闻传播学院', ['羽毛球场', '乒乓球场', '上外足球场'], '阿哲', 'qq_20311'],
    ['202110004', '女', '经济贸易学院', ['排球场', '沙滩排球场', '乒乓球场'], 'Momo', 'wx_momo']
  ]
  const userRows = users.map(([studentId, gender, college, sports, nickname, contact], index) => ({
    id: index + 1,
    studentId,
    password: '123456',
    gender,
    college,
    sports,
    nickname,
    contact,
    reputation: 100,
    createdAt,
    weeklyRestoreAt: null
  }))
  db.users = userRows

  const invites = [
    [1, '上外足球场', after(3), 6, '五人制，水平不限，带好球鞋和水。'],
    [2, '室外篮球场', after(26), 4, '半场 4v4，希望有一定基础。'],
    [3, '羽毛球场', after(8), 4, '双打为主，球可共享。'],
    [4, '乒乓球场', after(50), 5, '娱乐局，欢迎新手。'],
    [1, '排球场', after(-2), 4, '历史邀约示例，可用于体验失约举报。']
  ]
  const creatorCodes = [12, 34, 56, 78, 90]
  db.invites = invites.map(([creatorId, location, scheduledAt, totalSlots, note], index) => ({
    id: index + 1,
    creatorId,
    sport: LOCATION_SPORT_MAP[location],
    location,
    scheduledAt,
    totalSlots,
    note,
    status: 'recruiting',
    creatorCode: creatorCodes[index],
    createdAt,
    rewardSettled: 0
  }))

  let participantId = 1
  invites.forEach(([creatorId], index) => {
    db.participants.push({
      id: participantId++, inviteId: index + 1, userId: creatorId, role: 'creator',
      joinedAt: after(-11), status: 'active', passCode: null, checkedIn: false,
      checkinAt: null, checkinAttempts: 0, quitAt: null
    })
  })
  const relationships = [
    [0, 1, 21], [0, 2, 22], [0, 3, 23],
    [1, 0, 41], [1, 3, 42],
    [2, 0, 61],
    [4, 1, 81], [4, 2, 82], [4, 3, 83]
  ]
  for (const [inviteIndex, userIndex, passCode] of relationships) {
    db.participants.push({
      id: participantId++, inviteId: inviteIndex + 1, userId: userIndex + 1, role: 'member',
      joinedAt: after(-10), status: 'active', passCode, checkedIn: false,
      checkinAt: null, checkinAttempts: 0, quitAt: null
    })
  }
  saveDb(db)
  return db
}

let db = loadDb() || seedDb()

// ---------- 序列化：与后端 utils/format.js 一致 ----------
function maskStudentId(studentId) {
  const value = String(studentId || '')
  if (value.length <= 4) return '****'
  if (value.length <= 6) return `${value.slice(0, 2)}****`
  return `${value.slice(0, 4)}${'*'.repeat(Math.min(6, value.length - 6))}${value.slice(-2)}`
}

function serializeUser(user, { includeContact = false } = {}) {
  if (!user) return null
  const result = {
    id: user.id,
    studentId: maskStudentId(user.studentId),
    displayName: user.nickname?.trim() || maskStudentId(user.studentId),
    nickname: user.nickname || null,
    gender: user.gender,
    college: user.college,
    sports: Array.isArray(user.sports) ? user.sports : [],
    reputation: user.reputation,
    createdAt: user.createdAt
  }
  if (includeContact) result.contact = user.contact || null
  return result
}

function getParticipants(inviteId) {
  return db.participants
    .filter((item) => item.inviteId === inviteId)
    .sort((a, b) => (a.role === 'creator' ? -1 : 0) - (b.role === 'creator' ? -1 : 0) ||
      new Date(a.joinedAt) - new Date(b.joinedAt))
}

function activeCount(inviteId) {
  return getParticipants(inviteId).filter((item) => item.status === 'active').length
}

function inviteStatus(invite) {
  if (invite.status === 'cancelled') return 'cancelled'
  if (new Date(invite.scheduledAt).getTime() <= Date.now()) return 'ended'
  if (activeCount(invite.id) >= invite.totalSlots) return 'full'
  return 'recruiting'
}

function serializeParticipant(participant, canSeeContact) {
  const user = db.users.find((item) => item.id === participant.userId)
  return {
    ...serializeUser(user, { includeContact: canSeeContact }),
    role: participant.role,
    participantStatus: participant.status,
    joinedAt: participant.joinedAt,
    quitAt: participant.quitAt || null,
    checkedIn: Boolean(participant.checkedIn),
    checkinAttempts: participant.checkinAttempts || 0
  }
}

function serializeInvite(invite, viewerId = null, { withParticipants = false } = {}) {
  const creator = db.users.find((item) => item.id === invite.creatorId)
  const participants = getParticipants(invite.id)
  const count = participants.filter((item) => item.status === 'active').length
  const viewerJoined = viewerId ? participants.some((item) => item.userId === viewerId) : false
  const canSeeContact = viewerJoined || viewerId === invite.creatorId
  const mine = viewerId ? participants.find((item) => item.userId === viewerId) : null
  const myPassCode = mine ? (mine.role === 'creator' ? invite.creatorCode : mine.passCode) : null
  const result = {
    id: invite.id,
    sport: invite.sport,
    location: invite.location,
    scheduledAt: invite.scheduledAt,
    totalSlots: invite.totalSlots,
    activeCount: count,
    remainingSlots: Math.max(0, invite.totalSlots - count),
    note: invite.note || '',
    status: inviteStatus(invite),
    createdAt: invite.createdAt,
    creator: serializeUser(creator, { includeContact: canSeeContact }),
    checkinOpen: invite.status !== 'cancelled' && new Date(invite.scheduledAt).getTime() <= Date.now(),
    reportOpen: invite.status !== 'cancelled' &&
      Date.now() >= new Date(invite.scheduledAt).getTime() + REPORT_DELAY_MINUTES * 60 * 1000,
    myRole: mine?.role || null,
    myPassCode: myPassCode ?? null,
    myCheckedIn: Boolean(mine?.checkedIn),
    myCheckinAttempts: mine?.checkinAttempts || 0,
    maxCheckinAttempts: MAX_CHECKIN_ATTEMPTS
  }
  if (withParticipants) result.participants = participants.map((item) => serializeParticipant(item, canSeeContact))
  if (typeof invite.matchScore === 'number') result.matchScore = invite.matchScore
  return result
}

// ---------- 信誉分与定时奖励 ----------
function changeReputation(userId, delta, reason, inviteId = null) {
  const user = db.users.find((item) => item.id === userId)
  if (!user || !delta) return user?.reputation ?? 0
  let applied = delta
  if (delta > 0) {
    applied = Math.min(applied, REPUTATION_MAX - user.reputation)
    if (applied <= 0) return user.reputation
  }
  user.reputation += applied
  db.creditLogs.push({
    id: uid('log'), userId, delta: applied, reason, inviteId, createdAt: nowIso()
  })
  return user.reputation
}

function penaltyBracket(hoursLeft) {
  if (hoursLeft >= 12) return '12 小时以上'
  if (hoursLeft >= 5) return '5-12 小时'
  if (hoursLeft >= 1) return '1-5 小时'
  return '1 小时内或超时'
}

function withdrawPenalty(scheduledAt, nowMs = Date.now()) {
  const hoursLeft = (new Date(scheduledAt).getTime() - nowMs) / (60 * 60 * 1000)
  if (hoursLeft >= 12) return 0
  if (hoursLeft >= 5) return 3
  if (hoursLeft >= 1) return 5
  return 7
}

// 与后端一致：完成奖励 + 每周日恢复，均幂等；每次请求轻量触发
let lastRewardRun = 0
function runScheduledRewards() {
  const now = Date.now()
  if (now - lastRewardRun < 10 * 1000) return
  lastRewardRun = now
  let changed = false
  const cutoff = new Date(now - 2 * 60 * 60 * 1000).toISOString()
  for (const invite of db.invites) {
    if (invite.rewardSettled || invite.status === 'cancelled' || invite.scheduledAt >= cutoff) continue
    const creator = getParticipants(invite.id).find((item) =>
      item.role === 'creator' && item.status === 'active' && item.checkedIn)
    if (creator) {
      changeReputation(creator.userId, COMPLETE_CREATOR_REWARD, `邀约 #${invite.id} 成功完成（发布奖励）`, invite.id)
      changed = true
    }
    for (const member of getParticipants(invite.id)) {
      if (member.role !== 'member' || member.status !== 'active' || !member.checkedIn) continue
      if (db.reports.some((report) => report.inviteId === invite.id && report.reportedId === member.userId)) continue
      changeReputation(member.userId, COMPLETE_MEMBER_REWARD, `邀约 #${invite.id} 成功完成（参与奖励）`, invite.id)
      changed = true
    }
    invite.rewardSettled = 1
  }
  // 北京时间周日恢复，每周一次
  const beijing = new Date(now + 8 * 60 * 60 * 1000)
  if (beijing.getUTCDay() === 0) {
    const key = beijing.toISOString().slice(0, 10)
    for (const user of db.users) {
      if (user.weeklyRestoreAt === key) continue
      user.weeklyRestoreAt = key
      changeReputation(user.id, WEEKLY_RESTORE_REWARD, '每周日信誉分恢复', null)
      changed = true
    }
  }
  if (changed) saveDb(db)
}

// ---------- 请求处理 ----------
// 登录态直接由 token 决定（token 形如 local_<id>），与 Pinia store 保持同步
function currentUserId() {
  const token = localStorage.getItem('sisu_token') || ''
  const match = token.match(/^local_(\d+)$/)
  return match ? Number(match[1]) : null
}

function requireUser() {
  const user = db.users.find((item) => item.id === currentUserId())
  if (!user) fail(401, '请先登录后再操作')
  return user
}

function parseDayBoundary(value, isEnd) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  if (isEnd) date.setHours(23, 59, 59, 999)
  else date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function handleGet(path, config) {
  const params = config?.params || {}

  if (path === '/auth/me') {
    return serializeUser(requireUser(), { includeContact: true })
  }

  if (path === '/invites' || path === '/invites/') {
    const scope = text(params.scope) || 'hall'
    const currentId = currentUserId()
    const viewer = db.users.find((item) => item.id === currentId) || null
    if (scope === 'recommended' && !viewer) return []
    const sports = text(params.sports).split(',').filter(Boolean)
    const locations = text(params.locations).split(',').filter(Boolean)
    const startAt = parseDayBoundary(params.start, false)
    const endAt = parseDayBoundary(params.end, true)
    const minSlots = Math.max(0, Number(params.minSlots) || 0)
    const sort = text(params.sort) || 'time'
    const preferred = scope === 'recommended' && viewer ? viewer.sports : []

    let list = db.invites.map((row) => ({
      ...row,
      matchScore: scope === 'recommended'
        ? (preferred.includes(row.location) ? 2 : 0) +
          (preferred.some((item) => LOCATION_SPORT_MAP[item] === row.sport) ? 1 : 0)
        : 0
    }))
    list = list.filter((row) => {
      if (inviteStatus(row) !== 'recruiting') return false
      if (scope === 'recommended' && row.matchScore === 0) return false
      if (sports.length && !sports.includes(row.sport)) return false
      if (locations.length && !locations.includes(row.location)) return false
      const time = new Date(row.scheduledAt).getTime()
      if (startAt !== null && time < startAt) return false
      if (endAt !== null && time > endAt) return false
      if (row.totalSlots - activeCount(row.id) < minSlots) return false
      return true
    })
    if (scope === 'recommended') {
      list.sort((a, b) => b.matchScore - a.matchScore || new Date(a.scheduledAt) - new Date(b.scheduledAt))
    } else if (sort === 'created') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } else {
      list.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    }
    return list.map((row) => serializeInvite(row, viewer?.id || null))
  }

  const inviteMatch = path.match(/^\/invites\/(\d+)$/)
  if (inviteMatch) {
    const invite = db.invites.find((item) => item.id === Number(inviteMatch[1]))
    if (!invite) fail(404, '邀约不存在')
    const currentId = currentUserId()
    return serializeInvite(invite, currentId, { withParticipants: true })
  }

  if (path === '/users/me/invites') {
    const user = requireUser()
    const published = db.invites
      .filter((item) => item.creatorId === user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((row) => serializeInvite(row, user.id))
    const joined = db.participants
      .filter((item) => item.userId === user.id && item.role === 'member')
      .map((item) => ({ invite: db.invites.find((row) => row.id === item.inviteId), status: item.status }))
      .filter((item) => item.invite)
      .sort((a, b) => new Date(a.invite.scheduledAt) - new Date(b.invite.scheduledAt))
      .map(({ invite, status }) => ({
        ...serializeInvite(invite, user.id),
        myParticipantStatus: status
      }))
    return { published, joined }
  }

  if (path === '/users/me/credits') {
    const user = requireUser()
    return db.creditLogs
      .filter((item) => item.userId === user.id)
      .slice()
      .reverse()
      .map((row) => {
        const invite = db.invites.find((item) => item.id === row.inviteId)
        return {
          id: row.id,
          delta: row.delta,
          reason: row.reason,
          inviteId: row.inviteId,
          inviteSummary: invite
            ? `${invite.sport} · ${invite.location} · ${new Date(invite.scheduledAt).toLocaleString('zh-CN')}`
            : null,
          createdAt: row.createdAt
        }
      })
  }

  if (path === '/users/me/summary') {
    const user = requireUser()
    return {
      user: serializeUser(user, { includeContact: true }),
      counts: {
        published: db.invites.filter((item) => item.creatorId === user.id).length,
        joined: db.participants.filter((item) =>
          item.userId === user.id && item.role === 'member' && item.status === 'active').length,
        credits: db.creditLogs.filter((item) => item.userId === user.id).length
      }
    }
  }

  fail(404, `未找到接口 ${path}`)
}

function handlePost(path, body) {
  if (path === '/auth/register') {
    const studentId = text(body?.studentId)
    const password = text(body?.password)
    const gender = text(body?.gender)
    const sports = Array.isArray(body?.sports) ? body.sports.filter((item) => SPORT_LOCATIONS.includes(item)) : []
    const nickname = text(body?.nickname)
    const contact = text(body?.contact)
    if (!/^[0-9A-Za-z]{6,20}$/.test(studentId)) fail(400, '学号需为 6-20 位数字或字母')
    if (password.length < 6) fail(400, '密码至少 6 位')
    if (!GENDERS.includes(gender)) fail(400, '请选择有效性别')
    if (!sports.length) fail(400, '请至少选择一项喜好运动类型')
    if (nickname.length > 20) fail(400, '昵称不超过 20 字')
    if (contact.length > 60) fail(400, '联系方式不超过 60 字')
    if (db.users.some((item) => item.studentId === studentId)) fail(409, '该学号已注册，请直接登录')
    const user = {
      id: Math.max(0, ...db.users.map((item) => item.id)) + 1,
      studentId, password, gender, college: '上外学子', sports: [...new Set(sports)],
      nickname: nickname || null, contact: contact || null, reputation: 100,
      createdAt: nowIso(), weeklyRestoreAt: null
    }
    db.users.push(user)
    saveDb(db)
    localStorage.setItem('sisu_token', `local_${user.id}`)
    return { token: `local_${user.id}`, user: serializeUser(user, { includeContact: true }), message: '注册成功' }
  }

  if (path === '/auth/login') {
    const studentId = text(body?.studentId)
    const password = text(body?.password)
    if (!studentId || !password) fail(400, '请输入学号和密码')
    const user = db.users.find((item) => item.studentId === studentId)
    if (!user || user.password !== password) fail(401, '学号或密码错误')
    localStorage.setItem('sisu_token', `local_${user.id}`)
    return { token: `local_${user.id}`, user: serializeUser(user, { includeContact: true }), message: '登录成功' }
  }

  if (path === '/invites') {
    const user = requireUser()
    if (user.reputation < PUBLISH_THRESHOLD) {
      fail(403, `信誉分需达到 ${PUBLISH_THRESHOLD} 分才能发布邀约，当前 ${user.reputation} 分`)
    }
    const location = text(body?.location)
    const scheduledAt = text(body?.scheduledAt)
    const note = text(body?.note)
    const totalSlots = Number(body?.totalSlots)
    const creatorCode = code(body?.creatorCode, '发布者口令')
    if (!SPORT_LOCATIONS.includes(location)) fail(400, '请选择有效的约定地点')
    if (!scheduledAt || Number.isNaN(new Date(scheduledAt).getTime())) fail(400, '请选择有效的约定时间')
    if (new Date(scheduledAt).getTime() <= Date.now()) fail(400, '约定时间必须晚于当前时间')
    if (!Number.isInteger(totalSlots) || totalSlots < 2 || totalSlots > 50) fail(400, '需求总人数需为 2-50 的整数')
    if (note.length > 300) fail(400, '邀约备注不超过 300 字')
    const invite = {
      id: Math.max(0, ...db.invites.map((item) => item.id)) + 1,
      creatorId: user.id,
      sport: LOCATION_SPORT_MAP[location],
      location,
      scheduledAt: new Date(scheduledAt).toISOString(),
      totalSlots, note: note || null, status: 'recruiting',
      creatorCode, createdAt: nowIso(), rewardSettled: 0
    }
    db.invites.push(invite)
    db.participants.push({
      id: Math.max(0, ...db.participants.map((item) => item.id)) + 1,
      inviteId: invite.id, userId: user.id, role: 'creator', joinedAt: nowIso(),
      status: 'active', passCode: null, checkedIn: false, checkinAt: null,
      checkinAttempts: 0, quitAt: null
    })
    saveDb(db)
    return serializeInvite(invite, user.id, { withParticipants: true })
  }

  const actionMatch = path.match(/^\/invites\/(\d+)\/(join|passcode|checkin|quit|cancel|report)$/)
  if (actionMatch) {
    const invite = db.invites.find((item) => item.id === Number(actionMatch[1]))
    if (!invite) fail(404, '邀约不存在')
    const action = actionMatch[2]
    const user = requireUser()
    const mine = db.participants.find((item) => item.inviteId === invite.id && item.userId === user.id)

    if (action === 'join') {
      if (user.reputation < JOIN_THRESHOLD) {
        fail(403, `信誉分需达到 ${JOIN_THRESHOLD} 分才能报名邀约，当前 ${user.reputation} 分`)
      }
      const passCode = code(body?.passCode, '我的口令')
      if (invite.status === 'cancelled') fail(400, '该邀约已取消')
      if (inviteStatus(invite) === 'ended') fail(400, '该邀约已结束')
      if (invite.creatorId === user.id) fail(400, '不能报名自己发布的邀约')
      if (mine?.status === 'active') fail(400, '你已经报名该邀约')
      if (activeCount(invite.id) >= invite.totalSlots) fail(400, '该邀约已满员')
      const legacy = invite.creatorCode === null
      if (mine?.status === 'quit') {
        Object.assign(mine, { status: 'active', joinedAt: nowIso(), quitAt: null, passCode,
          checkedIn: legacy ? true : false, checkinAt: null })
      } else {
        db.participants.push({
          id: Math.max(0, ...db.participants.map((item) => item.id)) + 1,
          inviteId: invite.id, userId: user.id, role: 'member', joinedAt: nowIso(),
          status: 'active', passCode, checkedIn: legacy, checkinAt: null, checkinAttempts: 0, quitAt: null
        })
      }
      saveDb(db)
      return serializeInvite(invite, user.id, { withParticipants: true })
    }

    if (action === 'passcode') {
      const passCode = code(body?.passCode, '我的口令')
      if (!mine || mine.status !== 'active') fail(403, '你当前未参与该邀约')
      if (mine.role === 'creator') fail(400, '发布者口令在创建邀约时设置，不可修改')
      if (mine.passCode !== null) fail(400, '口令已设置，为保证公平不可修改')
      mine.passCode = passCode
      saveDb(db)
      return { passCode }
    }

    if (action === 'checkin') {
      const codeValue = code(body?.code, '打卡口令')
      if (invite.status === 'cancelled') fail(400, '已取消的邀约无需打卡')
      if (new Date(invite.scheduledAt).getTime() > Date.now()) fail(400, '约定时间到达后才可进行口令打卡')
      if (!mine || mine.status !== 'active') fail(403, '你不是该邀约的参与用户')
      if (mine.checkedIn) return { already: true }
      const used = mine.checkinAttempts || 0
      if (used >= MAX_CHECKIN_ATTEMPTS) {
        fail(400, `本次口令输入已达 ${MAX_CHECKIN_ATTEMPTS} 次上限，不能再输入本次口令`)
      }
      let valid = false
      if (mine.role === 'creator') {
        valid = getParticipants(invite.id).some((item) =>
          item.status === 'active' && item.role === 'member' && item.passCode === codeValue)
      } else {
        valid = invite.creatorCode === codeValue
      }
      if (!valid) {
        mine.checkinAttempts = used + 1
        saveDb(db)
        const next = used + 1
        if (next >= MAX_CHECKIN_ATTEMPTS) {
          fail(400, `口令错误，本次口令输入已达 ${MAX_CHECKIN_ATTEMPTS} 次上限，不能再输入本次口令`)
        }
        fail(400, `口令错误，请线下确认后再试；你还有 ${MAX_CHECKIN_ATTEMPTS - next} 次机会`)
      }
      mine.checkedIn = true
      mine.checkinAt = nowIso()
      saveDb(db)
      return { already: false }
    }

    if (action === 'quit') {
      if (invite.status === 'cancelled') fail(400, '该邀约已取消，无法重复放弃')
      if (!mine || mine.status !== 'active') fail(400, '你当前未参与该邀约')
      if (mine.role === 'creator') fail(400, '发布者请使用「取消邀约」操作')
      const now = Date.now()
      const hoursLeft = (new Date(invite.scheduledAt).getTime() - now) / (60 * 60 * 1000)
      const penalty = withdrawPenalty(invite.scheduledAt, now)
      mine.status = 'quit'
      mine.quitAt = new Date(now).toISOString()
      const reputation = changeReputation(user.id, -penalty,
        `邀约 #${invite.id} 主动放弃（${penaltyBracket(hoursLeft)}）`, invite.id)
      saveDb(db)
      return {
        penalty, reputation,
        message: penalty ? `已放弃，扣除 ${penalty} 点信誉分` : '已放弃，未扣除信誉分'
      }
    }

    if (action === 'cancel') {
      if (invite.creatorId !== user.id) fail(403, '只有发布者可以取消整场邀约')
      if (invite.status === 'cancelled') fail(400, '该邀约已取消')
      if (inviteStatus(invite) === 'ended') fail(400, '邀约已结束，无法取消')
      const now = Date.now()
      const hoursLeft = (new Date(invite.scheduledAt).getTime() - now) / (60 * 60 * 1000)
      const penalty = withdrawPenalty(invite.scheduledAt, now)
      invite.status = 'cancelled'
      for (const item of getParticipants(invite.id)) {
        item.status = 'cancelled'
        item.quitAt = new Date(now).toISOString()
      }
      const reputation = changeReputation(user.id, -penalty,
        `取消邀约 #${invite.id}（${penaltyBracket(hoursLeft)}）`, invite.id)
      saveDb(db)
      return {
        penalty, reputation,
        message: penalty ? `邀约已取消，扣除 ${penalty} 点信誉分` : '邀约已取消，未扣除信誉分'
      }
    }

    if (action === 'report') {
      const reportedId = Number(body?.reportedId)
      if (!Number.isInteger(reportedId)) fail(400, '请选择被举报用户')
      if (invite.status === 'cancelled') fail(400, '已取消的邀约不可举报')
      if (Date.now() < new Date(invite.scheduledAt).getTime() + REPORT_DELAY_MINUTES * 60 * 1000) {
        fail(400, `约定时间开始 ${REPORT_DELAY_MINUTES} 分钟后才可发起举报`)
      }
      if (reportedId === user.id) fail(400, '不能举报自己')
      const reporter = getParticipants(invite.id).find((item) =>
        item.userId === user.id && item.status === 'active')
      const target = getParticipants(invite.id).find((item) =>
        item.userId === reportedId && item.status === 'active')
      if (!reporter) fail(403, '只有实际参与该邀约的用户可以举报')
      if (!target) fail(400, '被举报用户未参与或已放弃该邀约')
      if (target.checkedIn) fail(400, '该用户已完成口令打卡，不可举报')
      if (db.reports.some((item) => item.inviteId === invite.id &&
        item.reporterId === user.id && item.reportedId === reportedId)) {
        fail(400, '你已经举报过该用户')
      }
      db.reports.push({
        id: uid('report'), inviteId: invite.id, reporterId: user.id,
        reportedId, reason: '未输入口令或口令错误，未完成打卡', createdAt: nowIso()
      })
      const reputation = changeReputation(reportedId, -REPORT_PENALTY,
        `邀约 #${invite.id} 未完成口令打卡被举报`, invite.id)
      saveDb(db)
      return { reputation, penalty: REPORT_PENALTY, message: `举报成功，被举报用户扣除 ${REPORT_PENALTY} 点信誉分` }
    }
  }

  fail(404, `未找到接口 ${path}`)
}

function handlePatch(path, body) {
  if (path === '/users/me') {
    const user = requireUser()
    if (Object.prototype.hasOwnProperty.call(body || {}, 'nickname')) {
      const nickname = text(body.nickname)
      if (nickname.length > 20) fail(400, '昵称不超过 20 字')
      user.nickname = nickname || null
    }
    if (Object.prototype.hasOwnProperty.call(body || {}, 'sports')) {
      if (!Array.isArray(body.sports)) fail(400, '常用场地需为列表')
      const sports = body.sports.filter((item) => SPORT_LOCATIONS.includes(item))
      if (!sports.length) fail(400, '请至少保留一项常用场地')
      user.sports = [...new Set(sports)]
    }
    saveDb(db)
    return serializeUser(user, { includeContact: true })
  }
  fail(404, `未找到接口 ${path}`)
}

// 每次请求前同步一次 localStorage，保证多标签页之间数据一致
function syncDb() {
  const latest = loadDb()
  if (latest) db = latest
}

const request = {
  async get(path, config) {
    await sleep()
    syncDb()
    runScheduledRewards()
    return handleGet(path, config)
  },
  async post(path, body) {
    await sleep()
    syncDb()
    runScheduledRewards()
    return handlePost(path, body)
  },
  async patch(path, body) {
    await sleep()
    syncDb()
    runScheduledRewards()
    return handlePatch(path, body)
  }
}

export default request
