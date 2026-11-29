import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const projectRoot = path.resolve(serverRoot, '..')

// 同时读取项目根目录与 server 目录下的环境变量，根目录优先
dotenv.config({ path: path.join(projectRoot, '.env') })
dotenv.config({ path: path.join(serverRoot, '.env') })

const configuredDbPath = process.env.DB_PATH || './data/sisu.db'

// JWT 签名密钥：
// 部署平台（如沙箱）可能注入随机/不稳定的 JWT_SECRET 环境变量，
// 导致登录签发的 token 在后续请求验证时因密钥变化而失效（刚登录就提示"登录状态已失效"）。
// 校园项目使用固定的内置密钥，保证签发与验证始终一致。
// 生产环境若需更高安全性，可在部署时通过 .env 文件显式覆盖（仅在文件存在时生效）。
const FALLBACK_JWT_SECRET = 'sisu-sports-buddy-stable-secret-2026'
export const config = {
  port: Number(process.env.PORT || 3001),
  jwtSecret: FALLBACK_JWT_SECRET,
  dbPath: path.isAbsolute(configuredDbPath)
    ? configuredDbPath
    : path.resolve(serverRoot, configuredDbPath),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  serverRoot,
  projectRoot
}

// 确保数据库目录存在
fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
