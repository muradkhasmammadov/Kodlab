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
const palette = ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316']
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
</script>

<template>
  <div class="stepper" tabindex="0" @keydown="onKey">
    <div v-if="title" class="st-title">{{ title }}</div>

    <div class="st-grid" :class="{ 'no-mem': !showStack && !showHeap }">
      <!-- CODE -->
      <div class="st-code">
        <div class="st-label">Code</div>
        <pre><code><div
          v-for="(l, n) in lines" :key="n"
          class="ln" :class="{ active: step.line === n + 1 }"
        ><span class="no">{{ n + 1 }}</span><span v-html="highlight(l)"></span></div></code></pre>
      </div>

      <!-- MEMORY -->
      <div class="st-mem" :class="{ single: !(showStack && showHeap) }" v-if="showStack || showHeap">
        <div v-if="showStack" class="st-stack">
          <div class="st-label">Stack <small>(fast, short-lived)</small></div>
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
          <div v-if="!(step.stack || []).length" class="empty">empty</div>
        </div>

        <div v-if="showHeap" class="st-heap">
          <div class="st-label">Heap <small>(objects, managed by GC)</small></div>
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
              <div v-if="o.garbage" class="gtag">🗑 no references — garbage</div>
            </div>
          </TransitionGroup>
          <div v-if="!(step.heap || []).length" class="empty">empty</div>
        </div>
      </div>
    </div>

    <div v-if="step.output" class="st-console">
      <div class="st-label">Console</div>
      <div v-for="(o, n) in step.output" :key="n" class="out">{{ o }}</div>
      <div v-if="!step.output.length" class="out dim">(nothing printed yet)</div>
    </div>

    <Transition name="fade" mode="out-in">
      <div class="st-text" :key="i">
        <span v-if="step.badge" class="badge">{{ step.badge }}</span>
        <span v-html="step.text"></span>
      </div>
    </Transition>

    <div class="st-controls">
      <button @click="reset" title="Restart">⏮</button>
      <button @click="stop(); back()" :disabled="i === 0" title="Back (←)">◀ Back</button>
      <button class="primary" @click="toggle" title="Play / pause (space)">{{ playing ? '⏸ Pause' : '▶ Play' }}</button>
      <button @click="stop(); next()" :disabled="i === steps.length - 1" title="Next (→)">Next ▶</button>
      <div class="progress">
        <div class="bar" :style="{ width: ((i + 1) / steps.length) * 100 + '%' }"></div>
      </div>
      <span class="count">{{ i + 1 }} / {{ steps.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.stepper { container-type: inline-size; border: 1px solid var(--vp-c-divider); border-radius: 12px; padding: 14px; margin: 20px 0; background: var(--vp-c-bg-soft); outline: none; }
.stepper:focus-visible { box-shadow: 0 0 0 2px var(--vp-c-brand-1); }
.st-title { font-weight: 700; margin-bottom: 10px; }
.st-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 12px; }
.st-grid.no-mem { grid-template-columns: 1fr; }
@container (max-width: 900px) { .st-grid { grid-template-columns: 1fr; } }
@container (max-width: 420px) { .st-mem { grid-template-columns: 1fr; } }
.st-label { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--vp-c-text-2); margin-bottom: 6px; font-weight: 600; }
.st-label small { text-transform: none; letter-spacing: 0; font-weight: 400; }

