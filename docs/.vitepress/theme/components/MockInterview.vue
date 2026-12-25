<script setup>
/** MockInterview — level picker (no level) or one interview session for a level. */
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { levels, questions, QUESTIONS_PER_SESSION } from '../interview'
import { modules } from '../curriculum'
import { useLang } from '../i18n'
import { progress, ready, loadProgress, recordQuiz } from '../progress'

const props = defineProps({ level: { type: String, default: '' } })
const { lang, href } = useLang()
onMounted(loadProgress)

const T = {
  az: {
    pick: 'Səviyyəni seç', q: 'sual', min: 'dəq', best: 'ən yaxşı nəticə', start: 'Müsahibəyə başla', again: 'Yeni suallarla yenidən',
    how: ['Hər dəfə bu səviyyədən təsadüfi 8 sual.', 'Cavabını ucadan de və ya yaz, real müsahibədəki kimi.', 'Sonra müsahibin gözlədiyi əsas fikirlərlə müqayisə et və özünü dürüst qiymətləndir.'],
    question: 'Sual', of: '/', write: 'Cavabını burada yaz və ya ucadan de (istəyə bağlı)', show: 'Cavabı göstər',
    points: 'Müsahib bunları eşitmək istəyir', revise: 'Mövzunu təkrarla', rate: 'Necə cavab verdin?',
    knew: 'Bildim', partly: 'Qismən', no: 'Bilmədim', time: 'Vaxt', over: 'vaxt keçdi', quit: 'Bitir',
    result: 'Nəticə', verdict: (p) => (p >= 80 ? 'Bu səviyyəyə hazır görünürsən.' : p >= 50 ? 'Yaxşı əsas var, bir neçə boşluğu bağla.' : 'Əvvəlcə aşağıdakı mövzuları təkrarla.'),
    work: 'Üzərində işləməli', strong: 'Bildiyin', other: 'Digər səviyyələr', all: 'Bütün səviyyələr', lessonLink: 'Dərs'
  },
  en: {
    pick: 'Choose a level', q: 'questions', min: 'min', best: 'best result', start: 'Start the interview', again: 'Again with new questions',
    how: ['8 random questions from this level each time.', 'Say your answer out loud or type it, like in a real interview.', 'Then compare it with the key points an interviewer listens for and rate yourself honestly.'],
    question: 'Question', of: '/', write: 'Type your answer here or say it out loud (optional)', show: 'Show the answer',
    points: 'What the interviewer wants to hear', revise: 'Revise this topic', rate: 'How did you do?',
    knew: 'Knew it', partly: 'Partly', no: 'Didn\'t know', time: 'Time', over: 'over time', quit: 'Finish',
    result: 'Result', verdict: (p) => (p >= 80 ? 'You look ready for this level.' : p >= 50 ? 'A good base. Close a few gaps.' : 'Revise the topics below first.'),
    work: 'To work on', strong: 'You knew', other: 'Other levels', all: 'All levels', lessonLink: 'Lesson'
  }
}
const s = computed(() => T[lang.value])
const key = (id) => '/interview/' + id
const bestPct = (id) => {
  const q = ready.value ? progress.pages[key(id)]?.quiz : null
  return q ? Math.round((q.best / q.total) * 100) : null
}
const lessonTitle = (link) => {
  for (const m of modules) for (const l of m.lessons) if (l.link === link) return l.title[lang.value]
  return ''
}

const lv = computed(() => levels.find((l) => l.id === props.level))
const pool = computed(() => questions.filter((q) => q.level === props.level))

// ---------------------------------------------------------------- session
const phase = ref('intro')          // intro | q | done
const set = ref([])                 // questions of this session
const i = ref(0)
const shown = ref(false)
const answer = ref('')
const ratings = ref([])             // 2 knew, 1 partly, 0 no
const root = ref(null)
const cur = computed(() => set.value[i.value])

