<script setup>
// The module-by-module lesson map (home page "The path" section).
import { withBase } from 'vitepress'
import { modules, quizLink, finalQuizLink } from '../curriculum'
import { onMounted } from 'vue'
import { t, useLang } from '../i18n'
import { progress, ready, loadProgress, isDone, isStarted } from '../progress'
const { lang, href } = useLang()
onMounted(loadProgress)
const done = (l) => ready.value && !!l.link && isDone(l.link)
const started = (l) => ready.value && !!l.link && !isDone(l.link) && isStarted(l.link)
const modDone = (m) => (ready.value ? m.lessons.filter((l) => l.link && isDone(l.link)).length : 0)
const quizBest = (m) => (ready.value ? progress.pages[quizLink(m)]?.quiz : undefined)
const pad = (n) => String(n).padStart(2, '0')
</script>

<template>
  <div class="mods">
    <section v-for="(m, i) in modules" :key="i" class="mod">
      <div class="mod-info">
        <div class="mod-meta"><span class="num">{{ pad(i + 1) }}</span><span class="rule"></span><span>{{ m.lessons.length }} {{ t[lang].path.lessons }}</span></div>
        <div v-if="modDone(m)" class="mod-prog"><span class="trk"><i :style="{ width: (modDone(m) / m.lessons.length) * 100 + '%' }"></i></span><span>{{ modDone(m) }}/{{ m.lessons.length }}</span></div>
        <h3>{{ m.title[lang] }}</h3>
        <p>{{ m.blurb[lang] }}</p>
        <a class="mod-quiz" :href="href(quizLink(m))">{{ t[lang].path.quiz }} <span v-if="quizBest(m)" class="qbest">{{ quizBest(m).best }}/{{ quizBest(m).total }}</span> <span aria-hidden="true">→</span></a>
      </div>
      <div class="lessons">
        <component
          :is="l.link ? 'a' : 'div'"
          v-for="(l, j) in m.lessons" :key="j"
          class="lesson" :class="{ soon: !l.link, done: done(l), started: started(l) }"
          :href="l.link ? href(l.link) : undefined"
        >
          <span class="badge"><svg v-if="done(l)" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5 L7 11.5 L12.5 5" /></svg><template v-else>{{ pad(j + 1) }}</template></span>
          <span class="body">
            <span class="title">{{ l.title[lang] }}<span v-if="l.start" class="start">{{ t[lang].path.startHere }}</span></span>
            <span class="meta">{{ l.link ? t[lang].path.level[l.level] + ' · ' + l.min + ' ' + t[lang].ui.min : t[lang].path.soon }}</span>
          </span>
          <svg v-if="l.link" class="go" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 L11 5 M6 5 H11 V10" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </component>
      </div>
    </section>
    <section class="final">
      <div>
        <div class="mod-meta"><span class="num">{{ pad(modules.length + 1) }}</span><span class="rule"></span><span>{{ t[lang].path.finalMeta }}</span></div>
        <h3>{{ t[lang].path.finalTitle }}</h3>
        <p>{{ t[lang].path.finalLead }}</p>
      </div>
      <a class="k-btn k-btn-primary k-btn-lg" :href="href(finalQuizLink)">{{ t[lang].path.finalButton }} <span aria-hidden="true">→</span></a>
    </section>
  </div>
</template>

<style scoped>
.mod-quiz { display: inline-flex; gap: 8px; margin-top: 18px; font-weight: 700; font-size: 15px; color: var(--k-purple); border-bottom: 1.5px solid currentColor; padding-bottom: 2px; }
.mod-quiz:hover { color: var(--k-ink); }
.final { display: flex; justify-content: space-between; align-items: center; gap: 32px; flex-wrap: wrap; padding: 60px 0; border-top: 1px solid var(--k-line); }
.final h3 { margin: 22px 0 10px; font-size: 38px; line-height: 1.1; font-weight: 700; letter-spacing: -0.025em; color: var(--k-ink); }
.final p { margin: 0; max-width: 560px; color: var(--k-muted); font-size: 17px; line-height: 1.6; }
.mod { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.25fr); gap: 64px; padding: 60px 0; border-top: 1px solid var(--k-line); }
@media (max-width: 960px) { .mod { grid-template-columns: 1fr; gap: 28px; padding: 44px 0; } }
.mod-meta { display: flex; align-items: center; gap: 16px; font-family: var(--k-mono); font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: var(--k-muted); }
.num { color: var(--k-purple); font-size: 16px; letter-spacing: 0; font-weight: 500; }
.rule { width: 44px; height: 1px; background: var(--k-line-2); }
.mod h3 { margin: 22px 0 14px; font-size: 38px; line-height: 1.1; font-weight: 700; letter-spacing: -0.025em; color: var(--k-ink); }
.mod p { margin: 0; font-size: 18px; line-height: 1.65; color: var(--k-muted); max-width: 560px; }
.lessons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 28px; align-content: start; }
@media (max-width: 640px) { .lessons { grid-template-columns: 1fr; } }
.lesson { display: grid; grid-template-columns: 34px 1fr 18px; gap: 16px; align-items: start; padding: 16px; border-radius: 18px; border: 1px solid transparent; color: var(--k-ink); transition: background .2s, border-color .2s, box-shadow .2s; }
a.lesson:hover { background: #fff; border-color: var(--k-line-2); box-shadow: 0 1px 2px rgba(23, 21, 31, 0.04); }
a.lesson:hover .badge { background: var(--k-purple); color: #fff; }
a.lesson:hover .title { color: var(--k-purple); }
a.lesson:hover .go { color: var(--k-purple); }
.badge { width: 34px; height: 34px; border-radius: 11px; background: var(--k-chip); color: var(--k-muted); display: grid; place-items: center; font-family: var(--k-mono); font-size: 13px; transition: background .2s, color .2s; }
.body { display: flex; flex-direction: column; gap: 6px; padding-top: 1px; }
.title { font-size: 19px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; transition: color .2s; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.meta { font-family: var(--k-mono); font-size: 12.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--k-muted); }
.start { font-family: var(--k-mono); font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; background: var(--k-lime); color: var(--k-ink); padding: 3px 9px; border-radius: 999px; }
.go { color: var(--k-muted); margin-top: 4px; transition: color .2s; }
.lesson.soon { opacity: .55; }
.lesson.done .badge { background: var(--k-lime); color: var(--k-ink); }
.lesson.started .badge { box-shadow: inset 0 0 0 2px #cdbfe6; }
.badge svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.mod-prog { display: flex; align-items: center; gap: 10px; margin: 12px 0 2px; font-family: var(--k-mono); font-size: 12px; color: #3d6a10; }
.trk { width: 140px; height: 6px; border-radius: 3px; background: var(--k-line); overflow: hidden; }
.trk i { display: block; height: 100%; background: var(--k-lime-dot); transition: width .4s; }
.qbest { font-family: var(--k-mono); font-size: 12px; font-weight: 600; color: #3d6a10; background: #eef8d6; padding: 1px 8px; border-radius: 999px; }
</style>
