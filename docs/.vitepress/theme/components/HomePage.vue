<script setup>
import { computed } from 'vue'
import ProgramPanel from './ProgramPanel.vue'
import LabPanel from './LabPanel.vue'
import CurriculumList from './CurriculumList.vue'
import ResumeCard from './ResumeCard.vue'
import SiteBrand from './SiteBrand.vue'
import HeaderNav from './HeaderNav.vue'
import { modules, lessonCount } from '../curriculum'
import { t, useLang } from '../i18n'

const { lang, href } = useLang()
const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })
const first = computed(() => href('/foundations/how-csharp-runs'))
</script>

<template>
  <div class="home">
    <!-- HERO -->
    <section class="hero">
      <div class="k-wrap hero-grid">
        <div class="hero-text">
          <span class="k-chip"><i></i>{{ t[lang].hero.chip }}</span>
          <h1 class="hero-title">
            {{ t[lang].hero.title[0] }} <mark>{{ t[lang].hero.title[1] }}</mark><br class="br" />
            {{ t[lang].hero.title[2] }}
          </h1>
          <p class="hero-lead">{{ t[lang].hero.lead }}</p>
          <div class="hero-actions">
            <a class="k-btn k-btn-primary k-btn-lg k-btn-shadow" :href="first">{{ t[lang].hero.primary }} <span aria-hidden="true">→</span></a>
            <a class="k-btn k-btn-outline k-btn-lg" href="#curriculum">{{ t[lang].hero.secondary }} <span aria-hidden="true">↓</span></a>
          </div>
          <div class="stats">
            <div><div class="k-label">{{ t[lang].hero.stats.concepts }}</div><div class="stat">{{ lessonCount }}</div></div>
            <div><div class="k-label">{{ t[lang].hero.stats.modules }}</div><div class="stat">{{ modules.length }}</div></div>
            <div><div class="k-label">{{ t[lang].hero.stats.languages }}</div><div class="stat">EN / AZ</div></div>
          </div>
        </div>
        <div class="hero-visual">
          <div class="trace-line" aria-hidden="true"></div>
          <ProgramPanel />
          <p class="hero-caption">{{ t[lang].hero.caption }}</p>
        </div>
      </div>
      <div class="k-wrap"><ResumeCard /></div>
    </section>

    <!-- THE PATH -->
    <section id="curriculum" class="block">
      <div class="k-wrap">
        <div class="path-head">
          <div>
            <div class="k-eyebrow">{{ t[lang].path.eyebrow }}</div>
            <h2 class="k-h2 big">{{ t[lang].path.title[0] }}<br />{{ t[lang].path.title[1] }}</h2>
          </div>
          <p class="k-lead path-lead">{{ t[lang].path.lead }}</p>
        </div>
        <CurriculumList />
      </div>
    </section>

    <!-- VISUAL LAB -->
    <section id="lab" class="block lab-block">
      <div class="k-wrap"><LabPanel /></div>
    </section>

    <!-- HOW IT WORKS -->
    <section id="how" class="block how-block">
      <div class="k-wrap">
        <div class="how">
          <div v-for="(s, n) in t[lang].how.steps" :key="n" class="how-item">
            <div class="how-top">
              <span class="how-num">0{{ n + 1 }}</span>
              <svg v-if="n === 0" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 7.5C11.5 5.8 8 5.5 4 6v15c4-.5 7.5-.2 10 1.5 2.5-1.7 6-2 10-1.5V6c-4-.5-7.5-.2-10 1.5Zm0 0v15" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>
              <svg v-else-if="n === 1" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M9 5.5v17l13-8.5-13-8.5Z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>
              <svg v-else width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="10.5" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M9.5 14.2l3 3 6-6.2" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <h3>{{ s.title }}</h3>
            <p>{{ s.text }}</p>
          </div>
        </div>

        <div class="cta">
          <div>
            <div class="k-eyebrow">{{ t[lang].cta.eyebrow }}</div>
            <h2 class="k-h2">{{ t[lang].cta.title }}</h2>
          </div>
          <a class="k-btn k-btn-primary k-btn-lg" :href="first">{{ t[lang].cta.button }} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="foot">
      <div class="k-wrap foot-grid">
        <div class="foot-left">
          <SiteBrand compact />
          <p class="foot-line">{{ t[lang].footer.line }}</p>
          <p class="foot-built">{{ t[lang].footer.built }}</p>
        </div>
        <div class="foot-right">
          <HeaderNav />
          <button class="k-btn k-btn-outline k-btn-sm" @click="toTop">{{ t[lang].footer.top }} <span aria-hidden="true">↑</span></button>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.home { background: var(--k-bg); color: var(--k-ink); font-family: var(--k-sans); }

