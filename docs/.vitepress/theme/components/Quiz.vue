<script setup>
/**
 * Quiz — "check yourself", one question at a time.
 * questions: [{ q, options: [string], answer: index, why }]
 * The result is saved in the browser (see progress.ts) under the page's key.
 */
import { ref, computed, onMounted, nextTick } from 'vue'
import { useData } from 'vitepress'
import { t, useLang } from '../i18n'
import { progress, ready, recordQuiz, pageKey, loadProgress, XP } from '../progress'
import { pageState, useLesson } from '../lesson'

const props = defineProps({ questions: { type: Array, required: true }, title: { type: String, default: '' } })
const { lang } = useLang()
const u = computed(() => t[lang.value].ui.quiz)
const e = computed(() => t[lang.value].eng)
const { page } = useData()
const key = computed(() => pageKey(page.value.relativePath))
const { next } = useLesson()

const idx = ref(0)
const picked = ref(props.questions.map(() => null))
const finished = ref(false)
const showReview = ref(false)
const root = ref(null)

const q = computed(() => props.questions[idx.value])
const answered = computed(() => picked.value[idx.value] !== null)
const correctNow = computed(() => answered.value && picked.value[idx.value] === q.value.answer)
const score = computed(() => picked.value.filter((p, n) => p === props.questions[n].answer).length)
const total = computed(() => props.questions.length)
const isLast = computed(() => idx.value === total.value - 1)
const saved = computed(() => (ready.value ? progress.pages[key.value]?.quiz : undefined))
const ratio = computed(() => score.value / total.value)
const message = computed(() => (ratio.value === 1 ? e.value.result.perfect : ratio.value >= 0.6 ? e.value.result.good : e.value.result.low))
const RING = 2 * Math.PI * 52

const choose = (oi) => { if (!answered.value) picked.value[idx.value] = oi }
const advance = async () => {
  if (!answered.value) return
  if (isLast.value) {
    finished.value = true
    recordQuiz(key.value, score.value, total.value)
  } else idx.value++
  // the answered question's buttons are about to be removed: keep keyboard focus inside the quiz
  await nextTick()
  root.value?.focus({ preventScroll: true })
}
const reset = () => { picked.value = props.questions.map(() => null); idx.value = 0; finished.value = false; showReview.value = false }
const onKey = (ev) => {
  if (finished.value || ev.target.closest?.('a')) return
  const n = Number(ev.key)
  if (n >= 1 && n <= q.value.options.length) { ev.preventDefault(); choose(n - 1) }
  else if (ev.key === 'Enter' && answered.value) { ev.preventDefault(); advance() }
}
const dotState = (n) => (picked.value[n] === null ? (n === idx.value ? 'now' : '') : picked.value[n] === props.questions[n].answer ? 'right' : 'wrong')

onMounted(() => {
  loadProgress()
  pageState.quizTotal = props.questions.length
})
</script>

<template>
  <section ref="root" class="quiz" id="k-quiz" tabindex="-1" @keydown="onKey">
    <header class="qz-head">
      <div class="qz-title">{{ title || u.title }}</div>
      <span v-if="saved" class="qz-best">{{ e.best(saved.best, saved.total) }}</span>
      <div class="qz-dots" aria-hidden="true">
        <i v-for="(_, n) in questions" :key="n" :class="finished ? dotState(n) || 'skip' : dotState(n)"></i>
      </div>
    </header>

    <!-- one question at a time -->
    <Transition name="qz-slide" mode="out-in">
      <div v-if="!finished" :key="idx" class="qz-card">
        <div class="qz-count">{{ e.q }} {{ idx + 1 }} {{ e.of }} {{ total }}</div>
        <div class="qz-q" v-html="q.q"></div>
        <div class="qz-opts" role="list">
          <button
            v-for="(o, oi) in q.options" :key="oi" role="listitem"
            class="qz-opt" :class="{
                            right: answered && oi === q.answer,
              wrong: picked[idx] === oi && oi !== q.answer,
              dim: answered && oi !== q.answer && picked[idx] !== oi,
              locked: answered
            }"
            :aria-pressed="picked[idx] === oi"
            @click="choose(oi)"
          ><span class="qz-key">{{ oi + 1 }}</span><span class="qz-otext" v-html="o"></span></button>
        </div>

        <Transition name="qz-fade">
          <div v-if="answered" class="qz-why" :class="correctNow ? 'ok' : 'no'">
            <b>{{ correctNow ? u.correct : u.wrong }}</b> <span v-html="q.why"></span>
          </div>
        </Transition>

        <div class="qz-foot">
          <span class="qz-hint">{{ e.keys }}</span>
          <button class="qz-next" :disabled="!answered" @click="advance">{{ isLast ? e.finish : e.nextQ }} <span aria-hidden="true">→</span></button>
        </div>
      </div>

      <!-- result -->
      <div v-else key="result" class="qz-result">
        <div class="qz-ring" :class="{ perfect: ratio === 1 }">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" class="track" />
            <circle cx="60" cy="60" r="52" class="fill" :style="{ strokeDasharray: RING, strokeDashoffset: RING * (1 - ratio) }" />
          </svg>
          <div class="qz-score"><b>{{ score }}</b><span>/ {{ total }}</span></div>
          <template v-if="ratio === 1"><i v-for="n in 12" :key="n" class="spark" :style="{ '--a': n * 30 + 'deg' }"></i></template>
        </div>
        <div class="qz-msg">
          <div class="qz-msg-title">{{ message }}</div>
          <div class="qz-xp">{{ e.earned(score * XP.correct) }}</div>
          <div class="qz-actions">
            <a v-if="next" class="qz-next" :href="next.href">{{ e.next }}: {{ next.title }} <span aria-hidden="true">→</span></a>
            <button class="qz-ghost" @click="showReview = !showReview">{{ showReview ? e.hideReview : e.review }}</button>
            <button class="qz-ghost" @click="reset">{{ u.again }}</button>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="qz-fade">
      <ol v-if="finished && showReview" class="qz-review">
        <li v-for="(qq, n) in questions" :key="n" :class="picked[n] === qq.answer ? 'ok' : 'no'">
          <div class="qz-rq" v-html="qq.q"></div>
          <div v-if="picked[n] !== qq.answer" class="qz-rline"><span>{{ e.yourAnswer }}:</span> <span v-html="qq.options[picked[n]]"></span></div>
          <div class="qz-rline"><span>{{ e.rightAnswer }}:</span> <b v-html="qq.options[qq.answer]"></b></div>
          <div class="qz-rwhy" v-html="qq.why"></div>
        </li>
      </ol>
    </Transition>
  </section>
