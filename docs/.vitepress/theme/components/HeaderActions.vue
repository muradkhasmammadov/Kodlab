<script setup>
// EN / AZ switch + "Start learning" button on the right of the header.
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { t, useLang } from '../i18n'
import AccountButton from './AccountButton.vue'

const { lang, href } = useLang()
const { page } = useData()

// Every page exists in both languages: AZ at the root, EN under /en/.
const neutral = computed(() => '/' + page.value.relativePath.replace(/^en\//, '').replace(/(index)?\.md$/, ''))
const target = computed(() => ({ az: withBase(neutral.value), en: withBase('/en' + neutral.value) }))
</script>

<template>
  <div class="hact">
    <AccountButton />
    <div class="lang" role="group" aria-label="Language">
      <a :href="target.az" :class="{ on: lang === 'az' }" lang="az">AZ</a>
      <a :href="target.en" :class="{ on: lang === 'en' }" lang="en">EN</a>
    </div>
    <a class="k-btn k-btn-primary k-btn-sm cta" :href="href('/foundations/how-csharp-runs')">
      {{ t[lang].startLearning }}
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 L11 5 M6 5 H11 V10" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
  </div>
</template>

<style scoped>
.hact { display: flex; align-items: center; gap: 16px; margin-left: 16px; }
.lang { display: flex; padding: 4px; border: 1px solid var(--k-line-2); border-radius: 999px; background: #fff; }
.lang a { font-family: var(--k-mono); font-size: 13px; font-weight: 600; color: var(--k-muted); padding: 6px 11px; border-radius: 999px; line-height: 1; }
.lang a.on { background: var(--k-ink); color: #fff; }
@media (max-width: 1180px) { .cta { display: none; } }
@media (max-width: 767px) { .hact { margin-left: 8px; gap: 8px; } }
</style>
