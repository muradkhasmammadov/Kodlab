/** Where the reader is in the course, plus live facts about the page shown (quiz size, animations). */
import { computed, reactive } from 'vue'
import { useData, withBase } from 'vitepress'
import { modules, localize, quizLink, finalQuizLink } from './curriculum'
import { pageKey } from './progress'
import type { Lang } from './i18n'

/** Filled in by components on the current page. */
export const pageState = reactive({ key: '', quizTotal: 0, animations: 0 })

export function useLesson() {
  const { page } = useData()
  const key = computed(() => pageKey(page.value.relativePath))
  const lang = computed<Lang>(() => (page.value.relativePath.startsWith('en/') ? 'en' : 'az'))

  const found = computed(() => {
    for (let mi = 0; mi < modules.length; mi++) {
      const li = modules[mi].lessons.findIndex((l) => l.link === key.value)
      if (li >= 0) return { mi, li, module: modules[mi], lesson: modules[mi].lessons[li] }
    }
    return null
  })
  const isLesson = computed(() => !!found.value)

  /** The page after this one in reading order (next lesson, or the module quiz). */
  const next = computed(() => {
    const f = found.value
    if (!f) return null
    const rest = f.module.lessons.slice(f.li + 1).filter((l) => l.link)
    if (rest.length) return { title: rest[0].title[lang.value], href: withBase(localize(rest[0].link!, lang.value)), quiz: false }
    return { title: f.module.title[lang.value], href: withBase(localize(quizLink(f.module), lang.value)), quiz: true }
  })

  return { key, lang, found, isLesson, next }
}

/** Every lesson key of a module, in order. */
export const lessonKeys = (mi: number) => modules[mi].lessons.filter((l) => l.link).map((l) => l.link!)
export const allLessonKeys = () => modules.flatMap((m) => m.lessons.filter((l) => l.link).map((l) => l.link!))
export { finalQuizLink }
