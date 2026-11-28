// 统一 HTTP 响应与错误处理工具

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function fail(status, message) {
  throw new HttpError(status, message)
}

export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

export function sendSuccess(res, data = null, message = 'ok') {
  return res.json({ success: true, message, data })
}

// 兼容 ?sports=篮球,足球 与 ?sports[]=篮球&sports[]=足球
export function parseMultiQuery(value) {
  if (!value) return []
  const list = Array.isArray(value) ? value : [value]
  return list
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter(Boolean)
}