.hero { position: relative; padding: 96px 0 72px; background-image: radial-gradient(rgba(23, 21, 31, 0.07) 1px, transparent 1px); background-size: 28px 28px; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); gap: 56px; align-items: start; }
@media (max-width: 1100px) { .hero-grid { grid-template-columns: 1fr; gap: 56px; } }
.hero-text { padding-top: 70px; }
@media (max-width: 1100px) { .hero-text { padding-top: 0; } }
.hero-title { margin: 30px 0 34px; font-size: clamp(50px, 5.5vw, 96px); line-height: 0.98; font-weight: 800; letter-spacing: -0.055em; color: var(--k-ink); }
.hero-title mark { background: linear-gradient(transparent 52%, var(--k-lime) 52%, var(--k-lime) 92%, transparent 92%); color: inherit; padding: 0 2px; }
.hero-lead { margin: 0; font-size: clamp(19px, 1.7vw, 25px); line-height: 1.55; color: var(--k-muted); max-width: 640px; }
.hero-actions { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 44px; }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 56px; padding-top: 38px; border-top: 1px solid var(--k-line); max-width: 640px; }
.stat { margin-top: 12px; font-size: 40px; font-weight: 700; letter-spacing: -0.03em; }
.hero-visual { position: relative; padding-top: 80px; }
@media (max-width: 1100px) { .hero-visual { padding-top: 0; } }
.trace-line { position: absolute; top: 0; left: 18%; right: 8%; height: 1px; background: linear-gradient(90deg, transparent, #9BDB4D, transparent); opacity: .8; }
@media (max-width: 1100px) { .trace-line { display: none; } }
.hero-caption { margin: 34px 4px 0; color: var(--k-muted); font-size: 18px; }

.block { padding: 110px 0; border-top: 1px solid var(--k-line); scroll-margin-top: 40px; }
.path-head { display: grid; grid-template-columns: 1fr minmax(0, 0.55fr); gap: 48px; align-items: end; padding-bottom: 60px; }
@media (max-width: 960px) { .path-head { grid-template-columns: 1fr; gap: 24px; padding-bottom: 40px; } }
.big { font-size: clamp(44px, 5.4vw, 76px); }
.path-lead { margin-bottom: 18px; }
.lab-block { background: linear-gradient(180deg, #efeee9, var(--k-bg)); }

.how { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 46px; }
@media (max-width: 860px) { .how { grid-template-columns: 1fr; gap: 32px; } }
.how-item { border-top: 1px solid var(--k-line-2); padding-top: 34px; }
.how-top { display: flex; justify-content: space-between; align-items: center; color: var(--k-ink-2); }
.how-num { font-family: var(--k-mono); font-size: 16px; color: var(--k-purple); font-weight: 600; }
.how h3 { margin: 34px 0 14px; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
.how p { margin: 0; font-size: 19px; line-height: 1.65; color: var(--k-muted); }
.cta { display: flex; justify-content: space-between; align-items: center; gap: 32px; flex-wrap: wrap; margin-top: 88px; padding-top: 60px; border-top: 1px solid var(--k-line-2); }
.cta .k-h2 { margin-top: 18px; font-size: clamp(34px, 3.4vw, 46px); }

.foot { border-top: 1px solid var(--k-line-2); padding: 60px 0 40px; }
.foot-grid { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; flex-wrap: wrap; }
.foot-line { margin: 34px 0 14px; font-size: 19px; color: var(--k-muted); }
.foot-built { margin: 0; font-family: var(--k-mono); font-size: 13.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--k-muted); max-width: 520px; line-height: 1.7; }
.foot-right { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.foot-right :deep(.hnav a) { font-size: 19px; }
@media (max-width: 640px) { .br { display: none; } }
</style>
