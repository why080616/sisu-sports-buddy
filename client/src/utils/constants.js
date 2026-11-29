export const LOCATIONS = [
  '上外足球场',
  '室外篮球场',
  '棒球场',
  '排球场',
  '匹克球场',
  '沙滩排球场',
  '乒乓球场',
  '师活篮球场',
  '旱地冰球场',
  '羽毛球场',
  '网球场'
]

export const LOCATION_SPORT_MAP = {
  上外足球场: '足球',
  室外篮球场: '篮球',
  棒球场: '棒球',
  排球场: '排球',
  匹克球场: '匹克球',
  沙滩排球场: '沙滩排球',
  乒乓球场: '乒乓球',
  师活篮球场: '篮球',
  旱地冰球场: '旱地冰球',
  羽毛球场: '羽毛球',
  网球场: '网球'
}

export const SPORT_NAMES = [...new Set(Object.values(LOCATION_SPORT_MAP))]

export const COLLEGES = [
  '英语学院',
  '国际教育学院',
  '新闻传播学院',
  '经济贸易学院',
  '语言类学院',
  '法学院',
  '东方语学院',
  '欧洲语学院',
  '日本语学院',
  '俄语学院',
  '德语学院',
  '法语学院',
  '西班牙语学院',
  '阿拉伯语学院',
  '高级翻译学院',
  '文学研究所',
  '体育教研部',
  '其他学院'
]

export const PUBLISH_THRESHOLD = 90
export const JOIN_THRESHOLD = 85

export const CREDIT_RULES = [
  { condition: '邀约成功完成 · 发布者', delta: 2, type: 'reward' },
  { condition: '邀约成功完成 · 参与者', delta: 1, type: 'reward' },
  { condition: '每周日信誉分恢复', delta: 3, type: 'reward' },
  { condition: '约定时间前 12 小时及以上放弃', delta: 0, type: 'info' },
  { condition: '约定时间前 5-12 小时放弃', delta: -3, type: 'warning' },
  { condition: '约定时间前 1-5 小时放弃', delta: -5, type: 'warning' },
  { condition: '约定时间前 1 小时内或超时放弃', delta: -7, type: 'danger' },
  { condition: '未完成口令打卡被举报', delta: -10, type: 'danger' },
  { condition: '信誉分上限（加分超过 100 部分不计）', delta: 0, type: 'info' }
]
