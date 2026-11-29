<script setup>
defineProps({
  variant: { type: String, default: 'rack' },
  width: { type: Number, default: 160 }
})
</script>

<template>
  <svg :width="width" :height="width * 0.68" viewBox="0 0 200 136" fill="none" role="img" aria-label="空状态运动插画">
    <template v-if="variant === 'rack'">
      <ellipse cx="100" cy="122" rx="72" ry="8" fill="#e8f1fb" />
      <rect x="34" y="30" width="8" height="88" rx="4" fill="#bcd8f4" />
      <rect x="158" y="30" width="8" height="88" rx="4" fill="#bcd8f4" />
      <rect x="34" y="34" width="132" height="7" rx="3.5" fill="#9cc8ee" />
      <rect x="56" y="41" width="5" height="70" rx="2.5" fill="#d3e5f7" />
      <rect x="139" y="41" width="5" height="70" rx="2.5" fill="#d3e5f7" />
      <circle cx="78" cy="62" r="12" stroke="#005bac" stroke-width="2.5" fill="#fff" />
      <circle cx="78" cy="62" r="5" fill="none" stroke="#00a3e0" stroke-width="1.5" />
      <circle cx="118" cy="88" r="10" stroke="#e8833a" stroke-width="2.5" fill="#fff" />
      <path d="M113 82 L123 94 M123 82 L113 94" stroke="#e8833a" stroke-width="1.5" />
      <circle cx="132" cy="56" r="8" stroke="#005bac" stroke-width="2" fill="#fff" opacity="0.6" />
    </template>
    <template v-else>
      <ellipse cx="100" cy="122" rx="72" ry="8" fill="#e8f1fb" />
      <path d="M28 112 H172 M100 112 V20" stroke="#bcd8f4" stroke-width="5" stroke-linecap="round" />
      <path d="M100 26 H156 V66 H100" stroke="#005bac" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <circle cx="128" cy="46" r="9" stroke="#e8833a" stroke-width="2.5" fill="#fff" />
      <path d="M122 40 L134 52 M134 40 L122 52" stroke="#e8833a" stroke-width="1.5" />
    </template>
  </svg>
</template>
