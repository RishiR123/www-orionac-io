// Ally page, in Ally green: the horned pixel mark assembles, the bands drift, and the thinking grid
// steps through its reasoning on a loop while it is on screen.
import { ACCENT, ALLY_STEPS, pixelBand, pixelMark, thoughtGrid } from './pixel.js'

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const mark = pixelMark(document.querySelector('[data-pxmark]'), 28, { horns: true, steps: ALLY_STEPS, accent: ACCENT })
const bands = [...document.querySelectorAll('[data-pxband]')].map((c) => pixelBand(c, { steps: ALLY_STEPS, accent: ACCENT }))
const thinkCanvas = document.querySelector('[data-thought]')
const think = thoughtGrid(thinkCanvas, { steps: ALLY_STEPS, accent: ACCENT })

const LOOP = 6 // seconds per run through the reasoning steps
let thinkVisible = false
new IntersectionObserver(([e]) => (thinkVisible = e.isIntersecting), { threshold: 0.2 }).observe(thinkCanvas)

const start = performance.now()
const frame = (now) => {
  const t = (now - start) / 1000
  mark(reduce ? 1 : Math.min(1, t / 1.6), reduce ? 0 : t)
  bands.forEach((b) => b(reduce ? 0 : t))
  if (thinkVisible || reduce) think(t, reduce ? 0.99 : (t % LOOP) / LOOP)
  if (!reduce) requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
