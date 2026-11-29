<script setup>
// 上外松江校区图文信息中心——淡彩线稿风格 SVG 装饰
// light=true：用于深蓝背景（浅色线稿）；light=false：用于浅色背景（校园蓝淡彩）
defineProps({
  width: { type: [Number, String], default: 420 },
  light: { type: Boolean, default: true }
})
</script>

<template>
  <svg
    class="sisu-building"
    :width="width"
    viewBox="0 0 520 250"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="上外松江校区图文信息中心淡彩线稿"
  >
    <defs>
      <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#bcdcf6" :stop-opacity="light ? 0.20 : 0.55" />
        <stop offset="1" stop-color="#eaf5ff" :stop-opacity="light ? 0.04 : 0.10" />
      </linearGradient>
      <linearGradient id="wallWash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="light ? '#ffffff' : '#f3f8fd'" :stop-opacity="light ? 0.92 : 0.95" />
        <stop offset="1" :stop-color="light ? '#cfe6fa' : '#dbe9f6'" :stop-opacity="light ? 0.55 : 0.85" />
      </linearGradient>
      <linearGradient id="domeWash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="light ? '#d8f0ff' : '#1b5f9e'" :stop-opacity="light ? 0.9 : 0.75" />
        <stop offset="1" :stop-color="light ? '#7fc3ee' : '#0b3f76'" :stop-opacity="light ? 0.75 : 0.9" />
      </linearGradient>
      <linearGradient id="waterWash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="light ? '#a8dcf6' : '#8fc4e8'" :stop-opacity="light ? 0.35 : 0.35" />
        <stop offset="1" :stop-color="light ? '#ffffff' : '#e9f4fc'" :stop-opacity="0" />
      </linearGradient>
      <radialGradient id="leafWash" cx="50%" cy="45%" r="60%">
        <stop offset="0" :stop-color="light ? '#d9f3cf' : '#8fbf84'" :stop-opacity="light ? 0.55 : 0.42" />
        <stop offset="1" :stop-color="light ? '#a6d6b6' : '#6fa679'" :stop-opacity="0" />
      </radialGradient>
      <filter id="softWash" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
    </defs>

    <!-- 天空淡彩底 -->
    <rect x="0" y="0" width="520" height="215" rx="10" fill="url(#skyWash)" />

    <!-- 远景淡彩晕染 -->
    <g filter="url(#softWash)" opacity="0.85">
      <ellipse cx="78" cy="176" rx="96" ry="38" fill="url(#leafWash)" />
      <ellipse cx="446" cy="176" rx="96" ry="38" fill="url(#leafWash)" />
    </g>

    <!-- 建筑主体：两翼 -->
    <g fill="url(#wallWash)" :stroke="light ? '#eaf6ff' : '#7ba6cf'" stroke-width="1.3" stroke-opacity="0.75">
      <path d="M32 132 H190 V202 H32 Z" />
      <path d="M330 132 H488 V202 H330 Z" />
      <path d="M186 100 H334 V202 H186 Z" />
    </g>

    <!-- 屋顶线（手绘淡轮廓） -->
    <g fill="none" :stroke="light ? '#ffffff' : '#5b8fbe'" stroke-width="1.6" stroke-opacity="0.7" stroke-linecap="round">
      <path d="M28 132 H194" />
      <path d="M326 132 H492" />
      <path d="M182 100 H338" />
      <path d="M30 134 H192" stroke-opacity="0.28" stroke-dasharray="7 5" />
      <path d="M184 102 H336" stroke-opacity="0.28" stroke-dasharray="7 5" />
    </g>

    <!-- 中央穹顶 -->
    <path d="M202 100 Q206 52 260 47 Q314 52 318 100 Z" fill="url(#domeWash)" :stroke="light ? '#e8f7ff' : '#0b3f76'" stroke-width="1.4" stroke-opacity="0.8" />
    <path d="M214 100 Q220 62 260 58 Q300 62 306 100" fill="none" :stroke="light ? '#ffffff' : '#7fb0d8'" stroke-width="1" stroke-opacity="0.5" stroke-dasharray="6 4" />
    <!-- 穹顶塔亭与尖顶 -->
    <rect x="250" y="30" width="20" height="19" rx="2" fill="url(#wallWash)" :stroke="light ? '#ffffff' : '#7ba6cf'" stroke-width="1.2" />
    <path d="M260 30 V12" :stroke="light ? '#eaf6ff' : '#5b8fbe'" stroke-width="2" stroke-linecap="round" />
    <circle cx="260" cy="10" r="3" :fill="light ? '#ffffff' : '#005bac'" />
    <!-- 钟面 -->
    <circle cx="260" cy="39" r="5.5" :fill="light ? '#0b5aa8' : '#ffffff'" :opacity="light ? 0.9 : 0.85" />
    <path d="M260 39 V35.5 M260 39 L263 41" :stroke="light ? '#ffffff' : '#005bac'" stroke-width="1" stroke-linecap="round" />

    <!-- 立柱与拱廊 -->
    <g :stroke="light ? '#ffffff' : '#6698c6'" stroke-width="1.2" stroke-opacity="0.7" fill="none">
      <path d="M210 202 V124" /><path d="M232 202 V120" /><path d="M254 202 V118" />
      <path d="M266 202 V118" /><path d="M288 202 V120" /><path d="M310 202 V124" />
    </g>
    <g :fill="light ? '#eaf6ff' : '#c9dff2'" :opacity="light ? 0.45 : 0.8">
      <path d="M198 202 V150 A12 12 0 0 1 222 150 V202 Z" />
      <path d="M242 202 V146 A12 12 0 0 1 266 146 V202 Z" />
      <path d="M286 202 V150 A12 12 0 0 1 310 150 V202 Z" />
    </g>
    <!-- 两翼窗户 -->
    <g :fill="light ? '#eaf6ff' : '#cfe2f4'" :opacity="light ? 0.55 : 0.9" :stroke="light ? '#ffffff' : '#82aacd'" stroke-opacity="0.6">
      <path d="M46 194 V155 A9 9 0 0 1 64 155 V194 Z" />
      <path d="M84 194 V155 A9 9 0 0 1 102 155 V194 Z" />
      <path d="M122 194 V155 A9 9 0 0 1 140 155 V194 Z" />
      <path d="M160 194 V155 A9 9 0 0 1 178 155 V194 Z" />
      <path d="M342 194 V155 A9 9 0 0 1 360 155 V194 Z" />
      <path d="M380 194 V155 A9 9 0 0 1 398 155 V194 Z" />
      <path d="M418 194 V155 A9 9 0 0 1 436 155 V194 Z" />
      <path d="M456 194 V155 A9 9 0 0 1 474 155 V194 Z" />
    </g>

    <!-- 正门与台阶 -->
    <path d="M246 202 V172 A14 14 0 0 1 274 172 V202 Z" :fill="light ? '#0b5aa8' : '#87b6dc'" :opacity="light ? 0.55 : 0.9" />
    <g :stroke="light ? '#ffffff' : '#5b8fbe'" stroke-opacity="0.55" fill="none">
      <path d="M240 204 H280" /><path d="M234 208 H286" /><path d="M228 212 H292" />
    </g>

    <!-- 棕榈树（淡彩剪影） -->
    <g :stroke="light ? '#e6f7e6' : '#5f9470'" stroke-linecap="round" fill="none" stroke-opacity="0.8">
      <path d="M92 202 Q88 168 98 142" stroke-width="3" />
      <path d="M98 142 Q78 132 64 140 M98 142 Q82 122 66 120 M98 142 Q100 120 112 110 M98 142 Q116 124 132 126 M98 142 Q120 138 134 150" stroke-width="2.4" />
      <path d="M428 202 Q432 168 422 142" stroke-width="3" />
      <path d="M422 142 Q442 132 456 140 M422 142 Q438 122 454 120 M422 142 Q420 120 408 110 M422 142 Q404 124 388 126 M422 142 Q400 138 386 150" stroke-width="2.4" />
    </g>

    <!-- 前方水面与倒影 -->
    <rect x="0" y="212" width="520" height="38" fill="url(#waterWash)" />
    <g :stroke="light ? '#ffffff' : '#7fb0d8'" stroke-width="1" stroke-opacity="0.45" stroke-linecap="round">
      <path d="M110 222 H230" /><path d="M260 226 H410" /><path d="M170 234 H350" />
    </g>
    <path d="M260 214 V240" :stroke="light ? '#ffffff' : '#5b8fbe'" stroke-width="7" stroke-opacity="0.16" />
  </svg>
</template>

<style scoped>
.sisu-building {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
}
</style>
