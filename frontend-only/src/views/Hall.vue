<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '../api/request'
import { useUserStore } from '../store/user'
import InviteCard from '../components/InviteCard.vue'
import InviteDetailDrawer from '../components/InviteDetailDrawer.vue'
import EmptySportArt from '../components/EmptySportArt.vue'
import { LOCATIONS, SPORT_NAMES } from '../utils/constants'

const router = useRouter()
const route = useRoute()
const store = useUserStore()
const invites = ref([])
const loading = ref(false)
const dateRange = ref([])
const filters = reactive({
  sports: [],
  locations: [],
  minSlots: 0,
  sort: 'time'
})
const drawerVisible = ref(false)
const detail = ref(null)
const detailId = ref(null)

const publishHint = computed(() => {
  if (!store.isLoggedIn) return '登录后即可发布邀约'
  if (!store.canPublish) return `信誉分 ${store.reputation} 低于 90，发布功能已封禁`
  return ''
})

async function load() {
  loading.value = true
  try {
    const params = {
      scope: 'hall',
      sort: filters.sort,
      minSlots: filters.minSlots
    }
    if (filters.sports.length) params.sports = filters.sports.join(',')
    if (filters.locations.length) params.locations = filters.locations.join(',')
    if (dateRange.value?.length === 2) {
      params.start = dateRange.value[0]
      params.end = dateRange.value[1]
    }
    invites.value = await api.get('/invites', { params })
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

async function refreshDetail() {
  if (!detailId.value) return
  try {
    detail.value = await api.get(`/invites/${detailId.value}`)
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function openDetail(invite) {
  detailId.value = invite.id
  await refreshDetail()
  drawerVisible.value = true
}

function resetFilters() {
  filters.sports = []
  filters.locations = []
  filters.minSlots = 0
  filters.sort = 'time'
  dateRange.value = []
  if (route.query.location) router.replace({ path: '/hall' })
  load()
}

function onChanged() {
  load()
  refreshDetail()
  store.refreshUser().catch(() => {})
}

onMounted(() => {
  const location = route.query.location
  if (location && LOCATIONS.includes(location)) {
    filters.locations = [location]
  }
  load()
})
</script>

<template>
  <div class="page-container">
    <div class="section-heading">
      <div>
        <h1 class="page-title">邀约大厅</h1>
        <p class="page-subtitle">展示所有招募中且未过期的校内邀约，支持运动项目、地点、时间与空位组合筛选</p>
      </div>
      <el-tooltip :content="publishHint" :disabled="!publishHint" placement="bottom">
        <span>
          <el-button type="primary" :disabled="Boolean(publishHint)" @click="router.push('/publish')">发布邀约</el-button>
        </span>
      </el-tooltip>
    </div>

    <div class="hall-layout">
      <aside class="filter-panel blue-card">
        <div class="filter-title">
          <strong>筛选条件</strong>
          <el-button link type="primary" @click="resetFilters">重置</el-button>
        </div>

        <div class="filter-group">
          <label>运动项目</label>
          <el-select v-model="filters.sports" multiple collapse-tags collapse-tags-tooltip placeholder="可多选" class="full-width">
            <el-option v-for="item in SPORT_NAMES" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <div class="filter-group">
          <label>约定地点</label>
          <el-select v-model="filters.locations" multiple collapse-tags collapse-tags-tooltip placeholder="可多选" class="full-width">
            <el-option v-for="item in LOCATIONS" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <div class="filter-group">
          <label>约定日期范围</label>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            class="full-width"
          />
        </div>

        <div class="filter-group">
          <label>剩余空位不少于</label>
          <el-select v-model="filters.minSlots" class="full-width">
            <el-option :value="0" label="不限" />
            <el-option :value="1" label="1 位及以上" />
            <el-option :value="2" label="2 位及以上" />
            <el-option :value="3" label="3 位及以上" />
            <el-option :value="4" label="4 位及以上" />
          </el-select>
        </div>

        <div class="filter-group">
          <label>排序方式</label>
          <el-radio-group v-model="filters.sort" class="sort-group">
            <el-radio-button value="time">时间由近到远</el-radio-button>
            <el-radio-button value="created">最新发布</el-radio-button>
          </el-radio-group>
        </div>

        <el-button type="primary" class="full-width" @click="load">应用筛选</el-button>
      </aside>

      <section class="list-area">
        <div class="result-bar">
          <span>共 <strong>{{ invites.length }}</strong> 个符合条件的邀约</span>
          <span class="muted">进入详情可查看参与用户与联系方式</span>
        </div>

        <div v-loading="loading" class="card-grid">
          <InviteCard v-for="item in invites" :key="item.id" :invite="item" @open="openDetail(item)" />
        </div>

        <div v-if="!loading && !invites.length" class="empty-panel blue-card">
          <EmptySportArt :width="160" variant="rack" />
          <h3>没有找到符合条件的邀约</h3>
          <p>试试放宽筛选条件，或自己发起一场运动邀约。</p>
          <el-button type="primary" plain @click="resetFilters">清空筛选</el-button>
        </div>
      </section>
    </div>

    <InviteDetailDrawer
      v-model="drawerVisible"
      :invite="detail"
      @changed="onChanged"
    />
  </div>
</template>

<style scoped>
.hall-layout {
  display: grid;
  grid-template-columns: 270px 1fr;
  gap: 20px;
  align-items: start;
}

.filter-panel {
  padding: 18px;
  position: sticky;
  top: 88px;
}

.filter-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  color: var(--sisu-blue-dark);
}

.filter-group {
  margin-bottom: 16px;
}

.filter-group label {
  display: block;
  margin-bottom: 7px;
  font-size: 13px;
  color: var(--text-muted);
}

.full-width {
  width: 100%;
}

.sort-group {
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.sort-group :deep(.el-radio-button) {
  width: 100%;
}

.sort-group :deep(.el-radio-button__inner) {
  width: 100%;
}

.result-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  font-size: 13px;
}

.result-bar strong {
  color: var(--sisu-blue);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
  min-height: 200px;
}

.empty-panel {
  margin-top: 16px;
  padding: 36px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-panel h3 {
  margin: 0 0 8px;
  color: var(--sisu-blue-dark);
}

.empty-panel p {
  margin: 0 0 16px;
  color: var(--text-muted);
  font-size: 14px;
}

@media (max-width: 900px) {
  .hall-layout {
    grid-template-columns: 1fr;
  }

  .filter-panel {
    position: static;
  }

  .result-bar {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
