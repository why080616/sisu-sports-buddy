import Database from 'better-sqlite3'
import { config } from './config.js'

const db = new Database(config.dbPath)

// 提升并发读写体验
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// 初始化数据库表结构（幂等）
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('男', '女')),
    college TEXT NOT NULL,
    sports TEXT NOT NULL DEFAULT '[]',
    nickname TEXT,
    contact TEXT,
    reputation INTEGER NOT NULL DEFAULT 100,
    weekly_restore_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    creator_id INTEGER NOT NULL REFERENCES users(id),
    sport TEXT NOT NULL,
    location TEXT NOT NULL,
    scheduled_at TEXT NOT NULL,
    total_slots INTEGER NOT NULL CHECK (total_slots >= 2),
    note TEXT,
    status TEXT NOT NULL DEFAULT 'recruiting',
    reward_settled INTEGER NOT NULL DEFAULT 0,
    creator_code INTEGER,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invite_id INTEGER NOT NULL REFERENCES invites(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    role TEXT NOT NULL CHECK (role IN ('creator', 'member')),
    joined_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'quit', 'cancelled')),
    quit_at TEXT,
    pass_code INTEGER,
    checked_in INTEGER NOT NULL DEFAULT 0,
    checkin_attempts INTEGER NOT NULL DEFAULT 0,
    checkin_at TEXT,
    UNIQUE (invite_id, user_id)
  );

  -- 会话令牌表：token 直接入库校验，避免 JWT 密钥在部署环境不一致导致登录失效
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS credit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    invite_id INTEGER REFERENCES invites(id),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invite_id INTEGER NOT NULL REFERENCES invites(id),
    reporter_id INTEGER NOT NULL REFERENCES users(id),
    reported_id INTEGER NOT NULL REFERENCES users(id),
    reason TEXT NOT NULL DEFAULT '失约举报',
    created_at TEXT NOT NULL,
    UNIQUE (invite_id, reporter_id),
    UNIQUE (invite_id, reported_id)
  );

  -- 口令打卡举报：同一场邀约中，同一举报人对同一被举报人只能举报一次
  CREATE TABLE IF NOT EXISTS code_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invite_id INTEGER NOT NULL REFERENCES invites(id),
    reporter_id INTEGER NOT NULL REFERENCES users(id),
    reported_id INTEGER NOT NULL REFERENCES users(id),
    reason TEXT NOT NULL DEFAULT '未按要求完成口令打卡',
    created_at TEXT NOT NULL,
    UNIQUE (invite_id, reporter_id, reported_id)
  );

  CREATE INDEX IF NOT EXISTS idx_invites_status_time ON invites(status, scheduled_at);
  CREATE INDEX IF NOT EXISTS idx_participants_invite ON participants(invite_id, status);
  CREATE INDEX IF NOT EXISTS idx_participants_user ON participants(user_id, status);
  CREATE INDEX IF NOT EXISTS idx_credit_logs_user ON credit_logs(user_id, created_at);
`)

// 幂等迁移：为旧版本数据库补充新增字段（CREATE TABLE IF NOT EXISTS 不会修改已存在的表）
function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all()
  if (!columns.some((item) => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}
ensureColumn('users', 'weekly_restore_at', 'TEXT')
ensureColumn('invites', 'reward_settled', 'INTEGER NOT NULL DEFAULT 0')
ensureColumn('invites', 'creator_code', 'INTEGER')
ensureColumn('participants', 'pass_code', 'INTEGER')
ensureColumn('participants', 'checked_in', 'INTEGER NOT NULL DEFAULT 0')
ensureColumn('participants', 'checkin_attempts', 'INTEGER NOT NULL DEFAULT 0')
ensureColumn('participants', 'checkin_at', 'TEXT')

// 历史邀约没有口令机制，统一视为已打卡，避免旧数据无法结算奖励
db.exec(`
  UPDATE participants SET checked_in = 1
  WHERE checked_in = 0 AND invite_id IN (SELECT id FROM invites WHERE creator_code IS NULL)
`)

export default db
