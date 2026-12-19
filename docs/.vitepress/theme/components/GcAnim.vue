<script setup>
/**
 * GcAnim — the .NET garbage collector's generations (Gen 0 → Gen 1 → Gen 2), step by step.
 * Objects are circles. Green = still reachable from a root. Red = garbage.
 */
import { ref, computed, onBeforeUnmount } from 'vue'

// o(id, reachable)
const o = (id, live = true) => ({ id, live })

const steps = [
  { text: 'The program starts. The <b>managed heap</b> is empty. New objects are always born in <b>Generation 0</b>.', g0: [], g1: [], g2: [] },
  { text: 'The program creates objects with <code>new</code>. Each one is placed in <b>Gen 0</b>. Allocation is extremely fast: the runtime just moves a pointer forward.', g0: [o('A'), o('B'), o('C'), o('D'), o('E')], g1: [], g2: [] },
  { text: 'Time passes. Some objects are no longer used: no variable points to them any more (<b>B</b>, <b>D</b>). They turn red: they are <b>garbage</b>. Nothing is freed yet.', g0: [o('A'), o('B', false), o('C'), o('D', false), o('E')], g1: [], g2: [] },
  { text: '<b>Gen 0 is full → a Gen 0 collection starts.</b> The GC starts from the <b>roots</b> (local variables, static fields…) and <i>marks</i> every object it can reach.', g0: [o('A'), o('B', false), o('C'), o('D', false), o('E')], g1: [], g2: [], gc: 0, mark: true },
  { text: '<b>Sweep &amp; compact:</b> the garbage is removed and the <b>survivors are promoted to Gen 1</b>. Gen 0 is empty again, ready for new objects.', g0: [], g1: [o('A'), o('C'), o('E')], g2: [] },
  { text: 'The program keeps going. New objects arrive in Gen 0 (<b>F, G, H</b>). Most of them die young (<b>F</b>, <b>H</b>). This is the key idea: <b>most objects die young</b>.', g0: [o('F', false), o('G'), o('H', false)], g1: [o('A'), o('C', false), o('E')], g2: [] },
  { text: '<b>A Gen 1 collection</b> (this also collects Gen 0). Gen 1 survivors move to <b>Gen 2</b>, and Gen 0 survivors move to Gen 1.', g0: [o('F', false), o('G'), o('H', false)], g1: [o('A'), o('C', false), o('E')], g2: [], gc: 1, mark: true },
  { text: 'Result: <b>A</b> and <b>E</b> are long-lived and now sit in <b>Gen 2</b>. Gen 2 is collected <b>rarely</b> because checking it is expensive, and its objects usually stay alive anyway (caches, app settings…).', g0: [], g1: [o('G')], g2: [o('A'), o('E')] },
  { text: '💡 <b>Why generations?</b> Checking only the small, young Gen 0 is <b>cheap</b>, and it frees most of the garbage. That keeps your app fast. Big objects (≥ 85 KB) go straight to a separate <b>Large Object Heap</b>.', g0: [], g1: [o('G')], g2: [o('A'), o('E')] }
]

const i = ref(0)
const s = computed(() => steps[i.value])
const playing = ref(false)
let t = null
const stop = () => { playing.value = false; clearInterval(t) }
const play = () => {
  if (i.value >= steps.length - 1) i.value = 0
  playing.value = true
  t = setInterval(() => (i.value >= steps.length - 1 ? stop() : i.value++), 2800)
}
onBeforeUnmount(stop)
const gens = computed(() => [
  { name: 'Gen 0', sub: 'new & young · collected often', items: s.value.g0, n: 0 },
  { name: 'Gen 1', sub: 'buffer · collected sometimes', items: s.value.g1, n: 1 },
  { name: 'Gen 2', sub: 'long-lived · collected rarely', items: s.value.g2, n: 2 }
])
</script>

