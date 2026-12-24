<script setup>
/**
 * Stepper — walk through C# code one step at a time and watch memory change.
 *
 * Props:
 *   code   : string  — the C# code shown on the left
 *   steps  : array   — one object per step:
 *     {
 *       line:   number            // 1-based line to highlight (0 = none)
 *       text:   string            // plain-English explanation (simple HTML allowed)
 *       stack:  [{ frame, vars: [{ name, type?, value?, ref? }] }]
 *       heap:   [{ id, type, fields?: [{ name, value?, ref? }], value?, garbage? }]
 *       output: [string]          // console lines printed so far
 *       badge:  string            // small status label, e.g. "Thread: free"
 *     }
 *   title  : optional heading
 *   showStack / showHeap : hide a panel when a lesson doesn't need it
 */
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { t, useLang } from '../i18n'
import { useSwipe } from '../swipe'
import { useWatched } from '../progress'
const { lang } = useLang()
const u = computed(() => t[lang.value].ui)

const props = defineProps({
  code: { type: String, required: true },
  steps: { type: Array, required: true },
  title: { type: String, default: '' },
  showStack: { type: Boolean, default: true },
  showHeap: { type: Boolean, default: true },
  speed: { type: Number, default: 2200 }
})

const i = ref(0)
const playing = ref(false)
let timer = null

const step = computed(() => props.steps[i.value] || {})
const prev = computed(() => (i.value > 0 ? props.steps[i.value - 1] : null))
const lines = computed(() => props.code.replace(/\n$/, '').split('\n'))

// Colour per heap object, so a reference and the object it points to match.
const palette = ['#d7f27d', '#c6b5f5', '#f4c69c', '#a3cdf3', '#a5e5c8', '#f3aabd', '#e9de8f', '#b9c0cc']
const colorOf = (id) => {
  const ids = []
  for (const s of props.steps) for (const o of s.heap || []) if (!ids.includes(o.id)) ids.push(o.id)
  const k = ids.indexOf(id)
  return palette[(k < 0 ? 0 : k) % palette.length]
}

// Which things changed since the previous step? Those get a "flash" animation.
const keyOfVar = (f, v) => `${f}.${v.name}`
const prevVars = computed(() => {
  const m = {}
  for (const f of prev.value?.stack || []) for (const v of f.vars || []) m[keyOfVar(f.frame, v)] = JSON.stringify(v)
  return m
})
const prevHeap = computed(() => {
  const m = {}
  for (const o of prev.value?.heap || []) m[o.id] = JSON.stringify(o)
  return m
})
const varChanged = (f, v) => prev.value && prevVars.value[keyOfVar(f, v)] !== JSON.stringify(v)
const objChanged = (o) => prev.value && prevHeap.value[o.id] !== JSON.stringify(o)

const go = (n) => { i.value = Math.max(0, Math.min(props.steps.length - 1, n)) }
const next = () => go(i.value + 1)
const back = () => go(i.value - 1)
const reset = () => { stop(); go(0) }
const stop = () => { playing.value = false; clearInterval(timer) }
const play = () => {
  if (i.value >= props.steps.length - 1) go(0)
  playing.value = true
  timer = setInterval(() => {
    if (i.value >= props.steps.length - 1) stop()
    else next()
  }, props.speed)
}
const toggle = () => (playing.value ? stop() : play())
const swipe = useSwipe(() => { stop(); next() }, () => { stop(); back() })
onBeforeUnmount(stop)

const onKey = (e) => {
  if (e.key === 'ArrowRight') { e.preventDefault(); stop(); next() }
  if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); back() }
  if (e.key === ' ') { e.preventDefault(); toggle() }
}

