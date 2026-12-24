<script setup>
/** LessonJourney — the strip above a lesson: Read → Watch it run → Test yourself, with what's on offer. */
import { computed, onMounted, ref } from 'vue'
import { t } from '../i18n'
import { progress, ready, loadProgress, XP } from '../progress'
import { pageState, useLesson } from '../lesson'

const { key, isLesson, found, lang } = useLesson()
const e = computed(() => t[lang.value].eng)
const mounted = ref(false)
onMounted(() => { loadProgress(); mounted.value = true })

const p = computed(() => (ready.value ? progress.pages[key.value] || {} : {}))
const hasAnim = computed(() => pageState.key === key.value && pageState.animations > 0)
const nQuiz = computed(() => (pageState.key === key.value ? pageState.quizTotal : 0))
const steps = computed(() => {
  const s = [{ id: 'read', label: e.value.journey[0], done: !!p.value.read }]
  if (hasAnim.value) s.push({ id: 'watch', label: e.value.journey[1], done: !!p.value.watched })
  s.push({ id: 'quiz', label: e.value.journey[2], done: !!p.value.quiz, extra: p.value.quiz ? `${p.value.quiz.best}/${p.value.quiz.total}` : '' })
  return s
})
const offer = computed(() => XP.read + (hasAnim.value ? XP.watched : 0) + nQuiz.value * XP.correct)

const go = (id) => {
  const sel = id === 'quiz' ? '#k-quiz' : id === 'watch' ? '.vp-doc .stepper, .vp-doc .flow, .vp-doc .gc' : '.vp-doc h2'
  document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth', block: id === 'quiz' ? 'start' : 'center' })
}
</script>

<template>
  <nav v-if="mounted && isLesson" class="kj" aria-label="Lesson steps">
    <ol class="kj-steps">
      <li v-for="(s, n) in steps" :key="s.id">
        <button class="kj-step" :class="{ done: s.done }" @click="go(s.id)">
          <span class="kj-mark">
            <svg v-if="s.done" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5 L7 11.5 L12.5 5" /></svg>
            <template v-else>{{ n + 1 }}</template>
          </span>
          <span class="kj-label">{{ s.label }}<small v-if="s.extra">{{ s.extra }}</small></span>
        </button>
        <span v-if="n < steps.length - 1" class="kj-line" :class="{ lit: s.done }"></span>
      </li>
    </ol>
    <div class="kj-meta">
      <span>{{ found.lesson.min }} {{ t[lang].ui.min }}</span>
      <span v-if="nQuiz">· {{ e.questions(nQuiz) }}</span>
      <b>{{ e.xpOn(offer) }}</b>
    </div>
  </nav>
</template>

<style scoped>
.kj { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin: 0 0 26px; padding: 10px 10px 10px 12px; border-radius: 999px; background: #fff; border: 1px solid var(--k-line-2); }
.kj-steps { display: flex; align-items: center; gap: 0; margin: 0; padding: 0; list-style: none; flex: 1; min-width: 0; }
.kj-steps li { display: flex; align-items: center; flex: 0 1 auto; min-width: 0; }
.kj-step { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 12px 0 4px; border: 0; background: none; cursor: pointer; border-radius: 999px;
  font-family: var(--k-sans); font-size: 14px; font-weight: 650; color: var(--k-ink-2); transition: background .2s, transform .12s; }
@media (hover: hover) { .kj-step:hover { background: var(--k-bg); } }
.kj-step:active { transform: scale(.96); }
.kj-mark { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-family: var(--k-mono); font-size: 12px; font-weight: 600;
  border: 1.5px solid var(--k-line-2); color: var(--k-muted); background: var(--k-bg); transition: all .3s; }
.kj-step.done .kj-mark { background: var(--k-lime); border-color: var(--k-lime-dot); color: var(--k-ink); }
.kj-mark svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.kj-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kj-label small { margin-left: 6px; font-family: var(--k-mono); font-size: 11.5px; color: #3d6a10; }
.kj-line { width: 26px; height: 2px; background: var(--k-line); border-radius: 1px; flex: none; transition: background .3s; }
.kj-line.lit { background: var(--k-lime-dot); }
.kj-meta { display: flex; align-items: center; gap: 6px; padding-right: 6px; font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); white-space: nowrap; }
.kj-meta b { margin-left: 4px; color: #3d6a10; background: #eef8d6; padding: 4px 10px; border-radius: 999px; font-weight: 600; }
@media (max-width: 767px) {
  .kj { border-radius: 22px; padding: 10px 10px 8px; gap: 4px; margin: 0 -8px 22px; }
  .kj-steps { width: 100%; flex: none; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; }
  .kj-steps li { position: relative; justify-content: center; }
  .kj-step { flex-direction: column; gap: 4px; padding: 2px 4px; min-height: 0; font-size: 12.5px; text-align: center; border-radius: 14px; }
  .kj-label { white-space: normal; line-height: 1.25; }
  .kj-label small { display: block; margin: 2px 0 0; }
  .kj-line { position: absolute; left: calc(50% + 20px); right: calc(-50% + 20px); top: 15px; width: auto; }
  .kj-meta { width: 100%; justify-content: center; padding: 4px 0 2px; border-top: 1px solid var(--k-line); margin-top: 4px; }
}
</style>