<template>
  <div class="gc">
    <div class="gens">
      <div v-for="g in gens" :key="g.name" class="gen" :class="{ collecting: s.gc !== undefined && g.n <= s.gc }">
        <div class="g-name">{{ g.name }}</div>
        <div class="g-sub">{{ g.sub }}</div>
        <TransitionGroup name="obj" tag="div" class="g-items">
          <div v-for="x in g.items" :key="x.id" class="ball" :class="{ dead: !x.live, marked: s.mark && x.live }">
            {{ x.id }}
          </div>
        </TransitionGroup>
        <div v-if="s.gc !== undefined && g.n <= s.gc" class="sweep">🧹 collecting…</div>
      </div>
    </div>
    <div class="legend">
      <span><i class="ball sm"></i> reachable</span>
      <span><i class="ball sm dead"></i> garbage</span>
      <span><i class="ball sm marked"></i> marked by GC</span>
    </div>
    <Transition name="fade" mode="out-in">
      <div class="text" :key="i" v-html="s.text"></div>
    </Transition>
    <div class="ctl">
      <button @click="stop(); i = 0">⏮</button>
      <button @click="stop(); i--" :disabled="i === 0">◀ Back</button>
      <button class="primary" @click="playing ? stop() : play()">{{ playing ? '⏸ Pause' : '▶ Play' }}</button>
      <button @click="stop(); i++" :disabled="i === steps.length - 1">Next ▶</button>
      <span class="count">{{ i + 1 }} / {{ steps.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.gc { border: 1px solid var(--vp-c-divider); border-radius: 12px; padding: 14px; margin: 20px 0; background: var(--vp-c-bg-soft); }
.gens { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 10px; }
@media (max-width: 640px) { .gens { grid-template-columns: 1fr; } }
.gen { position: relative; background: var(--vp-c-bg); border: 2px solid var(--vp-c-divider); border-radius: 10px; padding: 8px; min-height: 130px; transition: border-color .3s, box-shadow .3s; }
.gen.collecting { border-color: #f59e0b; box-shadow: 0 0 0 4px rgba(245, 158, 11, .2); }
.g-name { font-weight: 700; }
.g-sub { font-size: 11px; color: var(--vp-c-text-2); margin-bottom: 8px; }
.g-items { display: flex; flex-wrap: wrap; gap: 8px; }
.ball { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: #fff; background: #10b981; transition: all .4s; font-family: var(--vp-font-family-mono); }
.ball.dead { background: #ef4444; opacity: .75; }
.ball.marked { box-shadow: 0 0 0 3px #facc15; }
.ball.sm { width: 12px; height: 12px; display: inline-block; vertical-align: middle; }
.sweep { position: absolute; top: 8px; right: 10px; font-size: 12px; color: #f59e0b; font-weight: 600; animation: pulse 1s infinite; }
@keyframes pulse { 50% { opacity: .4; } }
.legend { display: flex; gap: 16px; font-size: 12px; color: var(--vp-c-text-2); margin: 10px 0 0; }
.text { margin-top: 10px; padding: 10px 14px; border-left: 4px solid var(--vp-c-brand-1); background: var(--vp-c-bg); border-radius: 6px; line-height: 1.6; min-height: 3.2em; }
.ctl { display: flex; gap: 6px; align-items: center; margin-top: 10px; }
.ctl button { border: 1px solid var(--vp-c-divider); background: var(--vp-c-bg); border-radius: 6px; padding: 4px 12px; cursor: pointer; }
.ctl button:disabled { opacity: .4; cursor: default; }
.ctl button.primary { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.count { font-size: 12px; color: var(--vp-c-text-2); margin-left: auto; }
.obj-enter-active, .obj-leave-active { transition: all .5s ease; }
.obj-enter-from { opacity: 0; transform: scale(.3); }
.obj-leave-to { opacity: 0; transform: scale(.3) rotate(90deg); }
.obj-move { transition: transform .5s; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
