<script setup>
/** ProgressPage — everything the reader has done: per module, per lesson, quizzes, activity. */
import { computed, onMounted } from 'vue'
import { modules, quizLink, finalQuizLink, readingOrder } from '../curriculum'
import { useLang } from '../i18n'
import { progress, ready, loadProgress, isDone, isStarted, xp, streak, clearProgress } from '../progress'
import { cloud, openAccount } from '../cloud'
import { levels } from '../interview'

const { lang, href } = useLang()
onMounted(loadProgress)

const T = {
  az: {
    lessons: 'dərs bitib', xp: 'XP', streak: 'ardıcıl gün', days: 'gün oxumusan', left: (m) => `təxminən ${m} dəq qalıb`,
    cont: 'Davam et', start: 'Başla', allDone: 'Hamısı bitib. Afərin!',
    activity: 'Son 4 həftə', weeksAgo: '4 həftə əvvəl', today: 'bu gün',
    read: 'Oxundu', watched: 'Animasiya', quiz: 'Test', notYet: 'başlanmayıb',
    moduleQuiz: 'Modul testi', final: 'Yekun test', best: 'ən yaxşı', notTaken: 'hələ həll olunmayıb',
    synced: (n) => `İrəliləyişin hesabında saxlanılır${n ? ' (' + n + ')' : ''}.`, local: 'İrəliləyişin yalnız bu brauzerdədir.', signIn: 'Daxil ol',
    empty: 'Hələ heç nə başlamamısan. İlk dərs 6 dəqiqə çəkir.',
    reset: 'Bu brauzerdəki irəliləyişi sıfırla', resetConfirm: 'Bu brauzerdəki bütün irəliləyiş silinsin? Bunu geri qaytarmaq olmur.',
    done: 'bitib', started: 'davam edir', of: 'dən', interviews: 'Müsahibələr'
  },
  en: {
    lessons: 'lessons done', xp: 'XP', streak: 'day streak', days: 'days studied', left: (m) => `about ${m} min left`,
    cont: 'Continue', start: 'Start', allDone: 'All done. Well done!',
    activity: 'Last 4 weeks', weeksAgo: '4 weeks ago', today: 'today',
    read: 'Read', watched: 'Animation', quiz: 'Quiz', notYet: 'not started',
    moduleQuiz: 'Module quiz', final: 'Final quiz', best: 'best', notTaken: 'not taken yet',
    synced: (n) => `Your progress is saved to your account${n ? ' (' + n + ')' : ''}.`, local: 'Your progress is only in this browser.', signIn: 'Sign in',
    empty: 'Nothing started yet. The first lesson takes 6 minutes.',
    reset: 'Reset progress in this browser', resetConfirm: 'Delete all progress in this browser? This cannot be undone.',
    done: 'done', started: 'in progress', of: 'of', interviews: 'Mock interviews'
  }
}
const s = computed(() => T[lang.value])

const p = (key) => (ready.value ? progress.pages[key] || {} : {})
const done = (key) => ready.value && isDone(key)
const started = (key) => ready.value && isStarted(key)

const mods = computed(() => modules.map((m, i) => {
  const lessons = m.lessons.filter((l) => l.link).map((l) => ({
    key: l.link, title: l.title[lang.value], min: l.min, href: href(l.link),
    page: p(l.link), done: done(l.link), started: started(l.link)
  }))
  const qk = quizLink(m)
  return {
    n: String(i + 1).padStart(2, '0'), title: m.title[lang.value], lessons,
    doneN: lessons.filter((l) => l.done).length,
    quiz: { href: href(qk), q: p(qk).quiz }
  }
}))

const all = computed(() => mods.value.flatMap((m) => m.lessons))
const doneN = computed(() => all.value.filter((l) => l.done).length)
const pct = computed(() => Math.round((doneN.value / all.value.length) * 100))
const minLeft = computed(() => all.value.filter((l) => !l.done).reduce((n, l) => n + l.min, 0))
const finalQ = computed(() => p(finalQuizLink).quiz)
const any = computed(() => ready.value && Object.keys(progress.pages).length > 0)

/** First unfinished page in reading order (lessons and quizzes). */
const next = computed(() => {
  if (!ready.value) return null
  const page = readingOrder(lang.value).find((x) => {
    const key = x.link.replace(/^\/en(?=\/)/, '')
    return key.startsWith('/quiz/') ? !progress.pages[key]?.quiz : !isDone(key)
  })
  return page ? { title: page.title, href: href(page.link.replace(/^\/en(?=\/)/, '')) } : null
})

