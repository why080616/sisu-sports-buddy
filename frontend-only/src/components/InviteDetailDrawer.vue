<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../api/request'
import { useUserStore } from '../store/user'
import { formatFullDateTime, participantStatusTag, statusTag } from '../utils/display'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  invite: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'changed'])
const store = useUserStore()
const reportedIds = reactive(new Set())
const joinForm = reactive({ passCode: null })
const checkinForm = reactive({ code: null })
const setupForm = reactive({ passCode: null })
const joining = ref(false)
const checking = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const status = computed(() => statusTag(props.invite?.status))
const myParticipation = computed(() =>
  props.invite?.participants?.find((item) => item.id === store.user?.id) || null
)
const isCreator = computed(() => Boolean(myParticipation.value && myParticipation.value.role === 'creator'))
const isParticipant = computed(() => Boolean(myParticipation.value && myParticipation.value.participantStatus === 'active'))
const canJoin = computed(() => store.isLoggedIn && store.canJoin &&
  props.invite?.status === 'recruiting' && !myParticipation.value &&
  props.invite?.remainingSlots > 0)
const canQuit = computed(() => !isCreator.value && myParticipation.value?.participantStatus === 'active' &&
  props.invite?.status !== 'cancelled')
const canCancel = computed(() => isCreator.value && !['ended', 'cancelled'].includes(props.invite?.status))
// 举报需约定时间开始 20 分钟后；打卡在约定时间到达即可
const canReport = computed(() => store.isLoggedIn && props.invite?.reportOpen && isParticipant.value)
const canCheckin = computed(() => store.isLoggedIn && props.invite?.checkinOpen && isParticipant.value &&
  !props.invite?.myCheckedIn && remainingAttempts.value > 0)
const remainingAttempts = computed(() => Math.max(0,
  (props.invite?.maxCheckinAttempts ?? 3) - (props.invite?.myCheckinAttempts ?? 0)))

function validCode(value, label) {
  if (!Number.isInteger(value) || value < 0 || value > 99) {
    ElMessage.warning(`${label}需为 0-99 的整数`)
    return false
  }
  return true
}

