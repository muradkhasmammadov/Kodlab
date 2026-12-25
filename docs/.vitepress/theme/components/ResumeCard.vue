<script setup>
/** ResumeCard — on the home page for returning readers: last page, overall progress, XP, streak. */
import { computed, onMounted } from 'vue'
import { modules, readingOrder } from '../curriculum'
import { t, useLang } from '../i18n'
import { progress, ready, loadProgress, isDone, xp, streak, pageKey } from '../progress'
import { allLessonKeys } from '../lesson'
import { cloud, openAccount } from '../cloud'

const { lang, href } = useLang()
const e = computed(() => t[lang.value].eng)
onMounted(loadProgress)

const keys = allLessonKeys()
const doneN = computed(() => (ready.value ? keys.filter(isDone).length : 0))
/** The last page visited; if it is finished, the first unfinished page after it. */
const target = computed(() => {
  if (!ready.value || !progress.last) return null
  const order = readingOrder(lang.value).map((p) => ({ ...p, key: pageKey(p.link) }))
  let i = order.findIndex((p) => p.key === progress.last)
  if (i < 0) return null
  while (isDone(order[i].key) && i < order.length - 1) i++
  const mi = modules.findIndex((m) => m.lessons.some((l) => l.link === order[i].key) || '/quiz/' + m.slug === order[i].key)
  return { title: order[i].title, href: href(order[i].key), module: mi >= 0 ? modules[mi].title[lang.value] : '' }
})
</script>

<template>
  <Transition name="rc">
    <div v-if="target">
    <a class="rc" :href="target.href">
      <div class="rc-main">
        <span class="rc-label">{{ e.resume }}</span>
        <span class="rc-title">{{ target.title }}</span>
        <span v-if="target.module" class="rc-mod">{{ target.module }}</span>
      </div>
      <div class="rc-side">
        <div class="rc-bar"><i :style="{ width: (doneN / keys.length) * 100 + '%' }"></i></div>
        <div class="rc-nums">
          <span>{{ e.lessonsDone(doneN, keys.length) }}</span>
          <span><b>{{ xp }}</b> XP</span>
          <span v-if="streak">{{ e.streak(streak) }}</span>
        </div>
      </div>
      <span class="rc-go" aria-hidden="true">→</span>
    </a>
    <p class="rc-nudge"><a :href="href('/progress')">{{ lang === 'az' ? 'Bütün irəliləyişimə bax' : 'See all my progress' }} →</a></p>
    <p v-if="!cloud.user" class="rc-nudge">{{ t[lang].acc.nudge }} <button @click.stop="openAccount">{{ t[lang].acc.nudgeBtn }}</button></p>
    </div>
  </Transition>
</template>

<style scoped>
.rc { display: grid; grid-template-columns: 1fr minmax(220px, 320px) 52px; align-items: center; gap: 24px; margin-top: 36px; padding: 18px 18px 18px 26px;
  border-radius: 26px; background: var(--k-ink); color: #fff !important; text-decoration: none !important; transition: transform .15s; }
@media (hover: hover) { .rc:hover { transform: translateY(-2px); } }
.rc:active { transform: scale(.985); }
.rc-main { display: flex; flex-direction: column; min-width: 0; }
.rc-label { font-family: var(--k-mono); font-size: 12px; letter-spacing: .18em; text-transform: uppercase; color: var(--k-lime); }
.rc-title { margin-top: 4px; font-size: 21px; font-weight: 800; line-height: 1.3; }
.rc-mod { font-size: 14px; color: #a9a5b8; margin-top: 2px; }
.rc-bar { height: 8px; border-radius: 4px; background: rgba(255,255,255,.12); overflow: hidden; }
.rc-bar i { display: block; height: 100%; background: var(--k-lime-dot); border-radius: 4px; min-width: 8px; transition: width .5s; }
.rc-nums { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 8px; font-family: var(--k-mono); font-size: 12.5px; color: #a9a5b8; }
.rc-nums b { color: #fff; }
.rc-go { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; background: var(--k-lime); color: var(--k-ink); font-size: 22px; font-weight: 700; }
@media (max-width: 767px) {
  .rc { grid-template-columns: 1fr 48px; gap: 14px 12px; padding: 18px 16px 18px 20px; }
  .rc-side { grid-column: 1 / -1; grid-row: 2; }
  .rc-go { width: 48px; height: 48px; grid-row: 1; grid-column: 2; }
  .rc-title { font-size: 18px; }
}
.rc-enter-active { transition: opacity .4s, transform .4s; }
.rc-enter-from { opacity: 0; transform: translateY(8px); }
.rc-nudge { margin: 12px 4px 0; font-size: 14px; color: var(--k-muted); }
.rc-nudge a { font-weight: 700; color: var(--k-purple); text-decoration: none; }
.rc-nudge button { border: 0; background: none; padding: 0; cursor: pointer; font: inherit; font-weight: 700; color: var(--k-purple); text-decoration: underline; text-underline-offset: 3px; }
</style>
