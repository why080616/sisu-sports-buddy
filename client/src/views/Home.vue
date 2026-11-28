<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/request'
import { useUserStore } from '../store/user'
import InviteCard from '../components/InviteCard.vue'
import { CREDIT_RULES, LOCATIONS } from '../utils/constants'

const router = useRouter()
const store = useUserStore()
const hallCount = ref(0)
const recommended = ref([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const hall = await api.get('/invites', { params: { scope: 'hall' } })
    hallCount.value = hall.length
    if (store.isLoggedIn) {
      recommended.value = await api.get('/invites', { params: { scope: 'recommended' } })
    } else {
      recommended.value = []
    }
  } catch {
    hallCount.value = 0
    recommended.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-copy">
          <span class="hero-tag">上海外国语大学 · 松江校区</span>
          <h1>找个搭子，<em>动</em>起来</h1>
          <p>足球、篮球、羽毛球、匹克球……按喜好运动智能推荐同校邀约，用信誉分约束每一次约定。</p>
          <div class="hero-actions">
            <el-button type="primary" size="large" @click="router.push('/hall')">浏览邀约大厅</el-button>
            <el-button size="large" plain :disabled="!store.canPublish" @click="router.push('/publish')">
              {{ store.canPublish ? '发布运动邀约' : '信誉分不足 90，暂不可发布' }}
            </el-button>
          </div>
          <div class="hero-meta">
            <span><strong>{{ hallCount }}</strong> 个招募中邀约</span>
            <span><strong>{{ LOCATIONS.length }}</strong> 类校内运动场地</span>
            <span><strong>100</strong> 初始信誉分</span>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="court">
            <div class="court-line"></div>
            <div class="ball ball-one"></div>
            <div class="ball ball-two"></div>
            <div class="ball ball-three"></div>
          </div>
          <div class="floating-card card-one">足球 · 今晚 18:30<br><strong>还差 2 人</strong></div>
          <div class="floating-card card-two">羽毛球 · 明天 09:00<br><strong>信誉 100</strong></div>
        </div>
      </div>
    </section>

    <div class="page-container">
      <section class="recommend-section">
        <div class="section-heading">
          <div>
            <h2>为你推荐</h2>
            <p>根据你的喜好运动类型匹配，同类型邀约按时间与匹配度排序</p>
          </div>
          <el-button v-if="store.isLoggedIn" link type="primary" @click="router.push('/hall')">查看全部邀约 →</el-button>
        </div>

        <div v-if="!store.isLoggedIn" class="empty-panel blue-card">
          <h3>登录后开启智能推荐</h3>
          <p>注册时填写喜好运动类型，首页会优先展示与你兴趣匹配的校内邀约。</p>
          <el-button type="primary" @click="router.push('/auth')">立即登录 / 注册</el-button>
        </div>

        <div v-else-if="loading" class="card-grid">
          <el-skeleton v-for="i in 3" :key="i" animated>
            <template #template>
              <el-skeleton-item variant="rect" style="height: 250px; border-radius: 14px" />
            </template>
          </el-skeleton>
        </div>

        <div v-else-if="recommended.length" class="card-grid">
          <InviteCard v-for="item in recommended.slice(0, 6)" :key="item.id" :invite="item" @open="router.push('/hall')" />
        </div>

        <div v-else class="empty-panel blue-card">
          <h3>暂时没有匹配的邀约</h3>
          <p>去邀约大厅看看其他运动，或自己发布一个邀约吧。</p>
          <el-button type="primary" plain @click="router.push('/hall')">前往邀约大厅</el-button>
        </div>
      </section>

      <section class="rules-section">
        <div class="section-heading">
          <div>
            <h2>信誉分机制</h2>
            <p>初始 100 分，无上限；低于阈值将自动封禁对应功能</p>
          </div>
        </div>
        <div class="rules-grid">
          <div class="rule-card blue-card">
            <h3>功能权限阈值</h3>
            <div class="threshold-row">
              <span>发布邀约</span><strong>≥ 90 分</strong>
            </div>
            <div class="threshold-row">
              <span>报名加入</span><strong>≥ 85 分</strong>
            </div>
            <p>按钮置灰时会明确提示当前信誉分与封禁原因。</p>
          </div>
          <div class="rule-card blue-card">
            <h3>扣分规则</h3>
            <el-table :data="CREDIT_RULES" size="small" border>
              <el-table-column prop="condition" label="情形" />
              <el-table-column label="信誉分" width="90" align="center">
                <template #default="{ row }">
                  <span :class="row.delta === 0 ? 'no-deduct' : 'deduct'">{{ row.delta > 0 ? `+${row.delta}` : row.delta }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.hero {
  background: linear-gradient(120deg, #00458f 0%, var(--sisu-blue) 52%, #0b7fd1 100%);
  color: #fff;
  overflow: hidden;
}

.hero-inner {
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  min-height: 420px;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 40px;
  align-items: center;
  padding: 48px 0;
}

.hero-tag {
  display: inline-flex;
  padding: 5px 12px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 1px;
}

.hero-copy h1 {
  margin: 18px 0 14px;
  font-size: 46px;
  line-height: 1.18;
}

.hero-copy h1 em {
  font-style: normal;
  color: #8ee6ff;
}

.hero-copy p {
  margin: 0;
  max-width: 520px;
  font-size: 16px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.86);
}

.hero-actions {
  display: flex;
  gap: 12px;
  margin: 28px 0 24px;
  flex-wrap: wrap;
}

.hero-meta {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.78);
}

.hero-meta strong {
  font-size: 20px;
  color: #fff;
  margin-right: 4px;
}

.hero-art {
  position: relative;
  height: 300px;
}

.court {
  position: absolute;
  inset: 20px 10px 10px 30px;
  border: 3px solid rgba(255, 255, 255, 0.35);
  border-radius: 18px;
  transform: perspective(700px) rotateX(20deg) rotateZ(-8deg);
  background: rgba(255, 255, 255, 0.06);
}

.court-line {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  background: rgba(255, 255, 255, 0.35);
}

.ball {
  position: absolute;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);
}

.ball-one { left: 22%; top: 26%; }
.ball-two { left: 64%; top: 42%; background: #ffd166; }
.ball-three { left: 42%; top: 70%; background: #8ee6ff; }

.floating-card {
  position: absolute;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fff;
  color: var(--text-main);
  font-size: 12px;
  line-height: 1.6;
  box-shadow: 0 12px 30px rgba(0, 31, 73, 0.22);
}

.floating-card strong {
  color: var(--sisu-blue);
}

.card-one { right: 0; top: 30px; }
.card-two { left: 0; bottom: 24px; }

.recommend-section,
.rules-section {
  margin-top: 44px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 18px;
}

.empty-panel {
  padding: 40px 24px;
  text-align: center;
}

.empty-panel h3 {
  margin: 0 0 8px;
  color: var(--sisu-blue-dark);
}

.empty-panel p {
  margin: 0 0 18px;
  color: var(--text-muted);
}

.rules-grid {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 18px;
}

.rule-card {
  padding: 20px;
}

.rule-card h3 {
  margin: 0 0 16px;
  font-size: 17px;
  color: var(--sisu-blue-dark);
}

.threshold-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px dashed var(--border-color);
  font-size: 14px;
}

.threshold-row strong {
  color: var(--sisu-blue);
}

.rule-card p {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.deduct {
  color: var(--danger);
  font-weight: 600;
}

.no-deduct {
  color: var(--success);
}

@media (max-width: 900px) {
  .hero-inner {
    grid-template-columns: 1fr;
    padding: 36px 0;
  }

  .hero-copy h1 {
    font-size: 34px;
  }

  .hero-art {
    display: none;
  }

  .rules-grid {
    grid-template-columns: 1fr;
  }
}
</style>
