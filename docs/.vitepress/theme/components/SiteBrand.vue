<script setup>
// Logo mark + name + tagline (used in the header slot and the footer).
import { t, useLang } from '../i18n'
defineProps({ compact: { type: Boolean, default: false } })
const { lang } = useLang()
</script>

<template>
  <span class="brand">
    <span class="mark"><span>C#</span><i class="dot"></i></span>
    <span class="words">
      <span class="name">Kodlab</span>
      <span v-if="!compact" class="sub">{{ t[lang].tagline }}</span>
    </span>
  </span>
</template>

<style scoped>
.brand { display: inline-flex; align-items: center; gap: 14px; }
.mark { position: relative; width: 44px; height: 44px; border-radius: 50%; background: var(--k-ink); color: #fff; display: grid; place-items: center; font-family: var(--k-mono); font-size: 13px; font-weight: 600; flex: none; }
.dot { position: absolute; top: -1px; right: -3px; width: 8px; height: 8px; border-radius: 50%; background: var(--k-lime-dot); }
.words { display: flex; flex-direction: column; line-height: 1.15; }
.name { font-family: var(--k-sans); font-weight: 700; font-size: 18px; color: var(--k-ink); letter-spacing: -0.01em; }
.sub { font-family: var(--k-mono); font-size: 11.5px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--k-muted); margin-top: 3px; }
@media (max-width: 640px) { .sub { display: none; } }
</style>
