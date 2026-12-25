<script setup>
/** What does it print? — 8 snippets, 4 options, speed bonus. */
import { computed, ref, onBeforeUnmount, nextTick } from 'vue'
import GameFrame from './GameFrame.vue'
import { outputs, shuffle } from '../../games'
import { useLang } from '../../i18n'
import { sfx } from '../../gameFx'

const { lang } = useLang()
const T = { az: { q: 'Sual', next: 'Növbəti', finish: 'Nəticəyə bax', ok: 'Düzdür!', bad: 'Səhv.', late: 'Vaxt bitdi.', answer: 'Düzgün cavab' },
            en: { q: 'Question', next: 'Next', finish: 'See the result', ok: 'Right!', bad: 'Wrong.', late: 'Time is up.', answer: 'Correct answer' } }
const s = computed(() => T[lang.value])
const N = 8, LIMIT = 20

const frame = ref(null)
const set = ref([]); const i = ref(0)
const picked = ref(-1)        // index into opts; -2 = timed out
const left = ref(LIMIT); const earned = ref(0); const gained = ref(0)
const review = []
let tick = null

const cur = computed(() => set.value[i.value])
const opts = computed(() => cur.value?.opts || [])
const done = computed(() => picked.value !== -1)
const right = computed(() => done.value && picked.value >= 0 && opts.value[picked.value].ok)

function begin() {
  set.value = shuffle(outputs).slice(0, N).map((q) => ({ ...q, opts: shuffle(q.options.map((text, k) => ({ text, ok: k === q.answer }))) }))
  i.value = 0; earned.value = 0; review.length = 0
  addEventListener('keydown', onKey); startQ()
}
function startQ() {
  picked.value = -1; left.value = LIMIT; gained.value = 0
  clearInterval(tick); tick = setInterval(() => { const was = Math.ceil(left.value); left.value = Math.max(0, +(left.value - 0.1).toFixed(1)); if (Math.ceil(left.value) < was && was <= 5) sfx.tick(); if (left.value <= 0) choose(-2) }, 100)
}
function choose(k) {
  if (done.value) return
  clearInterval(tick); picked.value = k
  if (k >= 0 && opts.value[k].ok) { gained.value = 10 + Math.min(10, Math.ceil(left.value / 2)); earned.value += gained.value; sfx.ok() }
  else { sfx.bad(); review.push({ code: cur.value.code, why: cur.value.why[lang.value], link: cur.value.link }) }
  nextTick(() => document.querySelector('.g-why .g-btn')?.focus({ preventScroll: true }))
}
function next() {
  if (i.value < set.value.length - 1) { i.value++; startQ() }
  else { clearInterval(tick); removeEventListener('keydown', onKey); frame.value?.finish(earned.value, review, review.length === 0 ? ['perfect-output'] : []) }
}
function onKey(e) {
  if (!done.value && /^[1-4]$/.test(e.key)) choose(+e.key - 1)
}
onBeforeUnmount(() => { clearInterval(tick); removeEventListener('keydown', onKey) })
</script>

<template>
  <GameFrame ref="frame" id="output" @start="begin">
    <div v-if="cur" class="g-hud">
      <span class="g-count">{{ s.q }} {{ i + 1 }} / {{ set.length }}</span>
      <span class="g-time" :class="{ low: left <= 5 }">{{ Math.ceil(left) }}s</span>
      <span class="g-wallet"><i class="g-coin"></i>{{ earned }}</span>
    </div>
    <div class="g-time-bar"><i :style="{ width: (left / LIMIT) * 100 + '%' }"></i></div>

    <div v-if="cur" class="g-card" :key="i">
      <pre class="g-code">{{ cur.code }}</pre>
      <div class="og-opts">
        <button v-for="(o, k) in opts" :key="k" class="og-opt"
          :class="{ ok: done && o.ok, bad: picked === k && !o.ok, dim: done && !o.ok && picked !== k }" :disabled="done" @click="choose(k)">
          <span class="og-k">{{ k + 1 }}</span><code>{{ o.text }}</code>
        </button>
      </div>
      <div v-if="done" class="g-why" :class="right ? 'ok' : 'bad'">
        <b v-if="right">{{ s.ok }} +{{ gained }}</b>
        <b v-else>{{ picked === -2 ? s.late : s.bad }} {{ s.answer }}: <code>{{ opts.find((o) => o.ok).text }}</code></b>
        {{ cur.why[lang] }}
        <button class="g-btn primary" @click="next">{{ i < set.length - 1 ? s.next : s.finish }}</button>
      </div>
    </div>
  </GameFrame>
</template>
