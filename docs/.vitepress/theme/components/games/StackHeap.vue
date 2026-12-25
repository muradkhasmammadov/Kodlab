<script setup>
/**
 * Stack or Heap? — 60 seconds, 3 lives. Each card burns down on a fuse that gets shorter as the
 * streak grows; streaks multiply coins (x2 at 5, x3 at 10). Arrow keys or swipe also work.
 */
import { computed, ref, onBeforeUnmount } from 'vue'
import GameFrame from './GameFrame.vue'
import { stackHeap, shuffle } from '../../games'
import { useLang } from '../../i18n'
import { sfx } from '../../gameFx'

const { lang } = useLang()
const T = { az: { streak: 'ardıcıl', where: 'Bu harada yaşayır?', stack: 'Stack', heap: 'Heap', bad: 'Səhv', late: 'Gecikdin', cont: 'Davam et', combo: 'KOMBO', keys: '← Stack · Heap →' },
            en: { streak: 'streak', where: 'Where does this live?', stack: 'Stack', heap: 'Heap', bad: 'Wrong', late: 'Too slow', cont: 'Continue', combo: 'COMBO', keys: '← Stack · Heap →' } }
const s = computed(() => T[lang.value])
const ROUND = 60

const frame = ref(null)
const deck = ref([]); const i = ref(0)
const lives = ref(3); const time = ref(ROUND); const streak = ref(0); const best = ref(0); const earned = ref(0)
const fb = ref('')            // '' | ok | bad | late
const fuse = ref(1)           // 1 → 0 for the current card
const pop = ref(null)
const combo = ref(null)
const shake = ref(false)
const review = []
let clock = null, raf = 0, cardStart = 0, lock = false

const card = computed(() => deck.value[i.value % deck.value.length])
const mult = computed(() => (streak.value >= 10 ? 3 : streak.value >= 5 ? 2 : 1))
/** Seconds a card may take: 6s at the start, down to 2.5s on a long streak. */
const fuseLen = () => Math.max(2.5, 6 - streak.value * 0.25)

function begin() {
  deck.value = shuffle(stackHeap); i.value = 0
  lives.value = 3; time.value = ROUND; streak.value = 0; best.value = 0; earned.value = 0; fb.value = ''; review.length = 0; lock = false
  clearInterval(clock); clock = setInterval(() => { if (!fb.value || fb.value === 'ok') { time.value--; if (time.value <= 5 && time.value > 0) sfx.tick(); if (time.value <= 0) end() } }, 1000)
  addEventListener('keydown', onKey)
  nextCard(false)
}
function nextCard(advance = true) {
  if (advance) i.value++
  if (i.value > 0 && i.value % deck.value.length === 0) deck.value = shuffle(stackHeap)
  fb.value = ''; lock = false; fuse.value = 1; cardStart = performance.now()
  cancelAnimationFrame(raf); raf = requestAnimationFrame(burn)
}
function burn(t) {
  if (fb.value) return
  fuse.value = Math.max(0, 1 - (t - cardStart) / 1000 / fuseLen())
  if (fuse.value <= 0) return miss(true)
  raf = requestAnimationFrame(burn)
}
function end() {
  clearInterval(clock); cancelAnimationFrame(raf); removeEventListener('keydown', onKey)
  frame.value?.finish(earned.value, review, best.value >= 10 ? ['streak-10'] : [])
}
function answer(heap) {
  if (lock || !card.value) return
  if (card.value.heap !== heap) return miss(false)
  cancelAnimationFrame(raf)
  const before = mult.value
  streak.value++; best.value = Math.max(best.value, streak.value)
  const n = 5 * mult.value
  earned.value += n
  pop.value = { n, k: Date.now() }
  fb.value = 'ok'; lock = true
  if (mult.value > before) { combo.value = { m: mult.value, k: Date.now() }; sfx.combo() } else sfx.ok()
  setTimeout(() => nextCard(), 230)
}
function miss(late) {
  cancelAnimationFrame(raf)
  const c = card.value
  streak.value = 0; lives.value--
  review.push({ code: c.code, why: c.why[lang.value], link: c.link })
  fb.value = late ? 'late' : 'bad'; lock = true
  sfx.bad(); shake.value = true; setTimeout(() => (shake.value = false), 400)
}
function cont() {
  if (lives.value <= 0) return end()
  nextCard()
}
function onKey(e) {
  if ((fb.value === 'bad' || fb.value === 'late') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return cont() }
  if (e.key === 'ArrowLeft') { e.preventDefault(); answer(false) }
  if (e.key === 'ArrowRight') { e.preventDefault(); answer(true) }
}
// swipe on the card
let sx = 0
const touchStart = (e) => { sx = e.touches[0].clientX }
const touchEnd = (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) answer(dx > 0) }
onBeforeUnmount(() => { clearInterval(clock); cancelAnimationFrame(raf); removeEventListener('keydown', onKey) })
</script>

<template>
  <GameFrame ref="frame" id="stack-or-heap" @start="begin">
    <div class="g-hud">
      <span class="g-lives"><i v-for="n in 3" :key="n" :class="{ off: n > lives }"></i></span>
      <span class="g-time" :class="{ low: time <= 10 }">{{ time }}s</span>
      <span class="g-streak" :class="'x' + mult">{{ streak }} {{ s.streak }} <b v-if="mult > 1">×{{ mult }}</b></span>
      <span class="g-wallet"><i class="g-coin"></i>{{ earned }}</span>
    </div>
    <div class="g-time-bar"><i :style="{ width: (time / ROUND) * 100 + '%' }"></i></div>

    <div class="sh-stage" :class="{ shake }" @touchstart.passive="touchStart" @touchend="touchEnd">
      <Transition name="g-combo"><div v-if="combo" :key="combo.k" class="g-combo-banner" @animationend="combo = null">{{ s.combo }} ×{{ combo.m }}</div></Transition>
      <div v-if="card" class="sh-card" :class="fb" :key="i">
        <div class="sh-fuse"><i :style="{ width: fuse * 100 + '%' }" :class="{ hot: fuse < 0.35 }"></i></div>
        <span class="g-label">{{ s.where }}</span>
        <pre class="g-code">{{ card.code }}</pre>
        <p class="sh-what">{{ card.what[lang] }}</p>
        <Transition name="g-pop"><span v-if="pop && fb === 'ok'" :key="pop.k" class="g-plus">+{{ pop.n }}</span></Transition>
        <div v-if="fb === 'bad' || fb === 'late'" class="g-why bad">
          <b>{{ fb === 'late' ? s.late : s.bad }}: {{ card.heap ? s.heap : s.stack }}.</b> {{ card.why[lang] }}
          <button class="g-btn primary" @click="cont">{{ s.cont }}</button>
        </div>
      </div>
    </div>

    <div class="sh-btns">
      <button class="sh-btn stack" :disabled="!!fb && fb !== 'ok'" @click="answer(false)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="14" width="14" height="4" rx="1.2"/><rect x="5" y="9" width="14" height="4" rx="1.2"/><rect x="5" y="4" width="14" height="4" rx="1.2"/></svg>{{ s.stack }}
      </button>
      <button class="sh-btn heap" :disabled="!!fb && fb !== 'ok'" @click="answer(true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="9" r="3.4"/><circle cx="16" cy="8" r="2.6"/><circle cx="12" cy="16" r="3.8"/></svg>{{ s.heap }}
      </button>
    </div>
    <p class="g-keys">{{ s.keys }}</p>
  </GameFrame>
</template>
