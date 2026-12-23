<script setup>
// "Visual lab" on the home page: three small looping animations (Memory / Async / LINQ).
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import { t, useLang } from '../i18n'

const { lang, href } = useLang()

const scenes = {
  memory: {
    tab: { en: 'Memory', az: 'Yaddaş' },
    link: '/memory/value-vs-reference',
    blurb: {
      en: 'A reference is an address. Copying it does not clone the object — both variables still point to the same place.',
      az: 'Reference bir ünvandır. Onu kopyalamaq object-i klonlamır — hər iki variable eyni yerə işarə edir.'
    },
    left: 'Stack', right: 'Heap',
    rows: [
      { label: 'int x', value: '10', at: 1 },
      { label: 'List<int> a', arrow: true, at: 2 },
      { label: 'List<int> b', arrow: true, at: 4 }
    ],
    boxes: [{ title: 'List<int>', body: '{ 1, 2, 3 }', at: 3 }],
    pill: { text: { en: 'One object, two references', az: 'Bir obyekt, iki istinad' }, at: 5 },
    caption: { en: 'Copy the reference, not the object', az: 'Object-i yox, reference-i kopyala' },
    notes: {
      en: ['The method starts with an empty stack frame.', 'int x = 10 — the value sits right inside the stack slot.', 'var a = new List<int>() — a gets an address…', '…and the list itself is created on the heap.', 'var b = a — only the address is copied.', 'The stack holds the reference. The object lives on the heap.'],
      az: ['Method boş stack frame ilə başlayır.', 'int x = 10 — dəyər birbaşa stack yuvasında durur.', 'var a = new List<int>() — a bir ünvan alır…', '…siyahının özü isə heap-də yaradılır.', 'var b = a — yalnız ünvan kopyalanır.', 'Stack reference-i saxlayır. Object heap-də yaşayır.']
    }
  },
  async: {
    tab: { en: 'Async', az: 'Async' },
    link: '/async/async-await',
    blurb: {
      en: 'await does not block. While the network works, the thread is handed back and serves other requests.',
      az: 'await bloklamır. Şəbəkə işləyərkən thread geri qaytarılır və başqa sorğulara xidmət edir.'
    },
    left: 'Thread', right: 'Network',
    rows: [
      { label: 'GetPageAsync()', value: 'start', at: 1 },
      { label: 'await http.GetAsync', value: 'yield', at: 2 },
      { label: 'other request', value: 'served', at: 3 },
      { label: 'resume after await', value: 'done', at: 5 }
    ],
    boxes: [{ title: 'HTTP request', body: 'in flight · no thread used', at: 2, until: 5, progress: true }],
    pill: { text: { en: 'Thread free while waiting', az: 'Gözləmə zamanı thread azaddır' }, at: 4 },
    caption: { en: 'Await releases the thread', az: 'await thread-i azad edir' },
    notes: {
      en: ['A request arrives on a thread-pool thread.', 'The method runs normally until its first await.', 'The request is sent and the method pauses. No thread waits for the network.', 'The same thread is free to serve someone else.', 'Still waiting… and still nobody is blocked.', 'The response arrives and the method continues right after await.'],
      az: ['Request thread-pool thread-inə gəlir.', 'Method ilk await-ə qədər adi qaydada işləyir.', 'Request göndərilir və method dayanır. Heç bir thread şəbəkəni gözləmir.', 'Eyni thread başqasına xidmət etmək üçün azaddır.', 'Hələ gözləyir… və heç kim bloklanmayıb.', 'Cavab gəlir və method await-dən sonra davam edir.']
    }
  },
  linq: {
    tab: { en: 'LINQ', az: 'LINQ' },
    link: '/linq/deferred-execution',
    blurb: {
      en: 'A LINQ query is a recipe. Nothing runs until you loop — then each item travels through the whole pipeline, one at a time.',
      az: 'LINQ query-si bir reseptdir. Dövr başlayana qədər heç nə işləmir — sonra hər element bütün pipeline-dan bir-bir keçir.'
    },
    left: 'Pipeline', right: 'Output',
    rows: [
      { label: 'Where 1', value: 'odd · skip', at: 1 },
      { label: 'Where 2', value: 'even · keep', at: 2 },
      { label: 'Select 2', value: '→ 20', at: 3 },
      { label: 'Where 3 · 4', value: 'skip · keep', at: 4 },
      { label: 'Select 4', value: '→ 40', at: 5 }
    ],
    boxes: [{ title: 'foreach got', body: '20', at: 3 }, { title: 'foreach got', body: '40', at: 5 }],
    pill: { text: { en: 'One item at a time', az: 'Bir dəfəyə bir element' }, at: 5 },
    caption: { en: 'Nothing runs until you ask', az: 'Soruşana qədər heç nə işləmir' },
    notes: {
      en: ['The query is built. Nothing has run yet.', 'foreach pulls the first item: 1 is odd, so Where drops it.', '2 is even — Where passes it on…', '…Select turns it into 20, and the loop gets it straight away.', 'Back for more: 3 is dropped, 4 is kept.', 'The source is empty. Every item went through the whole pipeline alone.'],
      az: ['Query quruldu. Hələ heç nə işləməyib.', 'foreach ilk elementi çəkir: 1 təkdir, Where onu atır.', '2 cütdür — Where onu ötürür…', '…Select onu 20-yə çevirir və dövr onu dərhal alır.', 'Növbəti: 3 atılır, 4 saxlanılır.', 'Mənbə boşdur. Hər element pipeline-dan tək keçdi.']
    }
  }
}
const keys = Object.keys(scenes)
const current = ref('memory')
const scene = computed(() => scenes[current.value])
const phase = ref(0)
const last = 5
let timer = null

