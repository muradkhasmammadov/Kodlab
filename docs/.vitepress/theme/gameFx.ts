/**
 * Game feel: tiny synthesized sounds (no audio files), a coin/confetti burst, and a number count-up.
 * Sounds start muted-safe: nothing plays until the reader has interacted, and a mute toggle is remembered.
 */
import { ref } from 'vue'

const MUTE = 'kodlab-sound-off'
export const muted = ref(typeof localStorage !== 'undefined' && localStorage.getItem(MUTE) === '1')
export function toggleMute() {
  muted.value = !muted.value
  try { localStorage.setItem(MUTE, muted.value ? '1' : '0') } catch { /* private mode */ }
}

let ctx: AudioContext | null = null
function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, delay = 0, slideTo?: number) {
  if (muted.value || typeof window === 'undefined') return
  try {
    ctx ||= new (window.AudioContext || (window as any).webkitAudioContext)()
    const t0 = ctx.currentTime + delay
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t0)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g).connect(ctx.destination)
    o.start(t0); o.stop(t0 + dur + 0.02)
  } catch { /* audio not available */ }
}

export const sfx = {
  ok: () => { tone(660, 0.08, 'triangle'); tone(990, 0.1, 'triangle', 0.07, 0.06) },
  bad: () => tone(220, 0.22, 'sawtooth', 0.05, 0, 110),
  combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.09, 'square', 0.04, i * 0.06)),
  tap: () => tone(440, 0.04, 'triangle', 0.05),
  tick: () => tone(1200, 0.03, 'square', 0.025),
  coin: () => { tone(988, 0.06, 'square', 0.04); tone(1319, 0.12, 'square', 0.04, 0.06) },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.09)),
  badge: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'sine', 0.07, i * 0.08))
}

/** A burst of coins and confetti from an element (or the screen centre). */
export function burst(from?: Element | null, amount = 28) {
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = from?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : innerWidth / 2
  const y = r ? r.top + r.height / 2 : innerHeight / 2
  const colors = ['#f3c742', '#d7f27d', '#9bdb4d', '#b79be8', '#ffffff']
  for (let i = 0; i < amount; i++) {
    const el = document.createElement('i')
    const coin = i % 3 === 0
    el.className = 'g-particle' + (coin ? ' coin' : '')
    if (!coin) el.style.background = colors[i % colors.length]
    el.style.left = x + 'px'; el.style.top = y + 'px'
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 160
    el.style.setProperty('--dx', Math.cos(a) * d + 'px')
    el.style.setProperty('--dy', Math.sin(a) * d - 80 + 'px')
    el.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg')
    el.style.animationDelay = Math.random() * 0.08 + 's'
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 1300)
  }
}

/** Animate a ref from its value to a target. */
export function countUp(target: { value: number }, to: number, ms = 900) {
  const from = 0, t0 = performance.now()
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms)
    target.value = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
