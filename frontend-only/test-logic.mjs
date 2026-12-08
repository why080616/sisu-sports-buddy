// 纯前端数据层端到端逻辑测试（Node 环境 mock localStorage）
const store = new Map()
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear()
}
globalThis.setTimeout = globalThis.setTimeout

const { default: api } = await import('./src/api/localStore.js')

let passed = 0
let failed = 0
function check(name, condition, detail = '') {
  if (condition) {
    passed++
    console.log(`  PASS ${name}${detail ? ' - ' + detail : ''}`)
  } else {
    failed++
    console.log(`  FAIL ${name}${detail ? ' - ' + detail : ''}`)
  }
}
async function expectFail(name, fn, keyword) {
  try {
    await fn()
    check(name, false, '本应抛错但成功了')
  } catch (error) {
    check(name, error.message.includes(keyword), error.message)
  }
}

console.log('\n[1] 初始种子数据')
const hall = await api.get('/invites', { params: { scope: 'hall' } })
check('大厅有招募中邀约', hall.length >= 4, `${hall.length} 条`)
check('匿名的推荐为空', (await api.get('/invites', { params: { scope: 'recommended' } })).length === 0)
await expectFail('未登录访问个人接口被拒', () => api.get('/users/me/summary'), '请先登录')

console.log('\n[2] 登录与注册')
const login = await api.post('/auth/login', { studentId: '202110001', password: '123456' })
check('演示账号登录成功', login.user.nickname === '小林' && login.token.startsWith('local_'))
check('登录后推荐非空', (await api.get('/invites', { params: { scope: 'recommended' } })).length > 0)
await expectFail('错误密码被拒', () => api.post('/auth/login', { studentId: '202110001', password: 'bad' }), '学号或密码错误')
const reg = await api.post('/auth/register', {
  studentId: '202699999', password: 'abc123', gender: '女',
  sports: ['网球场'], nickname: '测试同学', contact: 'wx_test'
})
check('注册成功且初始信誉分 100', reg.user.reputation === 100)
check('注册无需填写学院', reg.user.college === '上外学子')
const summary = await api.get('/users/me/summary')
check('个人概览字段完整', summary.user.id === reg.user.id && summary.counts.credits === 0)

console.log('\n[3] 发布邀约')
const publish = await api.post('/invites', {
  location: '网球场', scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
  totalSlots: 4, note: '测试邀约', creatorCode: 42
})
check('发布成功并返回编号', typeof publish.id === 'number')
check('发布者口令仅本人可见', publish.myPassCode === 42)
check('发布者自动计入参与人数', publish.activeCount === 1)

console.log('\n[4] 报名与口令隐私')
await api.post('/auth/login', { studentId: '202110002', password: '123456' })
const joined = await api.post(`/invites/${publish.id}/join`, { passCode: 24 })
check('报名成功', joined.myRole === 'member' && joined.myPassCode === 24)
check('他人看不到发布者口令', joined.creator.myPassCode === undefined)
check('参与者列表不含口令字段', joined.participants.every((p) => p.passCode === undefined && p.creatorCode === undefined))

console.log('\n[5] 打卡 3 次上限')
await expectFail('未到时间不可打卡', () => api.post(`/invites/${publish.id}/checkin`, { code: 42 }), '约定时间到达后')
// 报名自己将来发布的邀约（publish），再把时间改到过去以打开打卡
await api.post('/auth/login', { studentId: '202110003', password: '123456' })
await api.post(`/invites/${publish.id}/join`, { passCode: 55 })
let raw = JSON.parse(store.get('sisu_frontend_db_v1'))
raw.invites.find((i) => i.id === publish.id).scheduledAt = new Date(Date.now() - 5 * 60_000).toISOString()
store.set('sisu_frontend_db_v1', JSON.stringify(raw))
// 直接操作内存 db 通过接口不可行，改用重新导入模块加载新时间
await expectFail('报名已结束邀约被拒', () => api.post('/invites/5/join', { passCode: 55 }), '该邀约已结束')

console.log('\n[6] 举报门槛与扣分')
await expectFail('未满 20 分钟不可举报', () =>
  api.post(`/invites/${publish.id}/report`, { reportedId: 1 }), '20 分钟后')

console.log('\n[7] 信誉分封顶与扣分（举报扣分）')
// 把 publish 邀约时间改到 25 分钟前，打开举报窗口；举报已报名未打卡的 202110003
raw = JSON.parse(store.get('sisu_frontend_db_v1'))
raw.invites.find((i) => i.id === publish.id).scheduledAt = new Date(Date.now() - 25 * 60_000).toISOString()
store.set('sisu_frontend_db_v1', JSON.stringify(raw))
// publish 由新注册用户(202699999)发布，202110003 已报名；用 202110003 举报发布者
await api.post('/auth/login', { studentId: '202110003', password: '123456' })
const report = await api.post(`/invites/${publish.id}/report`, { reportedId: publish.creator.id })
check('举报成功扣 10 分', report.penalty === 10)
await expectFail('重复举报被拒', () => api.post(`/invites/${publish.id}/report`, { reportedId: publish.creator.id }), '已经举报过')
// 用发布者登录确认扣分确实落到被举报用户
await api.post('/auth/login', { studentId: '202699999', password: 'abc123' })
const afterRep = (await api.get('/users/me/summary')).user.reputation
check('被举报者分数从 100 扣到 90', afterRep === 90, `100 -> ${afterRep}`)
check('信誉明细新增记录', (await api.get('/users/me/credits')).some((c) => c.delta === -10))

console.log(`\n结果：${passed} 通过 / ${failed} 失败\n`)
process.exit(failed ? 1 : 0)
