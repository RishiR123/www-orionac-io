// Pixel graphics for Ally, in the spirit of Mistral's block art: flat squares,
// stepped colours, no glow. Everything is drawn crisp on a canvas.
import { HORNS_BOX, HORNS_PATH, MARK_BOX, MARK_PATH } from './markpath.js'

// Orionac pink, stepped from deep to pale, plus off-white.
export const STEPS = ['#c2185b', '#e0408a', '#ff69b4', '#ff8fc6', '#ffb6d9', '#ffd9ec', '#f5f5f5']
// Ally green, stepped the same way. Ally carries a pink hint (ACCENT).
export const ACCENT = '#ff69b4'
export const ALLY_STEPS = ['#0d7a42', '#17a65a', '#2fd27a', '#62e29c', '#9cefc0', '#d2f9e4', '#f5f5f5']
// The faint link drawn between reasoning steps, per palette.
const LINK = new Map([[STEPS, '#5a2340'], [ALLY_STEPS, '#1d4a33']])

/** Size a canvas to its CSS box at device pixel ratio; returns the 2D context. */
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

const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** The mark rasterised to an n×n grid of cells; with horns, Ally's mark. */
export function markCells(n, horns = false) {
  const c = document.createElement('canvas')
  c.width = n
  c.height = n
  const g = c.getContext('2d', { willReadFrequently: true })
  const [x, y, w, h] = horns ? HORNS_BOX : MARK_BOX
  const s = n / Math.max(w, h)
  g.setTransform(s, 0, 0, s, -x * s + (n - w * s) / 2, -y * s + (n - h * s) / 2)
  g.fill(new Path2D(MARK_PATH), 'evenodd')
  if (horns) g.fill(new Path2D(HORNS_PATH))
  const px = g.getImageData(0, 0, n, n).data
  const cells = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (px[(j * n + i) * 4 + 3] > 110) cells.push([i, j])
  return cells
}

/**
 * The mark built from pixel blocks. progress 0…1 assembles it from the
 * top-left corner; shading steps across the diagonal like Mistral's logo.
 */
export function pixelMark(canvas, n = 22, { horns = false, steps = STEPS, accent = null } = {}) {
  const cells = markCells(n, horns)
  // With an accent, the horn tips (the top rows) take it.
  const top = Math.min(...cells.map(([, j]) => j))
  const order = cells.map(([i, j], k) => (i + j) / (2 * n) + hash(k) * 0.12)
  return (progress = 1, t = 0) => {
    const { ctx, w, h } = fit(canvas)
    ctx.clearRect(0, 0, w, h)
    const size = Math.floor(Math.min(w, h) / n)
    const ox = Math.floor((w - size * n) / 2)
    const oy = Math.floor((h - size * n) / 2)
    cells.forEach(([i, j], k) => {
      if (order[k] > progress * 1.15) return
      const shade = Math.min(steps.length - 2, Math.floor(((i + j) / (2 * n)) * 4.6) + 1)
      // A few blocks shimmer one step lighter now and then.
      const flick = hash(k * 7 + Math.floor(t * 3)) > 0.97 ? 1 : 0
      ctx.fillStyle = steps[Math.min(steps.length - 1, shade + flick)]
      if (accent && (j < top + 3 || (flick && hash(k) > 0.5))) ctx.fillStyle = accent
      ctx.fillRect(ox + i * size, oy + j * size, size, size)
    })
  }
}

