<script setup>
// Hero panel: runs a 3-line program on a loop and explains each line as it executes.
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { t, useLang } from '../i18n'

const { lang } = useLang()
const step = ref(0) // 0..2 = line running, 3 = done (pause before restart)
let timer = null

const lines = [
  { html: '<span class="kw">var</span> order = <span class="kw">new</span> <b>Order</b>(<span class="str">"Aysel"</span>, <span class="num">2</span>);' },
  { html: '<span class="kw">var</span> total = order.<b>Total</b>();' },
  { html: '<b>Console</b>.<b>WriteLine</b>(total);' }
]
const events = computed(() => [
  { code: 'new Order(...)', tag: 'HEAP', result: t[lang.value].panel.allocated },
  { code: 'order.Total()', tag: 'STACK', result: t[lang.value].panel.runs },
  { code: 'WriteLine(total)', tag: 'CONSOLE', result: '39.80 ' + t[lang.value].panel.printed }
])
const heap = computed(() => (step.value >= 0 ? 'Order { Aysel, 2 }' : '—'))
const output = computed(() => (step.value >= 2 ? '39.80' : '—'))

function tick() { step.value = (step.value + 1) % 4 }
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { step.value = 2; return }
  timer = setInterval(tick, 1900)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="k-panel program">
    <div class="k-panel-head">
      <span class="k-live"><i></i>{{ t[lang].panel.file }}</span>
      <span class="k-chip-dark"><i></i>{{ t[lang].panel.running }}</span>
    </div>

    <div class="code">
      <div v-for="(l, n) in lines" :key="n" class="line" :class="{ on: step === n, past: step > n }">
        <span class="no">{{ n + 1 }}</span><span v-html="l.html"></span>
      </div>
    </div>

    <div class="k-panel-label">{{ t[lang].panel.happened }}</div>
    <div class="events">
      <div v-for="(e, n) in events" :key="n" class="event" :class="{ lit: step >= n }">
        <span class="badge">{{ n + 1 }}</span>
        <span class="ecode">{{ e.code }}</span>
        <span class="tag">{{ e.tag }}</span>
        <span class="res">{{ e.result }}</span>
      </div>
    </div>

    <div class="foot">
      <span>heap: {{ heap }}</span>
      <span class="out">output: {{ output }}</span>
    </div>
  </div>
</template>

<style scoped>
.program { padding: 34px 34px 26px; }
.code { margin: 28px 0 34px; border-radius: 18px; background: rgba(215, 242, 125, 0.07); border: 1px solid rgba(215, 242, 125, 0.12); overflow: hidden; }
.line { display: flex; align-items: center; gap: 20px; padding: 0 22px; height: 56px; font-family: var(--k-mono); font-size: 16px; color: #e9e7f2; border-left: 3px solid transparent; transition: background .35s, border-color .35s, opacity .35s; }
.line + .line { border-top: 1px solid rgba(255, 255, 255, 0.04); }
.line.on { background: rgba(215, 242, 125, 0.14); border-left-color: var(--k-lime); }
.no { color: #6d6a7a; width: 14px; text-align: right; }
.line :deep(.kw) { color: #b9b4cc; }
.line :deep(.str) { color: #f2e3a6; }
.line :deep(.num) { color: #f2e3a6; }
.line :deep(b) { font-weight: 500; color: #fff; }

.events { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.event { display: grid; grid-template-columns: 32px 1fr auto auto; align-items: center; gap: 16px; padding: 14px 18px; border-radius: 18px; border: 1px solid rgba(255, 255, 255, 0.07); background: rgba(255, 255, 255, 0.02); opacity: .45; transition: opacity .4s, border-color .4s, background .4s; }
.event.lit { opacity: 1; border-color: rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.035); }
.badge { width: 32px; height: 32px; border-radius: 10px; background: rgba(255, 255, 255, 0.07); color: #d9d6e4; display: grid; place-items: center; font-family: var(--k-mono); font-size: 13px; }
.ecode { font-family: var(--k-mono); font-size: 14.5px; color: #e9e7f2; }
.tag { font-family: var(--k-mono); font-size: 11px; letter-spacing: .08em; color: #9c98ab; background: rgba(255, 255, 255, 0.07); padding: 4px 9px; border-radius: 999px; }
.res { font-family: var(--k-mono); font-size: 13.5px; color: var(--k-lime); min-width: 120px; text-align: right; }

.foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 26px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-family: var(--k-mono); font-size: 14px; color: #a6a2b4; }
.out { color: var(--k-lime); }
@media (max-width: 560px) {
  .program { padding: 22px 18px; }
  .event { grid-template-columns: 28px 1fr; }
  .tag, .res { grid-column: 2; justify-self: start; text-align: left; }
  .line { font-size: 13.5px; gap: 12px; padding: 0 14px; }
}
</style>