/** 28 days, oldest first; dates in the same form progress.ts stores them. */
const activity = computed(() => {
  const set = new Set(ready.value ? progress.days : [])
  const out = []
  const d = new Date()
  d.setDate(d.getDate() - 27)
  for (let i = 0; i < 28; i++) {
    const iso = d.toISOString().slice(0, 10)
    out.push({ iso, on: set.has(iso) })
    d.setDate(d.getDate() + 1)
  }
  return out
})

const interviews = computed(() => levels.map((l) => {
  const q = p('/interview/' + l.id).quiz
  return { id: l.id, title: l.title[lang.value], href: href('/interview/' + l.id), pct: q ? Math.round((q.best / q.total) * 100) : null }
}))
const R = 52, C = 2 * Math.PI * R
const reset = () => { if (confirm(s.value.resetConfirm)) clearProgress() }
</script>

<template>
  <div class="kp vp-raw">
    <!-- summary -->
    <section class="kp-top">
      <div class="kp-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" :r="R" class="bg" />
          <circle cx="60" cy="60" :r="R" class="fg" :stroke-dasharray="C" :stroke-dashoffset="C * (1 - pct / 100)" />
        </svg>
        <div class="kp-ring-n"><b>{{ pct }}%</b><span>{{ doneN }} / {{ all.length }}</span></div>
      </div>
      <div class="kp-sum">
        <div class="kp-stats">
          <div><b>{{ doneN }}</b><span>{{ s.lessons }}</span></div>
          <div><b>{{ ready ? xp : 0 }}</b><span>{{ s.xp }}</span></div>
          <div><b>{{ ready ? streak : 0 }}</b><span>{{ s.streak }}</span></div>
          <div><b>{{ ready ? progress.days.length : 0 }}</b><span>{{ s.days }}</span></div>
        </div>
        <div class="kp-next">
          <a v-if="next" class="kp-go" :href="next.href">
            <span class="kp-go-l">{{ any ? s.cont : s.start }}</span>
            <span class="kp-go-t">{{ next.title }}</span>
            <span class="kp-go-a" aria-hidden="true">→</span>
          </a>
          <div v-else-if="ready" class="kp-alldone">{{ s.allDone }}</div>
          <span v-if="minLeft && ready" class="kp-left">{{ s.left(minLeft) }}</span>
        </div>
      </div>
    </section>

    <p v-if="ready && !any" class="kp-empty">{{ s.empty }}</p>

    <!-- account -->
    <div class="kp-acc" :class="{ in: cloud.user }">
      <i></i>
      <span v-if="cloud.user">{{ s.synced(cloud.user.name) }}</span>
      <template v-else><span>{{ s.local }}</span><button @click="openAccount">{{ s.signIn }}</button></template>
    </div>

    <!-- activity -->
    <section class="kp-act">
      <div class="kp-h">{{ s.activity }}</div>
      <div class="kp-days">
        <i v-for="d in activity" :key="d.iso" :class="{ on: d.on }" :title="d.iso"></i>
      </div>
      <div class="kp-days-l"><span>{{ s.weeksAgo }}</span><span>{{ s.today }}</span></div>
    </section>

    <!-- modules -->
    <section v-for="m in mods" :key="m.n" class="kp-mod">
      <div class="kp-mod-head">
        <span class="kp-mod-n">{{ m.n }}</span>
        <span class="kp-mod-t">{{ m.title }}</span>
        <span class="kp-mod-c">{{ m.doneN }} / {{ m.lessons.length }}</span>
      </div>
      <div class="kp-bar"><i :style="{ width: (m.doneN / m.lessons.length) * 100 + '%' }"></i></div>

      <a v-for="l in m.lessons" :key="l.key" class="kp-row" :href="l.href">
        <span class="kp-st" :class="{ done: l.done, started: l.started && !l.done }" :aria-label="l.done ? s.done : l.started ? s.started : s.notYet">
          <svg v-if="l.done" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.5 3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span class="kp-row-t">{{ l.title }}</span>
        <span class="kp-tags">
          <template v-if="l.started">
            <span class="kp-tag" :class="{ on: l.page.read }">{{ s.read }}</span>
            <span class="kp-tag" :class="{ on: l.page.watched }">{{ s.watched }}</span>
            <span class="kp-tag" :class="{ on: l.page.quiz }">{{ l.page.quiz ? s.quiz + " " + l.page.quiz.best + "/" + l.page.quiz.total : s.quiz }}</span>
          </template>
          <span v-else class="kp-min">{{ l.min }} {{ lang === 'az' ? 'dəq' : 'min' }}</span>
        </span>
      </a>

      <a class="kp-row kp-quiz" :href="m.quiz.href">
        <span class="kp-st q" :class="{ done: m.quiz.q }">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2.5h6M3 6h6M3 9.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        </span>
        <span class="kp-row-t">{{ s.moduleQuiz }}</span>
        <span class="kp-score" v-if="m.quiz.q"><b>{{ m.quiz.q.best }}</b> / {{ m.quiz.q.total }} <small>{{ s.best }}</small></span>
        <span class="kp-min" v-else>{{ s.notTaken }}</span>
      </a>
    </section>

    <!-- final quiz -->
    <a class="kp-final" :href="href(finalQuizLink)">
      <span class="kp-final-t">{{ s.final }}</span>
      <span v-if="finalQ" class="kp-final-s"><b>{{ finalQ.best }}</b> / {{ finalQ.total }} <small>{{ s.best }}</small></span>
      <span v-else class="kp-final-s muted">{{ s.notTaken }}</span>
      <span class="kp-go-a" aria-hidden="true">→</span>
    </a>

    <!-- interviews -->
    <section class="kp-mod kp-int">
      <div class="kp-mod-head"><span class="kp-mod-t">{{ s.interviews }}</span></div>
      <a v-for="x in interviews" :key="x.id" class="kp-row" :href="x.href">
        <span class="kp-st q" :class="{ done: x.pct !== null }">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 3.5h7v4h-4l-2 2v-2h-1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
        </span>
        <span class="kp-row-t">{{ x.title }}</span>
        <span v-if="x.pct !== null" class="kp-score"><b>{{ x.pct }}%</b> <small>{{ s.best }}</small></span>
        <span v-else class="kp-min">{{ s.notTaken }}</span>
      </a>
    </section>

    <button v-if="any && !cloud.user" class="kp-reset" @click="reset">{{ s.reset }}</button>
  </div>
