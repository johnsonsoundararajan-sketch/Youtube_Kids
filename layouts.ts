import { drawBuiltinElement, isBuiltinElement, DrawCtx, ElementSpec } from './elements'
import { inferLayout, normalizeElementId } from './element-registry.mjs'

const unit = (v: number) => Math.min(1, Math.max(0, v))
const ease = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x))

function drawConnector(
 ctx: DrawCtx,
 x1: number,
 y1: number,
 x2: number,
 y2: number,
 col: string,
 progress: number
) {
 const { g } = ctx
 const dx = x2 - x1, dy = y2 - y1
 const len = Math.hypot(dx, dy) * unit(progress)
 if (len < 4) return
 g.save()
 g.translate(x1, y1)
 g.rotate(Math.atan2(dy, dx))
 g.strokeStyle = col
 g.lineWidth = 5
 g.lineCap = 'round'
 g.beginPath()
 g.moveTo(0, 0)
 g.lineTo(len, 0)
 g.stroke()
 if (len > 24) {
  g.beginPath()
  g.moveTo(len - 14, -9)
  g.lineTo(len, 0)
  g.lineTo(len - 14, 9)
  g.stroke()
 }
 g.restore()
}

export function renderDynamicBoard(ctx: DrawCtx, q: any): boolean {
 const rawElements: ElementSpec[] = Array.isArray(q.elements) ? q.elements : []
 const elements: ElementSpec[] = rawElements.length
  ? rawElements
  : isBuiltinElement(q.type)
  ? [{ id: q.type, label: q.labels?.[0] || '' }]
  : []

 if (!elements.length) return false

 const layout = inferLayout({ ...q, elements })
 const { g, p, t, blue, orange, green, ink, dark, text, rect } = ctx
 const labels: string[] = Array.isArray(q.labels) ? q.labels : []
 const n = elements.length

 const withLabel = (el: ElementSpec, k: number): ElementSpec => ({
  ...el,
  label: el.label ?? labels[k] ?? ''
 })

 if (layout === 'side_by_side' || layout === 'before_and_after' || layout === 'numerical_comparison') {
  const count = Math.min(3, n)
  const xs = count === 1 ? [600] : count === 2 ? [365, 845] : [250, 600, 950]
  const size = count === 1 ? 260 : count === 2 ? 235 : 195
  if (count === 2) {
   if (layout === 'before_and_after') {
    drawConnector(ctx, 515, 445, 695, 445, green, ease(p * 2))
   } else {
    g.save()
    g.strokeStyle = ink + '33'
    g.lineWidth = 3
    g.setLineDash([8, 8])
    g.beginPath(); g.moveTo(605, 265); g.lineTo(605, 650); g.stroke()
    g.restore()
   }
  }
  for (let k = 0; k < count; k++) {
   const el = withLabel(elements[k], k)
   const cx = el.x ?? xs[k]
   const cy = el.y ?? 445
   const sz = el.size ?? size
   if (!drawBuiltinElement(ctx, el.id, cx, cy, sz, el)) {
    throw Error('Unsupported built-in element: ' + el.id)
   }
  }
  return true
 }

 if (layout === 'cause_and_effect') {
  const first = withLabel(elements[0], 0)
  const second = withLabel(elements[1] || elements[0], 1)
  drawBuiltinElement(ctx, first.id, first.x ?? 335, first.y ?? 445, first.size ?? 220, first)
  drawConnector(ctx, 475, 445, 715, 445, orange, ease(p * 1.8))
  drawBuiltinElement(ctx, second.id, second.x ?? 865, second.y ?? 445, second.size ?? 220, second)
  return true
 }

 if (layout === 'timeline') {
  const count = Math.min(4, Math.max(2, n))
  const startX = 220, endX = 980
  drawConnector(ctx, startX, 465, endX, 465, blue, ease(p * 1.5))
  for (let k = 0; k < count; k++) {
   const el = withLabel(elements[k % n], k)
   const cx = el.x ?? startX + ((endX - startX) * k) / Math.max(1, count - 1)
   const cy = el.y ?? (k % 2 === 0 ? 355 : 555)
   drawBuiltinElement(ctx, el.id, cx, cy, el.size ?? 145, { ...el, label: '' })
   if (el.label) text(el.label, cx, cy + (k % 2 === 0 ? 105 : 105), 32, k % 2 ? orange : blue, 230, ease(p * count - k + 0.3))
  }
  return true
 }

 if (layout === 'step_by_step') {
  const count = Math.min(4, n)
  for (let k = 0; k < count; k++) {
   const el = withLabel(elements[k], k)
   const cx = el.x ?? (count === 1 ? 600 : 210 + (780 * k) / (count - 1))
   const cy = el.y ?? 435
   if (k < count - 1) {
    const nx = 210 + (780 * (k + 1)) / (count - 1)
    drawConnector(ctx, cx + 95, cy, nx - 95, cy, green, ease(p * count - k))
   }
   drawBuiltinElement(ctx, el.id, cx, cy, el.size ?? 170, el)
  }
  return true
 }

 if (layout === 'question_and_answer') {
  const main = withLabel(elements[0], 0)
  if (n === 1 && normalizeElementId(main.id) === 'question_mark') {
   drawBuiltinElement(ctx, 'question_mark', 600, 445, 250, main)
  } else {
   drawBuiltinElement(ctx, main.id, main.x ?? 520, main.y ?? 450, main.size ?? 255, main)
   if (n > 1) {
    const second = withLabel(elements[1], 1)
    drawBuiltinElement(ctx, second.id, second.x ?? 860, second.y ?? 450, second.size ?? 190, second)
   } else {
    drawBuiltinElement(ctx, 'question_mark', 895, 365, 130, { id: 'question_mark' })
   }
  }
  return true
 }

 if (layout === 'conclusion_summary') {
  const main = withLabel(elements[0], 0)
  drawBuiltinElement(ctx, main.id, main.x ?? 420, main.y ?? 445, main.size ?? 230, main)
  drawBuiltinElement(ctx, 'checkmark', 835, 385, 150, { id: 'checkmark' })
  if (labels.length > 1) {
   text(labels.slice(1).join('  •  '), 835, 535, 34, green, 420, ease(p * 1.5))
  } else if (q.heading) {
   text(q.heading, 835, 535, 34, green, 420, ease(p * 1.5))
  }
  return true
 }

 // 'central', 'scientific_demo', 'full_board'
 const main = withLabel(elements[0], 0)
 const sz = layout === 'full_board' ? 320 : 275
 drawBuiltinElement(ctx, main.id, main.x ?? 600, main.y ?? 445, main.size ?? sz, main)
 if (n > 1) {
  for (let k = 1; k < Math.min(3, n); k++) {
   const sec = withLabel(elements[k], k)
   const sx = sec.x ?? (k === 1 ? 230 : 970)
   const sy = sec.y ?? 445
   drawBuiltinElement(ctx, sec.id, sx, sy, sec.size ?? 165, sec)
  }
 }
 // Subtle highlight pill if extra labels exist
 if (labels.length > n) {
  const extra = labels.slice(n).join('  •  ')
  rect(220, 675, 760, 56, dark ? '#16354d' : '#eef5fb', 14)
  text(extra, 600, 703, 32, blue, 720, ease(p * 1.6))
 }
 return true
}
