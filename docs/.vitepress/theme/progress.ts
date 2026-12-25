/**
 * Learning progress, kept in the browser (localStorage). When the reader signs in, cloud.ts
 * also saves it to their own Firestore document and merges it across devices.
 * Keys are language-neutral page links ("/oop/encapsulation", "/quiz/oop"), so progress is
 * shared between the Azerbaijani and English versions of a page.
 */
import { reactive, computed, watch, ref } from 'vue'
import { useData } from 'vitepress'

const KEY = 'kodlab-progress-v1'

export interface PageProgress {
  read?: boolean      // scrolled to the end of the lesson
  watched?: boolean   // stepped through an animation to the last step
  quiz?: { score: number; total: number; best: number }
  game?: { best: number; plays: number; coins: number }   // games: best run, runs played, coins earned in total
}
export interface State { pages: Record<string, PageProgress>; last?: string; lastAt?: number; days: string[] }

export const progress = reactive<State>({ pages: {}, days: [] })
/** True once progress has been read from storage (client only); use it to avoid SSR mismatches. */
export const ready = ref(false)

export function loadProgress() {
  if (ready.value || typeof window === 'undefined') return
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}')
    if (saved && typeof saved === 'object') {
      progress.pages = saved.pages || {}
      progress.last = saved.last
      progress.lastAt = typeof saved.lastAt === 'number' ? saved.lastAt : undefined
      progress.days = Array.isArray(saved.days) ? saved.days : []
    }
  } catch { /* storage unavailable or corrupt: start fresh */ }
  watch(progress, () => {
    try { localStorage.setItem(KEY, JSON.stringify(progress)) } catch { /* private mode */ }
  }, { deep: true })
  ready.value = true
}

/** "en/oop/encapsulation.md" or "/Kodlab/en/oop/encapsulation" → "/oop/encapsulation" */
export function pageKey(pathOrFile: string) {
  let p = pathOrFile.replace(/^\/?Kodlab\//, '/').replace(/\.md$/, '').replace(/\.html$/, '').replace(/[#?].*$/, '')
  if (!p.startsWith('/')) p = '/' + p
  p = p.replace(/^\/en(\/|$)/, '/').replace(/\/index$/, '/')
  return p === '' ? '/' : p
}

const page = (key: string) => (progress.pages[key] ||= {})

const today = () => new Date().toISOString().slice(0, 10)
function touchDay() {
  const d = today()
  if (!progress.days.includes(d)) progress.days = [...progress.days, d].slice(-90)
}

export function markVisited(key: string) { progress.last = key; progress.lastAt = Date.now(); touchDay() }
export function markRead(key: string) { if (!page(key).read) page(key).read = true; touchDay() }
export function markWatched(key: string) { if (!page(key).watched) page(key).watched = true; touchDay() }
export function recordQuiz(key: string, score: number, total: number) {
  const prev = page(key).quiz
  page(key).quiz = { score, total, best: Math.max(score, prev?.best ?? 0) }
  touchDay()
}

/** A finished game run: keeps the best score and adds the coins earned to the wallet. */
export function recordGame(id: string, earned: number) {
  const g = page('/games/' + id).game || { best: 0, plays: 0, coins: 0 }
  page('/games/' + id).game = { best: Math.max(g.best, earned), plays: g.plays + 1, coins: g.coins + earned }
  touchDay()
}

/** Badges and daily challenges are stored as small page entries, so they merge and sync like everything else. */
export const hasMark = (key: string) => !!progress.pages[key]?.game
export function setMark(key: string) {
  if (hasMark(key)) return false
  page(key).game = { best: 1, plays: 1, coins: 0 }
  return true
}

/** All coins earned in games. */
export const coins = computed(() => Object.values(progress.pages).reduce((n, p) => n + (p.game?.coins || 0), 0))

/** A lesson counts as done once its quiz has been completed. */
export const isDone = (key: string) => !!progress.pages[key]?.quiz
export const isStarted = (key: string) => {
  const p = progress.pages[key]
  return !!p && (p.read || p.watched || !!p.quiz)
}

export const XP = { read: 10, watched: 10, correct: 10 }
export const xp = computed(() => {
  let n = 0
  for (const p of Object.values(progress.pages)) {
    if (p.read) n += XP.read
    if (p.watched) n += XP.watched
    if (p.quiz) n += p.quiz.best * XP.correct
  }
  return n
})

/** Consecutive days with some learning, ending today or yesterday. */
export const streak = computed(() => {
  const set = new Set(progress.days)
  const d = new Date()
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1) }
  return n
})

/** Call from an animation: marks the page "watched" when the step index reaches the last step. */
export function useWatched(index: () => number, last: () => number) {
  const { page } = useData()
  watch(index, (n) => { if (n >= last()) { loadProgress(); markWatched(pageKey(page.value.relativePath)) } })
}

/** A plain copy of the current progress (for saving). */
export const snapshot = (): State => JSON.parse(JSON.stringify(progress))

/** Replace the progress in place (keeps reactivity and the localStorage watcher). */
export function replaceProgress(s: State) {
  progress.pages = s.pages || {}
  progress.days = s.days || []
  progress.last = s.last
  progress.lastAt = s.lastAt
}

/** Forget everything in this browser (used on sign-out). */
export function clearProgress() { replaceProgress({ pages: {}, days: [] }) }

/**
 * Combine two copies of progress (this device and the cloud) without losing anything:
 * read/watched stay true, the best quiz score wins, study days are joined,
 * and the most recently visited page is kept.
 */
export function mergeProgress(a: Partial<State> | undefined, b: Partial<State> | undefined): State {
  const pages: Record<string, PageProgress> = {}
  const keys = new Set([...Object.keys(a?.pages || {}), ...Object.keys(b?.pages || {})])
  for (const k of keys) {
    const x = a?.pages?.[k] || {}, y = b?.pages?.[k] || {}
    const p: PageProgress = {}
    if (x.read || y.read) p.read = true
    if (x.watched || y.watched) p.watched = true
    if (x.quiz || y.quiz) {
      const qx = x.quiz, qy = y.quiz
      const top = !qx ? qy! : !qy ? qx : (qy.best > qx.best ? qy : qx)
      p.quiz = { score: top.score, total: top.total, best: Math.max(qx?.best ?? 0, qy?.best ?? 0) }
    }
    if (x.game || y.game) {
      // Each device only ever adds, so the larger count is the most complete one.
      const gx = x.game, gy = y.game
      p.game = { best: Math.max(gx?.best ?? 0, gy?.best ?? 0), plays: Math.max(gx?.plays ?? 0, gy?.plays ?? 0), coins: Math.max(gx?.coins ?? 0, gy?.coins ?? 0) }
    }
    pages[k] = p
  }
  const days = [...new Set([...(a?.days || []), ...(b?.days || [])])].sort().slice(-90)
  const useA = (a?.lastAt ?? 0) >= (b?.lastAt ?? 0)
  const src = useA && a?.last ? a : (b?.last ? b : a)
  const out: State = { pages, days }
  if (src?.last) { out.last = src.last; out.lastAt = src.lastAt ?? 0 }
  return out
}

/** True if the reader has done anything worth saving. */
export const hasProgress = computed(() => Object.keys(progress.pages).length > 0)
