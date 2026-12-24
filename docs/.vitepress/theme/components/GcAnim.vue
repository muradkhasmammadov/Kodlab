<script setup>
/**
 * GcAnim — the .NET garbage collector's generations (Gen 0 → Gen 1 → Gen 2), step by step.
 * Objects are circles. Green = still reachable from a root. Red = garbage.
 */
import { ref, computed, onBeforeUnmount } from 'vue'
import { t as i18n, useLang } from '../i18n'
import { useSwipe } from '../swipe'
import { useWatched } from '../progress'
const { lang } = useLang()
const u = computed(() => i18n[lang.value].ui)

// o(id, reachable)
const o = (id, live = true) => ({ id, live })

const steps = [
  { text: { en: 'The program starts. The <b>managed heap</b> is empty. New objects are always born in <b>Generation 0</b>.', az: 'Proqram başlayır. <b>İdarə olunan heap</b> boşdur. Yeni object-lər həmişə <b>Generation 0</b>-da yaranır.' }, g0: [], g1: [], g2: [] },
  { text: { en: 'The program creates objects with <code>new</code>. Each one is placed in <b>Gen 0</b>. Allocation is extremely fast: the runtime just moves a pointer forward.', az: 'Proqram <code>new</code> ilə object-lər yaradır. Hər biri <b>Gen 0</b>-a yerləşdirilir. Allocation çox sürətlidir: runtime sadəcə pointer-i irəli çəkir.' }, g0: [o('A'), o('B'), o('C'), o('D'), o('E')], g1: [], g2: [] },
  { text: { en: 'Time passes. Some objects are no longer used: no variable points to them any more (<b>B</b>, <b>D</b>). They turn red: they are <b>garbage</b>. Nothing is freed yet.', az: 'Vaxt keçir. Bəzi object-lər artıq istifadə olunmur: heç bir variable onlara işarə etmir (<b>B</b>, <b>D</b>). Onlar qırmızı olur: bu, <b>garbage-dir</b>. Hələ heç nə azad edilməyib.' }, g0: [o('A'), o('B', false), o('C'), o('D', false), o('E')], g1: [], g2: [] },
  { text: { en: '<b>Gen 0 is full → a Gen 0 collection starts.</b> The GC starts from the <b>roots</b> (local variables, static fields…) and <i>marks</i> every object it can reach.', az: '<b>Gen 0 doldu → Gen 0 collection-ı başlayır.</b> GC <b>köklərdən</b> (lokal variable-lar, static field-lər…) başlayır və çata bildiyi hər object-i <i>işarələyir</i>.' }, g0: [o('A'), o('B', false), o('C'), o('D', false), o('E')], g1: [], g2: [], gc: 0, mark: true },
  { text: { en: '<b>Sweep &amp; compact:</b> the garbage is removed and the <b>survivors are promoted to Gen 1</b>. Gen 0 is empty again, ready for new objects.', az: '<b>Təmizləmə və sıxlaşdırma:</b> garbage silinir, <b>sağ qalanlar Gen 1-ə keçirilir</b>. Gen 0 yenidən boşdur və yeni object-lərə hazırdır.' }, g0: [], g1: [o('A'), o('C'), o('E')], g2: [] },
  { text: { en: 'The program keeps going. New objects arrive in Gen 0 (<b>F, G, H</b>). Most of them die young (<b>F</b>, <b>H</b>). This is the key idea: <b>most objects die young</b>.', az: 'Proqram davam edir. Gen 0-a yeni object-lər gəlir (<b>F, G, H</b>). Onların çoxu gənc ölür (<b>F</b>, <b>H</b>). Əsas ideya budur: <b>object-lərin çoxu gənc ölür</b>.' }, g0: [o('F', false), o('G'), o('H', false)], g1: [o('A'), o('C', false), o('E')], g2: [] },
  { text: { en: '<b>A Gen 1 collection</b> (this also collects Gen 0). Gen 1 survivors move to <b>Gen 2</b>, and Gen 0 survivors move to Gen 1.', az: '<b>Gen 1 collection-ı</b> (bu, Gen 0-ı da yığır). Gen 1-in sağ qalanları <b>Gen 2</b>-yə, Gen 0-ın sağ qalanları isə Gen 1-ə keçir.' }, g0: [o('F', false), o('G'), o('H', false)], g1: [o('A'), o('C', false), o('E')], g2: [], gc: 1, mark: true },
  { text: { en: 'Result: <b>A</b> and <b>E</b> are long-lived and now sit in <b>Gen 2</b>. Gen 2 is collected <b>rarely</b> because checking it is expensive, and its objects usually stay alive anyway (caches, app settings…).', az: 'Nəticə: <b>A</b> və <b>E</b> uzunömürlüdür və indi <b>Gen 2</b>-dədir. Gen 2 <b>nadir hallarda</b> yığılır, çünki onu yoxlamaq bahalıdır və onun object-ləri adətən onsuz da yaşayır (cache-lər, tətbiq ayarları…).' }, g0: [], g1: [o('G')], g2: [o('A'), o('E')] },
  { text: { en: '<b>Why generations?</b> Checking only the small, young Gen 0 is <b>cheap</b>, and it frees most of the garbage. That keeps your app fast. Big objects (≥ 85 KB) go straight to a separate <b>Large Object Heap</b>.', az: '<b>Niyə nəsillər?</b> Yalnız kiçik, gənc Gen 0-ı yoxlamaq <b>ucuzdur</b> və garbage-in çoxunu azad edir. Bu, tətbiqi sürətli saxlayır. Böyük object-lər (≥ 85 KB) birbaşa ayrıca <b>Large Object Heap</b>-ə gedir.' }, g0: [], g1: [o('G')], g2: [o('A'), o('E')] }
]

