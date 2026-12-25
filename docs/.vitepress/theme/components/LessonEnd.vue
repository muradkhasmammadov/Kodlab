<script setup>
/** LessonEnd — after a lesson: what you did, how far the module is, and a big "next" card. */
import { computed, onMounted, ref, watch, nextTick } from 'vue'
import { t } from '../i18n'
import { progress, ready, loadProgress, isDone, streak, xp } from '../progress'
import { cloud, openAccount } from '../cloud'
import { pageState, useLesson, lessonKeys } from '../lesson'

const { key, isLesson, found, next, lang } = useLesson()
const e = computed(() => t[lang.value].eng)
const mounted = ref(false)

const p = computed(() => (ready.value ? progress.pages[key.value] || {} : {}))
const hasAnim = computed(() => pageState.key === key.value && pageState.animations > 0)
const keys = computed(() => (found.value ? lessonKeys(found.value.mi) : []))
const doneN = computed(() => (ready.value ? keys.value.filter(isDone).length : 0))
const toQuiz = () => {
  const q = document.getElementById('k-quiz')
  q?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  setTimeout(() => q?.focus({ preventScroll: true }), 500)
}

// The Markdown "Next: …" line is replaced by the card below once the page is interactive.
const hideMdNext = () => {
  for (const el of document.querySelectorAll('.vp-doc > div > p')) {
    const s = el.querySelector(':scope > strong:first-child')
    if (s && /^(Növbəti|Next):?$/.test(s.textContent.trim())) el.classList.add('k-md-next')
  }
}
onMounted(() => { loadProgress(); mounted.value = true; nextTick(hideMdNext) })
watch(key, () => nextTick(hideMdNext))
</script>

<template>
  <section v-if="mounted && isLesson" class="ke">
    <div class="ke-check">
      <div class="ke-label">{{ e.endTitle }}</div>
      <ul>
        <li :class="{ on: p.read }"><i></i>{{ e.did.read }}</li>
        <li v-if="hasAnim" :class="{ on: p.watched }"><i></i>{{ e.did.watched }}</li>
        <li :class="{ on: p.quiz }"><i></i>{{ e.did.quiz }}
          <span v-if="p.quiz" class="ke-score">{{ e.quizScore(p.quiz.best, p.quiz.total) }}</span>
          <button v-else class="ke-link" @click="toQuiz">{{ e.takeQuiz }} ↑</button>
        </li>
      </ul>
      <div class="ke-mod">
        <div class="ke-mod-text">{{ e.module(doneN, keys.length) }}</div>
        <div class="ke-segs"><i v-for="k in keys" :key="k" :class="{ on: isDone(k), now: k === key }"></i></div>
      </div>
      <div class="ke-stats">
        <span><b>{{ xp }}</b> {{ e.xpTotal }}</span>
        <span v-if="streak">{{ e.streak(streak) }}</span>
      </div>
      <div v-if="!cloud.user && xp > 0" class="ke-nudge">
        <span>{{ t[lang].acc.nudge }}</span>
        <button @click.stop="openAccount">{{ t[lang].acc.nudgeBtn }}</button>
      </div>
    </div>

    <a v-if="next" class="ke-next" :href="next.href">
      <span class="ke-next-label">{{ next.quiz ? t[lang].path.quiz : e.next }}</span>
      <span class="ke-next-title">{{ next.title }}</span>
      <span class="ke-next-arrow" aria-hidden="true">→</span>
    </a>
  </section>
</template>

<style scoped>
.ke { display: grid; grid-template-columns: 1.15fr 1fr; gap: 14px; margin: 40px 0 8px; }
.ke-check { padding: 22px 24px; border-radius: 26px; background: #fff; border: 1px solid var(--k-line-2); }
.ke-label { font-family: var(--k-mono); font-size: 12.5px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--k-purple); margin-bottom: 10px; }
.ke ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.ke li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 15.5px; color: var(--k-muted); margin: 0; }
.ke li i { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid var(--k-line-2); background: var(--k-bg); transition: all .3s; position: relative; }
.ke li.on { color: var(--k-ink); }
.ke li.on i { background: var(--k-lime); border-color: var(--k-lime-dot); }
.ke li.on i::after { content: ''; position: absolute; left: 7px; top: 3px; width: 5px; height: 10px; border: solid var(--k-ink); border-width: 0 2px 2px 0; transform: rotate(45deg); }
.ke-score { font-family: var(--k-mono); font-size: 12px; color: #3d6a10; background: #eef8d6; padding: 2px 9px; border-radius: 999px; }
.ke-link { border: 0; background: none; padding: 0; cursor: pointer; font: inherit; font-weight: 650; color: var(--k-purple); text-decoration: underline; text-underline-offset: 3px; }
.ke-mod { margin-top: 18px; }
.ke-mod-text { font-size: 14px; color: var(--k-ink-2); margin-bottom: 8px; }
.ke-segs { display: flex; gap: 5px; }
.ke-segs i { flex: 1; height: 8px; border-radius: 4px; background: var(--k-line); transition: background .3s; }
.ke-segs i.on { background: var(--k-lime-dot); }
.ke-segs i.now:not(.on) { background: #cdbfe6; }
.ke-stats { display: flex; gap: 16px; margin-top: 16px; font-family: var(--k-mono); font-size: 12.5px; color: var(--k-muted); }
.ke-stats b { color: var(--k-ink); font-size: 15px; }

.ke-next { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 180px; padding: 24px 26px; border-radius: 26px; overflow: hidden;
  background: var(--k-purple); color: #fff !important; text-decoration: none !important; transition: transform .15s, background .2s; }
.ke-next::before { content: ''; position: absolute; right: -40px; top: -40px; width: 160px; height: 160px; border-radius: 50%; background: rgba(214, 240, 125, .18); }
@media (hover: hover) { .ke-next:hover { background: var(--k-purple-2); transform: translateY(-2px); } }
.ke-next:active { transform: scale(.98); }
.ke-next-label { font-family: var(--k-mono); font-size: 12px; letter-spacing: .18em; text-transform: uppercase; color: var(--k-lime); }
.ke-next-title { margin-top: 6px; font-size: 23px; font-weight: 800; line-height: 1.25; letter-spacing: -.01em; padding-right: 48px; }
.ke-next-arrow { position: absolute; right: 22px; bottom: 22px; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--k-lime); color: var(--k-ink); font-size: 20px; font-weight: 700; }
@media (max-width: 767px) {
  .ke { grid-template-columns: 1fr; margin: 32px -8px 8px; }
  .ke-next { min-height: 140px; }
}
.ke-nudge { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--k-line); font-size: 13.5px; color: var(--k-muted); display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
.ke-nudge button { border: 0; background: none; padding: 0; cursor: pointer; font: inherit; font-weight: 700; color: var(--k-purple); text-decoration: underline; text-underline-offset: 3px; }
</style>
