import { ACCENT, ALLY_STEPS, pixelBand, pixelMark, thoughtGrid } from './pixel.js'

// Hero story, cut like a film trailer. The section is pinned for ten
// screens; scroll position is the playhead. Shots:
//   1  wide landscape, slow push-in, letterbox bars, title up from a mask
//   2  hard cut to black: "WE'RE NOT." in pink, a slow heavy push
//   3  hard cut to a tight, dark crop of the peak; three word cards, cut hard
//   4  black; "EVERYWHERE." filled with the landscape, then the camera
//      flies through the letters into the full picture
//   5  the picture pulls back, bars open, final title
const reveal = document.querySelector('[data-reveal]')
if (reveal && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const clamp = (v) => Math.min(1, Math.max(0, v))
  const span = (v, a, b) => clamp((v - a) / (b - a))
  const mix = (a, b, k) => a + (b - a) * k
  const out4 = (t) => 1 - Math.pow(1 - t, 4)
  const in3 = (t) => t * t * t

  const [b1, b2, b3, b4, b5] = reveal.querySelectorAll('[data-beat]')
  const lines = (el) => [...el.querySelectorAll('.ln > span')]
  const l1 = lines(b1)
  const l4 = lines(b4)
  const l5 = lines(b5)
  const t2 = b2.querySelector('.tt')
  const cards = [...b3.querySelectorAll('.cardw')]
  const knock = b4.querySelector('.knock')
  const sub4 = b4.querySelector('.sub')
  const sub5 = b5.querySelector('.sub')

  // Where each shot sits on the playhead.
  const T = { open: [0, 0.06], s1: [0.06, 0.24], s2: [0.24, 0.39], s3: [0.39, 0.6], s4: [0.6, 0.84], s5: [0.84, 0.96], close: [0.97, 1] }
  const at = (p, k) => span(p, T[k][0], T[k][1])
  const inShot = (p, k) => p >= T[k][0] && p < T[k][1]
  // A title line snaps up out of its mask over a short stretch of scroll.
  const rise = (els, t, a, step = 0.05, len = 0.08) =>
    els.forEach((el, i) => (el.style.transform = `translateY(${((1 - out4(span(t, a + i * step, a + i * step + len))) * 105).toFixed(1)}%)`))

  // The trailer plays once per visit. When it reaches the end, the section
  // collapses to its final frame, so scrolling back up never replays it.
  const KEY = 'orionac:trailer-seen'
  let done = false
  const seen = () => {
    try {
      return sessionStorage.getItem(KEY) === '1'
    } catch {
      return false
    }
  }
  const finish = () => {
    done = true
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      // Without storage it still plays only once per page load.
    }
    // Read the scroll position first: once the section shrinks, the browser
    // clamps it. Then take the removed height off, so nothing jumps.
    const y = scrollY
    const before = reveal.offsetHeight
    render(1)
    reveal.classList.add('done')
    const delta = before - reveal.offsetHeight
    if (y > reveal.offsetTop) window.scrollTo({ top: y - delta, behavior: 'instant' })
    removeEventListener('scroll', request)
    removeEventListener('resize', request)
  }

  let frame = 0
  const update = () => {
    frame = 0
    if (done) return
    const r = reveal.getBoundingClientRect()
    const p = clamp(-r.top / (r.height - innerHeight))
    render(p)
    if (p >= 1) finish()
  }
  const render = (p) => {
    const st = reveal.style
    const set = (k, v) => st.setProperty(k, typeof v === 'number' ? v.toFixed(4) : v)
    const open = out4(at(p, 'open'))
    set('--open', open)
    set('--close', out4(at(p, 'close')))

    // Defaults; each shot overrides what it needs.
    let zoom = 1.25 - 0.25 * open
    let ox = '50%'
    let oy = '55%'
    let sat = 0.92
    let bright = 1
    let shade = 0.35 * open
    let black = 0
    let bars = open
    ;[b1, b2, b3, b4, b5].forEach((b) => (b.style.display = 'none'))

    if (p >= T.s1[0] && p < T.s2[0]) {
      const t = at(p, 's1')
      zoom = 1 + 0.16 * t
      shade = 0.45
      b1.style.display = 'block'
      rise(l1, t, 0.12)
      // Out: the title drops away as the shot ends.
      b1.style.opacity = 1 - span(t, 0.9, 1)
    }
    if (inShot(p, 's2')) {
      const t = at(p, 's2')
      black = 1
      b2.style.display = 'grid'
      t2.style.transform = `scale(${mix(1.14, 1, t).toFixed(4)})`
      t2.style.opacity = span(t, 0.06, 0.07) * (1 - span(t, 0.92, 0.93))
    }
    if (inShot(p, 's3')) {
      const t = at(p, 's3')
      zoom = mix(2.3, 2.6, t)
      ox = '30%'
      oy = '28%'
      sat = 0.75
      bright = 0.5
      shade = 0.5
      b3.style.display = 'block'
      cards.forEach((c, i) => {
        const a = 0.06 + i * 0.3
        const live = t >= a && t < a + 0.27
        const k = span(t, a, a + 0.27)
        c.style.opacity = live ? 1 : 0
        c.style.transform = `scale(${mix(1.1, 1, out4(span(k, 0, 0.35))).toFixed(4)})`
      })
    }
    if (inShot(p, 's4')) {
      const t = at(p, 's4')
      black = 1 - span(t, 0.9, 0.98)
      b4.style.display = 'flex'
      rise(l4, t, 0.04)
      knock.style.opacity = span(t, 0.12, 0.14)
      sub4.style.opacity = span(t, 0.24, 0.3) * (1 - span(t, 0.48, 0.54))
      l4[0].parentElement.style.opacity = 1 - span(t, 0.48, 0.54)
      // Fly through the letters.
      const fly = in3(span(t, 0.55, 1))
      knock.style.transform = `scale(${(1 + fly * 70).toFixed(3)})`
      knock.style.transformOrigin = '50% 55%'
      zoom = mix(1.5, 1.3, span(t, 0.9, 1))
      shade = 0.2
    }
    if (p >= T.s5[0]) {
      const t = at(p, 's5')
      zoom = mix(1.3, 1, out4(span(t, 0, 0.6)))
      shade = 0.5
      bars = 1 - out4(span(t, 0.05, 0.4))
      b5.style.display = 'block'
      rise(l5, t, 0.2, 0.08, 0.14)
      sub5.style.opacity = span(t, 0.5, 0.6)
    }

    set('--zoom', zoom)
    set('--ox', ox)
    set('--oy', oy)
    set('--sat', sat)
    set('--bright', bright)
    set('--shade', shade)
    set('--black', black)
    set('--bars', bars)
  }
  const request = () => frame || (frame = requestAnimationFrame(update))
  if (seen()) {
    render(1)
    reveal.classList.add('done')
    done = true
  } else {
    addEventListener('scroll', request, { passive: true })
    addEventListener('resize', request)
    update()
  }
}

