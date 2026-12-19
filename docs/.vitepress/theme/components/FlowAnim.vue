<script setup>
/**
 * FlowAnim — shows a process as a row of stages with a "packet" travelling through.
 * Click any stage (or press Play) to see what happens there.
 *
 * stages: [{ icon, title, text, sample? }]
 */
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'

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
onBeforeUnmount(stop)

// Keep the active stage visible when the row is wider than the page.
const track = ref(null)
watch(active, async () => {
  await nextTick()
  const el = track.value?.querySelector('.stage.on')
  if (el) track.value.scrollTo({ left: el.offsetLeft - track.value.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
})
</script>

<template>
  <div class="flow">
    <div v-if="title" class="f-title">{{ title }}</div>
    <div class="track" ref="track">
      <template v-for="(s, n) in stages" :key="n">
        <button class="stage" :class="{ on: n === active, done: n < active }" @click="pick(n)">
          <span class="icon">{{ s.icon }}</span>
          <span class="name">{{ s.title }}</span>
        </button>
        <div v-if="n < stages.length - 1" class="arrow" :class="{ lit: n < active }">
          <span class="dot" v-if="n === active - 1" :key="active"></span>
        </div>
      </template>
    </div>

    <Transition name="slide" mode="out-in">
      <div class="detail" :key="active">
        <div class="d-head">{{ stages[active].icon }} {{ stages[active].title }}</div>
        <div class="d-text" v-html="stages[active].text"></div>
        <pre v-if="stages[active].sample" class="d-sample">{{ stages[active].sample }}</pre>
      </div>
    </Transition>

    <div class="ctl">
      <button class="primary" @click="playing ? stop() : play()">{{ playing ? '⏸ Pause' : '▶ Play' }}</button>
      <button @click="pick(Math.max(0, active - 1))" :disabled="active === 0">◀</button>
      <button @click="pick(Math.min(stages.length - 1, active + 1))" :disabled="active === stages.length - 1">▶</button>
      <span class="count">Stage {{ active + 1 }} / {{ stages.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.flow { border: 1px solid var(--vp-c-divider); border-radius: 12px; padding: 14px; margin: 20px 0; background: var(--vp-c-bg-soft); }
.f-title { font-weight: 700; margin-bottom: 10px; }
.track { position: relative; display: flex; align-items: center; overflow-x: auto; padding: 6px 2px 10px; }
.stage { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 92px; padding: 8px 4px; border-radius: 10px; border: 2px solid var(--vp-c-divider); background: var(--vp-c-bg); cursor: pointer; transition: all .3s; }
.stage .icon { font-size: 26px; transition: transform .3s; }
.stage .name { font-size: 12px; font-weight: 600; text-align: center; line-height: 1.25; }
.stage.done { border-color: var(--vp-c-brand-2); opacity: .8; }
.stage.on { border-color: var(--vp-c-brand-1); box-shadow: 0 0 0 4px var(--vp-c-brand-soft); transform: translateY(-3px); }
.stage.on .icon { transform: scale(1.2); }
.arrow { flex: 1 0 18px; height: 4px; background: var(--vp-c-divider); position: relative; margin: 0 4px; border-radius: 2px; transition: background .3s; }
.arrow.lit { background: var(--vp-c-brand-1); }
.dot { position: absolute; top: -4px; width: 12px; height: 12px; border-radius: 50%; background: #facc15; box-shadow: 0 0 8px #facc15; animation: travel .7s ease-out forwards; }
@keyframes travel { from { left: 0; } to { left: calc(100% - 12px); } }
.detail { background: var(--vp-c-bg); border-left: 4px solid var(--vp-c-brand-1); border-radius: 6px; padding: 10px 14px; min-height: 90px; }
.d-head { font-weight: 700; margin-bottom: 4px; }
.d-text { line-height: 1.6; }
.d-sample { margin: 8px 0 0; background: var(--vp-code-block-bg); padding: 8px 12px; border-radius: 6px; font-size: 12.5px; overflow-x: auto; }
.ctl { display: flex; gap: 6px; align-items: center; margin-top: 10px; }
.ctl button { border: 1px solid var(--vp-c-divider); background: var(--vp-c-bg); border-radius: 6px; padding: 4px 12px; cursor: pointer; }
.ctl button:disabled { opacity: .4; cursor: default; }
.ctl button.primary { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.count { font-size: 12px; color: var(--vp-c-text-2); margin-left: auto; }
.slide-enter-active, .slide-leave-active { transition: all .25s; }
.slide-enter-from { opacity: 0; transform: translateX(10px); }
.slide-leave-to { opacity: 0; transform: translateX(-10px); }
</style>
