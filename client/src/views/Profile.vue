<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '../api/request'
import { useUserStore } from '../store/user'
import InviteDetailDrawer from '../components/InviteDetailDrawer.vue'
import CreditBadge from '../components/CreditBadge.vue'
import { LOCATIONS } from '../utils/constants'
import { formatDateTime, formatFullDateTime, initials, participantStatusTag, statusTag } from '../utils/display'

const store = useUserStore()
const summary = ref(null)
const published = ref([])
const joined = ref([])
const credits = ref([])
const loading = ref(false)
const activeTab = ref('published')
const drawerVisible = ref(false)
const detail = ref(null)
const detailId = ref(null)
const editVisible = ref(false)
const savingProfile = ref(false)
const editForm = reactive({ nickname: '', sports: [] })

function openEdit() {
  editForm.nickname = store.user?.nickname || ''
  editForm.sports = [...(store.user?.sports || [])]
  editVisible.value = true
}

async function saveProfile() {
  if (!editForm.sports.length) {
    ElMessage.warning('请至少保留一项常用场地')
    return
  }
  savingProfile.value = true
  try {
    await api.patch('/users/me', {
      nickname: editForm.nickname,
      sports: editForm.sports
    })
    await store.refreshUser()
    editVisible.value = false
    ElMessage.success('资料已更新')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    savingProfile.value = false
  }
}

async function refreshDetail() {
  if (!detailId.value) return
  detail.value = await api.get(`/invites/${detailId.value}`)
}

