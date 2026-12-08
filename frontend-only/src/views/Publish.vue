<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '../api/request'
import { useUserStore } from '../store/user'
import { LOCATIONS, LOCATION_SPORT_MAP } from '../utils/constants'

const router = useRouter()
const store = useUserStore()
const formRef = ref()
const loading = ref(false)
const form = reactive({
  location: '',
  scheduledAt: '',
  totalSlots: 4,
  note: '',
  creatorCode: null
})

const blockReason = computed(() => {
  if (!store.isLoggedIn) return '请先登录后再发布邀约'
  if (!store.canPublish) return `当前信誉分 ${store.reputation} 低于 90 分，发布功能已封禁`
  return ''
})

const sportPreview = computed(() => LOCATION_SPORT_MAP[form.location] || '未选择')

const rules = {
  location: [{ required: true, message: '请选择约定地点', trigger: 'change' }],
  scheduledAt: [
    { required: true, message: '请选择约定时间', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (!value) return callback()
        if (new Date(value).getTime() <= Date.now()) {
          return callback(new Error('约定时间必须晚于当前时间'))
        }
        return callback()
      },
      trigger: 'change'
    }
  ],
  creatorCode: [
    { required: true, message: '请设置发布者口令（0-99）', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (!Number.isInteger(value) || value < 0 || value > 99) {
          return callback(new Error('口令需为 0-99 的整数'))
        }
        return callback()
      },
      trigger: 'blur'
    }
  ],
  totalSlots: [
    { required: true, message: '请填写需求总人数', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (!Number.isInteger(value) || value < 2 || value > 50) {
          return callback(new Error('总人数需为 2-50 的整数'))
        }
        return callback()
      },
      trigger: 'blur'
    }
  ]
}

function disabledPastDates(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date.getTime() < today.getTime()
}

async function submit() {
  if (blockReason.value) {
    ElMessage.warning(blockReason.value)
    return
  }
  await formRef.value.validate()
  loading.value = true
  try {
    const invitation = await api.post('/invites', {
      location: form.location,
      scheduledAt: form.scheduledAt,
      totalSlots: form.totalSlots,
      note: form.note,
      creatorCode: form.creatorCode
    })
    await store.refreshUser().catch(() => {})
    ElMessage.success(`邀约发布成功，编号 #${invitation.id}`)
    router.push('/hall')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="narrow-container">
    <div class="section-heading">
      <div>
        <h1 class="page-title">发布运动邀约</h1>
        <p class="page-subtitle">填写约定地点与时间，发布者将自动计入参与人数</p>
      </div>
    </div>

    <el-alert
      v-if="blockReason"
      :title="blockReason"
      type="warning"
      :closable="false"
      show-icon
      class="gate-alert"
    />

    <el-card class="publish-card blue-card" shadow="never">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" :disabled="Boolean(blockReason)">
        <el-form-item label="约定地点" prop="location">
          <el-select v-model="form.location" placeholder="请选择校内运动场地" class="full-width">
            <el-option v-for="item in LOCATIONS" :key="item" :label="item" :value="item" />
          </el-select>
          <div class="field-hint">对应运动项目：{{ sportPreview }}</div>
        </el-form-item>

        <el-form-item label="约定时间" prop="scheduledAt">
          <el-date-picker
            v-model="form.scheduledAt"
            type="datetime"
            value-format="YYYY-MM-DDTHH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            placeholder="请选择晚于当前时间的日期与时分"
            :disabled-date="disabledPastDates"
            class="full-width"
          />
        </el-form-item>

        <el-form-item label="需求总人数" prop="totalSlots">
          <el-input-number v-model="form.totalSlots" :min="2" :max="50" :step="1" controls-position="right" class="full-width" />
          <div class="field-hint">发布者自动计入 1 人，还需 {{ Math.max(0, form.totalSlots - 1) }} 人报名</div>
        </el-form-item>

        <el-form-item label="发布者口令（0-99）" prop="creatorCode">
          <el-input-number v-model="form.creatorCode" :min="0" :max="99" :step="1" controls-position="right" class="full-width" />
          <div class="field-hint">口令用于到场后的打卡核验，线下告知报名者即可，平台不会向他人展示。</div>
        </el-form-item>

        <el-form-item label="邀约备注（可选）">
          <el-input
            v-model="form.note"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            placeholder="例如：运动水平、装备要求、性别偏好等补充说明"
          />
        </el-form-item>

        <div class="submit-row">
          <el-button @click="router.back()">返回</el-button>
          <el-button type="primary" :loading="loading" :disabled="Boolean(blockReason)" @click="submit">
            {{ blockReason ? '发布功能已封禁' : '发布邀约' }}
          </el-button>
        </div>
      </el-form>
    </el-card>

    <div class="publish-note blue-card">
      <h3>发布前请了解</h3>
      <p>邀约发布后进入大厅，状态为「招募中」。临近约定时间取消会扣除信誉分，发布者取消整场邀约时仅发布者扣分，已报名用户不受影响。</p>
      <p>约定时间到达后需进行口令打卡：你输入任意一位报名者的口令，报名者输入你的口令，每人最多 3 次输入机会，用完不可再输入。约局开始 20 分钟后，未打卡者可被同约者举报并扣除 10 分；信誉分上限 100，达到上限后不再增加。</p>
    </div>
  </div>
</template>

<style scoped>
.gate-alert {
  margin-bottom: 16px;
}

.publish-card {
  padding: 24px 26px 8px;
}

.full-width {
  width: 100%;
}

.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.submit-row {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-bottom: 18px;
}

.publish-note {
  margin-top: 16px;
  padding: 18px 20px;
}

.publish-note h3 {
  margin: 0 0 8px;
  font-size: 15px;
  color: var(--sisu-blue-dark);
}

.publish-note p {
  margin: 0 0 6px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-muted);
}
</style>
