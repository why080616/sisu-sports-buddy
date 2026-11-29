// 场地选项：与用户「喜好运动类型」多选选项完全一致
export const SPORT_LOCATIONS = [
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

// 由约定地点推导展示用的运动项目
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

// 供筛选使用的运动项目（去重）
export const SPORT_NAMES = [...new Set(Object.values(LOCATION_SPORT_MAP))]

export const GENDERS = ['男', '女']

export const PUBLISH_THRESHOLD = 90
export const JOIN_THRESHOLD = 85

// 信誉分上限：达到 100 分后不再增加
export const REPUTATION_MAX = 100

export const REPORT_PENALTY = 10

// 举报需在约定时间开始 20 分钟后才可发起
export const REPORT_DELAY_MINUTES = 20

// 口令打卡：每人每场最多 3 次输入机会
export const MAX_CHECKIN_ATTEMPTS = 3

// 信誉分恢复奖励
export const COMPLETE_CREATOR_REWARD = 2   // 发布的邀约成功完成，发布者 +2
export const COMPLETE_MEMBER_REWARD = 1    // 参与的邀约成功完成，参与者 +1
export const WEEKLY_RESTORE_REWARD = 3     // 每周日恢复 +3
