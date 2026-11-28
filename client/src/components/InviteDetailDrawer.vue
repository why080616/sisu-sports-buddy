<script setup>
import { computed, reactive } from 'vue'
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

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const status = computed(() => statusTag(props.invite?.status))
const myParticipation = computed(() =>
  props.invite?.participants?.find((item) => item.id === store.user?.id) || null
)
const isCreator = computed(() => Boolean(myParticipation.value && myParticipation.value.role === 'creator'))
const canJoin = computed(() => store.isLoggedIn && store.canJoin &&
  props.invite?.status === 'recruiting' && !myParticipation.value &&
  props.invite?.remainingSlots > 0)
const canQuit = computed(() => !isCreator.value && myParticipation.value?.participantStatus === 'active' &&
  props.invite?.status !== 'cancelled')
const canCancel = computed(() => isCreator.value && !['ended', 'cancelled'].includes(props.invite?.status))
const canReport = computed(() => store.isLoggedIn && props.invite?.status === 'ended' &&
  myParticipation.value?.participantStatus === 'active')

async function runAction(path, message) {
  try {
    const result = await api.post(path)
    ElMessage.success(result?.message || message)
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
        <el-alert v-if="!store.isLoggedIn" title="登录后可报名、放弃或举报失约" type="info" :closable="false" show-icon />
        <el-alert v-else-if="!store.canJoin" :title="`信誉分 ${store.reputation} 低于 85 分，报名功能已封禁`" type="warning" :closable="false" show-icon />
        <div v-else class="button-row">
          <el-button v-if="canJoin" type="primary" @click="runAction(`/invites/${invite.id}/join`, '报名成功')">立即报名</el-button>
          <el-button v-if="canQuit" type="warning" plain @click="runAction(`/invites/${invite.id}/quit`, '已放弃报名')">放弃报名</el-button>
          <el-button v-if="canCancel" type="danger" plain @click="runAction(`/invites/${invite.id}/cancel`, '邀约已取消')">取消邀约</el-button>
          <el-button v-if="!canJoin && !canQuit && !canCancel" disabled>当前状态不可操作</el-button>
        </div>
        <p class="hint">放弃越临近约定时间，扣除信誉分越多；发布者取消整场邀约时仅发布者扣分。</p>
      </div>

      <div class="participants">
        <div class="participants-head">
          <h3>参与用户</h3>
          <span>共 {{ invite.participants?.length || 0 }} 人</span>
        </div>
        <p class="contact-hint">联系方式仅对同邀约参与用户可见，未参与者无法查看。</p>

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
            </div>
            <div class="participant-meta">
              {{ person.college }} · 信誉 {{ person.reputation }}
            </div>
            <div v-if="person.contact" class="participant-contact">联系方式：{{ person.contact }}</div>
            <div v-else class="participant-contact muted">未填写联系方式或无权查看</div>
          </div>
          <el-button
            v-if="canReport && person.id !== store.user?.id && person.participantStatus === 'active'"
            size="small"
            type="danger"
            plain
            :disabled="reportedIds.has(person.id)"
            @click="reportUser(person)"
          >
            {{ reportedIds.has(person.id) ? '已举报' : '举报失约' }}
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
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.6;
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
