<script setup>
import { computed } from 'vue'

const props = defineProps({
  score: { type: Number, default: 100 },
  size: { type: Number, default: 48 },
  stroke: { type: Number, default: 4 },
  showLabel: { type: Boolean, default: false }
})

const radius = computed(() => (props.size - props.stroke) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const clamped = computed(() => Math.max(0, Math.min(100, Number(props.score) || 0)))
const offset = computed(() => circumference.value * (1 - clamped.value / 100))

// 配色：满环绿色，>=90 蓝色（可发布），85-89 暖橙预警，<85 红色（功能受限）
const tone = computed(() => {
  if (clamped.value >= 100) return { color: '#2ba471', label: '满信誉' }
  if (clamped.value >= 90) return { color: '#005bac', label: '状态良好' }
  if (clamped.value >= 85) return { color: '#e8833a', label: '注意履约' }
  return { color: '#e34d59', label: '功能受限' }
})

const center = computed(() => props.size / 2)
</script>

<template>
  <div class="credit-badge" :style="{ display: 'inline-flex', alignItems: 'center', gap: '8px' }">
    <div class="badge-ring" :style="{ width: `${size}px`, height: `${size}px`, position: 'relative' }">
      <svg :width="size" :height="size" :viewBox="`0 0 ${size} ${size}`">
        <circle
          :cx="center" :cy="center" :r="radius"
          fill="none" stroke="#e8eef6" :stroke-width="stroke"
        />
        <circle
          :cx="center" :cy="center" :r="radius"
          fill="none" :stroke="tone.color" :stroke-width="stroke"
          stroke-linecap="round"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="offset"
          :transform="`rotate(-90 ${center} ${center})`"
          class="badge-progress"
        />
        <text
          :x="center" :y="center"
          text-anchor="middle" dominant-baseline="central"
          :font-size="Math.max(11, size * 0.3)" font-weight="600"
          fill="#1f2d3d"
        >{{ clamped }}</text>
      </svg>
    </div>
    <div v-if="showLabel" class="badge-label">
      <strong>{{ clamped }} 分</strong>
      <small :style="{ color: tone.color }">{{ tone.label }}</small>
    </div>
  </div>
</template>

<style scoped>
.badge-progress {
  transition: stroke-dashoffset 0.6s ease, stroke 0.3s ease;
}

.badge-label {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.badge-label strong {
  font-size: 16px;
  color: var(--text-main);
}

.badge-label small {
  font-size: 11px;
  margin-top: 2px;
}
</style>