// Product rail arrows.
const rail = document.querySelector('[data-rail]')
document.querySelectorAll('[data-scroll]').forEach((b) =>
  b.addEventListener('click', () => rail?.scrollBy({ left: Number(b.dataset.scroll) * rail.clientWidth * 0.6, behavior: 'smooth' })),
)

// ASCII dot field: the Orionac mark drawn in ':' and '.', fading out.
const ascii = document.querySelector('[data-ascii]')
if (ascii) {
  const cols = 64
  const rows = 30
  const cx = 30
  const cy = 12
  const hx = 37
  const hy = 9
  let out = ''
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = (x - cx) / 30
      const dy = (y - cy) / 13
      const inMark = dx * dx + dy * dy < 1 && ((x - hx) / 10) ** 2 + ((y - hy) / 5) ** 2 > 1
      const fade = 1 - y / rows
      const r = Math.random()
      out += inMark ? (r < 0.75 * fade + 0.2 ? ':' : '.') : r < 0.12 * fade ? '.' : ' '
    }
    out += '\n'
  }
  ascii.textContent = out
}

// Story: the mark's hole follows the cursor like a pupil.
const story = document.querySelector('[data-story]')
if (story) {
  const hole = story.querySelector('.bm-hole')
  const mark = story.querySelector('.blink-mark')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduce) {
    addEventListener('pointermove', (e) => {
      const r = mark.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width * 0.55)
      const dy = e.clientY - (r.top + r.height * 0.42)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 600) * 7
      hole.style.setProperty('--px', `${((dx / d) * k).toFixed(2)}%`)
      hole.style.setProperty('--py', `${((dy / d) * k).toFixed(2)}%`)
    }, { passive: true })
    // Hovering the mark makes it blink straight away.
    mark.addEventListener('pointerenter', () => {
      hole.style.animation = 'none'
      void hole.getBoundingClientRect()
      hole.style.animation = 'blink 4.6s ease-in-out infinite -2s'
    })
  }
}

