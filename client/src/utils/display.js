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