const left = ref(0)
let timer = null
const clock = computed(() => { const a = Math.abs(left.value); return (left.value < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0') })
const startTimer = () => { clearInterval(timer); left.value = (lv.value?.minutes || 2) * 60; timer = setInterval(() => { left.value-- }, 1000) }
onBeforeUnmount(() => clearInterval(timer))

const focusTop = async () => { await nextTick(); root.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }); root.value?.focus({ preventScroll: true }) }

function start() {
  const a = [...pool.value]
  for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]] }
  set.value = a.slice(0, QUESTIONS_PER_SESSION)
  ratings.value = []
  i.value = 0; shown.value = false; answer.value = ''
  phase.value = 'q'
  startTimer(); focusTop()
}
function reveal() { shown.value = true; clearInterval(timer) }
function rate(n) {
  ratings.value[i.value] = n
  if (i.value < set.value.length - 1) { i.value++; shown.value = false; answer.value = ''; startTimer(); focusTop() }
  else finish()
}
function finish() {
  clearInterval(timer)
  const done = ratings.value.length
  if (done) recordQuiz(key(props.level), ratings.value.reduce((a, b) => a + b, 0), done * 2)
  phase.value = 'done'; focusTop()
}
const score = computed(() => ratings.value.reduce((a, b) => a + b, 0))
const pct = computed(() => (ratings.value.length ? Math.round((score.value / (ratings.value.length * 2)) * 100) : 0))
const review = computed(() => set.value.slice(0, ratings.value.length).map((q, k) => ({ q, r: ratings.value[k] })))
const weak = computed(() => review.value.filter((x) => x.r < 2))
const strong = computed(() => review.value.filter((x) => x.r === 2))
</script>