// Light-weight C# syntax colouring (keeps the component dependency-free).
const KW = /\b(abstract|as|async|await|base|bool|break|byte|case|catch|char|class|const|continue|decimal|default|delegate|do|double|else|enum|event|false|finally|float|for|foreach|get|if|in|int|interface|internal|is|long|namespace|new|null|object|out|override|params|private|protected|public|readonly|record|ref|return|sealed|set|short|static|string|struct|switch|this|throw|true|try|typeof|uint|using|var|virtual|void|while|yield|Task|List|Console|IEnumerable)\b/g
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const highlight = (src) => {
  const out = []
  // split into strings, comments, and the rest
  const re = /("(?:[^"\\]|\\.)*"|\/\/.*$)/g
  let last = 0, m
  while ((m = re.exec(src))) {
    out.push(esc(src.slice(last, m.index)).replace(KW, '<span class="kw">$1</span>').replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num">$1</span>'))
    out.push(`<span class="${m[0].startsWith('//') ? 'cm' : 'str'}">${esc(m[0])}</span>`)
    last = m.index + m[0].length
  }
  out.push(esc(src.slice(last)).replace(KW, '<span class="kw">$1</span>').replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num">$1</span>'))
  return out.join('') || '&nbsp;'
}

watch(() => props.steps, () => go(0))
useWatched(() => i.value, () => props.steps.length - 1)
</script>

<template>
  <div class="stepper" tabindex="0" @keydown="onKey" @touchstart.passive="swipe.onTouchstart" @touchend.passive="swipe.onTouchend">
    <div v-if="title" class="st-title">{{ title }}</div>

    <div class="st-grid" :class="{ 'no-mem': !showStack && !showHeap }">
      <!-- CODE -->
      <div class="st-code">
        <div class="st-label">{{ u.code }}</div>
        <pre><code><div
          v-for="(l, n) in lines" :key="n"
          class="ln" :class="{ active: step.line === n + 1 }"
        ><span class="no">{{ n + 1 }}</span><span v-html="highlight(l)"></span></div></code></pre>
      </div>

      <!-- MEMORY -->
      <div class="st-mem" :class="{ single: !(showStack && showHeap) }" v-if="showStack || showHeap">
        <div v-if="showStack" class="st-stack">
          <div class="st-label">{{ u.stack }}</div>
          <TransitionGroup name="pop" tag="div">
            <div v-for="f in [...(step.stack || [])].reverse()" :key="f.frame" class="frame">
              <div class="frame-name">{{ f.frame }}()</div>
              <TransitionGroup name="pop" tag="div">
                <div v-for="v in f.vars" :key="v.name" class="var" :class="{ flash: varChanged(f.frame, v) }">
                  <span class="vtype" v-if="v.type">{{ v.type }}</span>
                  <span class="vname">{{ v.name }}</span>
                  <span class="vval" v-if="v.ref" :style="{ background: colorOf(v.ref) }">→ {{ v.ref }}</span>
                  <span class="vval plain" v-else>{{ v.value ?? '?' }}</span>
                </div>
              </TransitionGroup>
            </div>
          </TransitionGroup>
          <div v-if="!(step.stack || []).length" class="empty">{{ u.empty }}</div>
        </div>

        <div v-if="showHeap" class="st-heap">
          <div class="st-label">{{ u.heap }}</div>
          <TransitionGroup name="pop" tag="div" class="heap-items">
            <div
              v-for="o in step.heap || []" :key="o.id"
              class="obj" :class="{ flash: objChanged(o), garbage: o.garbage }"
              :style="{ borderColor: colorOf(o.id) }"
            >
              <div class="obj-head" :style="{ background: colorOf(o.id) }">
                <span>{{ o.id }}</span><span class="otype">{{ o.type }}</span>
              </div>
              <div v-if="o.value !== undefined" class="field"><span class="fval">{{ o.value }}</span></div>
              <div v-for="fl in o.fields || []" :key="fl.name" class="field">
                <span class="fname">{{ fl.name }}</span>
                <span class="vval" v-if="fl.ref" :style="{ background: colorOf(fl.ref) }">→ {{ fl.ref }}</span>
                <span class="fval" v-else>{{ fl.value }}</span>
              </div>
              <div v-if="o.garbage" class="gtag">{{ u.noRefs }}</div>
            </div>
          </TransitionGroup>
          <div v-if="!(step.heap || []).length" class="empty">{{ u.empty }}</div>
        </div>
      </div>
    </div>

    <div v-if="step.output" class="st-console">
      <div class="st-label">{{ u.console }}</div>
      <div v-for="(o, n) in step.output" :key="n" class="out">{{ o }}</div>
      <div v-if="!step.output.length" class="out dim">{{ u.nothing }}</div>
    </div>

    <Transition name="fade" mode="out-in">
      <div class="st-text" :key="i">
        <span v-if="step.badge" class="badge">{{ step.badge }}</span>
        <span v-html="step.text"></span>
      </div>
    </Transition>

    <div class="st-controls">
      <button class="ghost" @click="reset" :title="u.restart" :aria-label="u.restart">↺</button>
      <button @click="stop(); back()" :disabled="i === 0" title="Back (←)" :aria-label="u.back" class="ghost nav"><span class="full">{{ u.back }}</span><span class="short" aria-hidden="true">←</span></button>
      <button class="primary" @click="toggle" title="Play / pause (space)">{{ playing ? u.pause : u.play }}</button>
      <button @click="stop(); next()" :disabled="i === steps.length - 1" title="Next (→)" :aria-label="u.next" class="ghost nav"><span class="full">{{ u.next }}</span><span class="short" aria-hidden="true">→</span></button>
      <div class="progress">
        <div class="bar" :style="{ width: ((i + 1) / steps.length) * 100 + '%' }"></div>
      </div>
      <span class="count">{{ i + 1 }} / {{ steps.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.stepper { container-type: inline-size; position: relative; margin: 28px 0; padding: 26px; border-radius: 28px; color: #e9e7f2; outline: none;
  background-color: var(--k-panel);
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 34px 34px; box-shadow: 0 30px 60px -36px rgba(23, 21, 31, .6); }
.stepper:focus-visible { box-shadow: 0 0 0 3px var(--k-lime); }
.st-title { font-family: var(--k-mono); font-size: 13px; letter-spacing: .2em; text-transform: uppercase; color: #d9d6e4; margin-bottom: 18px; display: flex; align-items: center; gap: 12px; }
.st-title::before { content: ''; width: 10px; height: 10px; border-radius: 50%; background: var(--k-lime-dot); box-shadow: 0 0 0 4px rgba(155,219,77,.18); }
.st-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 14px; }
.st-grid.no-mem { grid-template-columns: 1fr; }
@container (max-width: 900px) { .st-grid { grid-template-columns: 1fr; } }
@container (max-width: 420px) { .st-mem { grid-template-columns: 1fr !important; } }
.st-label { font-family: var(--k-mono); font-size: 11.5px; letter-spacing: .22em; text-transform: uppercase; color: #8e8a9e; margin-bottom: 10px; }

.st-code pre { margin: 0; border-radius: 18px; background: rgba(215, 242, 125, .06); border: 1px solid rgba(215, 242, 125, .12); padding: 10px 0; overflow-x: auto; font-family: var(--k-mono); font-size: 13.5px; line-height: 1.95; color: #e9e7f2; }
.ln { padding: 0 14px 0 0; white-space: pre; transition: background .3s, border-color .3s; border-left: 3px solid transparent; }
.ln.active { background: rgba(215, 242, 125, .14); border-left-color: var(--k-lime); }
.no { display: inline-block; width: 2.4em; text-align: right; margin-right: 14px; color: #6d6a7a; user-select: none; }
.st-code :deep(.kw) { color: #b9b4cc; }
.st-code :deep(.str) { color: #f2e3a6; }
.st-code :deep(.num) { color: #f2e3a6; }
.st-code :deep(.cm) { color: #77738a; font-style: italic; }

.st-mem { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.st-mem.single { grid-template-columns: 1fr; }
.st-stack, .st-heap { border-radius: 18px; border: 1px solid rgba(255,255,255,.07); background: rgba(255,255,255,.025); padding: 14px; min-height: 130px; }
.frame { border: 1px dashed rgba(255,255,255,.14); border-radius: 14px; padding: 10px; margin-bottom: 8px; }
.frame-name { font-family: var(--k-mono); font-size: 12px; color: #8e8a9e; margin-bottom: 6px; }
.var, .field { display: flex; align-items: center; gap: 8px; font-family: var(--k-mono); font-size: 13px; padding: 5px 6px; border-radius: 8px; flex-wrap: wrap; }
.vtype { color: #8e8a9e; }
.vname, .fname { font-weight: 600; color: #f1f0f6; }
.vval { margin-left: auto; color: var(--k-ink); padding: 1px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.vval.plain { color: #e9e7f2; background: rgba(255,255,255,.08); font-weight: 500; }
.fval { margin-left: auto; color: #d9d6e4; }
.heap-items { display: flex; flex-direction: column; gap: 10px; }
.obj { border: 1.5px solid; border-radius: 14px; overflow: hidden; background: rgba(215,242,125,.05); transition: opacity .4s, filter .4s; }
.obj-head { color: var(--k-ink); font-family: var(--k-mono); font-size: 12px; font-weight: 600; padding: 4px 10px; display: flex; justify-content: space-between; }
.obj.garbage { opacity: .4; filter: grayscale(1); }
.gtag { font-family: var(--k-mono); font-size: 11px; letter-spacing: .08em; padding: 3px 10px 6px; color: #a9a5b8; }
.empty { color: #6d6a7a; font-family: var(--k-mono); font-size: 12px; }
.flash { animation: flash 1s ease; }
@keyframes flash { 0% { box-shadow: 0 0 0 4px rgba(215,242,125,.35); } 100% { box-shadow: 0 0 0 0 rgba(215,242,125,0); } }

.st-console { margin-top: 12px; border-radius: 18px; border: 1px solid rgba(255,255,255,.07); background: rgba(0,0,0,.25); padding: 12px 16px; font-family: var(--k-mono); font-size: 13px; color: var(--k-lime); }
.out.dim { color: #6d6a7a; }

.st-text { margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,.08); color: #e4e2ec; font-size: 16.5px; line-height: 1.65; min-height: 3.3em; }
.st-text :deep(code) { background: rgba(255,255,255,.08); color: #fff; padding: 1px 6px; border-radius: 6px; font-size: .88em; }
.st-text :deep(b) { color: #fff; }
.st-text :deep(a) { color: var(--k-lime); }
.badge { display: inline-block; font-family: var(--k-mono); font-size: 11.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--k-lime); border: 1px solid rgba(215,242,125,.35); padding: 2px 10px; border-radius: 999px; margin-right: 10px; }

.st-controls { display: flex; align-items: center; gap: 8px; margin-top: 16px; flex-wrap: wrap; }
.st-controls button { font-family: var(--k-sans); font-size: 14.5px; font-weight: 600; border-radius: 999px; padding: 9px 18px; min-height: 40px; cursor: pointer; transition: border-color .2s, background .2s, transform .12s; }
.st-controls button:active:not(:disabled) { transform: scale(.94); }
.st-controls .short { display: none; }
.st-controls button.ghost { border: 1px solid rgba(255,255,255,.16); background: transparent; color: #e9e7f2; }
@media (hover: hover) { .st-controls button.ghost:hover:not(:disabled) { border-color: rgba(255,255,255,.4); } }
.st-controls button:disabled { opacity: .35; cursor: default; }
.st-controls button.primary { background: var(--k-lime); color: var(--k-ink); border: 1px solid var(--k-lime); min-width: 84px; }
.progress { flex: 1; min-width: 80px; height: 4px; background: rgba(255,255,255,.1); border-radius: 2px; overflow: hidden; }
.bar { height: 100%; background: var(--k-lime); transition: width .35s; }
.count { font-family: var(--k-mono); font-size: 12px; color: #8e8a9e; font-variant-numeric: tabular-nums; }

/* Phones: explanation right under the code, memory below it, and a floating control
   bar that stays at the bottom of the screen while the animation is in view. */
@media (max-width: 767px) {
  .stepper { display: flex; flex-direction: column; padding: 18px 16px; border-radius: 24px; margin: 22px -8px; }
  .st-title { order: 0; font-size: 12px; margin-bottom: 14px; }
  .st-grid { display: contents; }
  .st-code { order: 1; }
  .st-text { order: 2; margin-top: 12px; padding-top: 12px; font-size: 16px; min-height: 0; }
  .st-mem { order: 3; margin-top: 14px; }
  .st-console { order: 4; }
  .st-code pre { font-size: 12.5px; line-height: 1.85; overscroll-behavior-x: contain; }
  .st-stack, .st-heap { min-height: 0; }
  .st-controls { order: 5; position: sticky; bottom: calc(12px + env(safe-area-inset-bottom)); z-index: 6; flex-wrap: nowrap; gap: 6px;
    margin: 16px -6px 0; padding: 7px; border-radius: 999px; background: rgba(28, 26, 36, .88);
    -webkit-backdrop-filter: blur(14px) saturate(1.4); backdrop-filter: blur(14px) saturate(1.4);
    border: 1px solid rgba(255,255,255,.1); box-shadow: 0 14px 30px -12px rgba(0,0,0,.6); }
  .st-controls button { min-height: 44px; min-width: 44px; padding: 0 12px; display: inline-flex; align-items: center; justify-content: center; }
  .st-controls button.nav { padding: 0; width: 44px; }
  .st-controls button.nav .full { display: none; }
  .st-controls .short { display: inline; font-size: 17px; }
  .st-controls button.primary { flex: 1; }
  .progress { position: absolute; left: 22px; right: 22px; bottom: 2px; height: 2px; min-width: 0; background: transparent; }
  .count { padding: 0 8px 0 4px; }
}

.pop-enter-active, .pop-leave-active { transition: all .35s ease; }
.pop-enter-from { opacity: 0; transform: translateY(-6px); }
.pop-leave-to { opacity: 0; transform: translateX(10px); }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
