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

export const config = {
  port: Number(process.env.PORT || 3001),
  jwtSecret: process.env.JWT_SECRET || 'sisu-sports-buddy-dev-secret',
  dbPath: path.isAbsolute(configuredDbPath)
    ? configuredDbPath
    : path.resolve(serverRoot, configuredDbPath),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  serverRoot,
  projectRoot
}

// 确保数据库目录存在
fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
