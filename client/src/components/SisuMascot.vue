<script setup>
// 上外吉祥物「西索」——抱篮球的小蓝鼠，纯 SVG 绘制，可作网页装饰
defineProps({
  size: { type: [Number, String], default: 180 }
})
</script>

<template>
  <svg
    class="sisu-mascot"
    :width="size"
    :height="size"
    viewBox="0 0 240 270"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="上外吉祥物西索小蓝鼠"
  >
    <defs>
      <linearGradient id="sisuBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#39a9ef" />
        <stop offset="1" stop-color="#005bac" />
      </linearGradient>
      <linearGradient id="sisuTail" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#5cc0f5" />
        <stop offset="1" stop-color="#00489a" />
      </linearGradient>
      <linearGradient id="sisuBall" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffa94d" />
        <stop offset="1" stop-color="#e87516" />
      </linearGradient>
    </defs>

    <!-- 蓬松大尾巴 -->
    <g fill="url(#sisuTail)">
      <path d="M86 214 C 30 214, 8 170, 40 128 C 30 152, 54 172, 84 166 C 62 182, 70 204, 86 214 Z" />
      <circle cx="42" cy="146" r="24" />
      <circle cx="40" cy="176" r="22" />
      <circle cx="66" cy="198" r="20" />
    </g>

    <!-- 双脚 -->
    <ellipse cx="101" cy="246" rx="21" ry="12" fill="#00408c" />
    <ellipse cx="152" cy="246" rx="21" ry="12" fill="#00408c" />
    <ellipse cx="101" cy="244" rx="12" ry="6" fill="#7ccbf5" opacity="0.7" />
    <ellipse cx="152" cy="244" rx="12" ry="6" fill="#7ccbf5" opacity="0.7" />

    <!-- 身体 -->
    <ellipse cx="126" cy="192" rx="53" ry="59" fill="url(#sisuBody)" />
    <ellipse cx="126" cy="203" rx="35" ry="43" fill="#eaf6ff" />

    <!-- 左臂 -->
    <ellipse cx="80" cy="190" rx="13" ry="24" fill="#005bac" transform="rotate(-18 80 190)" />
    <!-- 右臂高举 -->
    <ellipse cx="176" cy="158" rx="13" ry="26" fill="#005bac" transform="rotate(32 176 158)" />

    <!-- 篮球 -->
    <circle cx="196" cy="118" r="27" fill="url(#sisuBall)" />
    <g stroke="#9c4d0e" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M169 118 H223" />
      <path d="M196 91 V145" />
      <path d="M175 98 Q196 118 175 138" />
      <path d="M217 98 Q196 118 217 138" />
    </g>
    <ellipse cx="187" cy="107" rx="7" ry="4" fill="#fff" opacity="0.35" transform="rotate(-35 187 107)" />

    <!-- 耳朵 -->
    <circle cx="84" cy="52" r="23" fill="#005bac" />
    <circle cx="168" cy="52" r="23" fill="#005bac" />
    <circle cx="84" cy="52" r="12" fill="#ffc4d6" />
    <circle cx="168" cy="52" r="12" fill="#ffc4d6" />

    <!-- 头 -->
    <circle cx="126" cy="98" r="63" fill="url(#sisuBody)" />

    <!-- 脸颊 -->
    <circle cx="93" cy="116" r="10" fill="#ff9fb5" opacity="0.55" />
    <circle cx="159" cy="116" r="10" fill="#ff9fb5" opacity="0.55" />

    <!-- 眼睛 -->
    <ellipse cx="106" cy="95" rx="13" ry="16" fill="#fff" />
    <ellipse cx="146" cy="95" rx="13" ry="16" fill="#fff" />
    <circle cx="109" cy="97" r="7" fill="#1f2d3d" />
    <circle cx="143" cy="97" r="7" fill="#1f2d3d" />
    <circle cx="111" cy="94" r="2.6" fill="#fff" />
    <circle cx="145" cy="94" r="2.6" fill="#fff" />

    <!-- 鼻子与嘴巴 -->
    <ellipse cx="126" cy="116" rx="7" ry="5" fill="#e8607a" />
    <path d="M112 124 Q126 139 140 124" stroke="#1f2d3d" stroke-width="3" fill="none" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.sisu-mascot {
  display: block;
  filter: drop-shadow(0 12px 18px rgba(0, 52, 120, 0.28));
}
</style>
