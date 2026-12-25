<script setup>
// Centered header links. On the home page the link for the section in view gets the outlined "active" style.
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { t, useLang } from '../i18n'

defineProps({ screen: { type: Boolean, default: false } })
const { lang, home, href } = useLang()
const route = useRoute()
const links = computed(() => [
  { id: 'curriculum', text: t[lang.value].nav.curriculum },
  { id: 'lab', text: t[lang.value].nav.lab },
  { id: 'how', text: t[lang.value].nav.how }
])

const active = ref('')
let obs = null
const isHome = computed(() => route.path === withBase('/') || route.path === withBase('/en/') || /\/(en\/)?index(\.html)?$/.test(route.path))

function spy() {
  obs?.disconnect()
  active.value = ''
  if (!isHome.value || typeof IntersectionObserver === 'undefined') return
  obs = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) active.value = e.target.id }),
    { rootMargin: '-45% 0px -50% 0px' }
  )
  setTimeout(() => links.value.forEach((l) => { const el = document.getElementById(l.id); if (el) obs.observe(el) }), 50)
}
onMounted(spy)
watch(() => route.path, spy)
onBeforeUnmount(() => obs?.disconnect())
</script>

<template>
  <nav class="hnav" :class="{ screen }" aria-label="Sections">
    <a v-for="l in links" :key="l.id" :href="`${home}#${l.id}`" :class="[l.id, { on: active === l.id }]">{{ l.text }}</a>
    <a :href="href('/games/')" class="games" :class="{ on: route.path.includes('/games/') }">{{ t[lang].nav.games }}</a>
    <a :href="href('/interview/')" :class="{ on: route.path.includes('/interview/') }">{{ t[lang].nav.interview }}</a>
  </nav>
</template>

<style scoped>
.hnav { display: flex; gap: 6px; align-items: center; }
.hnav a { font-family: var(--k-sans); font-size: 16px; font-weight: 500; color: var(--k-ink-2); padding: 9px 16px; border-radius: 14px; border: 2px solid transparent; transition: border-color .2s, color .2s; white-space: nowrap; }
.hnav a:hover { color: var(--k-ink); }
.hnav a.on { border-color: var(--k-purple); color: var(--k-ink); }
.hnav.screen { flex-direction: column; align-items: stretch; gap: 2px; padding: 8px 0 16px; }
.hnav.screen a { font-size: 18px; padding: 12px 4px; border: none; border-bottom: 1px solid var(--k-line); border-radius: 0; }
@media (min-width: 768px) and (max-width: 1440px) { .hnav:not(.screen) a.how { display: none; } }
@media (min-width: 768px) and (max-width: 1080px) { .hnav:not(.screen) a.lab { display: none; } }
</style>