/** A band of stepped pixel columns, deep pink at the bottom to pale at the top. */
export function pixelBand(canvas, { cell = 16, steps = STEPS, accent = null } = {}) {
  return (t = 0) => {
    const { ctx, w, h } = fit(canvas)
    ctx.clearRect(0, 0, w, h)
    const cols = Math.ceil(w / cell)
    const rows = Math.ceil(h / cell)
    for (let c = 0; c < cols; c++) {
      // Each column's height rises and falls slowly, in whole blocks.
      const wave = Math.sin(c * 0.21 + t * 0.6) * 0.5 + Math.sin(c * 0.07 - t * 0.3) * 0.5
      const height = Math.max(1, Math.round(((wave + 1) / 2) * rows * 0.85 + hash(c) * 2))
      for (let r = 0; r < height; r++) {
        const step = Math.min(steps.length - 1, Math.floor((r / rows) * steps.length))
        ctx.fillStyle = steps[step]
        // The odd column is capped with the accent.
        if (accent && r === height - 1 && hash(c * 3.3) > 0.72) ctx.fillStyle = accent
        ctx.fillRect(c * cell, h - (r + 1) * cell, cell - 1, cell - 1)
      }
    }
  }
}

/**
 * "Thinking in a high-dimensional space, not in words": a grid of dim blocks.
 * Each reasoning step lights a cluster of blocks; candidates flicker around
 * it, then the step jumps to the next cluster. Not a diagram of the model.
 */
export function thoughtGrid(canvas, { hops = 6, steps = STEPS, accent = null } = {}) {
  const link = LINK.get(steps) ?? '#333'
  const stops = []
  for (let s = 0; s <= hops; s++) stops.push([0.12 + hash(s * 3.1) * 0.76, 0.18 + hash(s * 5.7 + 2) * 0.64])
  return (t, progress) => {
    const { ctx, w, h } = fit(canvas)
    ctx.clearRect(0, 0, w, h)
    const cell = Math.max(8, Math.floor(w / 64))
    const cols = Math.floor(w / cell)
    const rows = Math.floor(h / cell)
    // The space: dim blocks, faintly alive.
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i
        const lit = hash(k + Math.floor(t * 8) * 0.013) > 0.985
        ctx.fillStyle = lit ? '#2a2a30' : '#18181c'
        ctx.fillRect(i * cell, j * cell, cell - 2, cell - 2)
      }
    const along = Math.min(0.9999, Math.max(0, progress)) * hops
    const step = Math.floor(along)
    const f = along - step
    const at = (s) => [Math.floor(stops[s][0] * cols), Math.floor(stops[s][1] * rows)]
    const block = (ci, cj, r, colour) => {
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          const i = ci + di
          const j = cj + dj
          if (i < 0 || j < 0 || i >= cols || j >= rows || Math.abs(di) + Math.abs(dj) > r + 0.5) continue
          ctx.fillStyle = colour
          ctx.fillRect(i * cell, j * cell, cell - 2, cell - 2)
        }
    }
    // Steps already taken: solid, stepping lighter as they recede.
    for (let s = 0; s < step; s++) {
      const [ci, cj] = at(s)
      block(ci, cj, 1, steps[Math.min(steps.length - 2, 1 + (step - s))])
      const [ni, nj] = at(s + 1)
      // The link between steps, as a stepped pixel line.
      const n = Math.max(Math.abs(ni - ci), Math.abs(nj - cj))
      for (let k = 1; k < n; k++) {
        const i = Math.round(ci + ((ni - ci) * k) / n)
        const j = Math.round(cj + ((nj - cj) * k) / n)
        ctx.fillStyle = link
        ctx.fillRect(i * cell, j * cell, cell - 2, cell - 2)
      }
    }
    // The current step: candidates flicker, then it locks in.
    const [ci, cj] = at(step)
    if (f < 0.6) {
      for (let k = 0; k < 7; k++) {
        const di = Math.round((hash(step * 11 + k + Math.floor(t * 14)) - 0.5) * 10)
        const dj = Math.round((hash(step * 13 + k * 3 + Math.floor(t * 14)) - 0.5) * 8)
        ctx.fillStyle = accent && k % 3 === 0 ? accent : steps[4]
        ctx.fillRect((ci + di) * cell, (cj + dj) * cell, cell - 2, cell - 2)
      }
    }
    block(ci, cj, f < 0.6 ? 1 : 2, steps[2])
    block(ci, cj, 0, accent ?? steps[6])
  }
}
