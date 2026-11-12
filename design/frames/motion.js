// Motion for the home prototype, kept to decoration: the pixel ribbon in the
// hero, a fade as sections arrive, parallax on the landscape and the pixel
// band above the footer.
// Nothing here pretends to be a live product. Pixel art reuses src/pixel.js.
import { ACCENT, ALLY_STEPS, STEPS, pixelBand, pixelMark } from '/src/pixel.js'

const clamp = (v) => Math.min(1, Math.max(0, v))
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]

let still = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Size a canvas to its box at device pixel ratio. */
function fit(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, w, h }
}

// ---------------------------------------------------------------- header
const hdr = $('[data-hdr]')

// ---------------------------------------------------------------- ribbon
// A ribbon of pink pixel blocks sweeping down the right of the hero, its
// stripes sliding along it, with a thinner pale ribbon beside it.
const ribbonCanvas = $('[data-ribbon]')
function ribbon(t) {
  const { ctx, w, h } = fit(ribbonCanvas)
  ctx.clearRect(0, 0, w, h)
  const cell = w < 700 ? 8 : 12
  const rows = Math.ceil(h / cell)
  const narrow = w < 700
  const lanes = [
    { x0: narrow ? 0.7 : 0.66, dx: 0.3, wid: narrow ? 0.16 : 0.1, amp: 0.05, deep: 0 },
    { x0: narrow ? 0.92 : 0.86, dx: 0.2, wid: narrow ? 0.07 : 0.045, amp: 0.035, deep: 3 },
  ]
  lanes.forEach((L, li) => {
    for (let j = 0; j < rows; j++) {
      const y = j * cell
      const cx = w * (L.x0 + (y / h) * L.dx) + Math.sin(y * 0.006 + t * 0.5 + li * 2) * w * L.amp
      // The ribbon folds: its width breathes along its length.
      const half = w * L.wid * (0.55 + 0.45 * Math.abs(Math.sin(y * 0.0042 - t * 0.35 + li)))
      const i0 = Math.max(0, Math.floor((cx - half) / cell))
      const i1 = Math.ceil((cx + half) / cell)
      for (let i = i0; i <= i1; i++) {
        const a = (i * cell + cell / 2 - cx) / half
        // Ragged pixel edges that flicker slowly.
        if (Math.abs(a) > 1 - hash(i * 31 + j * 17 + Math.floor(t * 3)) * 0.22) continue
        const shade = ((a + 1) / 2) * 3.6 + 1.1 * Math.sin(y * 0.018 - t * 1.6 + a * 2.6) + L.deep
        ctx.fillStyle = STEPS[Math.max(0, Math.min(STEPS.length - 2, Math.round(shade)))]
        if (li === 1 && hash(i * 7.7 + j * 3.1 + Math.floor(t * 1.5)) > 0.985) ctx.fillStyle = ALLY_STEPS[2]
        ctx.fillRect(i * cell, j * cell, cell - 1, cell - 1)
      }
    }
  })
}

// ---------------------------------------------------------------- rise
// Checked every frame rather than by an observer, so a jump to an anchor
// can never leave a section hidden.
let rising = $$('[data-rise]')
function rise() {
  if (!rising.length) return
  rising = rising.filter((el) => {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) return true
    el.classList.add('in')
    return false
  })
}

// ---------------------------------------------------------------- picture
const pic = $('[data-pic]')
const picImg = $('[data-pic-img]')
function picture() {
  const r = pic.getBoundingClientRect()
  const p = clamp((innerHeight - r.top) / (innerHeight + r.height))
  if (r.top < innerHeight * 0.72) pic.classList.add('in')
  picImg.style.transform = still ? 'none' : `translateY(${((0.5 - p) * 90).toFixed(1)}px) scale(${(1.1 - p * 0.08).toFixed(3)})`
}

// ---------------------------------------------------------------- Ally mark
// Ally's horned mark, built from blocks, once, as the Ally page draws it.
const allyMark = pixelMark($('[data-allymark]'), 20, { horns: true, steps: ALLY_STEPS, accent: ACCENT })
let markT = 0
let markOn = false

// ---------------------------------------------------------------- band
const bandCanvas = $('[data-band]')
const band = pixelBand(bandCanvas, { cell: 12, steps: STEPS })

// The canvases only redraw while they are on screen.
const seen = new Map()
const watch = (el) => {
  seen.set(el, true)
  new IntersectionObserver(([e]) => seen.set(el, e.isIntersecting)).observe(el)
}
watch(ribbonCanvas)
watch(bandCanvas)

// ---------------------------------------------------------------- loop
let t = 0
let last = 0
const frame = (now) => {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  if (!still) t += dt
  hdr.classList.toggle('solid', scrollY > 8)
  rise()
  if (seen.get(ribbonCanvas)) ribbon(still ? 3 : t)
  picture()
  if (!markOn && $('[data-allymark]').getBoundingClientRect().top < innerHeight * 0.85) markOn = true
  if (markOn && markT < 1.7) {
    markT = still ? 2 : markT + dt
    allyMark(Math.min(1, markT / 1.4), 0)
  }
  if (seen.get(bandCanvas)) band(still ? 2 : t)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// ---------------------------------------------------------------- review
const stillBtn = $('[data-still]')
const setStill = (v) => {
  still = v
  document.body.classList.toggle('still', v)
  stillBtn.classList.toggle('on', v)
  stillBtn.textContent = `Reduce motion: ${v ? 'on' : 'off'}`
}
stillBtn.addEventListener('click', () => setStill(!still))
setStill(still)
