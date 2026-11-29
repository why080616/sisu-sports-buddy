<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/request'
import { useUserStore } from '../store/user'
import InviteCard from '../components/InviteCard.vue'
import SisuBuilding from '../components/SisuBuilding.vue'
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
          <div class="art-glow"></div>
          <div class="art-outline"></div>
          <div class="building-wrap">
            <SisuBuilding :width="470" />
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
            <p>初始 100 分，上限 100 分；低于阈值将自动封禁对应功能</p>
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
                  <span :class="row.delta > 0 ? 'reward' : (row.delta === 0 ? 'no-deduct' : 'deduct')">{{ row.delta > 0 ? `+${row.delta}` : row.delta }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </section>

      <section class="code-section">
        <div class="section-heading">
          <div>
            <h2>口令打卡 · 诚信履约</h2>
            <p>口令仅线下相互告知，平台不会向他人展示任何人的口令</p>
          </div>
        </div>
        <div class="code-grid">
          <div class="code-step blue-card"><span class="step-no">01</span><h3>发布设口令</h3><p>发布者创建邀约时设置 0-99 的口令，线下告知报名者。</p></div>
          <div class="code-step blue-card"><span class="step-no">02</span><h3>报名设口令</h3><p>报名者加入时同样设置自己的 0-99 口令，仅自己可见。</p></div>
          <div class="code-step blue-card"><span class="step-no">03</span><h3>到时打卡</h3><p>约定时间后，发布者输入任一报名者口令；报名者输入发布者口令。</p></div>
          <div class="code-step blue-card"><span class="step-no">04</span><h3>未打卡可举报</h3><p>未输入或输错视为未打卡，同约者可对未打卡者发起举报并扣 10 分。</p></div>
        </div>
      </section>

      <section class="campus-band">
        <div class="campus-building"><SisuBuilding :width="380" /></div>
        <div class="campus-copy">
          <span class="campus-eyebrow">SISU · 上外松江</span>
          <h3>在图文信息中心旁，约一场球</h3>
          <p>从绿茵足球场到室内羽毛球场，陪你在上外的每个运动瞬间。淡淡的钟楼轮廓下，诚信履约，让每一次相约都不落空。</p>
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
  height: 320px;
}

.art-glow {
  position: absolute;
  left: 50%;
  top: 52%;
  width: 380px;
  height: 380px;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(142, 230, 255, 0.32) 0%, rgba(142, 230, 255, 0) 68%);
  border-radius: 50%;
}

.building-wrap {
  position: absolute;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  opacity: 0.92;
}

.art-outline {
  position: absolute;
  left: 50%;
  top: 48%;
  width: 440px;
  height: 440px;
  transform: translate(-50%, -50%);
  border: 1px dashed rgba(255, 255, 255, 0.28);
  border-radius: 50%;
}

.floating-card {
  position: absolute;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fff;
  color: var(--text-main);
  font-size: 12px;
  line-height: 1.6;
  box-shadow: 0 12px 30px rgba(0, 31, 73, 0.22);
  z-index: 2;
}

.floating-card strong {
  color: var(--sisu-blue);
}

.card-one { right: 0; top: 20px; }
.card-two { left: 0; bottom: 30px; }

.recommend-section,
.rules-section,
.code-section {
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

.reward {
  color: var(--success);
  font-weight: 700;
}

.code-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

.code-step {
  position: relative;
  padding: 20px 18px 18px;
  overflow: hidden;
}

.code-step::after {
  content: '';
  position: absolute;
  right: -24px;
  bottom: -36px;
  width: 110px;
  height: 110px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 163, 224, 0.14), rgba(255, 255, 255, 0));
}

.step-no {
  display: block;
  margin-bottom: 8px;
  color: var(--sisu-accent);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 2px;
}

.code-step h3 {
  margin: 0 0 8px;
  font-size: 15px;
  color: var(--sisu-blue-dark);
}

.code-step p {
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--text-muted);
}

.campus-band {
  position: relative;
  margin-top: 44px;
  padding: 26px 30px;
  border-radius: 18px;
  background: linear-gradient(120deg, #00478f 0%, var(--sisu-blue) 55%, #0b86d4 100%);
  color: #fff;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 24px;
  overflow: hidden;
}

.campus-building {
  opacity: 0.85;
}

.campus-eyebrow {
  font-size: 12px;
  letter-spacing: 2px;
  color: #8ee6ff;
  font-weight: 700;
}

.campus-copy h3 {
  margin: 8px 0;
  font-size: 22px;
}

.campus-copy p {
  margin: 0;
  max-width: 520px;
  font-size: 14px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.85);
}

@media (max-width: 1100px) {
  .code-grid {
    grid-template-columns: repeat(2, 1fr);
  }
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

  .campus-band {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
    gap: 12px;
    padding: 24px 18px;
  }

  .campus-building {
    display: none;
  }

  .campus-copy h3 {
    font-size: 19px;
  }

  .code-grid {
    grid-template-columns: 1fr;
  }
}
</style>
