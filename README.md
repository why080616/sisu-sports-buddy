# SISU Sports Buddy

上外松江校区体育搭子匹配平台。面向上海外国语大学松江校区在校学生，提供校内运动邀约发布、筛选查找、智能推荐与履约信誉分约束能力。

技术栈：**Vue 3 + Element Plus + Vite**（前端）、**Node.js + Express**（后端）、**SQLite**（数据库）。项目结构规范，依赖轻量，适合校园项目本地运行与 GitHub 托管。

---

## 一、功能清单

### 用户体系

- 学号唯一注册与登录，密码使用 bcrypt 加盐哈希存储
- 注册信息：学号、性别、所属学院、喜好运动类型（多选）、昵称（可选）、联系方式（可选）
- 学号脱敏对外展示，例如 `202110001` 展示为 `2021****01`
- 信誉分初始固定 100 分，全平台公开可见，无上限
- 联系方式仅同邀约参与用户可见

### 邀约发布

- 发布者信誉分 ≥ 90 才可发布
- 约定地点固定 11 个校内场地，运动项目由场地自动推导
- 约定时间必须为晚于当前时间的日期 + 时分
- 需求总人数 2-50 人，发布者自动计入参与人数
- 备注可填写运动水平、装备要求、性别偏好等
- 发布成功后进入邀约大厅，状态为「招募中」

### 邀约查找与筛选

- 卡片列表展示招募中且未过期的邀约
- 卡片展示运动项目、约定时间、地点、报名进度、发布者学院、发布者信誉分、备注摘要
- 支持运动项目 / 约定地点多选筛选
- 支持约定日期范围筛选
- 支持剩余空位数量筛选
- 默认按约定时间由近到远排序，可切换按发布时间排序

### 智能推荐

- 首页「为你推荐」板块
- 基于注册时填写的喜好运动类型匹配邀约
- 运动项目与场地均命中时匹配度更高
- 按匹配度优先、约定时间由近到远排序

### 约定管理与信誉分

- 发布者与报名用户均可主动放弃约定
- 按放弃时间距约定时间自动扣分，所有变动生成明细
- 邀约成功完成后，发布者 +2、实际参与者 +1（放弃或被举报者不奖励）
- 每周日（北京时间）全员恢复 3 分
- 发布者取消整场邀约时，仅发布者按规则扣分
- 邀约结束后，同场参与者可发起失约举报
- 单场邀约中同一用户仅可发起一次举报、仅可被举报一次
- 信誉分低于阈值时自动封禁对应功能，前端按钮置灰并提示原因

### 上外风格装饰

- 首页、登录页、页脚融入图文信息中心大楼剪影与吉祥物「西索」小蓝鼠
- 装饰均为内联 SVG 手绘（见 `client/src/components/SisuMascot.vue`、`SisuBuilding.vue`），无需外部图片资源
- 主色调采用上外品牌蓝，响应式适配 PC 与移动端

### 个人中心

- 个人基础信息与当前信誉分
- 我发布的邀约：查看状态、取消邀约、查看报名用户信息
- 我报名的邀约：查看详情、放弃报名、查看发布者联系方式
- 信誉分明细：完整记录变动时间、事由、分值、关联邀约

### 邀约状态

| 状态 | 说明 |
| --- | --- |
| 招募中 | 人数未满且未到约定时间 |
| 已满员 | 人数达到上限，停止接受报名 |
| 已结束 | 超过约定时间，移出大厅，进入历史记录 |
| 已取消 | 发布者主动取消整场邀约 |

---

## 二、信誉分规则

初始信誉分固定为 **100 分**，无上限。

| 情形 | 信誉分变动 |
| --- | --- |
| 邀约成功完成（发布者） | +2 |
| 邀约成功完成（实际参与者） | +1 |
| 每周日信誉分恢复（全员） | +3 |
| 约定时间前 12 小时及以上放弃 | 0 |
| 约定时间前 5-12 小时放弃 | -3 |
| 约定时间前 1-5 小时放弃 | -5 |
| 约定时间前 1 小时内 / 超过约定时间后放弃 | -7 |
| 被同场参与者失约举报 | -10 |

功能阈值：

| 功能 | 阈值 |
| --- | --- |
| 发布运动邀约 | ≥ 90 分 |
| 报名加入他人邀约 | ≥ 85 分 |

说明：

- 放弃后自动释放名额，其他用户可继续报名。
- 发布者取消整场邀约时，仅发布者按上述放弃规则扣分，所有已报名用户不扣分；被取消的邀约不发放完成奖励。
- 「成功完成」指约定时间已过且邀约未被取消；发布者 +2，每位实际参与到底（未放弃、未被失约举报）的成员 +1。
- 奖励结算在每次 API 请求时惰性触发（节流 + 幂等），通过 `invites.reward_settled` 保证每场邀约只结算一次；也可用 `POST /api/rewards/settle` 手动结算。
- 「每周日恢复」按北京时间每周日为所有用户 +3，通过 `users.weekly_restore_at` 保证每周只发放一次；只要周日有人访问即全员恢复。
- 失约举报必须在约定时间结束后发起，举报对象须为未放弃约定且仍在参与列表中的用户。
- 所有信誉分变动（含加分）均写入 `credit_logs`，可在个人中心查看完整明细。