async function runAction(path, message) {
  try {
    const result = await api.post(path)
    ElMessage.success(result?.message || message)
    emit('changed')
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function joinInvite() {
  if (!validCode(joinForm.passCode, '我的口令')) return
  joining.value = true
  try {
    const result = await api.post(`/invites/${props.invite.id}/join`, { passCode: joinForm.passCode })
    ElMessage({
      type: 'success',
      message: result?.message || '报名成功，口令仅你可见',
      customClass: 'sisu-success-flash',
      duration: 2200
    })
    joinForm.passCode = null
    emit('changed')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    joining.value = false
  }
}

async function submitCheckin() {
  if (!validCode(checkinForm.code, '打卡口令')) return
  checking.value = true
  try {
    const result = await api.post(`/invites/${props.invite.id}/checkin`, { code: checkinForm.code })
    ElMessage.success(result?.message || '口令打卡成功')
    checkinForm.code = null
    emit('changed')
  } catch (error) {
    ElMessage.error(error.message)
    // 输错也会消耗次数，刷新详情以更新剩余输入机会
    emit('changed')
  } finally {
    checking.value = false
  }
}

async function setupPasscode() {
  if (!validCode(setupForm.passCode, '我的口令')) return
  try {
    const result = await api.post(`/invites/${props.invite.id}/passcode`, { passCode: setupForm.passCode })
    ElMessage.success(result?.message || '口令设置成功')
    setupForm.passCode = null
    emit('changed')
  } catch (error) {
    ElMessage.error(error.message)
  }
}

async function reportUser(participant) {
  try {
    const result = await api.post(`/invites/${props.invite.id}/report`, { reportedId: participant.id })
    reportedIds.add(participant.id)
    ElMessage.success(result?.message || '举报成功')
    emit('changed')
  } catch (error) {
    ElMessage.error(error.message)
  }
}
</script>

<template>
  <el-drawer v-model="visible" title="邀约详情" size="min(520px, 100%)" direction="rtl">
    <template v-if="invite">
      <div class="detail-head">
        <div class="detail-title-row">
          <span class="sport-pill">{{ invite.sport }}</span>
          <el-tag :type="status.type" effect="light" round>{{ status.label }}</el-tag>
        </div>
        <h2>{{ invite.location }}</h2>
        <p class="detail-note">{{ invite.note || '发布者未填写补充说明' }}</p>
      </div>

      <el-descriptions :column="1" border class="detail-desc">
        <el-descriptions-item label="约定时间">{{ formatFullDateTime(invite.scheduledAt) }}</el-descriptions-item>
        <el-descriptions-item label="报名进度">{{ invite.activeCount }} / {{ invite.totalSlots }} 人，剩余 {{ invite.remainingSlots }} 位</el-descriptions-item>
        <el-descriptions-item label="发布时间">{{ formatFullDateTime(invite.createdAt) }}</el-descriptions-item>
        <el-descriptions-item label="发布者">
          {{ invite.creator.displayName }} · {{ invite.creator.college }} · 信誉 {{ invite.creator.reputation }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="action-block">
        <el-alert v-if="!store.isLoggedIn" title="登录后可报名、打卡或举报未打卡者" type="info" :closable="false" show-icon />
        <el-alert v-else-if="!store.canJoin" :title="`信誉分 ${store.reputation} 低于 85 分，报名功能已封禁`" type="warning" :closable="false" show-icon />

        <div v-else-if="canJoin" class="code-form">
          <label>设置我的口令（0-99）</label>
          <div class="inline-form">
            <el-input-number v-model="joinForm.passCode" :min="0" :max="99" :step="1" controls-position="right" placeholder="设置仅自己可见的口令" />
            <el-button type="primary" :loading="joining" @click="joinInvite">报名并保存口令</el-button>
          </div>
          <p class="hint">口令请线下告知发布者，用于到场后打卡核验；平台不会向他人展示你的口令。</p>
        </div>

        <div v-else class="button-row">
          <el-button v-if="canQuit" type="warning" plain @click="runAction(`/invites/${invite.id}/quit`, '已放弃报名')">放弃报名</el-button>
          <el-button v-if="canCancel" type="danger" plain @click="runAction(`/invites/${invite.id}/cancel`, '邀约已取消')">取消邀约</el-button>
          <el-button v-if="!canQuit && !canCancel" disabled>当前状态不可操作</el-button>
        </div>

        <div v-if="isParticipant" class="my-code-box">
          <div>
            <span>我在本场约局的口令</span>
            <strong v-if="invite.myPassCode !== null">{{ invite.myPassCode }}</strong>
            <em v-else>未设置</em>
          </div>
          <small>仅你可见 · 开始前与开始后都可查看 · 线下告知对方用于打卡</small>
        </div>

        <div v-if="isParticipant && invite.myPassCode === null && !isCreator" class="code-form">
          <label>补充设置我的口令（0-99）</label>
          <div class="inline-form">
            <el-input-number v-model="setupForm.passCode" :min="0" :max="99" :step="1" controls-position="right" />
            <el-button plain @click="setupPasscode">保存口令</el-button>
          </div>
        </div>

        <div v-if="canCheckin" class="checkin-box">
          <label>到场口令打卡</label>
          <p class="hint">{{ isCreator ? '请输入任意一位报名者的口令，正确即视为你已完成打卡。' : '请输入发布者的口令，正确即视为你已完成打卡。' }}</p>
          <p class="attempt-hint">剩余输入机会：{{ remainingAttempts }} / {{ invite.maxCheckinAttempts ?? 3 }}（输错计次，用完则本次约局不能再输入）</p>
          <div class="inline-form">
            <el-input-number v-model="checkinForm.code" :min="0" :max="99" :step="1" controls-position="right" />
            <el-button type="primary" :loading="checking" @click="submitCheckin">提交打卡</el-button>
          </div>
        </div>
        <div v-else-if="isParticipant && invite.checkinOpen" class="checkin-done">
          {{ invite.myCheckedIn
            ? '✓ 你已完成口令打卡'
            : remainingAttempts === 0
              ? '✕ 本次口令输入机会已用完，不能再输入；到场情况可由同约者在开始 20 分钟后举报'
              : '○ 你还未完成口令打卡，开始 20 分钟后可被同约者举报' }}
        </div>

        <p class="hint">放弃越临近约定时间，扣除信誉分越多；未输入或输错口令视为未打卡，开始 20 分钟后可被举报扣 10 分。口令输入最多 {{ invite.maxCheckinAttempts ?? 3 }} 次，用完不可再输入。</p>
      </div>

      <div class="participants">
        <div class="participants-head">
          <h3>参与用户</h3>
          <span>共 {{ invite.participants?.length || 0 }} 人</span>
        </div>
        <p class="contact-hint">联系方式仅对同邀约参与用户可见；任何人的口令都不会在此展示。</p>

        <div v-for="person in invite.participants" :key="person.id" class="participant-item">
          <div class="participant-main">
            <div class="participant-name">
              <strong>{{ person.displayName }}</strong>
              <el-tag size="small" :type="person.role === 'creator' ? 'primary' : 'info'" effect="light">
                {{ person.role === 'creator' ? '发布者' : '报名者' }}
              </el-tag>
              <el-tag size="small" :type="participantStatusTag(person.participantStatus).type" effect="light">
                {{ participantStatusTag(person.participantStatus).label }}
              </el-tag>
              <el-tag v-if="person.participantStatus === 'active'" size="small" :type="person.checkedIn ? 'success' : 'warning'" effect="light">
                {{ person.checkedIn ? '已打卡' : '待打卡' }}
              </el-tag>
            </div>
            <div class="participant-meta">
              {{ person.college }} · 信誉 {{ person.reputation }}
            </div>
            <div v-if="person.contact" class="participant-contact">联系方式：{{ person.contact }}</div>
            <div v-else class="participant-contact muted">未填写联系方式或无权查看</div>
          </div>
          <el-button
            v-if="canReport && person.id !== store.user?.id && person.participantStatus === 'active' && !person.checkedIn"
            size="small"
            type="danger"
            plain
            :disabled="reportedIds.has(person.id)"
            @click="reportUser(person)"
          >
            {{ reportedIds.has(person.id) ? '已举报' : '举报未打卡' }}
          </el-button>
        </div>
      </div>
    </template>
  </el-drawer>
</template>

<style scoped>
.detail-head {
  margin-bottom: 16px;
}

.detail-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sport-pill {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--sisu-blue-light);
  color: var(--sisu-blue);
  font-size: 12px;
  font-weight: 600;
}

.detail-head h2 {
  margin: 12px 0 8px;
  font-size: 20px;
  color: var(--sisu-blue-dark);
}

.detail-note {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.6;
}

.detail-desc {
  margin-bottom: 18px;
}

.action-block {
  padding: 14px;
  border-radius: 12px;
  background: #f8fbff;
  border: 1px solid var(--border-color);
  margin-bottom: 20px;
}

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.6;
}

.code-form,
.checkin-box {
  margin: 12px 0;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
}

.code-form label,
.checkin-box label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--sisu-blue-dark);
}

