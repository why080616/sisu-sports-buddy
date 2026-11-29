export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

export function formatFullDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('zh-CN', { hour12: false })
}

export const STATUS_META = {
  recruiting: { label: '招募中', type: 'primary' },
  full: { label: '已满员', type: 'warning' },
  ended: { label: '已结束', type: 'info' },
  cancelled: { label: '已取消', type: 'danger' }
}

export const PARTICIPANT_STATUS_META = {
  active: { label: '参与中', type: 'success' },
  quit: { label: '已放弃', type: 'info' },
  cancelled: { label: '随邀约取消', type: 'danger' }
}

export function statusTag(status) {
  return STATUS_META[status] || { label: '未知', type: 'info' }
}

export function participantStatusTag(status) {
  return PARTICIPANT_STATUS_META[status] || { label: '未知', type: 'info' }
}

export function summarizeNote(note, maxLength = 60) {
  const text = note || '暂无补充说明'
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

export function initials(name) {
  return (name || 'S').trim().slice(0, 1).toUpperCase()
}

// 相对时间：今天 19:00 / 明天 09:00 / 周三 15:00 / 12-05 10:00
export function formatRelativeTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const now = new Date()
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const dayDiff = Math.round((targetDay - startOfToday) / 86400000)
  if (dayDiff === 0) return `今天 ${time}`
  if (dayDiff === 1) return `明天 ${time}`
  if (dayDiff === 2) return `后天 ${time}`
  if (dayDiff > 2 && dayDiff < 7) return `${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]} ${time}`
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${time}`
}

// 运动首字：足球 → 足，羽毛球 → 羽，沙滩排球 → 沙
export function sportInitial(sport) {
  return (sport || '运').trim().slice(0, 1)
}

// 剩余紧迫状态：快满员用暖色
export function urgencyMeta(invite) {
  const remaining = Number(invite?.remainingSlots ?? 0)
  if (remaining === 0) return { label: '已满员', tone: 'muted' }
  if (remaining <= 2) return { label: `仅剩 ${remaining} 位`, tone: 'warm' }
  return { label: `剩余 ${remaining} 位`, tone: 'blue' }
}
