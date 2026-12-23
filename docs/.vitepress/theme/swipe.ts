/**
 * Horizontal swipe detection for the animations: swipe left = next, swipe right = back.
 * A swipe that starts inside something that scrolls sideways (a code block, the stage strip)
 * is left alone, so scrolling that element still works.
 */
export function useSwipe(onNext: () => void, onBack: () => void) {
  let x0 = 0, y0 = 0, t0 = 0, armed = false

  const scrollsSideways = (from: EventTarget | null, stop: EventTarget | null) => {
    let el = from as HTMLElement | null
    while (el && el !== stop) {
      if (el.scrollWidth > el.clientWidth + 2) {
        const o = getComputedStyle(el).overflowX
        if (o === 'auto' || o === 'scroll') return true
      }
      el = el.parentElement
    }
    return false
  }

  const onTouchstart = (e: TouchEvent) => {
    if (e.touches.length !== 1) { armed = false; return }
    const t = e.touches[0]
    x0 = t.clientX; y0 = t.clientY; t0 = Date.now()
    armed = !scrollsSideways(e.target, e.currentTarget)
  }

  const onTouchend = (e: TouchEvent) => {
    if (!armed) return
    armed = false
    const t = e.changedTouches[0]
    const dx = t.clientX - x0, dy = t.clientY - y0
    if (Date.now() - t0 > 700 || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return
    if (dx < 0) onNext(); else onBack()
  }

  return { onTouchstart, onTouchend }
}
