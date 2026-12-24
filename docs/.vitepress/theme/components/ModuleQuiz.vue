<script setup>
/**
 * ModuleQuiz — the quiz page at the end of each module, and the final quiz.
 * slug: a module slug from curriculum.ts, or "final".
 */
import { computed } from 'vue'
import { modules, finalQuizLink } from '../curriculum'
import { quizzes } from '../quizzes'
import { useLang } from '../i18n'
import Quiz from './Quiz.vue'

const props = defineProps({ slug: { type: String, required: true } })
const { lang, href } = useLang()

const text = {
  en: {
    intro: (n, m) => `${n} questions about the <b>${m}</b> module. Pick an answer to see the explanation straight away. Your best score is saved in this browser, so try as often as you like.`,
    finalIntro: (n) => `${n} questions from <b>every module</b> of the course. If one catches you out, the explanation tells you which idea to revisit.`,
    review: 'Lessons in this module',
    next: 'Next module',
    finalNext: 'Take the final quiz',
    back: 'Back to the full curriculum',
    title: 'Module quiz',
    finalTitle: 'Final quiz'
  },
  az: {
    intro: (n, m) => `<b>${m}</b> modulu üzrə ${n} sual. Cavab seçən kimi izahı görəcəksən. Ən yaxşı nəticən bu brauzerdə saxlanılır, istədiyin qədər cəhd et.`,
    finalIntro: (n) => `Kursun <b>bütün modullarından</b> ${n} sual. Səhv etsən, izah hansı mövzunu təkrarlamalı olduğunu göstərəcək.`,
    review: 'Bu modulun dərsləri',
    next: 'Növbəti modul',
    finalNext: 'Yekun testə keç',
    back: 'Tam proqrama qayıt',
    title: 'Modul testi',
    finalTitle: 'Yekun test'
  }
}

const idx = computed(() => modules.findIndex((m) => m.slug === props.slug))
const mod = computed(() => modules[idx.value])
const L = computed(() => text[lang.value])
const questions = computed(() =>
  (quizzes[props.slug] || []).map((q) => ({ ...q[lang.value], answer: q.answer }))
)
const intro = computed(() =>
  mod.value ? L.value.intro(questions.value.length, mod.value.title[lang.value]) : L.value.finalIntro(questions.value.length)
)
const nextMod = computed(() => (idx.value >= 0 ? modules[idx.value + 1] : undefined))
const lessons = computed(() => (mod.value ? mod.value.lessons.filter((l) => l.link) : []))
</script>

<template>
  <div class="mq">
    <p class="mq-intro" v-html="intro"></p>

    <Quiz :questions="questions" :title="mod ? L.title : L.finalTitle" />

    <div v-if="mod" class="mq-review">
      <div class="mq-label">{{ L.review }}</div>
      <ol>
        <li v-for="l in lessons" :key="l.link"><a :href="href(l.link)">{{ l.title[lang] }}</a></li>
      </ol>
    </div>

    <p class="mq-next">
      <a v-if="nextMod" :href="href(nextMod.lessons[0].link)"><b>{{ L.next }}:</b> {{ nextMod.title[lang] }} →</a>
      <a v-else-if="mod" :href="href(finalQuizLink)"><b>{{ L.finalNext }} →</b></a>
      <a v-else :href="href('/roadmap')"><b>{{ L.back }} →</b></a>
    </p>
  </div>
</template>

<style scoped>
.mq-intro { font-size: 18px; line-height: 1.65; color: var(--k-ink-2); }
.mq-review { margin: 28px 0 8px; padding: 22px 26px; border-radius: 22px; border: 1px solid var(--k-line-2); background: var(--k-bg); }
.mq-label { font-family: var(--k-mono); font-size: 12.5px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--k-purple); margin-bottom: 8px; }
.mq-review ol { margin: 0; padding-left: 22px; }
.mq-review li { margin: 6px 0; }
.mq-next { margin-top: 28px; font-size: 17px; }
</style>