<template>
  <div ref="root" class="mi vp-raw" tabindex="-1">
    <!-- level picker -->
    <div v-if="!level" class="mi-levels">
      <a v-for="(l, n) in levels" :key="l.id" class="mi-level" :class="l.id" :href="href(key(l.id))">
        <span class="mi-level-n">0{{ n + 1 }}</span>
        <span class="mi-level-t">{{ l.title[lang] }}</span>
        <span class="mi-level-b">{{ l.blurb[lang] }}</span>
        <span class="mi-level-m">{{ questions.filter((q) => q.level === l.id).length }} {{ s.q }} · {{ QUESTIONS_PER_SESSION }} × ~{{ l.minutes }} {{ s.min }}</span>
        <span v-if="bestPct(l.id) !== null" class="mi-level-best">{{ s.best }}: <b>{{ bestPct(l.id) }}%</b></span>
        <span class="mi-go" aria-hidden="true">→</span>
      </a>
    </div>

    <template v-else-if="lv">
      <!-- intro -->
      <section v-if="phase === 'intro'" class="mi-card mi-intro">
        <span class="mi-chip">{{ lv.title[lang] }}</span>
        <p class="mi-blurb">{{ lv.blurb[lang] }}</p>
        <ol class="mi-how"><li v-for="(h, n) in s.how" :key="n"><span>{{ n + 1 }}</span>{{ h }}</li></ol>
        <div class="mi-intro-foot">
          <button class="mi-btn primary" @click="start">{{ s.start }}</button>
          <span v-if="bestPct(level) !== null" class="mi-best">{{ s.best }}: <b>{{ bestPct(level) }}%</b></span>
        </div>
      </section>

      <!-- question -->
      <section v-else-if="phase === 'q' && cur" class="mi-card mi-q">
        <div class="mi-top">
          <span class="mi-count">{{ s.question }} {{ i + 1 }} {{ s.of }} {{ set.length }}</span>
          <div class="mi-dots"><i v-for="(_, k) in set" :key="k" :class="{ on: k < i, cur: k === i }"></i></div>
          <span class="mi-clock" :class="{ over: left < 0, paused: shown }" :aria-label="s.time">{{ clock }}<small v-if="left < 0"> {{ s.over }}</small></span>
        </div>
        <span class="mi-topic">{{ lessonTitle(cur.link) }}</span>
        <h2 class="mi-question">{{ cur.q[lang] }}</h2>
        <pre v-if="cur.code" class="mi-code"><code>{{ cur.code }}</code></pre>
        <textarea v-if="!shown" v-model="answer" class="mi-answer" rows="4" :placeholder="s.write"></textarea>
        <div v-else-if="answer.trim()" class="mi-mine">{{ answer }}</div>

        <button v-if="!shown" class="mi-btn primary" @click="reveal">{{ s.show }}</button>
        <Transition name="mi-rev">
          <div v-if="shown" class="mi-rev">
            <div class="mi-h">{{ s.points }}</div>
            <ul class="mi-points"><li v-for="(p, n) in cur.points[lang]" :key="n">{{ p }}</li></ul>
            <a class="mi-revise" :href="href(cur.link)" target="_blank" rel="noopener">{{ s.revise }}: {{ lessonTitle(cur.link) }} ↗</a>
            <div class="mi-h">{{ s.rate }}</div>
            <div class="mi-rate">
              <button class="mi-btn r2" @click="rate(2)">{{ s.knew }}</button>
              <button class="mi-btn r1" @click="rate(1)">{{ s.partly }}</button>
              <button class="mi-btn r0" @click="rate(0)">{{ s.no }}</button>
            </div>
          </div>
        </Transition>
        <button v-if="i > 0" class="mi-quit" @click="finish">{{ s.quit }}</button>
      </section>

      <!-- result -->
      <section v-else-if="phase === 'done'" class="mi-done">
        <div class="mi-score">
          <span class="mi-h light">{{ s.result }} · {{ lv.title[lang] }}</span>
          <b>{{ pct }}%</b>
          <p>{{ s.verdict(pct) }}</p>
          <div class="mi-bar"><i :style="{ width: pct + '%' }"></i></div>
        </div>
        <div v-if="weak.length" class="mi-card">
          <div class="mi-h">{{ s.work }}</div>
          <a v-for="(x, n) in weak" :key="n" class="mi-row" :href="href(x.q.link)">
            <span class="mi-tag" :class="'r' + x.r">{{ x.r === 1 ? s.partly : s.no }}</span>
            <span class="mi-row-t">{{ x.q.q[lang] }}<small>{{ s.lessonLink }}: {{ lessonTitle(x.q.link) }}</small></span>
            <span class="mi-arrow" aria-hidden="true">→</span>
          </a>
        </div>
        <div v-if="strong.length" class="mi-card">
          <div class="mi-h">{{ s.strong }}</div>
          <div v-for="(x, n) in strong" :key="n" class="mi-row plain"><span class="mi-tag r2">{{ s.knew }}</span><span class="mi-row-t">{{ x.q.q[lang] }}</span></div>
        </div>
        <div class="mi-end">
          <button class="mi-btn primary" @click="start">{{ s.again }}</button>
          <a class="mi-btn" :href="href('/interview/')">{{ s.all }}</a>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.mi { margin-top: 24px; font-family: var(--k-sans); color: var(--k-ink); outline: none; scroll-margin-top: 90px; }
.mi a { color: inherit; text-decoration: none; }

/* level picker */
.mi-levels { display: grid; gap: 14px; }
.mi-level { position: relative; display: grid; grid-template-columns: 54px 1fr 48px; grid-template-rows: auto auto auto; column-gap: 16px; row-gap: 4px; align-items: center;
  padding: 22px 18px 22px 22px; border-radius: 26px; background: var(--k-surface); border: 1px solid var(--k-line); transition: transform .15s, border-color .15s; }