// Introducing Ally-1.0: an intro film made of code. A 20-second timeline drives
// six scenes (title, chat, one pass, weighing, decision, release date). It plays
// while on screen and loops, with no player chrome around it.
const film = document.querySelector('[data-film]')
if (film && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const DUR = 20
  const scenes = [...film.querySelectorAll('.sc')]
  const typed = [...film.querySelectorAll('[data-type]')]
  const rows = [...film.querySelectorAll('.acts li')]
  // Ally's own look: the horned mark, in green with a pink hint.
  const thought = thoughtGrid(film.querySelector('[data-thought]'), { steps: ALLY_STEPS, accent: ACCENT })
  const mark = pixelMark(film.querySelector('[data-pxmark]'), 24, { horns: true, steps: ALLY_STEPS, accent: ACCENT })
  const band = pixelBand(film.querySelector('[data-pxband]'), { steps: ALLY_STEPS, accent: ACCENT })
  const clamp = (v) => Math.min(1, Math.max(0, v))
  const span = (v, a, b) => clamp((v - a) / (b - a))
  const out3 = (t) => 1 - Math.pow(1 - t, 3)
  // Scene windows in seconds: [in, out].
  // Intro card, chat, thinking, weighing, decision, release date.
  const W = [[0, 3.2], [3.2, 8], [8, 11.6], [11.6, 14.8], [14.8, 18], [18, 20]]
  // Final probabilities, and the noise they settle out of.
  const FINAL = [0.02, 0.01, 0.07, 0.03, 0.87]

  let t = 0
  let last = 0
  let visible = false

  const render = () => {
    scenes.forEach((sc, i) => {
      const [a, b] = W[i]
      const live = t >= a && t < b
      // Hard-ish cuts: a quick fade in, a quick fade out.
      const o = live ? Math.min(span(t, a, a + 0.25), 1 - span(t, b - 0.2, b)) : 0
      sc.style.opacity = o.toFixed(3)
      sc.style.transform = `scale(${(1.04 - 0.04 * out3(span(t, a, a + 0.8))).toFixed(4)})`
    })
    // Scene 1: messages type in, one after another.
    typed.forEach((el, i) => {
      const a = 3.5 + i * 1.1
      const n = Math.floor(span(t, a, a + 0.9) * el.dataset.type.length)
      const txt = el.dataset.type.slice(0, n)
      if (el.textContent !== txt) el.textContent = txt
    })
    // Intro: the mark assembles from blocks.
    if (t < W[0][1]) mark(span(t, 0.1, 1.6), t)
    // Thinking: the steps jump across the grid while the scene is up.
    if (t >= W[2][0] && t < W[2][1]) thought(t, span(t, W[2][0] + 0.3, W[2][1] - 0.4))
    // Release date: the pixel band rises.
    if (t >= W[5][0]) band(t)
    // Weighing: the bars race, then settle on the decision.
    const k = out3(span(t, 11.9, 14.2))
    rows.forEach((li, i) => {
      const wobble = (Math.sin(t * 9 + i * 1.7) * 0.5 + 0.5) * 0.35 * (1 - k)
      const v = FINAL[i] * k + wobble
      li.querySelector('i').style.setProperty('--v', `${(v * 100).toFixed(1)}%`)
      li.querySelector('em').textContent = v.toFixed(2)
      li.classList.toggle('win', i === 4 && k > 0.92)
    })
  }

  const loop = (now) => {
    const dt = last ? (now - last) / 1000 : 0
    last = now
    if (visible) {
      t = (t + dt) % DUR
      render()
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  render()

  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.3 }).observe(film)
}
