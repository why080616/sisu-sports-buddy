import db from '../src/db.js'
import { config } from '../src/config.js'

// 导入 db 模块即完成建表，此脚本仅用于显式初始化与提示
console.log('数据库初始化完成:', config.dbPath)
db.close()
