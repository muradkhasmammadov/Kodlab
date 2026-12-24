<script setup>
/**
 * FlowAnim — shows a process as a row of stages with a "packet" travelling through.
 * Click any stage (or press Play) to see what happens there.
 *
 * stages: [{ icon, title, text, sample? }]
 */
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { t, useLang } from '../i18n'
import { useSwipe } from '../swipe'
import { useWatched } from '../progress'
const { lang } = useLang()
const u = computed(() => t[lang.value].ui)

const props = defineProps({
  stages: { type: Array, required: true },
  title: { type: String, default: '' },
  speed: { type: Number, default: 2600 }
})

const active = ref(0)
const playing = ref(false)
let timer = null

const stop = () => { playing.value = false; clearInterval(timer) }
const play = () => {
  if (active.value >= props.stages.length - 1) active.value = 0
  playing.value = true
  timer = setInterval(() => {
    if (active.value >= props.stages.length - 1) stop()
    else active.value++
  }, props.speed)
}
const pick = (n) => { stop(); active.value = n }
const swipe = useSwipe(() => pick(Math.min(props.stages.length - 1, active.value + 1)), () => pick(Math.max(0, active.value - 1)))
onBeforeUnmount(stop)

// Keep the active stage visible when the row is wider than the page.
const track = ref(null)
watch(active, async () => {
  await nextTick()
  const el = track.value?.querySelector('.stage.on')
  if (el) track.value.scrollTo({ left: el.offsetLeft - track.value.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
})
useWatched(() => active.value, () => props.stages.length - 1)
</script>

<template>
  <div class="flow" @touchstart.passive="swipe.onTouchstart" @touchend.passive="swipe.onTouchend">
    <div v-if="title" class="f-title">{{ title }}</div>
    <div class="track" ref="track">
      <template v-for="(s, n) in stages" :key="n">
        <button class="stage" :class="{ on: n === active, done: n < active }" @click="pick(n)">
          <span class="icon">{{ s.icon || String(n + 1).padStart(2, "0") }}</span>
          <span class="name">{{ s.title }}</span>
        </button>
        <div v-if="n < stages.length - 1" class="arrow" :class="{ lit: n < active }">
          <span class="dot" v-if="n === active - 1" :key="active"></span>
        </div>
      </template>
    </div>

    <Transition name="slide" mode="out-in">
      <div class="detail" :key="active">
        <div class="d-head">{{ stages[active].title }}</div>
        <div class="d-text" v-html="stages[active].text"></div>
        <pre v-if="stages[active].sample" class="d-sample">{{ stages[active].sample }}</pre>
      </div>
    </Transition>

    <div class="ctl">
      <button class="primary" @click="playing ? stop() : play()">{{ playing ? u.pause : u.play }}</button>
      <button @click="pick(Math.max(0, active - 1))" :disabled="active === 0" aria-label="Previous stage">←</button>
      <button @click="pick(Math.min(stages.length - 1, active + 1))" :disabled="active === stages.length - 1" aria-label="Next stage">→</button>
      <span class="count">{{ u.stage }} {{ active + 1 }} / {{ stages.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.flow { position: relative; margin: 28px 0; padding: 26px; border-radius: 28px; color: #e9e7f2;
  background-color: var(--k-panel);
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 34px 34px; box-shadow: 0 30px 60px -36px rgba(23, 21, 31, .6); }
.f-title { font-family: var(--k-mono); font-size: 13px; letter-spacing: .2em; text-transform: uppercase; color: #d9d6e4; margin-bottom: 18px; display: flex; align-items: center; gap: 12px; }
.f-title::before { content: ''; width: 10px; height: 10px; border-radius: 50%; background: var(--k-lime-dot); box-shadow: 0 0 0 4px rgba(155,219,77,.18); }
.track { position: relative; display: flex; align-items: center; overflow-x: auto; padding: 6px 2px 14px; scroll-snap-type: x proximity; overscroll-behavior-x: contain; scrollbar-width: none; }
.track::-webkit-scrollbar { display: none; }
.stage { scroll-snap-align: center; }
.stage { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 96px; padding: 12px 6px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.03); color: #d9d6e4; cursor: pointer; transition: all .3s; }
.stage .icon { font-family: var(--k-mono); font-size: 13px; color: var(--k-lime); transition: transform .3s; }
.stage .name { font-family: var(--k-sans); font-size: 12px; font-weight: 600; text-align: center; line-height: 1.25; }
.stage.done { border-color: rgba(215,242,125,.35); }
.stage.on { border: 1.5px solid var(--k-lime); background: rgba(215,242,125,.12); color: #fff; }
.stage.on .icon { transform: scale(1.12); }
.arrow { flex: 1 0 18px; height: 2px; background: rgba(255,255,255,.12); position: relative; margin: 0 4px; transition: background .3s; }
.arrow.lit { background: var(--k-lime); }
.dot { position: absolute; top: -4px; width: 10px; height: 10px; border-radius: 50%; background: var(--k-lime); animation: travel .7s ease-out forwards; }
@keyframes travel { from { left: 0; } to { left: calc(100% - 10px); } }
.detail { border-radius: 18px; border: 1px solid rgba(255,255,255,.07); background: rgba(255,255,255,.025); padding: 16px 18px; min-height: 100px; }
.d-head { font-weight: 700; color: #fff; margin-bottom: 6px; }
.d-text { line-height: 1.65; color: #d9d6e4; }
.d-text :deep(code) { background: rgba(255,255,255,.08); color: #fff; padding: 1px 6px; border-radius: 6px; font-size: .88em; }
.d-text :deep(b) { color: #fff; }
.d-sample { margin: 12px 0 0; background: rgba(215,242,125,.06); border: 1px solid rgba(215,242,125,.12); color: #e9e7f2; padding: 10px 14px; border-radius: 12px; font-family: var(--k-mono); font-size: 12.5px; overflow-x: auto; }
.ctl { display: flex; gap: 8px; align-items: center; margin-top: 16px; flex-wrap: wrap; }
.ctl button { font-family: var(--k-sans); font-size: 14.5px; font-weight: 600; border-radius: 999px; padding: 9px 18px; cursor: pointer; border: 1px solid rgba(255,255,255,.16); background: transparent; color: #e9e7f2; }
@media (hover: hover) { .ctl button:hover:not(:disabled) { border-color: rgba(255,255,255,.4); } }
.ctl button { min-height: 40px; transition: border-color .2s, background .2s, transform .12s; }
.ctl button:active:not(:disabled) { transform: scale(.94); }
@media (max-width: 767px) {
  .flow { padding: 18px 16px; border-radius: 24px; margin: 22px -8px; }
  .ctl button { min-height: 44px; min-width: 44px; padding: 0 16px; }
}

.ctl button:disabled { opacity: .35; cursor: default; }
.ctl button.primary { background: var(--k-lime); color: var(--k-ink); border-color: var(--k-lime); min-width: 84px; }
.count { font-family: var(--k-mono); font-size: 12px; color: #8e8a9e; margin-left: auto; }
.slide-enter-active, .slide-leave-active { transition: all .25s; }
.slide-enter-from { opacity: 0; transform: translateX(10px); }
.slide-leave-to { opacity: 0; transform: translateX(-10px); }
</style>