.st-code pre { margin: 0; background: var(--vp-code-block-bg); border-radius: 8px; padding: 8px 0; overflow-x: auto; font-size: 13px; line-height: 1.6; }
.ln { padding: 0 12px 0 0; white-space: pre; transition: background .25s; border-left: 3px solid transparent; }
.ln.active { background: rgba(250, 204, 21, .18); border-left-color: #facc15; }
.no { display: inline-block; width: 2.4em; text-align: right; margin-right: 12px; color: var(--vp-c-text-3); user-select: none; }
.st-code :deep(.kw) { color: #c678dd; }
.st-code :deep(.str) { color: #98c379; }
.st-code :deep(.num) { color: #d19a66; }
.st-code :deep(.cm) { color: #7f848e; font-style: italic; }
html:not(.dark) .st-code :deep(.kw) { color: #a626a4; }
html:not(.dark) .st-code :deep(.str) { color: #50a14f; }
html:not(.dark) .st-code :deep(.num) { color: #986801; }

.st-mem { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.st-mem.single { grid-template-columns: 1fr; }
.st-stack, .st-heap { background: var(--vp-c-bg); border-radius: 8px; padding: 8px; min-height: 120px; }
.frame { border: 1px dashed var(--vp-c-divider); border-radius: 6px; padding: 6px; margin-bottom: 6px; }
.frame-name { font-family: var(--vp-font-family-mono); font-size: 12px; color: var(--vp-c-text-2); margin-bottom: 4px; }
.var, .field { display: flex; align-items: center; gap: 6px; font-family: var(--vp-font-family-mono); font-size: 12.5px; padding: 3px 4px; border-radius: 4px; flex-wrap: wrap; }
.vtype { color: var(--vp-c-text-3); }
.vname, .fname { font-weight: 600; }
.vval { margin-left: auto; color: #fff; padding: 1px 7px; border-radius: 10px; font-size: 12px; }
.vval.plain { color: var(--vp-c-text-1); background: var(--vp-c-default-soft); }
.fval { margin-left: auto; }
.heap-items { display: flex; flex-direction: column; gap: 8px; }
.obj { border: 2px solid; border-radius: 8px; overflow: hidden; transition: opacity .4s, filter .4s; }
.obj-head { color: #fff; font-family: var(--vp-font-family-mono); font-size: 12px; padding: 2px 8px; display: flex; justify-content: space-between; }
.otype { opacity: .9; }
.obj.garbage { opacity: .45; filter: grayscale(1); }
.gtag { font-size: 11px; padding: 2px 8px; color: var(--vp-c-text-2); }
.empty { color: var(--vp-c-text-3); font-size: 12px; font-style: italic; }

.flash { animation: flash 1s ease; }
@keyframes flash { 0% { background: rgba(250, 204, 21, .55); transform: scale(1.03); } 100% { background: transparent; transform: scale(1); } }

.st-console { margin-top: 10px; background: #0d1117; color: #e6edf3; border-radius: 8px; padding: 8px 12px; font-family: var(--vp-font-family-mono); font-size: 13px; }
.st-console .st-label { color: #8b949e; }
.out.dim { color: #6e7681; }

.st-text { margin-top: 12px; padding: 10px 14px; border-left: 4px solid var(--vp-c-brand-1); background: var(--vp-c-bg); border-radius: 6px; line-height: 1.6; min-height: 3.2em; }
.badge { display: inline-block; background: var(--vp-c-brand-soft); color: var(--vp-c-brand-1); font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 10px; margin-right: 8px; }

.st-controls { display: flex; align-items: center; gap: 6px; margin-top: 12px; flex-wrap: wrap; }
.st-controls button { border: 1px solid var(--vp-c-divider); background: var(--vp-c-bg); border-radius: 6px; padding: 4px 12px; font-size: 14px; cursor: pointer; }
.st-controls button:hover:not(:disabled) { border-color: var(--vp-c-brand-1); }
.st-controls button:disabled { opacity: .4; cursor: default; }
.st-controls button.primary { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.progress { flex: 1; min-width: 80px; height: 6px; background: var(--vp-c-default-soft); border-radius: 3px; overflow: hidden; }
.bar { height: 100%; background: var(--vp-c-brand-1); transition: width .35s; }
.count { font-size: 12px; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }

.pop-enter-active, .pop-leave-active { transition: all .35s ease; }
.pop-enter-from { opacity: 0; transform: translateY(-8px) scale(.95); }
.pop-leave-to { opacity: 0; transform: translateX(12px); }
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
