// Review tools for the frames, plus the pixel art. The art is drawn by the
// site's own helpers in src/pixel.js, so the frames show the real thing.
import { ACCENT, ALLY_STEPS, STEPS, pixelBand, pixelMark } from '/src/pixel.js'

const TYPES = [
  ['a', 'A · Switzer'],
  ['b', 'B · Anek'],
  ['c', 'C · Bricolage'],
  ['d', 'D · Zodiak'],
  ['g', 'Now · Geist'],
]
const KEY = 'orionac:frame-type'

const read = () => {
  try {
    return localStorage.getItem(KEY) || 'g'
  } catch {
    return 'g'
  }
}

// Pixel art redraws when the typeface changes only because layout can shift.
const draw = () => {
  document.querySelectorAll('[data-px]').forEach((c) => {
    const [kind, n] = c.dataset.px.split(':')
    if (kind === 'mark') pixelMark(c, Number(n) || 22)(1, 0)
    if (kind === 'ally') pixelMark(c, Number(n) || 20, { horns: true, steps: ALLY_STEPS, accent: ACCENT })(1, 0)
    if (kind === 'band') pixelBand(c, { steps: STEPS })(2.4)
  })
}

const setType = (t) => {
  document.body.dataset.type = t
  try {
    localStorage.setItem(KEY, t)
  } catch {
    // Without storage the choice lasts for this page only.
  }
  document.querySelectorAll('[data-set-type]').forEach((b) => b.classList.toggle('on', b.dataset.setType === t))
  document.querySelectorAll('.spec').forEach((s) => s.classList.toggle('on', s.dataset.type === t))
  requestAnimationFrame(draw)
}

const tools = document.createElement('div')
tools.className = 'tools'
tools.innerHTML =
  TYPES.map(([t, name]) => `<button type="button" data-set-type="${t}">${name}</button>`).join('') +
  (document.querySelector('.note') ? '<button type="button" data-notes>Notes on / off</button>' : '')
document.body.append(tools)

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-set-type]')
  if (t) setType(t.dataset.setType)
  if (e.target.closest('[data-notes]')) document.body.classList.toggle('notes-off')
})

setType(read())
document.fonts?.ready.then(draw)
addEventListener('resize', draw)