---

## 三、目录结构

```text
sisu-sports-buddy/
├── client/                       # 前端 Vue3 + Element Plus
│   ├── src/
│   │   ├── api/request.js        # Axios 请求封装
│   │   ├── components/           # 邀约卡片、详情抽屉
│   │   ├── router/               # 路由与登录守卫
│   │   ├── store/user.js         # Pinia 用户状态
│   │   ├── utils/                # 常量与格式化工具
│   │   ├── views/                # 首页、大厅、发布、个人中心、登录注册
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                       # 后端 Express + SQLite
│   ├── scripts/
│   │   ├── init-db.js            # 数据库初始化脚本
│   │   └── seed.js               # 演示数据脚本
│   ├── src/
│   │   ├── middleware/auth.js    # JWT 鉴权
│   │   ├── routes/               # 认证、邀约、用户路由
│   │   ├── utils/                # 响应、序列化、信誉分工具
│   │   ├── app.js                # 服务入口
│   │   ├── config.js
│   │   ├── constants.js
│   │   └── db.js                 # 建表与数据库连接
│   ├── data/                     # SQLite 数据文件目录（运行时生成，已忽略）
│   └── package.json
├── .env.example                  # 环境变量示例
├── .gitignore
├── package.json                  # 根目录脚本，统一启动前后端
└── README.md
```

---

## 四、本地运行

### 环境要求

- Node.js >= 18.17（推荐 Node.js 20 LTS）
- npm >= 9

### 一键开发启动

```bash
# 1. 进入项目目录
cd sisu-sports-buddy

# 2. 复制环境变量示例
cp .env.example .env
# Windows PowerShell 可用：Copy-Item .env.example .env

# 3. 安装依赖（npm workspaces 会同时安装前后端）
npm install

# 4. 可选：写入演示数据（仅在数据库无用户时生效）
npm run seed

# 5. 同时启动前后端
npm run dev
```

启动后访问：

- 前端：<http://localhost:5173>
- 后端健康检查：<http://localhost:3001/api/health>

演示账号（执行 `npm run seed` 后可用）：`202110001`、`202110002`、`202110003`、`202110004`，密码统一为 `123456`。

### 单独启动

```bash
npm run dev:server   # 仅后端，默认 3001
npm run dev:client   # 仅前端，默认 5173
```

### 初始化数据库

后端启动时会自动建表，也可显式执行：

```bash
npm run init-db
```

数据库文件默认位于 `server/data/sisu.db`，该文件已加入 `.gitignore`，不会被提交到 GitHub。

---

## 五、生产构建与部署

```bash
npm install
npm run build     # 构建前端到 client/dist
npm start         # Express 启动并托管静态文件 + API
```

默认访问 <http://localhost:3001>。生产部署时请：

1. 将 `.env` 中的 `JWT_SECRET` 改为足够长的随机字符串。
2. 根据部署平台设置 `PORT`。
3. 如前后端分离部署，设置 `CLIENT_ORIGIN` 为前端域名，并通过反向代理转发 `/api`。
4. SQLite 适合单机或轻量部署；若需多实例，请迁移至 PostgreSQL 等数据库。

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3001` | 后端服务端口 |
| `JWT_SECRET` | 开发用默认值 | JWT 签名密钥，生产必须更换 |
| `DB_PATH` | `./data/sisu.db` | SQLite 路径，相对 `server/` 目录 |
| `CLIENT_ORIGIN` | `http://localhost:5173` | 允许跨域访问的前端地址 |

---

## 六、主要 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/auth/options` | 场地与性别选项 |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/auth/me` | 当前用户 |
| GET | `/api/invites` | 邀约列表（大厅 / 推荐，支持筛选排序） |
| POST | `/api/invites` | 发布邀约 |
| GET | `/api/invites/:id` | 邀约详情 |
| POST | `/api/invites/:id/join` | 报名 |
| POST | `/api/invites/:id/quit` | 放弃报名 |
| POST | `/api/invites/:id/cancel` | 发布者取消邀约 |
| POST | `/api/invites/:id/report` | 失约举报 |
| GET | `/api/users/me/invites` | 我发布的 / 我报名的邀约 |
| GET | `/api/users/me/credits` | 信誉分明细 |
| GET | `/api/users/me/summary` | 个人中心概览 |
| POST | `/api/rewards/settle` | 手动结算已结束邀约的完成奖励 |

所有业务接口返回结构：

```json
{
  "success": true,
  "message": "ok",
  "data": {}
}
```

---

## 七、上传 GitHub

项目已包含适配 GitHub 的 `.gitignore`，忽略 `node_modules`、`dist`、`.env` 与 SQLite 运行时数据。上传前建议：

```bash
git init
git add .
git commit -m "Initial commit: SISU Sports Buddy"
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

---

## 八、说明

- 本项目为校园场景演示应用，用户身份以学号注册为准接入前请对接学校统一身份认证。
- 联系方式仅在邀约详情中对同场参与用户展示，后端做了权限校验，避免前端直接泄露数据。
- 失约举报以「未放弃约定且仍在参与列表」作为未到场判定依据，如需真实签到，可在此基础上扩展签到码或定位核验。