</template>

<style scoped>
.kp { margin-top: 28px; font-family: var(--k-sans); color: var(--k-ink); }
.kp a { color: inherit; text-decoration: none; }

.kp-top { display: grid; grid-template-columns: 150px 1fr; gap: 28px; align-items: center; padding: 26px; border-radius: 26px; background: var(--k-ink); color: #fff; }
.kp-ring { position: relative; width: 150px; height: 150px; }
.kp-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.kp-ring circle { fill: none; stroke-width: 11; }
.kp-ring .bg { stroke: rgba(255, 255, 255, .12); }
.kp-ring .fg { stroke: var(--k-lime); stroke-linecap: round; transition: stroke-dashoffset .8s ease-out; }
.kp-ring-n { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
.kp-ring-n b { font-size: 34px; font-weight: 800; letter-spacing: -.02em; line-height: 1; }
.kp-ring-n span { font-family: var(--k-mono); font-size: 12.5px; color: rgba(255, 255, 255, .6); margin-top: 6px; }
.kp-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.kp-stats div { padding: 12px 14px; border-radius: 16px; background: rgba(255, 255, 255, .07); display: flex; flex-direction: column; gap: 2px; }
.kp-stats b { font-size: 24px; font-weight: 800; line-height: 1.1; }
.kp-stats span { font-size: 12.5px; color: rgba(255, 255, 255, .65); line-height: 1.3; }
.kp-next { margin-top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
.kp-go { flex: 1 1 260px; display: grid; grid-template-columns: auto 1fr 40px; align-items: center; gap: 12px; padding: 8px 8px 8px 18px; border-radius: 999px; background: var(--k-lime); color: var(--k-ink) !important; transition: transform .15s; }
@media (hover: hover) { .kp-go:hover { transform: translateY(-2px); } }
.kp-go:active { transform: scale(.98); }
.kp-go-l { font-family: var(--k-mono); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; }
.kp-go-t { font-weight: 700; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kp-go-a { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--k-ink); color: #fff; font-size: 18px; }
.kp-alldone { font-weight: 700; color: var(--k-lime); }
.kp-left { font-size: 13px; color: rgba(255, 255, 255, .6); }

.kp-empty { margin: 16px 4px 0; color: var(--k-ink-2); }
.kp-acc { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin: 16px 4px 0; font-size: 14px; color: var(--k-ink-2); }
.kp-acc i { width: 8px; height: 8px; border-radius: 50%; background: #b9b6c4; }
.kp-acc.in i { background: var(--k-lime-dot); }
.kp-acc button { border: 0; background: none; padding: 0; cursor: pointer; font: inherit; font-weight: 700; color: var(--k-purple); text-decoration: underline; text-underline-offset: 3px; }

.kp-h { font-family: var(--k-mono); font-size: 12px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--k-muted); margin-bottom: 12px; }
.kp-act { margin-top: 24px; padding: 20px 22px; border-radius: 22px; background: var(--k-surface); border: 1px solid var(--k-line); }
.kp-days { display: grid; grid-template-columns: repeat(28, 1fr); gap: 5px; }
.kp-days i { aspect-ratio: 1; border-radius: 5px; background: var(--k-chip); }
.kp-days i.on { background: var(--k-purple); }
.kp-days i:last-child { outline: 2px solid var(--k-lime-dot); outline-offset: 1px; }
.kp-days-l { display: flex; justify-content: space-between; margin-top: 8px; font-family: var(--k-mono); font-size: 11.5px; color: var(--k-muted); }

.kp-mod { margin-top: 18px; padding: 20px 14px 10px; border-radius: 22px; background: var(--k-surface); border: 1px solid var(--k-line); }
.kp-mod-head { display: flex; align-items: baseline; gap: 10px; padding: 0 8px; }
.kp-mod-n { font-family: var(--k-mono); font-size: 13px; font-weight: 600; color: var(--k-purple); }
.kp-mod-t { flex: 1; font-size: 18px; font-weight: 800; letter-spacing: -.01em; }
.kp-mod-c { font-family: var(--k-mono); font-size: 13px; color: var(--k-muted); }
.kp-bar { height: 6px; margin: 12px 8px 8px; border-radius: 3px; background: var(--k-chip); overflow: hidden; }
.kp-bar i { display: block; height: 100%; background: var(--k-lime-dot); border-radius: 3px; transition: width .6s ease-out; }

.kp-row { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 6px 8px; border-radius: 14px; transition: background .15s; }
@media (hover: hover) { .kp-row:hover { background: var(--k-bg); } }
.kp-row:active { background: var(--k-chip); }
.kp-st { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; border: 1.5px solid var(--k-line-2); color: var(--k-ink); }
.kp-st.started { border-color: var(--k-purple); background: conic-gradient(var(--k-purple) 0 50%, transparent 0); }
.kp-st.done { border-color: var(--k-lime-dot); background: var(--k-lime); }
.kp-st.q { color: var(--k-muted); }
.kp-st.q.done { color: var(--k-ink); }
.kp-row-t { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.35; }
.kp-tags { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
.kp-tag { font-family: var(--k-mono); font-size: 11.5px; padding: 3px 8px; border-radius: 999px; background: var(--k-bg); color: var(--k-muted); white-space: nowrap; text-decoration: line-through; text-decoration-color: rgba(107, 104, 118, .4); }
.kp-tag.on { background: var(--k-lime); color: var(--k-ink); text-decoration: none; }
.kp-min { font-family: var(--k-mono); font-size: 12px; color: var(--k-muted); white-space: nowrap; }
.kp-quiz { border-top: 1px dashed var(--k-line); border-radius: 0 0 14px 14px; margin-top: 4px; }
.kp-score { font-family: var(--k-mono); font-size: 13px; color: var(--k-ink-2); white-space: nowrap; }
.kp-score b { font-size: 16px; color: var(--k-ink); }
.kp-score small, .kp-final-s small { color: var(--k-muted); margin-left: 4px; }

.kp-final { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 14px 14px 14px 22px; border-radius: 22px; background: var(--k-purple); color: #fff !important; transition: transform .15s; }
@media (hover: hover) { .kp-final:hover { transform: translateY(-2px); } }
.kp-final-t { flex: 1; font-size: 18px; font-weight: 800; }
.kp-final-s { font-family: var(--k-mono); font-size: 13px; }
.kp-final-s b { font-size: 17px; }
.kp-final-s.muted, .kp-final-s small { color: rgba(255, 255, 255, .65); }
.kp-final .kp-go-a { background: #fff; color: var(--k-purple); }

.kp-int .kp-mod-head { margin-bottom: 8px; }
.kp-reset { display: block; margin: 26px auto 0; border: 0; background: none; cursor: pointer; font-family: var(--k-sans); font-size: 13px; color: #9d2a33; text-decoration: underline; text-underline-offset: 3px; }

@media (max-width: 767px) {
  .kp-top { grid-template-columns: 1fr; justify-items: center; padding: 22px 16px; gap: 18px; }
  .kp-ring { width: 132px; height: 132px; }
  .kp-sum { width: 100%; }
  .kp-stats { grid-template-columns: repeat(2, 1fr); }
  .kp-days { gap: 3px; }
  .kp-days i { border-radius: 3px; }
  .kp-row { flex-wrap: wrap; gap: 4px 12px; }
  .kp-tags { width: 100%; justify-content: flex-start; padding-left: 34px; }
  .kp-row:has(.kp-min) .kp-tags { width: auto; padding-left: 0; }
}
</style>
