<script setup>
/**
 * Quiz — a quick "check yourself" question at the end of a lesson.
 * questions: [{ q, options: [string], answer: index, why }]
 */
import { ref, computed } from 'vue'
import { t, useLang } from '../i18n'
const { lang } = useLang()
const u = computed(() => t[lang.value].ui.quiz)

const props = defineProps({ questions: { type: Array, required: true }, title: { type: String, default: '' } })
const picked = ref(props.questions.map(() => null))
const score = computed(() => picked.value.filter((p, n) => p === props.questions[n].answer).length)
const done = computed(() => picked.value.every((p) => p !== null))
const choose = (qi, oi) => { if (picked.value[qi] === null) picked.value[qi] = oi }
const reset = () => { picked.value = props.questions.map(() => null) }
</script>

<template>
  <div class="quiz">
    <div class="q-title">{{ title || u.title }}</div>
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
          {{ picked[qi] === q.answer ? u.correct : u.wrong }} <span v-html="q.why"></span>
        </div>
      </Transition>
    </div>
    <div v-if="done" class="result">
      {{ u.score }}: <b>{{ score }} / {{ questions.length }}</b>
      <span v-if="score === questions.length"> {{ u.perfect }}</span>
      <button @click="reset">{{ u.again }}</button>
    </div>
  </div>
</template>

<style scoped>
.quiz { margin: 32px 0; padding: 26px 28px; border-radius: 26px; background: #fff; border: 1px solid var(--k-line-2); }
.q-title { font-family: var(--k-mono); font-size: 13px; font-weight: 600; letter-spacing: .2em; text-transform: uppercase; color: var(--k-purple); margin-bottom: 6px; }
.q { padding: 18px 0; border-top: 1px solid var(--k-line); }
.q:first-of-type { border-top: none; }
.q-text { margin-bottom: 12px; font-size: 17.5px; font-weight: 600; color: var(--k-ink); }
.q-text b { font-family: var(--k-mono); color: var(--k-purple); margin-right: 4px; }
.opts { display: grid; gap: 8px; }
.opts button { text-align: left; border: 1px solid var(--k-line-2); background: var(--k-bg); padding: 12px 16px; border-radius: 14px; cursor: pointer; transition: all .2s; font-family: var(--k-sans); font-size: 15.5px; color: var(--k-ink); }
@media (hover: hover) { .opts button:hover:not(.locked) { border-color: var(--k-purple); background: #fff; } }
.opts button:active:not(.locked) { transform: scale(.98); background: #fff; }
.opts button { min-height: 48px; line-height: 1.45; }
@media (max-width: 767px) { .quiz { padding: 20px 18px; border-radius: 22px; margin: 26px -8px; } .q-text { font-size: 17px; } }
.opts button.locked { cursor: default; }
.opts button.right { border-color: #5b8f1f; background: #eef8d6; }
.opts button.wrong { border-color: #b3363f; background: #fbe9ea; animation: shake .35s; }
@keyframes shake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
.why { margin-top: 12px; font-size: 15px; color: var(--k-ink-2); line-height: 1.6; }
.result { margin-top: 8px; padding-top: 16px; border-top: 1px solid var(--k-line); display: flex; gap: 10px; align-items: center; font-size: 16px; }
.result button { margin-left: auto; font-family: var(--k-sans); font-weight: 700; font-size: 15px; border-radius: 999px; padding: 9px 20px; background: var(--k-purple); color: #fff; cursor: pointer; }
.fade-enter-active { transition: opacity .3s; }
.fade-enter-from { opacity: 0; }
</style>