const i = ref(0)
const s = computed(() => steps[i.value])
const playing = ref(false)
let t = null
const stop = () => { playing.value = false; clearInterval(t) }
const swipe = useSwipe(() => { stop(); if (i.value < steps.length - 1) i.value++ }, () => { stop(); if (i.value > 0) i.value-- })
const play = () => {
  if (i.value >= steps.length - 1) i.value = 0
  playing.value = true
  t = setInterval(() => (i.value >= steps.length - 1 ? stop() : i.value++), 2800)
}
onBeforeUnmount(stop)
const gens = computed(() => [
  { name: 'Gen 0', sub: u.value.gc.gen0, items: s.value.g0, n: 0 },
  { name: 'Gen 1', sub: u.value.gc.gen1, items: s.value.g1, n: 1 },
  { name: 'Gen 2', sub: u.value.gc.gen2, items: s.value.g2, n: 2 }
])
useWatched(() => i.value, () => steps.length - 1)
</script>

<template>
  <div class="gc" @touchstart.passive="swipe.onTouchstart" @touchend.passive="swipe.onTouchend">
    <div class="gens">
      <div v-for="g in gens" :key="g.name" class="gen" :class="{ collecting: s.gc !== undefined && g.n <= s.gc }">
        <div class="g-name">{{ g.name }}</div>
        <div class="g-sub">{{ g.sub }}</div>
        <TransitionGroup name="obj" tag="div" class="g-items">
          <div v-for="x in g.items" :key="x.id" class="ball" :class="{ dead: !x.live, marked: s.mark && x.live }">
            {{ x.id }}
          </div>
        </TransitionGroup>
        <div v-if="s.gc !== undefined && g.n <= s.gc" class="sweep">{{ u.gc.collecting }}</div>
      </div>
    </div>
    <div class="legend">
      <span><i class="ball sm"></i> {{ u.gc.reachable }}</span>
      <span><i class="ball sm dead"></i> {{ u.gc.garbage }}</span>
      <span><i class="ball sm marked"></i> {{ u.gc.marked }}</span>
    </div>
    <Transition name="fade" mode="out-in">
      <div class="text" :key="i" v-html="s.text[lang]"></div>
    </Transition>
    <div class="ctl">
      <button @click="stop(); i = 0" aria-label="Restart">↺</button>
      <button @click="stop(); i--" :disabled="i === 0">{{ u.back }}</button>
      <button class="primary" @click="playing ? stop() : play()">{{ playing ? u.pause : u.play }}</button>
      <button @click="stop(); i++" :disabled="i === steps.length - 1">{{ u.next }}</button>
      <span class="count">{{ i + 1 }} / {{ steps.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.gc { position: relative; margin: 28px 0; padding: 26px; border-radius: 28px; color: #e9e7f2;
  background-color: var(--k-panel);
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 34px 34px; box-shadow: 0 30px 60px -36px rgba(23, 21, 31, .6); }
.gens { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 12px; }
@media (max-width: 640px) { .gens { grid-template-columns: 1fr; } }
.gen { position: relative; border-radius: 18px; border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.025); padding: 14px; min-height: 140px; transition: border-color .3s, background .3s; }
.gen.collecting { border-color: var(--k-lime); background: rgba(215,242,125,.06); }
.g-name { font-weight: 700; color: #fff; }
.g-sub { font-family: var(--k-mono); font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: #8e8a9e; margin: 4px 0 12px; }
.g-items { display: flex; flex-wrap: wrap; gap: 8px; }
.ball { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: var(--k-ink); background: var(--k-lime); transition: all .4s; font-family: var(--k-mono); }
.ball.dead { background: transparent; color: #f3aabd; border: 1.5px dashed #f3aabd; }
.ball.marked { box-shadow: 0 0 0 3px var(--k-panel), 0 0 0 5px #fff; }
.ball.sm { width: 12px; height: 12px; display: inline-block; vertical-align: middle; }
.ball.sm.dead { width: 10px; height: 10px; }
.sweep { position: absolute; top: 14px; right: 14px; font-family: var(--k-mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--k-lime); animation: pulse 1s infinite; }
@keyframes pulse { 50% { opacity: .4; } }
.legend { display: flex; gap: 18px; flex-wrap: wrap; font-family: var(--k-mono); font-size: 11.5px; letter-spacing: .08em; color: #a9a5b8; margin: 14px 0 0; }
.text { margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,.08); color: #e4e2ec; font-size: 16.5px; line-height: 1.65; min-height: 3.3em; }
.text :deep(b) { color: #fff; }
.text :deep(code) { background: rgba(255,255,255,.08); color: #fff; padding: 1px 6px; border-radius: 6px; font-size: .88em; }
.ctl { display: flex; gap: 8px; align-items: center; margin-top: 16px; flex-wrap: wrap; }
.ctl button { font-family: var(--k-sans); font-size: 14.5px; font-weight: 600; border-radius: 999px; padding: 9px 18px; cursor: pointer; border: 1px solid rgba(255,255,255,.16); background: transparent; color: #e9e7f2; }
@media (hover: hover) { .ctl button:hover:not(:disabled) { border-color: rgba(255,255,255,.4); } }
.ctl button { min-height: 40px; transition: border-color .2s, background .2s, transform .12s; }
.ctl button:active:not(:disabled) { transform: scale(.94); }
@media (max-width: 767px) {
  .gc { padding: 18px 16px; border-radius: 24px; margin: 22px -8px; }
  .ctl button { min-height: 44px; min-width: 44px; padding: 0 16px; }
}

.ctl button:disabled { opacity: .35; cursor: default; }
.ctl button.primary { background: var(--k-lime); color: var(--k-ink); border-color: var(--k-lime); min-width: 84px; }
.count { font-family: var(--k-mono); font-size: 12px; color: #8e8a9e; margin-left: auto; }
.obj-enter-active, .obj-leave-active { transition: all .5s ease; }
.obj-enter-from { opacity: 0; transform: scale(.3); }
.obj-leave-to { opacity: 0; transform: scale(.3); }
.obj-move { transition: transform .5s; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
