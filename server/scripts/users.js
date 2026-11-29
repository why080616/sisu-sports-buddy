import bcrypt from 'bcryptjs'
import db from '../src/db.js'

// 用户管理脚本：
//   node server/scripts/users.js                 列出所有用户
//   node server/scripts/users.js reset 学号 新密码  重置指定用户密码
// 注意：密码为 bcrypt 单向哈希，无法查看明文，只能重置。

const [command, studentId, newPassword] = process.argv.slice(2)

function listUsers() {
  const rows = db.prepare(`
    SELECT id, student_id, nickname, gender, college, sports, contact, reputation, created_at
    FROM users ORDER BY id
  `).all()
  if (!rows.length) {
    console.log('当前没有注册用户。')
    return
  }
  console.log(`共 ${rows.length} 个用户：\n`)
  console.log('ID'.padEnd(5) + '学号'.padEnd(14) + '昵称'.padEnd(12) + '学院'.padEnd(16) + '信誉分')
  console.log('-'.repeat(70))
  for (const row of rows) {
    const sports = JSON.parse(row.sports || '[]').join('/')
    console.log(
      String(row.id).padEnd(5) +
      row.student_id.padEnd(14) +
      (row.nickname || '').padEnd(12) +
      row.college.padEnd(16) +
      String(row.reputation)
    )
    console.log(`      常用场地：${sports || '未填写'}　联系方式：${row.contact || '未填写'}　注册：${row.created_at}`)
  }
  console.log('\n提示：密码为加密存储，无法查看明文；可用 reset 命令重置。')
}

function resetPassword() {
  if (!studentId || !newPassword) {
    console.error('用法：node server/scripts/users.js reset <学号> <新密码>')
    process.exit(1)
  }
  const user = db.prepare('SELECT id, student_id FROM users WHERE student_id = ?').get(studentId)
  if (!user) {
    console.error(`未找到学号 ${studentId} 的用户`)
    process.exit(1)
  }
  const hash = bcrypt.hashSync(newPassword, 10)
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id)
  console.log(`已重置 ${user.student_id} 的密码为：${newPassword}`)
}

if (!command || command === 'list') {
  listUsers()
} else if (command === 'reset') {
  resetPassword()
} else {
  console.error(`未知命令：${command}`)
  console.error('用法：node server/scripts/users.js [list | reset <学号> <新密码>]')
  process.exit(1)
}

db.close()
