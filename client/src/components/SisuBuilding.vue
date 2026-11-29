<script setup>
// 上外松江校区图文信息中心（图书馆）——风格化 SVG 剪影，纯装饰
defineProps({
  width: { type: [Number, String], default: 420 },
  light: { type: Boolean, default: true } // light=true 用于深色背景（白色线稿），false 用于浅色背景
})
</script>

<template>
  <svg
    class="sisu-building"
    :width="width"
    viewBox="0 0 460 200"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="上外松江校区图文信息中心"
  >
    <defs>
      <linearGradient id="bldFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="light ? '#ffffff' : '#dceafb'" :stop-opacity="light ? 0.95 : 1" />
        <stop offset="1" :stop-color="light ? '#bcd8f4' : '#a9cdee'" :stop-opacity="light ? 0.75 : 1" />
      </linearGradient>
    </defs>

    <g :fill="light ? '#ffffff' : 'url(#bldFill)'" :opacity="light ? 0.9 : 1">
      <!-- 左侧楼体 -->
      <rect x="18" y="96" width="118" height="86" rx="2" />
      <!-- 右侧楼体 -->
      <rect x="324" y="96" width="118" height="86" rx="2" />
      <!-- 中央主楼 -->
      <rect x="150" y="70" width="160" height="112" rx="2" />
      <!-- 中央钟楼底座 -->
      <rect x="200" y="34" width="60" height="40" />
      <!-- 钟楼尖顶 -->
      <polygon points="230,4 196,36 264,36" />
      <circle cx="230" cy="2" r="3.5" :fill="light ? '#8ee6ff' : '#005bac'" />
    </g>

    <!-- 钟面 -->
    <circle cx="230" cy="54" r="13" :fill="light ? '#0b5aa8' : '#ffffff'" :opacity="light ? 0.85 : 1" />
    <circle cx="230" cy="54" r="13" fill="none" :stroke="light ? '#ffffff' : '#0b5aa8'" stroke-width="1.5" />
    <g :stroke="light ? '#ffffff' : '#0b5aa8'" stroke-width="1.6" stroke-linecap="round">
      <path d="M230 54 V45" />
      <path d="M230 54 L237 58" />
    </g>

    <!-- 窗户（浅色背景用蓝色描边，深色背景用半透明白） -->
    <g :fill="light ? '#ffffff' : '#7fb4e8'" :opacity="light ? 0.85 : 0.9">
      <rect x="34" y="112" width="16" height="26" rx="8" />
      <rect x="64" y="112" width="16" height="26" rx="8" />
      <rect x="94" y="112" width="16" height="26" rx="8" />
      <rect x="340" y="112" width="16" height="26" rx="8" />
      <rect x="370" y="112" width="16" height="26" rx="8" />
      <rect x="400" y="112" width="16" height="26" rx="8" />
    </g>

    <!-- 中央拱廊窗户 -->
    <g :fill="light ? '#dff1ff' : '#bcd8f4'" :opacity="light ? 0.9 : 1">
      <path d="M168 156 V112 A12 12 0 0 1 192 112 V156 Z" />
      <path d="M204 156 V112 A12 12 0 0 1 228 112 V156 Z" />
      <path d="M240 156 V112 A12 12 0 0 1 264 112 V156 Z" />
      <path d="M276 156 V112 A12 12 0 0 1 300 112 V156 Z" />
    </g>

    <!-- 中央大门 -->
    <path d="M212 182 V150 A10 10 0 0 1 232 150 V182 Z" :fill="light ? '#0b5aa8' : '#0b5aa8'" :opacity="light ? 0.55 : 0.85" />

    <!-- 台阶 -->
    <g :fill="light ? '#ffffff' : '#cfe2f7'" :opacity="light ? 0.7 : 1">
      <rect x="200" y="182" width="60" height="4" rx="1" />
      <rect x="194" y="186" width="72" height="4" rx="1" />
      <rect x="188" y="190" width="84" height="4" rx="1" />
    </g>

    <!-- 屋顶横线 -->
    <g :stroke="light ? '#bcd8f4' : '#6fa6de'" stroke-width="2" opacity="0.9">
      <path d="M18 96 H136" />
      <path d="M324 96 H442" />
      <path d="M150 70 H310" />
    </g>
  </svg>
</template>

<style scoped>
.sisu-building {
  display: block;
  max-width: 100%;
  height: auto;
}
</style>
