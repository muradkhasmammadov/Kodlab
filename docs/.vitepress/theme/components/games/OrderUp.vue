<script setup>
/** Put it in order — tap the printed lines in the order they appear. */
import { computed, ref, nextTick } from 'vue'
import GameFrame from './GameFrame.vue'
import { orders, shuffle } from '../../games'
import { useLang } from '../../i18n'
import { sfx } from '../../gameFx'

const { lang } = useLang()
const T = { az: { q: 'Tapmaca', tap: 'Sətirlərə çap olunduqları sıra ilə toxun', console: 'Konsol', next: 'Növbəti', finish: 'Nəticəyə bax', perfect: 'Mükəmməl!', done: 'Hazırdır.', mistakes: (n) => `${n} səhv toxunuş` },
            en: { q: 'Puzzle', tap: 'Tap the lines in the order they print', console: 'Console', next: 'Next', finish: 'See the result', perfect: 'Perfect!', done: 'Done.', mistakes: (n) => `${n} wrong tap${n === 1 ? '' : 's'}` } }
const s = computed(() => T[lang.value])
const N = 5

const frame = ref(null)
const set = ref([]); const i = ref(0)
const chips = ref([])         // { text, k (real position), used }
const got = ref([])           // texts printed so far
const mistakes = ref(0); const shake = ref(-1)
const earned = ref(0); const gained = ref(0)
const review = []
let flawless = true

const cur = computed(() => set.value[i.value])
const done = computed(() => cur.value && got.value.length === cur.value.lines.length)

function begin() { flawless = true; set.value = shuffle(orders).slice(0, N); i.value = 0; earned.value = 0; review.length = 0; startQ() }
function startQ() {
  const lines = cur.value.lines
  let order = shuffle(lines.map((text, k) => ({ text, k, used: false })))
  // never start already in order
  if (order.every((c, n) => c.k === n)) order = [...order.slice(1), order[0]]
  chips.value = order; got.value = []; mistakes.value = 0; gained.value = 0
}
function tap(n) {
  const c = chips.value[n]
  if (c.used || done.value) return
  if (c.k === got.value.length) {
    c.used = true; got.value.push(c.text); sfx.tap()
    if (done.value) {
      gained.value = Math.max(5, 20 - 5 * mistakes.value); earned.value += gained.value
      setTimeout(mistakes.value ? sfx.ok : sfx.combo, 120)
      if (mistakes.value) flawless = false
      if (mistakes.value) review.push({ code: cur.value.lines.join('\n'), why: cur.value.why[lang.value], link: cur.value.link })
      nextTick(() => document.querySelector('.g-why .g-btn')?.focus({ preventScroll: true }))
    }
  } else {
    mistakes.value++; shake.value = n; sfx.bad()
    setTimeout(() => { if (shake.value === n) shake.value = -1 }, 400)
  }
}
function next() {
  if (i.value < set.value.length - 1) { i.value++; startQ() }
  else frame.value?.finish(earned.value, review, flawless ? ['flawless-order'] : [])
}
</script>

<template>
  <GameFrame ref="frame" id="order" @start="begin">
    <div v-if="cur" class="g-hud">
      <span class="g-count">{{ s.q }} {{ i + 1 }} / {{ set.length }}</span>
      <span class="g-miss" :class="{ on: mistakes }">{{ s.mistakes(mistakes) }}</span>
      <span class="g-wallet"><i class="g-coin"></i>{{ earned }}</span>
    </div>

    <div v-if="cur" class="g-card" :key="i">
      <pre class="g-code">{{ cur.code }}</pre>
      <span class="g-label">{{ s.tap }}</span>
      <div class="ou-chips">
        <button v-for="(c, n) in chips" :key="n" class="ou-chip" :class="{ used: c.used, shake: shake === n }" :disabled="c.used || done" @click="tap(n)">{{ c.text }}</button>
      </div>
      <div class="ou-console">
        <span class="g-label light">{{ s.console }}</span>
        <TransitionGroup name="ou-line" tag="div">
          <div v-for="(t, n) in got" :key="t + n" class="ou-line"><span>{{ n + 1 }}</span>{{ t }}</div>
        </TransitionGroup>
        <div v-if="!done" class="ou-cursor"></div>
      </div>
      <div v-if="done" class="g-why" :class="mistakes ? 'bad soft' : 'ok'">
        <b>{{ mistakes ? s.done : s.perfect }} +{{ gained }}</b>
        {{ cur.why[lang] }}
        <button class="g-btn primary" @click="next">{{ i < set.length - 1 ? s.next : s.finish }}</button>
      </div>
    </div>
  </GameFrame>
</template>
