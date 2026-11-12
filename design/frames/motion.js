// Motion prototype for the home page. Every moving part is a pure function of
// its own clock, so "reduce motion" just draws each part at its final frame,
// and a part off screen stops its clock. Pixel art reuses src/pixel.js.
import { ACCENT, ALLY_STEPS, STEPS, pixelBand, thoughtGrid } from '/src/pixel.js'

const clamp = (v) => Math.min(1, Math.max(0, v))
const span = (v, a, b) => clamp((v - a) / (b - a))
const out3 = (t) => 1 - Math.pow(1 - t, 3)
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
const onScrollHeader = () => hdr.classList.toggle('solid', scrollY > 8)

// ---------------------------------------------------------------- hero words
// Each word rises out of a blur, one after another, across both sentences.
let wordIndex = 0
$$('[data-words]').forEach((line) => {
  ;[...line.childNodes].forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      node.classList.add('w')
      node.style.transitionDelay = `${wordIndex++ * 32}ms`
      return
    }
    const frag = document.createDocumentFragment()
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return
      if (/^\s+$/.test(part)) return frag.append(part)
      const w = document.createElement('span')
      w.className = 'w'
      w.textContent = part
      w.style.transitionDelay = `${wordIndex++ * 32}ms`
      frag.append(w)
    })
    node.replaceWith(frag)
  })
})
const hero = $('[data-hero]')
requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('go')))

// ---------------------------------------------------------------- ribbon
// A ribbon of pink pixel blocks sweeping down the right of the hero, its
// stripes sliding along it; a thinner pale ribbon beside it carries the odd
// green block for Ally.
const ribbonCanvas = $('[data-ribbon]')
function ribbon(t) {
  const { ctx, w, h } = fit(ribbonCanvas)
  ctx.clearRect(0, 0, w, h)
  const cell = w < 700 ? 8 : 12
  const rows = Math.ceil(h / cell)
  const narrow = w < 700
  const lanes = [
    { x0: narrow ? 0.7 : 0.66, dx: 0.3, wid: narrow ? 0.16 : 0.1, amp: 0.05, steps: STEPS, deep: 0 },
    { x0: narrow ? 0.92 : 0.86, dx: 0.2, wid: narrow ? 0.07 : 0.045, amp: 0.035, steps: STEPS, deep: 3 },
  ]
  lanes.forEach((L, li) => {
    for (let j = 0; j < rows; j++) {
      const y = j * cell
      const v = y / h
      const cx = w * (L.x0 + v * L.dx) + Math.sin(y * 0.006 + t * 0.5 + li * 2) * w * L.amp
      // The ribbon folds: its width breathes along its length.
      const half = w * L.wid * (0.55 + 0.45 * Math.abs(Math.sin(y * 0.0042 - t * 0.35 + li)))
      const i0 = Math.max(0, Math.floor((cx - half) / cell))
      const i1 = Math.ceil((cx + half) / cell)
      for (let i = i0; i <= i1; i++) {
        const x = i * cell + cell / 2
        const a = (x - cx) / half
        // Ragged pixel edges that flicker slowly.
        if (Math.abs(a) > 1 - hash(i * 31 + j * 17 + Math.floor(t * 3)) * 0.22) continue
        const across = (a + 1) / 2
        const shade = across * 3.6 + 1.1 * Math.sin(y * 0.018 - t * 1.6 + a * 2.6) + L.deep
        const k = Math.max(0, Math.min(L.steps.length - 2, Math.round(shade)))
        ctx.fillStyle = L.steps[k]
        if (li === 1 && hash(i * 7.7 + j * 3.1 + Math.floor(t * 1.5)) > 0.985) ctx.fillStyle = ALLY_STEPS[2]
        ctx.fillRect(i * cell, j * cell, cell - 1, cell - 1)
      }
    }
  })
}