async function openDetail(id) {
  detailId.value = id
  try {
    await refreshDetail()
    drawerVisible.value = true
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function loadAll() {
  loading.value = true
  try {
    const [summaryData, inviteData, creditData] = await Promise.all([
      api.get('/users/me/summary'),
      api.get('/users/me/invites'),
      api.get('/users/me/credits')
    ])
    summary.value = summaryData
    published.value = inviteData.published
    joined.value = inviteData.joined
    credits.value = creditData
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

async function afterChange() {
  await loadAll()
  await store.refreshUser().catch(() => {})
  await refreshDetail().catch(() => {})
}

async function cancelInvite(invite) {
  if (!['recruiting', 'full'].includes(invite.status)) return
  try {
    await ElMessageBox.confirm('取消后所有报名用户将不再参与，且仅发布者按规则扣分。确认继续吗？', '取消邀约', {
      type: 'warning',
      confirmButtonText: '确认取消',
      cancelButtonText: '再想想'
    })
    const result = await api.post(`/invites/${invite.id}/cancel`)
    ElMessage.success(result?.message || '邀约已取消')
    await afterChange()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

async function quitInvite(invite) {
  if (invite.myParticipantStatus !== 'active' || ['ended', 'cancelled'].includes(invite.status)) return
  try {
    await ElMessageBox.confirm('放弃后将释放名额，并按距离约定时间扣减信誉分。确认继续吗？', '放弃报名', {
      type: 'warning',
      confirmButtonText: '确认放弃',
      cancelButtonText: '再想想'
    })
    const result = await api.post(`/invites/${invite.id}/quit`)
    ElMessage.success(result?.message || '已放弃报名')
    await afterChange()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message)
  }
}

onMounted(loadAll)
</script>

<template>
  <div class="page-container" v-loading="loading">
    <el-card class="profile-header blue-card" shadow="never">
      <div class="profile-main">
        <div class="avatar">{{ initials(store.user?.displayName) }}</div>
        <div>
          <h1>{{ store.user?.displayName }}</h1>
          <p>{{ store.user?.college }} · {{ store.user?.gender }} · 学号 {{ store.user?.studentId }}</p>
          <p class="sports-line">常用场地：{{ store.user?.sports?.join('、') || '未填写' }}</p>
          <p v-if="store.user?.contact" class="contact-line">联系方式：{{ store.user.contact }}</p>
        </div>
        <el-button class="edit-profile-btn" plain @click="openEdit">编辑资料</el-button>
      </div>
      <div class="profile-score">
        <span>当前信誉分</span>
        <CreditBadge :score="store.reputation" :size="72" :stroke="6" show-label />
        <small>发布 ≥ 90 · 报名 ≥ 85</small>
      </div>
    </el-card>

    <div class="stats-row">
      <div class="stat-card blue-card">
        <span>我发布的</span>
        <strong>{{ summary?.counts?.published ?? 0 }}</strong>
      </div>
      <div class="stat-card blue-card">
        <span>进行中的报名</span>
        <strong>{{ summary?.counts?.joined ?? 0 }}</strong>
      </div>
      <div class="stat-card blue-card">
        <span>信誉分记录</span>
        <strong>{{ summary?.counts?.credits ?? 0 }}</strong>
      </div>
    </div>

    <el-card class="content-card blue-card" shadow="never">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="我发布的邀约" name="published">
          <el-table :data="published" border size="small" style="width: 100%">
            <el-table-column label="运动 / 地点" min-width="160">
              <template #default="{ row }">
                <strong>{{ row.sport }}</strong>
                <div class="cell-sub">{{ row.location }}</div>
              </template>
            </el-table-column>
            <el-table-column label="约定时间" min-width="150">
              <template #default="{ row }">{{ formatDateTime(row.scheduledAt) }}</template>
            </el-table-column>
            <el-table-column label="人数" width="100" align="center">
              <template #default="{ row }">{{ row.activeCount }}/{{ row.totalSlots }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="statusTag(row.status).type" size="small" effect="light">{{ statusTag(row.status).label }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" min-width="190">
              <template #default="{ row }">
                <el-button link type="primary" @click="openDetail(row.id)">查看报名用户</el-button>
                <el-button
                  v-if="['recruiting', 'full'].includes(row.status)"
                  link
                  type="danger"
                  @click="cancelInvite(row)"
                >取消邀约</el-button>
              </template>
            </el-table-column>
          </el-table>
          <p v-if="!published.length" class="empty-text">还没有发布过邀约。</p>
        </el-tab-pane>

        <el-tab-pane label="我报名的邀约" name="joined">
          <el-table :data="joined" border size="small" style="width: 100%">
            <el-table-column label="运动 / 地点" min-width="160">
              <template #default="{ row }">
                <strong>{{ row.sport }}</strong>
                <div class="cell-sub">{{ row.location }}</div>
              </template>
            </el-table-column>
            <el-table-column label="约定时间" min-width="150">
              <template #default="{ row }">{{ formatDateTime(row.scheduledAt) }}</template>
            </el-table-column>
            <el-table-column label="发布者 / 联系方式" min-width="180">
              <template #default="{ row }">
                <div>{{ row.creator.displayName }} · 信誉 {{ row.creator.reputation }}</div>
                <div class="cell-sub">{{ row.creator.contact || '未填写联系方式' }}</div>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="150" align="center">
              <template #default="{ row }">
                <el-tag :type="statusTag(row.status).type" size="small" effect="light">{{ statusTag(row.status).label }}</el-tag>
                <div class="cell-sub">
                  {{ participantStatusTag(row.myParticipantStatus).label }}
                </div>
              </template>
            </el-table-column>
            <el-table-column label="操作" min-width="160">
              <template #default="{ row }">
                <el-button link type="primary" @click="openDetail(row.id)">查看详情</el-button>
                <el-button
                  v-if="row.myParticipantStatus === 'active' && !['ended', 'cancelled'].includes(row.status)"
                  link
                  type="danger"
                  @click="quitInvite(row)"
                >放弃报名</el-button>
              </template>
            </el-table-column>
          </el-table>
          <p v-if="!joined.length" class="empty-text">还没有报名任何邀约。</p>
        </el-tab-pane>

        <el-tab-pane label="信誉分明细" name="credits">
          <el-table :data="credits" border size="small" style="width: 100%">
            <el-table-column label="变动时间" min-width="170">
              <template #default="{ row }">{{ formatFullDateTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column prop="reason" label="事由" min-width="260" />
            <el-table-column label="扣分值" width="100" align="center">
              <template #default="{ row }">
                <span :class="row.delta < 0 ? 'deduct' : 'gain'">{{ row.delta }}</span>
              </template>
            </el-table-column>
            <el-table-column label="关联邀约" min-width="220">
              <template #default="{ row }">{{ row.inviteSummary || '—' }}</template>
            </el-table-column>
          </el-table>
          <p v-if="!credits.length" class="empty-text">暂无信誉分变动记录，保持得很好。</p>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <InviteDetailDrawer v-model="drawerVisible" :invite="detail" @changed="afterChange" />

    <el-dialog v-model="editVisible" title="编辑个人资料" width="min(460px, 92%)">
      <el-form label-position="top" @submit.prevent="saveProfile">
        <el-form-item label="昵称">
          <el-input v-model="editForm.nickname" maxlength="20" show-word-limit placeholder="留空则展示脱敏学号" />
        </el-form-item>
        <el-form-item label="常用场地（可多选）">
          <el-select v-model="editForm.sports" multiple collapse-tags collapse-tags-tooltip placeholder="选择你常去的校内场地" class="full-width">
            <el-option v-for="item in LOCATIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingProfile" @click="saveProfile">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.profile-header {
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  background: linear-gradient(120deg, #ffffff 0%, #eef6ff 100%);
}

.profile-main {
  display: flex;
  align-items: center;
  gap: 18px;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--sisu-blue), var(--sisu-accent));
  color: #fff;
  font-size: 28px;
  font-weight: 700;
  flex-shrink: 0;
}

.edit-profile-btn {
  align-self: flex-start;
  flex-shrink: 0;
}

.full-width {
  width: 100%;
}

.profile-main h1 {
  margin: 0 0 6px;
  font-size: 22px;
  color: var(--sisu-blue-dark);
}

.profile-main p {
  margin: 2px 0;
  font-size: 13px;
  color: var(--text-muted);
}

.profile-score {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid var(--border-color);
}

.profile-score span {
  font-size: 13px;
  color: var(--text-muted);
}

.profile-score small {
  font-size: 12px;
  color: var(--text-muted);
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin: 16px 0;
}

.stat-card {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-card span {
  font-size: 13px;
  color: var(--text-muted);
}

.stat-card strong {
  font-size: 26px;
  color: var(--sisu-blue-dark);
}

.content-card {
  padding: 8px 18px 18px;
}

.cell-sub {
  font-size: 12px;
  color: var(--text-muted);
}

.empty-text {
  margin: 20px 0 8px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

.deduct {
  color: var(--danger);
  font-weight: 700;
}

.gain {
  color: var(--success);
  font-weight: 700;
}

@media (max-width: 768px) {
  .profile-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .profile-score {
    text-align: left;
  }

  .stats-row {
    grid-template-columns: 1fr;
  }
}
</style>
