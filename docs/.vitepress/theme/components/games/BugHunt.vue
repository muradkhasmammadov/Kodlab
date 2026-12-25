<script setup>
/** Bug hunt — tap the buggy line. */
import { computed, ref, onBeforeUnmount, nextTick } from 'vue'
import GameFrame from './GameFrame.vue'
import { bugs, shuffle } from '../../games'
import { useLang } from '../../i18n'
import { sfx } from '../../gameFx'

const { lang } = useLang()
const T = { az: { q: 'Bug', tap: 'Səhv olan sətrə toxun', next: 'Növbəti', finish: 'Nəticəyə bax', ok: 'Tapdın!', bad: 'Bu deyil.', late: 'Vaxt bitdi.', line: 'Bug bu sətirdədir' },
            en: { q: 'Bug', tap: 'Tap the line that is wrong', next: 'Next', finish: 'See the result', ok: 'Found it!', bad: 'Not that one.', late: 'Time is up.', line: 'The bug is on this line' } }
const s = computed(() => T[lang.value])
const N = 6, LIMIT = 30

const frame = ref(null)
const set = ref([]); const i = ref(0)
const picked = ref(0)         // 1-based line; -1 = timed out; 0 = not yet
const left = ref(LIMIT); const earned = ref(0); const gained = ref(0)
const review = []
let tick = null

const cur = computed(() => set.value[i.value])
const lines = computed(() => cur.value?.code.split('\n') || [])
const done = computed(() => picked.value !== 0)
const right = computed(() => picked.value === cur.value?.bug)

function begin() {
  set.value = shuffle(bugs).slice(0, N); i.value = 0; earned.value = 0; review.length = 0; startQ()
}
function startQ() {
  picked.value = 0; left.value = LIMIT; gained.value = 0
  clearInterval(tick); tick = setInterval(() => { left.value = Math.max(0, +(left.value - 0.1).toFixed(1)); if (left.value <= 0) tap(-1) }, 100)
}
function tap(n) {
  if (done.value) return
  if (n > 0 && !lines.value[n - 1].trim()) return
  clearInterval(tick); picked.value = n
  if (n === cur.value.bug) { gained.value = 15 + Math.min(15, Math.ceil(left.value / 2)); earned.value += gained.value; sfx.ok() }
  else { sfx.bad(); review.push({ code: lines.value[cur.value.bug - 1].trim(), why: cur.value.why[lang.value], link: cur.value.link }) }
  nextTick(() => document.querySelector('.g-why .g-btn')?.focus({ preventScroll: true }))
}
function next() {
  if (i.value < set.value.length - 1) { i.value++; startQ() }
  else { clearInterval(tick); frame.value?.finish(earned.value, review, review.length === 0 ? ['perfect-bugs'] : []) }
}
onBeforeUnmount(() => clearInterval(tick))
</script>

<template>
  <GameFrame ref="frame" id="bug-hunt" @start="begin">
    <div v-if="cur" class="g-hud">
      <span class="g-count">{{ s.q }} {{ i + 1 }} / {{ set.length }}</span>
      <span class="g-time" :class="{ low: left <= 8 }">{{ Math.ceil(left) }}s</span>
      <span class="g-wallet"><i class="g-coin"></i>{{ earned }}</span>
    </div>
    <div class="g-time-bar"><i :style="{ width: (left / LIMIT) * 100 + '%' }"></i></div>

    <div v-if="cur" class="g-card" :key="i">
      <span class="g-label">{{ s.tap }}</span>
      <div class="bh-code" role="list">
        <button v-for="(l, k) in lines" :key="k" class="bh-line" role="listitem"
          :class="{ blank: !l.trim(), hit: done && k + 1 === cur.bug, miss: picked === k + 1 && !right }"
          :disabled="done || !l.trim()" :title="done && k + 1 === cur.bug ? s.line : ''" @click="tap(k + 1)">
          <span class="bh-n">{{ k + 1 }}</span><code>{{ l || ' ' }}</code>
        </button>
      </div>
      <div v-if="done" class="g-why" :class="right ? 'ok' : 'bad'">
        <b v-if="right">{{ s.ok }} +{{ gained }}</b>
        <b v-else>{{ picked === -1 ? s.late : s.bad }}</b>
        {{ cur.why[lang] }}
        <button class="g-btn primary" @click="next">{{ i < set.length - 1 ? s.next : s.finish }}</button>
      </div>
    </div>
  </GameFrame>
</template>