@media (hover: hover) { .mi-level:hover { transform: translateY(-2px); border-color: var(--k-purple); } }
.mi-level:active { transform: scale(.99); }
.mi-level-n { grid-row: 1 / 4; width: 54px; height: 54px; border-radius: 18px; display: grid; place-items: center; font-family: var(--k-mono); font-weight: 600; font-size: 16px; }
.mi-level.junior .mi-level-n { background: var(--k-lime); }
.mi-level.middle .mi-level-n { background: #e6dcf6; color: var(--k-purple); }
.mi-level.senior .mi-level-n { background: var(--k-ink); color: #fff; }
.mi-level-t { font-size: 22px; font-weight: 800; letter-spacing: -.01em; }
.mi-level-b { font-size: 14.5px; line-height: 1.5; color: var(--k-ink-2); }
.mi-level-m { font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); }
.mi-level-best { position: absolute; top: 20px; right: 78px; font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); }
.mi-level-best b { color: var(--k-ink); }
.mi-go { grid-column: 3; grid-row: 1 / 4; width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; background: var(--k-ink); color: #fff; font-size: 18px; }

/* cards */
.mi-card { padding: 24px; border-radius: 26px; background: var(--k-surface); border: 1px solid var(--k-line); }
.mi-card + .mi-card { margin-top: 14px; }
.mi-chip { display: inline-block; font-family: var(--k-mono); font-size: 12px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px; background: var(--k-lime); }
.mi-blurb { margin: 14px 0 6px; font-size: 16px; line-height: 1.55; color: var(--k-ink-2); }
.mi-how { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 10px; }
.mi-how li { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.5; }
.mi-how li span { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--k-bg); font-family: var(--k-mono); font-size: 12.5px; font-weight: 600; }
.mi-intro-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; margin-top: 22px; }
.mi-best { font-family: var(--k-mono); font-size: 13px; color: var(--k-muted); }
.mi-best b { color: var(--k-ink); }

