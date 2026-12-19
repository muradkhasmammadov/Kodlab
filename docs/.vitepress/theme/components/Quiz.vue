<script setup>
/**
 * Quiz — a quick "check yourself" question at the end of a lesson.
 * questions: [{ q, options: [string], answer: index, why }]
 */
import { ref, computed } from 'vue'

const props = defineProps({ questions: { type: Array, required: true } })
const picked = ref(props.questions.map(() => null))
const score = computed(() => picked.value.filter((p, n) => p === props.questions[n].answer).length)
const done = computed(() => picked.value.every((p) => p !== null))
const choose = (qi, oi) => { if (picked.value[qi] === null) picked.value[qi] = oi }
const reset = () => { picked.value = props.questions.map(() => null) }
</script>

<template>
  <div class="quiz">
    <div class="q-title">🧠 Check yourself</div>
    <div v-for="(q, qi) in questions" :key="qi" class="q">
      <div class="q-text"><b>{{ qi + 1 }}.</b> <span v-html="q.q"></span></div>
      <div class="opts">
        <button
          v-for="(o, oi) in q.options" :key="oi"
          :class="{
            right: picked[qi] !== null && oi === q.answer,
            wrong: picked[qi] === oi && oi !== q.answer,
            locked: picked[qi] !== null
          }"
          @click="choose(qi, oi)"
          v-html="o"
        ></button>
      </div>
      <Transition name="fade">
        <div v-if="picked[qi] !== null" class="why">
          {{ picked[qi] === q.answer ? '✅ Correct!' : '❌ Not quite.' }} <span v-html="q.why"></span>
        </div>
      </Transition>
    </div>
    <div v-if="done" class="result">
      Score: <b>{{ score }} / {{ questions.length }}</b>
      <span v-if="score === questions.length"> 🎉 Perfect!</span>
      <button @click="reset">Try again</button>
    </div>
  </div>
</template>

<style scoped>
.quiz { border: 1px solid var(--vp-c-divider); border-radius: 12px; padding: 16px; margin: 24px 0; background: var(--vp-c-bg-soft); }
.q-title { font-weight: 700; font-size: 17px; margin-bottom: 8px; }
.q { padding: 10px 0; border-top: 1px dashed var(--vp-c-divider); }
.q:first-of-type { border-top: none; }
.q-text { margin-bottom: 8px; }
.opts { display: grid; gap: 6px; }
.opts button { text-align: left; border: 1px solid var(--vp-c-divider); background: var(--vp-c-bg); padding: 7px 12px; border-radius: 8px; cursor: pointer; transition: all .2s; font-size: 14px; }
.opts button:hover:not(.locked) { border-color: var(--vp-c-brand-1); }
.opts button.locked { cursor: default; }
.opts button.right { border-color: #10b981; background: rgba(16, 185, 129, .15); }
.opts button.wrong { border-color: #ef4444; background: rgba(239, 68, 68, .15); animation: shake .35s; }
@keyframes shake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.why { margin-top: 8px; font-size: 14px; color: var(--vp-c-text-2); line-height: 1.55; }
.result { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--vp-c-divider); display: flex; gap: 10px; align-items: center; }
.result button { margin-left: auto; border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 3px 10px; background: var(--vp-c-bg); cursor: pointer; }
.fade-enter-active { transition: opacity .3s; }
.fade-enter-from { opacity: 0; }
</style>
