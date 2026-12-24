<script setup>
/**
 * LessonHud — always mounted. On lesson and quiz pages it shows a reading-progress line,
 * a floating "test yourself" pill once the reader is under way, and records progress.
 */
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useData } from 'vitepress'
import { t } from '../i18n'
import { progress, loadProgress, markVisited, markRead, pageKey, isDone, isStarted } from '../progress'
import { pageState, useLesson } from '../lesson'

const { page } = useData()
const { isLesson, found, lang } = useLesson()
const e = computed(() => t[lang.value].eng)
const isQuizPage = computed(() => pageKey(page.value.relativePath).startsWith('/quiz/'))
const active = computed(() => isLesson.value || isQuizPage.value)

const ratio = ref(0)
const showPill = ref(false)
let raf = 0

const scan = () => {
  pageState.key = pageKey(page.value.relativePath)
  pageState.quizTotal = document.querySelectorAll('#k-quiz .qz-dots i').length
  pageState.animations = document.querySelectorAll('.vp-doc .stepper, .vp-doc .flow, .vp-doc .gc').length
}

const measure = () => {
  raf = 0
  const doc = document.querySelector('.vp-doc')
  if (!doc || !active.value) { ratio.value = 0; showPill.value = false; return }
  const r = doc.getBoundingClientRect()
  const vh = innerHeight
  ratio.value = Math.min(1, Math.max(0, (vh - r.top) / Math.max(1, r.height)))
  if (isLesson.value && ratio.value > 0.97) markRead(pageKey(page.value.relativePath))

  const quiz = document.getElementById('k-quiz')
  const quizBelow = quiz ? quiz.getBoundingClientRect().top > vh - 40 : false
  // on phones the animations have their own floating bar: don't stack two things at the bottom
  let animInView = false
  if (innerWidth < 768) {
    for (const el of document.querySelectorAll('.vp-doc .stepper, .vp-doc .flow, .vp-doc .gc')) {
      const b = el.getBoundingClientRect()
      if (b.top < vh && b.bottom > 0) { animInView = true; break }
    }
  }
  showPill.value = isLesson.value && !!quiz && quizBelow && !isDone(pageKey(page.value.relativePath)) && ratio.value > 0.22 && !animInView
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }

const toQuiz = () => {
  const q = document.getElementById('k-quiz')
  if (!q) return
  q.scrollIntoView({ behavior: 'smooth', block: 'start' })
  setTimeout(() => q.focus({ preventScroll: true }), 500)
}

const minutesLeft = computed(() => {
  const min = found.value?.lesson.min || 0
  return Math.max(1, Math.round(min * (1 - ratio.value)))
})

// Sidebar: tick finished pages, dot started ones.
const markSidebar = () => {
  for (const a of document.querySelectorAll('.VPSidebar a.VPLink[href]')) {
    const k = pageKey(new URL(a.href).pathname)
    a.classList.toggle('k-done', isDone(k))
    a.classList.toggle('k-started', !isDone(k) && isStarted(k))
  }
}
watch(progress, () => nextTick(markSidebar), { deep: true })

const onRoute = async () => {
  await nextTick()
  setTimeout(() => {
    scan()
    if (active.value) markVisited(pageKey(page.value.relativePath))
    measure()
    markSidebar()
  }, 60)
}

onMounted(() => {
  loadProgress()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll, { passive: true })
  onRoute()
})
onBeforeUnmount(() => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll) })
watch(() => page.value.relativePath, onRoute)
</script>

<template>
  <div v-if="active" class="k-read" aria-hidden="true"><i :style="{ transform: `scaleX(${ratio})` }"></i></div>
  <Transition name="k-pill">
    <button v-if="showPill && pageState.quizTotal" class="k-pill" @click="toQuiz">
      <span class="k-pill-dot"></span>
      <span class="k-pill-text">{{ e.pill(pageState.quizTotal) }}</span>
      <span class="k-pill-min">{{ e.minLeft(minutesLeft) }}</span>
      <span aria-hidden="true" class="k-pill-arrow">↓</span>
    </button>
  </Transition>
</template>

<style scoped>
.k-read { position: fixed; inset: 0 0 auto 0; height: 3px; z-index: 60; pointer-events: none; }
.k-read i { display: block; height: 100%; transform-origin: 0 50%; background: linear-gradient(90deg, var(--k-purple), var(--k-lime-dot)); transition: transform .12s linear; }
.k-pill { position: fixed; z-index: 40; right: 24px; bottom: calc(24px + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 10px;
  min-height: 50px; padding: 0 20px 0 16px; border-radius: 999px; border: 0; cursor: pointer; background: var(--k-ink); color: #fff;
  font-family: var(--k-sans); font-size: 15px; font-weight: 700; white-space: nowrap; box-shadow: 0 18px 36px -14px rgba(23, 21, 31, .6); transition: transform .15s; }
.k-pill:active { transform: scale(.96); }
@media (hover: hover) { .k-pill:hover { transform: translateY(-2px); } }
.k-pill-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--k-lime-dot); box-shadow: 0 0 0 0 rgba(155, 219, 77, .6); animation: k-pulse 1.8s infinite; }
@keyframes k-pulse { 70% { box-shadow: 0 0 0 9px rgba(155, 219, 77, 0); } 100% { box-shadow: 0 0 0 0 rgba(155, 219, 77, 0); } }
.k-pill-min { font-family: var(--k-mono); font-size: 12px; font-weight: 500; color: #a9a5b8; }
.k-pill-arrow { color: var(--k-lime); }
@media (max-width: 767px) {
  .k-pill { left: 0; right: 0; margin: 0 auto; width: max-content; max-width: calc(100vw - 32px); bottom: calc(16px + env(safe-area-inset-bottom)); }
}
.k-pill-enter-active, .k-pill-leave-active { transition: opacity .25s, translate .25s; }
.k-pill-enter-from, .k-pill-leave-to { opacity: 0; translate: 0 14px; }
</style>