.mi-btn { min-height: 48px; padding: 0 22px; border-radius: 999px; border: 1.5px solid var(--k-line-2); background: #fff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  font-family: var(--k-sans); font-size: 15px; font-weight: 700; color: var(--k-ink); transition: transform .12s, border-color .15s, background .15s; }
.mi-btn:active { transform: scale(.97); }
@media (hover: hover) { .mi-btn:hover { border-color: var(--k-purple); } }
.mi-btn.primary { background: var(--k-purple); border-color: var(--k-purple); color: #fff; }
@media (hover: hover) { .mi-btn.primary:hover { background: var(--k-purple-2); } }

/* question */
.mi-top { display: flex; align-items: center; gap: 14px; }
.mi-count { font-family: var(--k-mono); font-size: 12.5px; font-weight: 600; color: var(--k-muted); white-space: nowrap; }
.mi-dots { flex: 1; display: flex; gap: 4px; }
.mi-dots i { flex: 1; height: 5px; border-radius: 3px; background: var(--k-chip); }
.mi-dots i.on { background: var(--k-purple); }
.mi-dots i.cur { background: var(--k-lime-dot); }
.mi-clock { font-family: var(--k-mono); font-size: 14px; font-weight: 600; padding: 5px 10px; border-radius: 999px; background: var(--k-bg); white-space: nowrap; }
.mi-clock.over { background: #fdf1f2; color: #9d2a33; }
.mi-clock.paused { opacity: .55; }
.mi-clock small { font-size: 11px; font-weight: 500; }
.mi-topic { display: inline-block; margin-top: 20px; font-family: var(--k-mono); font-size: 12px; color: var(--k-purple); }
.mi-question { margin: 6px 0 0; padding: 0; border: 0; font-size: 23px; line-height: 1.35; font-weight: 800; letter-spacing: -.01em; }
.mi-code { margin: 16px 0 0; padding: 16px 18px; border-radius: 16px; background: var(--k-panel); color: #ece9f5; font-family: var(--k-mono); font-size: 13.5px; line-height: 1.65; overflow-x: auto; white-space: pre; }
.mi-answer { display: block; width: 100%; margin: 16px 0 14px; padding: 14px 16px; border-radius: 16px; border: 1.5px solid var(--k-line-2); background: var(--k-bg); resize: vertical;
  font-family: var(--k-sans); font-size: 15px; line-height: 1.55; color: var(--k-ink); }
.mi-answer:focus { outline: none; border-color: var(--k-purple); background: #fff; }
.mi-mine { margin: 16px 0 0; padding: 12px 16px; border-radius: 16px; background: var(--k-bg); font-size: 14.5px; line-height: 1.55; color: var(--k-ink-2); white-space: pre-wrap; border-left: 3px solid var(--k-line-2); }
.mi-rev { margin-top: 18px; }
.mi-h { font-family: var(--k-mono); font-size: 12px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--k-muted); margin: 18px 0 10px; }
.mi-h.light { color: rgba(255, 255, 255, .6); margin: 0; }
.mi-points { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.mi-points li { position: relative; padding: 12px 14px 12px 38px; border-radius: 14px; background: #f4fbe6; font-size: 15px; line-height: 1.55; }
.mi-points li::before { content: ''; position: absolute; left: 15px; top: 19px; width: 9px; height: 9px; border-radius: 50%; background: var(--k-lime-dot); }
.mi-revise { display: inline-block; margin-top: 12px; font-size: 14px; font-weight: 700; color: var(--k-purple) !important; }
.mi-rate { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.mi-btn.r2 { background: var(--k-lime); border-color: var(--k-lime); }
.mi-btn.r1 { background: #f3ecd9; border-color: #f3ecd9; }
.mi-btn.r0 { background: #f6e6e8; border-color: #f6e6e8; }
.mi-quit { display: block; margin: 18px auto 0; border: 0; background: none; cursor: pointer; font-family: var(--k-sans); font-size: 13px; color: var(--k-muted); text-decoration: underline; text-underline-offset: 3px; }
.mi-rev-enter-active { transition: opacity .3s, transform .3s; }
.mi-rev-enter-from { opacity: 0; transform: translateY(6px); }

/* result */
.mi-score { padding: 26px; border-radius: 26px; background: var(--k-ink); color: #fff; margin-bottom: 14px; }
.mi-score b { display: block; margin-top: 8px; font-size: 56px; font-weight: 800; letter-spacing: -.03em; line-height: 1; color: var(--k-lime); }
.mi-score p { margin: 10px 0 0; font-size: 17px; font-weight: 600; color: #fff; }
.mi-bar { height: 8px; margin-top: 18px; border-radius: 4px; background: rgba(255, 255, 255, .12); overflow: hidden; }
.mi-bar i { display: block; height: 100%; background: var(--k-lime); border-radius: 4px; transition: width .8s ease-out; }
.mi-row { display: flex; align-items: center; gap: 12px; padding: 10px 8px; border-radius: 14px; }
@media (hover: hover) { a.mi-row:hover { background: var(--k-bg); } }
.mi-row-t { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.4; display: flex; flex-direction: column; gap: 2px; }
.mi-row-t small { font-family: var(--k-mono); font-size: 11.5px; font-weight: 400; color: var(--k-purple); }
.mi-row.plain .mi-row-t { font-weight: 500; color: var(--k-ink-2); }
.mi-tag { flex: none; font-family: var(--k-mono); font-size: 11.5px; padding: 3px 9px; border-radius: 999px; min-width: 76px; text-align: center; }
.mi-tag.r2 { background: var(--k-lime); }
.mi-tag.r1 { background: #f3ecd9; }
.mi-tag.r0 { background: #f6e6e8; color: #9d2a33; }
.mi-arrow { color: var(--k-muted); }
.mi-end { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }

@media (max-width: 767px) {
  .mi-level { grid-template-columns: 44px 1fr 40px; padding: 18px 14px 18px 16px; column-gap: 12px; }
  .mi-level-n { width: 44px; height: 44px; border-radius: 14px; font-size: 14px; }
  .mi-go { width: 40px; height: 40px; }
  .mi-level-best { position: static; grid-column: 2; }
  .mi-card { padding: 18px 16px; }
  .mi-question { font-size: 20px; }
  .mi-rate { grid-template-columns: 1fr; }
  .mi-dots { display: none; }
  .mi-top { justify-content: space-between; }
  .mi-score b { font-size: 48px; }
  .mi-end .mi-btn { flex: 1 1 auto; }
}
</style>