// ---------------------------------------------------------------- ticker
// Illustrative decisions from the brief's examples, settling one by one.
const TICKS = [
  ['time_clash', 0.86],
  ['wants_recording', 0.22],
  ['escalate_human', 0.71],
  ['close_positive', 0.95],
  ['escalate_to_human', 0.87],
]
const tickLabel = $('[data-tick-label]')
const tickNum = $('[data-tick-num]')
function ticker(t) {
  const per = 2.8
  const n = Math.floor(t / per) % TICKS.length
  const [label, p] = TICKS[n]
  const k = out3(span(t % per, 0.1, 1.2))
  const wob = (1 - k) * (hash(Math.floor(t * 20)) - 0.5) * 0.4
  if (tickLabel.textContent !== label) tickLabel.textContent = label
  tickNum.textContent = Math.max(0, p * k + wob).toFixed(2)
}

// ---------------------------------------------------------------- bars
/** Probability bars that race, then settle on the winner. */
function bars(list, k, t, final, win) {
  $$('li', list).forEach((li, i) => {
    const wobble = (Math.sin(t * 9 + i * 1.7) * 0.5 + 0.5) * 0.35 * (1 - k)
    const v = final[i] * k + wobble
    li.querySelector('i').style.setProperty('--v', `${(v * 100).toFixed(1)}%`)
    li.querySelector('em').textContent = v.toFixed(2)
    li.classList.toggle('win', i === win && k > 0.92)
  })
}
const FINAL = [0.02, 0.01, 0.07, 0.03, 0.87]

// ---------------------------------------------------------------- card demos
const demos = []
const demo = (name, period, finalT, render) => {
  const card = $(`[data-demo="${name}"]`)
  if (!card) return
  const d = { card, period, finalT, render, t: 0, visible: false }
  new IntersectionObserver(([e]) => (d.visible = e.isIntersecting), { threshold: 0.15 }).observe(card)
  demos.push(d)
}

demo('ally', 11, 9.5, (t, card) => {
  const bub = $$('.bub', card)
  ;[0.5, 1.4, 2.3].forEach((at, i) => bub[i].classList.toggle('on', t > at))
  bars($('.bars', card), out3(span(t, 3, 5.2)), t, FINAL, 4)
  $('.verdict', card).classList.toggle('on', t > 5.4)
  bub[3].classList.toggle('on', t > 6.2)
})

demo('peakml', 8, 6.9, (t, card) => {
  const li = $$('li', card)
  const shown = li.filter((_, i) => t > 0.4 + i * 0.75).length
  li.forEach((el, i) => {
    el.classList.toggle('on', i < shown)
    el.classList.toggle('now', i === shown - 1)
  })
  const text = '→ pipeline.py · 4 steps, runs without PeakML'
  const n = Math.floor(span(t, 3.8, 5.6) * text.length)
  $('[data-out]', card).textContent = text.slice(0, n)
})

// Vally: notes drift apart, then gather into a group, and a wire joins them.
const SPOTS = [
  [[8, 12], [52, 30], [14, 70], [58, 74]],
  [[10, 18], [12, 40], [12, 62], [58, 74]],
]
demo('vally', 6, 4, (t, card) => {
  const grouped = t > 3
  const board = $('.board', card)
  $$('.note', card).forEach((n, i) => {
    const [x, y] = SPOTS[grouped ? 1 : 0][i]
    n.style.left = `${x}%`
    n.style.top = `${y}%`
    n.classList.toggle('hot', grouped && i < 3)
  })
  const b = board.getBoundingClientRect()
  const pt = (el, side) => {
    const r = el.getBoundingClientRect()
    return [r.left - b.left + (side ? r.width : 0), r.top - b.top + r.height / 2]
  }
  const notes = $$('.note', card)
  const [ax, ay] = pt(notes[0], 1)
  const [bx, by] = pt(notes[3], 0)
  $('[data-wire]', card).setAttribute('d', `M${ax} ${ay} C ${ax + 80} ${ay}, ${bx - 80} ${by}, ${bx} ${by}`)
})