.inline-form {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.inline-form :deep(.el-input-number) {
  width: 180px;
}

.my-code-box {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 10px;
  background: linear-gradient(120deg, #eaf4ff, #f7fbff);
  border: 1px solid #cfe3f7;
}

.my-code-box > div {
  display: flex;
  align-items: center;
  gap: 12px;
}

.my-code-box span {
  font-size: 13px;
  color: var(--text-muted);
}

.my-code-box strong {
  font-size: 22px;
  color: var(--sisu-blue);
  letter-spacing: 2px;
}

.my-code-box em {
  font-size: 14px;
  color: var(--warning);
  font-style: normal;
}

.my-code-box small {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-muted);
}

.attempt-hint {
  margin: 6px 0 8px;
  font-size: 12px;
  color: var(--sisu-blue);
  font-weight: 600;
}

.checkin-done {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f4f9ff;
  font-size: 12px;
  color: var(--text-muted);
}

.participants-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.participants-head h3 {
  margin: 0;
  font-size: 16px;
  color: var(--sisu-blue-dark);
}

.participants-head span,
.contact-hint {
  font-size: 12px;
  color: var(--text-muted);
}

.contact-hint {
  margin: 6px 0 12px;
}

.participant-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid var(--border-color);
}

.participant-name {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.participant-meta,
.participant-contact {
  margin-top: 5px;
  font-size: 12px;
  color: var(--text-muted);
}
</style>
