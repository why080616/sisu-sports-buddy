<script setup>
import { computed } from 'vue'
import { formatDateTime, formatRelativeTime, initials, sportInitial, statusTag, summarizeNote, urgencyMeta } from '../utils/display'

const props = defineProps({
  invite: { type: Object, required: true }
})
defineEmits(['open'])

const status = computed(() => statusTag(props.invite.status))
const urgency = computed(() => urgencyMeta(props.invite))
const progress = computed(() => {
  const total = Number(props.invite.totalSlots) || 1
  return Math.min(100, Math.round((Number(props.invite.activeCount) || 0) / total * 100))
})
const isHot = computed(() => props.invite.matchScore > 0)
</script>

<template>
  <el-card class="invite-card" shadow="hover" @click="$emit('open', invite)">
    <div class="card-top">
      <div class="sport-head">
        <span class="sport-icon">{{ sportInitial(invite.sport) }}</span>
        <div class="sport-meta">
          <strong>{{ invite.sport }}</strong>
          <small>{{ invite.location }}</small>
        </div>
      </div>
      <el-tag :type="status.type" effect="light" size="small" round>{{ status.label }}</el-tag>
    </div>

    <div class="time-row">
      <span class="clock" aria-hidden="true">◷</span>
      <strong>{{ formatRelativeTime(invite.scheduledAt) }}</strong>
      <span v-if="isHot" class="match-badge">匹配 {{ invite.matchScore }}</span>
    </div>

    <div class="slots-block">
      <div class="slots-line">
        <span class="slots-label">报名人数</span>
        <strong>{{ invite.activeCount }}/{{ invite.totalSlots }}</strong>
        <span class="urgency" :class="`urgency-${urgency.tone}`">{{ urgency.label }}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
      </div>
    </div>

    <div class="creator-row">
      <span class="mini-avatar">{{ initials(invite.creator.displayName) }}</span>
      <span class="creator-name">{{ invite.creator.displayName }}</span>
      <span class="dot">·</span>
      <span class="college">{{ invite.creator.college }}</span>
      <span class="creator-score">信誉 {{ invite.creator.reputation }}</span>
    </div>

    <p class="note">{{ summarizeNote(invite.note) }}</p>

    <div class="card-footer">
      <span class="publish-time">{{ formatDateTime(invite.createdAt) }} 发布</span>
      <span class="detail-link">查看详情 →</span>
    </div>
  </el-card>
</template>

<style scoped>
.invite-card {
  border-radius: 14px;
  border-color: var(--border-color);
  height: 100%;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.invite-card:hover {
  border-color: #bcd8f4;
  box-shadow: 0 12px 28px rgba(0, 91, 172, 0.14);
}

.invite-card:active {
  transform: scale(0.985);
}

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.sport-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.sport-icon {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--sisu-blue), var(--sisu-accent));
  color: #fff;
  font-size: 17px;
  font-weight: 600;
  flex-shrink: 0;
}

.sport-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  min-width: 0;
}

.sport-meta strong {
  font-size: 15px;
  color: var(--sisu-blue-dark);
}

.sport-meta small {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--sisu-blue-light);
  margin-bottom: 12px;
}

.clock {
  color: var(--sisu-blue);
  font-size: 14px;
}

.time-row strong {
  font-size: 13px;
  color: var(--sisu-blue-dark);
}

.match-badge {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: #eafaf3;
  color: var(--success);
  font-size: 11px;
}

.slots-block {
  margin-bottom: 4px;
}

.slots-line {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 7px;
  font-size: 13px;
}

.slots-label {
  color: var(--text-muted);
}

.slots-line strong {
  color: var(--text-main);
}

.urgency {
  margin-left: auto;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
}

.urgency-warm {
  background: var(--warm-soft);
  color: var(--warm-deep);
}

.urgency-blue {
  background: var(--sisu-blue-light);
  color: var(--sisu-blue);
}

.urgency-muted {
  background: #f0f2f5;
  color: var(--text-muted);
}

.progress-track {
  height: 6px;
  border-radius: 3px;
  background: #eaf0f7;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--sisu-blue), var(--sisu-accent));
  transition: width 0.5s ease;
}

.creator-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
  font-size: 12px;
  color: var(--text-muted);
  flex-wrap: wrap;
}

.mini-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--sisu-blue);
  color: #fff;
  font-weight: 600;
}

.creator-name {
  color: var(--text-main);
  font-weight: 600;
}

.creator-score {
  margin-left: auto;
  color: var(--sisu-blue);
}

.note {
  margin: 12px 0 0;
  min-height: 38px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-muted);
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}

.publish-time {
  font-size: 12px;
  color: #93a3b8;
}

.detail-link {
  color: var(--sisu-blue);
  font-size: 13px;
  font-weight: 500;
}
</style>