const thinkA = thoughtGrid($('[data-think]'), { steps: ALLY_STEPS, accent: ACCENT })
demo('think', 6, 5.95, (t) => thinkA(t, t / 6))

demo('hinglish', 7, 6, (t, card) => {
  const el = $('[data-type-to]', card)
  const text = el.dataset.typeTo
  const n = Math.floor(span(t, 0.3, 2.8) * text.length)
  el.textContent = text.slice(0, n)
  el.classList.toggle('caret', n < text.length)
  $('.tag', card).classList.toggle('on', t > 3.3)
})

// ---------------------------------------------------------------- counters
$$('[data-count]').forEach((el) => {
  const target = Number(el.dataset.count)
  const dp = Number(el.dataset.dp || 0)
  const run = () => {
    if (still) return (el.textContent = target.toFixed(dp))
    const t0 = performance.now()
    const step = (now) => {
      const k = out3(span(now - t0, 0, 1600))
      el.textContent = (target * k).toFixed(dp)
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return
    o.disconnect()
    run()
  }, { threshold: 0.6 }).observe(el)
})

// ---------------------------------------------------------------- rise
const riser = new IntersectionObserver(
  (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), riser.unobserve(e.target))),
  { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
)
$$('[data-rise]').forEach((el, i) => {
  // Cards in the same row arrive one after another.
  if (el.classList.contains('card')) el.style.transitionDelay = `${(i % 3) * 90}ms`
  riser.observe(el)
})

// ---------------------------------------------------------------- Ally story
const beats = $$('[data-beat]')
const scenes = $$('[data-scene]')
const sys = $('[data-sys]')
const storyBars = $('[data-bars]')
const thinkB = thoughtGrid($('[data-think2]'), { steps: STEPS, accent: ALLY_STEPS[2] })
let active = -1
let since = 0
function story(dt) {
  const mid = innerHeight * 0.55
  let best = 0
  let bestD = Infinity
  beats.forEach((b, i) => {
    const r = b.getBoundingClientRect()
    const d = Math.abs(r.top + r.height / 2 - mid)
    if (d < bestD) (bestD = d), (best = i)
  })
  if (best !== active) {
    active = best
    since = 0
    beats.forEach((b, i) => b.classList.toggle('on', i === active))
    scenes.forEach((s, i) => s.classList.toggle('on', i === active))
    sys.textContent = active === 3 ? 'System 1.5' : 'System 1'
    sys.classList.toggle('slow', active === 3)
  }
  since += dt
  const lt = still ? 9 : since
  if (active === 1) bars(storyBars, out3(span(lt, 0.2, 2)), lt, FINAL, 4)
  if (active === 3) thinkB(lt, still ? 0.99 : (lt % 5) / 5)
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

// ---------------------------------------------------------------- band
const band = pixelBand($('[data-band]'), { cell: 12, steps: STEPS })

// The canvases only redraw while they are on screen.
const seen = new Map()
const watch = (el) => {
  seen.set(el, true)
  new IntersectionObserver(([e]) => seen.set(el, e.isIntersecting)).observe(el)
}
watch(ribbonCanvas)
watch($('[data-band]'))

// ---------------------------------------------------------------- loop
let t = 0
let last = 0
const frame = (now) => {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  if (!still) t += dt
  onScrollHeader()
  if (seen.get(ribbonCanvas)) ribbon(still ? 3 : t)
  ticker(still ? 2.6 : t)
  demos.forEach((d) => {
    if (still) return d.render(d.finalT, d.card)
    if (!d.visible) return
    d.t = (d.t + dt) % d.period
    d.render(d.t, d.card)
  })
  story(still ? 0 : dt)
  picture()
  if (seen.get($('[data-band]'))) band(still ? 2 : t)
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