function start() {
  clearInterval(timer)
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase.value = last; return }
  phase.value = 0
  timer = setInterval(() => { if (phase.value >= last) clearInterval(timer); else phase.value++ }, 1300)
}
watch(current, start)
onMounted(start)
onBeforeUnmount(() => clearInterval(timer))
const shown = (x) => phase.value >= x.at && (x.until === undefined || phase.value < x.until)
</script>

<template>
  <div class="lab">
    <div class="lab-text">
      <div class="k-eyebrow">{{ t[lang].lab.eyebrow }}</div>
      <h2 class="k-h2 lab-h2">{{ t[lang].lab.title }}</h2>
      <p class="k-lead">{{ t[lang].lab.lead }}</p>
      <div class="k-seg" role="tablist">
        <button v-for="k in keys" :key="k" role="tab" :aria-selected="current === k" :class="{ on: current === k }" @click="current = k">{{ scenes[k].tab[lang] }}</button>
      </div>
      <Transition name="fade" mode="out-in"><p class="blurb" :key="current">{{ scene.blurb[lang] }}</p></Transition>
      <a class="k-link" :href="href(scene.link)">{{ t[lang].lab.open }} <span aria-hidden="true">→</span></a>
    </div>

    <div class="k-panel lab-panel">
      <div class="k-panel-head">
        <span class="k-live"><i></i>{{ t[lang].lab.motion }}</span>
        <button class="k-ghost" @click="start">
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
          {{ t[lang].lab.replay }}
        </button>
      </div>

      <div class="cols">
        <div class="sub">
          <div class="k-panel-label">{{ scene.left }}</div>
          <div v-for="(r, n) in scene.rows" :key="current + n" class="row" :class="{ show: shown(r), now: phase === r.at }">
            <span>{{ r.label }}</span>
            <span v-if="r.arrow" class="arrow">→</span>
            <span v-else class="val">{{ r.value }}</span>
          </div>
        </div>
        <div class="sub">
          <div class="k-panel-label">{{ scene.right }}</div>
          <div v-for="(b, n) in scene.boxes" :key="current + 'b' + n" class="box" :class="{ show: shown(b) }">
            <div class="btitle">{{ b.title }}</div>
            <div class="bbody">{{ b.body }}</div>
            <div v-if="b.progress" class="bar"><i :style="{ width: Math.min(100, (phase - b.at + 1) * 33) + '%' }"></i></div>
          </div>
          <div class="pill" :class="{ show: phase >= scene.pill.at }">{{ scene.pill.text[lang] }}</div>
        </div>
      </div>

      <div class="caption">{{ scene.caption[lang] }}</div>
      <div class="note">
        <Transition name="fade" mode="out-in"><span :key="current + phase">{{ scene.notes[lang][phase] }}</span></Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lab { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 64px; align-items: center; }
@media (max-width: 960px) { .lab { grid-template-columns: 1fr; gap: 40px; } }
.lab-text { display: flex; flex-direction: column; gap: 22px; align-items: flex-start; }
.lab-h2 { font-size: clamp(40px, 4.3vw, 66px); }
.blurb { margin: 8px 0 30px; font-size: 18px; line-height: 1.65; color: var(--k-ink-2); max-width: 560px; }

.lab-panel { padding: 30px 34px 30px; }
.cols { display: grid; grid-template-columns: 0.95fr 1fr; gap: 18px; margin-top: 36px; }
@media (max-width: 560px) { .cols { grid-template-columns: 1fr; } .lab-panel { padding: 22px 18px; } }
.sub { border-radius: 18px; border: 1px solid rgba(255, 255, 255, 0.07); background: rgba(255, 255, 255, 0.025); padding: 16px 18px 18px; min-height: 220px; display: flex; flex-direction: column; gap: 12px; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 10px; height: 46px; padding: 0 16px; border-radius: 14px; border: 1.5px solid var(--k-lime); background: rgba(215, 242, 125, 0.1); font-family: var(--k-mono); font-size: 14px; color: #ecebf3; opacity: 0; transform: translateY(6px); transition: opacity .45s, transform .45s, box-shadow .45s; }
.row.show { opacity: 1; transform: none; }
.row.now { box-shadow: 0 0 0 4px rgba(215, 242, 125, 0.12); }
.val { color: #a9a5b8; font-size: 13px; }
.arrow { color: var(--k-lime); }
.box { border-radius: 14px; border: 1.5px solid var(--k-lime); background: rgba(215, 242, 125, 0.1); padding: 12px 16px; font-family: var(--k-mono); opacity: 0; transform: translateY(6px); transition: opacity .45s, transform .45s; }
.box.show { opacity: 1; transform: none; }
.btitle { color: var(--k-lime); font-weight: 600; font-size: 14px; }
.bbody { color: #d9d6e4; font-size: 14px; margin-top: 6px; }
.bar { height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.08); margin-top: 10px; overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--k-lime); transition: width 1.2s linear; }
.pill { border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 999px; padding: 9px 12px; text-align: center; font-family: var(--k-mono); font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; color: #a9a5b8; opacity: 0; transition: opacity .5s; }
.pill.show { opacity: 1; }
.caption { margin-top: 30px; text-align: center; font-family: var(--k-mono); font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: #77738a; }
.note { margin-top: 30px; padding-top: 22px; border-top: 1px solid rgba(255, 255, 255, 0.08); color: #e4e2ec; font-size: 17px; min-height: 2.6em; }
.fade-enter-active, .fade-leave-active { transition: opacity .25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .row, .box, .pill, .bar i { transition: none; } }
</style>