</template>

<style scoped>
.quiz { margin: 36px 0; padding: 26px 28px 24px; border-radius: 28px; background: #fff; border: 1px solid var(--k-line-2); outline: none; scroll-margin-top: 110px;
  box-shadow: 0 24px 50px -38px rgba(75, 42, 128, .45); position: relative; overflow: hidden; }
.quiz::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 4px; background: linear-gradient(90deg, var(--k-purple), var(--k-lime-dot)); }
.qz-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
.qz-title { font-family: var(--k-mono); font-size: 13px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--k-purple); }
.qz-best { font-family: var(--k-mono); font-size: 11.5px; letter-spacing: .06em; color: #3d6a10; background: #eef8d6; border-radius: 999px; padding: 3px 10px; }
.qz-dots { margin-left: auto; display: flex; gap: 6px; }
.qz-dots i { width: 26px; height: 6px; border-radius: 3px; background: var(--k-line); transition: background .3s, transform .3s; }
.qz-dots i.now { background: var(--k-purple); transform: scaleY(1.3); }
.qz-dots i.right { background: var(--k-lime-dot); }
.qz-dots i.wrong { background: #d65a63; }

.qz-count { font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); letter-spacing: .08em; margin-bottom: 6px; }
.qz-q { font-size: 19px; font-weight: 650; line-height: 1.45; color: var(--k-ink); margin-bottom: 16px; }
.qz-q :deep(code), .qz-otext :deep(code), .qz-review :deep(code) { font-size: .88em; }
.qz-opts { display: grid; gap: 9px; }
.qz-opt { display: flex; align-items: center; gap: 14px; text-align: left; min-height: 52px; border: 1.5px solid var(--k-line-2); background: var(--k-bg); padding: 10px 16px 10px 10px;
  border-radius: 16px; cursor: pointer; font-family: var(--k-sans); font-size: 15.5px; line-height: 1.45; color: var(--k-ink);
  transition: border-color .2s, background .2s, opacity .25s, transform .12s; }
@media (hover: hover) { .qz-opt:hover:not(.locked) { border-color: var(--k-purple); background: #fff; } }
.qz-opt:active:not(.locked) { transform: scale(.985); }
.qz-opt:focus-visible { outline: 3px solid rgba(75, 42, 128, .35); outline-offset: 2px; }
.qz-key { flex: none; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; font-family: var(--k-mono); font-size: 13px; font-weight: 600;
  background: #fff; border: 1px solid var(--k-line-2); color: var(--k-muted); transition: all .2s; }
.qz-opt.locked { cursor: default; }
.qz-opt.dim { opacity: .5; }
.qz-opt.right { border-color: #5b8f1f; background: #eef8d6; }
.qz-opt.right .qz-key { background: #5b8f1f; border-color: #5b8f1f; color: #fff; }
.qz-opt.wrong { border-color: #c2414b; background: #fbe9ea; animation: qz-shake .35s; }
.qz-opt.wrong .qz-key { background: #c2414b; border-color: #c2414b; color: #fff; }
@keyframes qz-shake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }

.qz-why { margin-top: 14px; padding: 14px 16px; border-radius: 16px; font-size: 15px; line-height: 1.6; color: var(--k-ink-2); }
.qz-why.ok { background: #f3fae3; }
.qz-why.no { background: #fdf1f2; }
.qz-why b { color: var(--k-ink); }
.qz-foot { display: flex; align-items: center; gap: 12px; margin-top: 18px; }
.qz-hint { font-family: var(--k-mono); font-size: 11.5px; color: var(--k-muted); }
@media (hover: none) { .qz-hint { visibility: hidden; } }
.qz-next { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; min-height: 46px; padding: 0 22px; border-radius: 999px; border: 0; cursor: pointer;
  background: var(--k-purple); color: #fff !important; font-family: var(--k-sans); font-size: 15px; font-weight: 700; text-decoration: none !important; transition: opacity .2s, transform .12s, background .2s; }
.qz-next:disabled { opacity: .3; cursor: default; }
.qz-next:active:not(:disabled) { transform: scale(.96); }
@media (hover: hover) { .qz-next:hover:not(:disabled) { background: var(--k-purple-2); } }

.qz-result { display: flex; align-items: center; gap: 28px; padding: 8px 0 4px; }
.qz-ring { position: relative; flex: none; width: 132px; height: 132px; }
.qz-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.qz-ring .track { fill: none; stroke: var(--k-line); stroke-width: 10; }
.qz-ring .fill { fill: none; stroke: var(--k-purple); stroke-width: 10; stroke-linecap: round; transition: stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1); animation: qz-ring 1s cubic-bezier(.2,.7,.2,1); }
.qz-ring.perfect .fill { stroke: var(--k-lime-dot); }
@keyframes qz-ring { from { stroke-dashoffset: 327; } }
.qz-score { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
.qz-score b { font-size: 38px; font-weight: 800; line-height: 1; color: var(--k-ink); }
.qz-score span { font-family: var(--k-mono); font-size: 13px; color: var(--k-muted); }
.spark { position: absolute; left: 50%; top: 50%; width: 7px; height: 7px; margin: -3.5px; border-radius: 50%; background: var(--k-lime-dot);
  animation: qz-spark .9s ease-out .35s both; }
.spark:nth-child(odd) { background: var(--k-purple); }
@keyframes qz-spark { from { transform: rotate(var(--a)) translateY(0); opacity: 1; } to { transform: rotate(var(--a)) translateY(-86px); opacity: 0; } }
.qz-msg-title { font-size: 24px; font-weight: 800; color: var(--k-ink); letter-spacing: -.01em; }
.qz-xp { display: inline-block; margin-top: 6px; font-family: var(--k-mono); font-size: 13px; font-weight: 600; color: #3d6a10; background: #eef8d6; padding: 3px 10px; border-radius: 999px; }
.qz-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.qz-actions .qz-next { margin-left: 0; }
.qz-ghost { min-height: 46px; padding: 0 18px; border-radius: 999px; border: 1.5px solid var(--k-line-2); background: #fff; cursor: pointer; font-family: var(--k-sans); font-size: 15px; font-weight: 600; color: var(--k-ink); transition: border-color .2s, transform .12s; }
@media (hover: hover) { .qz-ghost:hover { border-color: var(--k-purple); } }
.qz-ghost:active { transform: scale(.96); }

.qz-review { margin: 22px 0 0; padding: 0; list-style: none; display: grid; gap: 10px; counter-reset: r; }
.qz-review li { padding: 14px 16px 14px 18px; border-radius: 16px; background: var(--k-bg); border-left: 4px solid var(--k-lime-dot); font-size: 15px; line-height: 1.55; }
.qz-review li.no { border-left-color: #c2414b; }
.qz-rq { font-weight: 650; color: var(--k-ink); margin-bottom: 6px; }
.qz-rline span:first-child { color: var(--k-muted); }
.qz-rwhy { margin-top: 6px; color: var(--k-ink-2); }

.qz-slide-enter-active, .qz-slide-leave-active { transition: opacity .22s, transform .22s; }
.qz-slide-enter-from { opacity: 0; transform: translateX(16px); }
.qz-slide-leave-to { opacity: 0; transform: translateX(-16px); }
.qz-fade-enter-active { transition: opacity .3s, transform .3s; }
.qz-fade-enter-from { opacity: 0; transform: translateY(4px); }

@media (max-width: 767px) {
  .quiz { padding: 22px 18px 18px; border-radius: 24px; margin: 30px -8px; }
  .qz-dots { width: 100%; margin-left: 0; order: 3; }
  .qz-dots i { flex: 1; }
  .qz-q { font-size: 17.5px; }
  .qz-result { flex-direction: column; text-align: center; gap: 14px; }
  .qz-actions { justify-content: center; }
  .qz-foot .qz-next { flex: 1; justify-content: center; }
}
</style>
