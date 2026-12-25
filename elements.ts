import { normalizeElementId, BUILTIN_ELEMENTS } from './element-registry.mjs'

export interface DrawCtx {
 g: CanvasRenderingContext2D
 art: Map<string, HTMLImageElement>
 t: number
 p: number
 tau: boolean
 dark: boolean
 ink: string
 blue: string
 orange: string
 green: string
 text: (s: string, x: number, y: number, size: number, color?: string, width?: number, p?: number) => void
 rect: (x: number, y: number, w: number, h: number, color: string, r?: number) => void
}

export interface ElementSpec {
 id: string
 x?: number
 y?: number
 size?: number
 animation?: string
 startTime?: number
 endTime?: number
 label?: string
 params?: Record<string, any>
}

const pi = Math.PI
const unit = (v: number) => Math.min(1, Math.max(0, v))
const ease = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x))

export function isBuiltinElement(id: string): boolean {
 return BUILTIN_ELEMENTS.includes(normalizeElementId(id))
}

export function drawBuiltinElement(
 ctx: DrawCtx,
 rawId: string,
 x: number,
 y: number,
 size: number,
 el: ElementSpec = { id: rawId }
): boolean {
 const id = normalizeElementId(rawId)
 const { g, art, t, p, tau, dark, ink, blue, orange, green, text, rect } = ctx
 const r = size * 0.5
 const u = ease(p)
 const params = el.params || {}

 function disk(cx: number, cy: number, rad: number, col: string | CanvasGradient) {
  g.beginPath(); g.arc(cx, cy, rad, 0, 2 * pi); g.fillStyle = col; g.fill()
 }
 function ring(cx: number, cy: number, rad: number, col: string, w = 3) {
  g.beginPath(); g.arc(cx, cy, rad, 0, 2 * pi); g.strokeStyle = col; g.lineWidth = w; g.stroke()
 }
 function halo(cx: number, cy: number, rad: number, col: string) {
  const grad = g.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad)
  grad.addColorStop(0, col); grad.addColorStop(1, col.slice(0, 7) + '00')
  disk(cx, cy, rad, grad)
 }
 function arrow(x1: number, y1: number, x2: number, y2: number, col: string, w = 5, reveal = 1) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) * unit(reveal)
  if (len < 2) return
  g.save(); g.translate(x1, y1); g.rotate(Math.atan2(dy, dx))
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'
  g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke()
  if (len > 18) {
   g.beginPath(); g.moveTo(len - 13, -8); g.lineTo(len, 0); g.lineTo(len - 13, 8); g.stroke()
  }
  g.restore()
 }
 function drawEarth(cx: number, cy: number, rad: number, spin = 0, tilt = 0.41) {
  const im = art.get('earth')
  g.save(); g.translate(cx, cy)
  if (im) {
   g.save(); g.beginPath(); g.arc(0, 0, rad, 0, 2 * pi); g.clip()
   const w = rad * 2 * 1.407
   g.rotate(tilt * 0.25)
   g.drawImage(im, -w / 2 + Math.sin(spin) * rad * 0.14, -w / 2, w, w)
   g.restore()
  } else {
   const ocean = g.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.1, 0, 0, rad)
   ocean.addColorStop(0, '#5ec6ff'); ocean.addColorStop(0.65, '#1976d2'); ocean.addColorStop(1, '#0b3d75')
   disk(0, 0, rad, ocean)
   g.save(); g.beginPath(); g.arc(0, 0, rad, 0, 2 * pi); g.clip()
   const shift = ((spin / (2 * pi)) % 1) * rad * 2.2
   for (const ox of [-rad * 2.2, 0, rad * 2.2]) {
    g.fillStyle = '#38a169'
    g.beginPath(); g.ellipse(ox + shift - rad * 0.25, -rad * 0.2, rad * 0.42, rad * 0.28, 0.3, 0, 2 * pi); g.fill()
    g.beginPath(); g.ellipse(ox + shift + rad * 0.3, rad * 0.22, rad * 0.32, rad * 0.35, -0.4, 0, 2 * pi); g.fill()
   }
   g.restore()
  }
  const shade = g.createRadialGradient(-rad * 0.32, -rad * 0.32, rad * 0.1, 0, 0, rad)
  shade.addColorStop(0, '#ffffff38'); shade.addColorStop(0.68, '#076c9b12'); shade.addColorStop(1, '#092344aa')
  disk(0, 0, rad, shade)
  ring(0, 0, rad, dark ? '#8bd5ff88' : '#1b5f9e66', 2.5)
  g.restore()
 }
 function drawMars(cx: number, cy: number, rad: number, spin = 0) {
  g.save(); g.translate(cx, cy)
  const grad = g.createRadialGradient(-rad * 0.32, -rad * 0.32, rad * 0.08, 0, 0, rad)
  grad.addColorStop(0, '#f38c61'); grad.addColorStop(0.55, '#c84b28'); grad.addColorStop(1, '#6f1f11')
  disk(0, 0, rad, grad)
  g.save(); g.beginPath(); g.arc(0, 0, rad, 0, 2 * pi); g.clip()
  const shift = ((spin / (2 * pi)) % 1) * rad * 2.2
  for (const ox of [-rad * 2.2, 0, rad * 2.2]) {
   g.fillStyle = '#912e1888'
   g.beginPath(); g.ellipse(ox + shift - rad * 0.15, rad * 0.08, rad * 0.36, rad * 0.18, 0.2, 0, 2 * pi); g.fill()
   disk(ox + shift + rad * 0.32, -rad * 0.24, rad * 0.13, '#7b251388')
   disk(ox + shift - rad * 0.42, rad * 0.32, rad * 0.09, '#7b251377')
  }
  // Polar ice cap
  g.fillStyle = '#fff5eecc'
  g.beginPath(); g.ellipse(0, -rad * 0.88, rad * 0.36, rad * 0.13, 0, 0, 2 * pi); g.fill()
  g.restore()
  ring(0, 0, rad, dark ? '#ff9d7866' : '#8d2d1766', 2.5)
  g.restore()
 }

 g.save()
 g.globalAlpha *= Math.min(1, p * 4 + 0.12)

 switch (id) {
  // === SPACE & ASTRONOMY ===
  case 'sun': {
   halo(x, y, r * 1.45, '#ffb42eb8')
   g.save(); g.translate(x, y); g.rotate(t * 0.25)
   for (let k = 0; k < 12; k++) {
    const a = (k * pi) / 6
    g.strokeStyle = '#ff9800cc'; g.lineWidth = 5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72)
    g.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02); g.stroke()
   }
   const sunGrad = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.65)
   sunGrad.addColorStop(0, '#fff7b2'); sunGrad.addColorStop(0.5, '#ffb703'); sunGrad.addColorStop(1, '#e85d04')
   disk(0, 0, r * 0.65, sunGrad)
   g.restore()
   break
  }
  case 'earth': {
   halo(x, y, r * 1.15, '#4dbafd44')
   drawEarth(x, y, r * 0.78, t * 0.45)
   break
  }
  case 'moon': {
   const fill = g.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.08, x, y, r * 0.72)
   fill.addColorStop(0, '#f8f5e6'); fill.addColorStop(0.7, '#b8bdc9'); fill.addColorStop(1, '#6f7480')
   disk(x, y, r * 0.72, fill)
   disk(x - r * 0.22, y - r * 0.18, r * 0.15, '#8e93a1')
   disk(x + r * 0.2, y + r * 0.16, r * 0.11, '#858a98')
   disk(x + r * 0.12, y - r * 0.28, r * 0.08, '#9da2af')
   ring(x, y, r * 0.72, ink + '44', 2)
   break
  }
  case 'mars': {
   halo(x, y, r * 1.12, '#e76f5133')
   drawMars(x, y, r * 0.76, t * 0.43)
   break
  }
  case 'planets': {
   // Ringed Saturn-like planet
   const pr = r * 0.56
   const pGrad = g.createRadialGradient(x - pr * 0.3, y - pr * 0.3, pr * 0.1, x, y, pr)
   pGrad.addColorStop(0, '#ffe3a8'); pGrad.addColorStop(0.6, '#d99b43'); pGrad.addColorStop(1, '#8b5a1e')
   g.save(); g.translate(x, y); g.rotate(-0.28)
   g.strokeStyle = '#f4d38c99'; g.lineWidth = 10
   g.beginPath(); g.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, pi, 2 * pi); g.stroke()
   disk(0, 0, pr, pGrad)
   g.strokeStyle = '#f4d38ce0'; g.lineWidth = 11
   g.beginPath(); g.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, 0, pi); g.stroke()
   g.restore()
   break
  }
  case 'stars': {
   const pts = [[-0.6, -0.5, 14], [0.55, -0.45, 11], [0, 0, 22], [-0.45, 0.5, 12], [0.58, 0.42, 16], [-0.15, -0.68, 9]]
   for (let k = 0; k < pts.length; k++) {
    const [ox, oy, sr] = pts[k]
    const sc = 0.75 + 0.3 * Math.sin(t * 2.5 + k * 1.4)
    g.save(); g.translate(x + ox * r, y + oy * r); g.scale(sc, sc)
    g.fillStyle = k % 2 ? '#ffd166' : '#8ecae6'
    g.beginPath()
    for (let j = 0; j < 8; j++) {
     const a = (j * pi) / 4, rad = j % 2 ? sr * 0.32 : sr
     if (j === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
     else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
    }
    g.closePath(); g.fill(); g.restore()
   }
   break
  }
  case 'asteroid': {
   g.save(); g.translate(x, y); g.rotate(t * 0.35)
   g.fillStyle = '#8d8278'; g.strokeStyle = ink; g.lineWidth = 3
   g.beginPath()
   const verts = [[-0.6, -0.3], [-0.2, -0.65], [0.4, -0.5], [0.68, -0.05], [0.45, 0.52], [-0.15, 0.62], [-0.62, 0.25]]
   verts.forEach(([vx, vy], k) => k === 0 ? g.moveTo(vx * r, vy * r) : g.lineTo(vx * r, vy * r))
   g.closePath(); g.fill(); g.stroke()
   disk(-r * 0.15, -r * 0.12, r * 0.14, '#6b625a'); disk(r * 0.2, r * 0.18, r * 0.1, '#6b625a')
   g.restore()
   break
  }
  case 'satellite': {
   g.save(); g.translate(x, y + Math.sin(t * 1.4) * 6); g.rotate(-0.2)
   rect(-r * 0.88, -r * 0.18, r * 0.58, r * 0.36, blue, 4)
   rect(r * 0.3, -r * 0.18, r * 0.58, r * 0.36, blue, 4)
   g.strokeStyle = '#d6f1ff'; g.lineWidth = 2
   for (const sx of [-r * 0.68, -r * 0.48, r * 0.5, r * 0.7]) {
    g.beginPath(); g.moveTo(sx, -r * 0.16); g.lineTo(sx, r * 0.16); g.stroke()
   }
   rect(-r * 0.25, -r * 0.26, r * 0.5, r * 0.52, orange, 6)
   disk(0, r * 0.32, r * 0.1, ink)
   for (let k = 1; k <= 3; k++) {
    g.globalAlpha = ((t * 1.5 - k * 0.25) % 1 + 1) % 1 * 0.8
    g.strokeStyle = green; g.lineWidth = 3
    g.beginPath(); g.arc(0, r * 0.34, k * r * 0.18, 0.25 * pi, 0.75 * pi); g.stroke()
   }
   g.restore()
   break
  }
  case 'rocket': {
   const lift = Math.sin(t * 3) * 5
   g.save(); g.translate(x, y + lift); g.rotate(-0.35)
   // Exhaust flame
   const fl = r * (0.45 + 0.15 * Math.sin(t * 18))
   g.fillStyle = '#ff9f1c'; g.beginPath(); g.moveTo(-r * 0.14, r * 0.42); g.lineTo(0, r * 0.42 + fl); g.lineTo(r * 0.14, r * 0.42); g.closePath(); g.fill()
   // Fins
   g.fillStyle = orange
   g.beginPath(); g.moveTo(-r * 0.2, r * 0.18); g.lineTo(-r * 0.44, r * 0.45); g.lineTo(-r * 0.18, r * 0.4); g.closePath(); g.fill()
   g.beginPath(); g.moveTo(r * 0.2, r * 0.18); g.lineTo(r * 0.44, r * 0.45); g.lineTo(r * 0.18, r * 0.4); g.closePath(); g.fill()
   // Body
   g.fillStyle = dark ? '#e2e8f0' : '#ffffff'; g.strokeStyle = ink; g.lineWidth = 3.5
   g.beginPath(); g.moveTo(0, -r * 0.72); g.quadraticCurveTo(r * 0.3, -r * 0.25, r * 0.2, r * 0.42)
   g.lineTo(-r * 0.2, r * 0.42); g.quadraticCurveTo(-r * 0.3, -r * 0.25, 0, -r * 0.72); g.fill(); g.stroke()
   disk(0, -r * 0.15, r * 0.13, blue); ring(0, -r * 0.15, r * 0.13, ink, 2.5)
   g.restore()
   break
  }
  case 'planet_rotation': {
   const planet = String(params.planet || '').toLowerCase()
   const isMars = planet === 'mars'
   const speed = isMars ? 0.95 : 1.0
   const spin = t * speed * (params.speed || 1)
   const tilt = isMars ? 0.44 : 0.41
   g.save(); g.translate(x, y)
   // Tilted axis rod behind
   g.save(); g.rotate(tilt)
   g.strokeStyle = ink; g.lineWidth = 4; g.setLineDash([6, 5])
   g.beginPath(); g.moveTo(0, -r * 0.95); g.lineTo(0, r * 0.95); g.stroke()
   g.restore()
   if (isMars) drawMars(0, 0, r * 0.66, spin)
   else drawEarth(0, 0, r * 0.66, spin, tilt)
   // Equator rotation arrow
   g.strokeStyle = orange; g.lineWidth = 4
   g.beginPath(); g.ellipse(0, 0, r * 0.86, r * 0.24, tilt, 0.15, pi - 0.15); g.stroke()
   const ax = Math.cos(pi - 0.15) * r * 0.86, ay = Math.sin(pi - 0.15) * r * 0.24
   g.save(); g.rotate(tilt)
   g.fillStyle = orange; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + 12, ay - 9); g.lineTo(ax + 10, ay + 9); g.closePath(); g.fill()
   g.restore()
   g.restore()
   break
  }
  case 'orbital_path': {
   const rx = r * 0.92, ry = r * 0.48
   g.save(); g.translate(x, y)
   g.strokeStyle = blue; g.lineWidth = 3; g.setLineDash([8, 8])
   g.beginPath(); g.ellipse(0, 0, rx, ry, -0.15, 0, 2 * pi); g.stroke(); g.setLineDash([])
   disk(0, 0, r * 0.22, '#ffb703')
   const a = t * 0.9
   const px = Math.cos(a) * rx, py = Math.sin(a) * ry
   g.save(); g.rotate(-0.15); drawEarth(px, py, r * 0.16, t); g.restore()
   g.restore()
   break
  }
  case 'planetary_axis': {
   const tilt = params.tilt ?? 0.42
   g.save(); g.translate(x, y)
   // Vertical reference
   g.strokeStyle = ink + '55'; g.lineWidth = 2.5; g.setLineDash([5, 5])
   g.beginPath(); g.moveTo(0, -r * 0.95); g.lineTo(0, r * 0.95); g.stroke(); g.setLineDash([])
   drawEarth(0, 0, r * 0.58, t * 0.4, tilt)
   g.save(); g.rotate(tilt)
   g.strokeStyle = orange; g.lineWidth = 5
   g.beginPath(); g.moveTo(0, -r * 0.92); g.lineTo(0, r * 0.92); g.stroke()
   disk(0, -r * 0.92, 6, orange); disk(0, r * 0.92, 6, orange)
   g.restore()
   g.strokeStyle = green; g.lineWidth = 3
   g.beginPath(); g.arc(0, 0, r * 0.78, -pi / 2, -pi / 2 + tilt); g.stroke()
   g.restore()
   break
  }
  case 'day_night': {
   const isMars = String(params.planet || '').toLowerCase() === 'mars'
   const rad = r * 0.68
   g.save(); g.translate(x, y)
   // Sunbeams from left
   for (let k = -2; k <= 2; k++) arrow(-r * 1.15, k * r * 0.25, -rad - 12, k * r * 0.25, '#f59e0b', 4, 0.4 + 0.6 * ((t * 0.6 + k * 0.1) % 1))
   if (isMars) drawMars(0, 0, rad, t * 0.5)
   else drawEarth(0, 0, rad, t * 0.5)
   // Night shadow on right half
   g.save(); g.beginPath(); g.arc(0, 0, rad, -pi / 2, pi / 2); g.closePath()
   g.fillStyle = '#091529aa'; g.fill(); g.restore()
   // Terminator line
   g.strokeStyle = '#ffd166'; g.lineWidth = 3
   g.beginPath(); g.moveTo(0, -rad); g.lineTo(0, rad); g.stroke()
   g.restore()
   break
  }
  case 'solar_system': {
   disk(x, y, r * 0.18, '#ffb703'); halo(x, y, r * 0.3, '#ffb70388')
   const radii = [0.3, 0.44, 0.6, 0.76, 0.94]
   const cols = ['#9e8576', '#e0a96d', '#2b8cbe', '#d14b28', '#d49a6a']
   const sizes = [6, 9, 11, 8, 16]
   radii.forEach((rf, k) => {
    const rx = r * rf, ry = r * rf * 0.52
    g.strokeStyle = dark ? '#90cdf444' : '#3182ce44'; g.lineWidth = 2
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 2 * pi); g.stroke()
    const a = k * 1.4 + t * (1.2 / (k + 1))
    disk(x + Math.cos(a) * rx, y + Math.sin(a) * ry, sizes[k], cols[k])
   })
   break
  }

  // === SCIENCE & PHYSICS ===
  case 'gravity': {
   // Curved gravity well + falling sphere + downward arrows
   g.strokeStyle = blue; g.lineWidth = 3
   for (let k = -2; k <= 2; k++) {
    const yy = y + r * 0.25 + k * 14
    g.beginPath(); g.moveTo(x - r * 0.85, yy); g.quadraticCurveTo(x, yy + 36, x + r * 0.85, yy); g.stroke()
   }
   const fall = ((t * 0.65) % 1)
   const ay = y - r * 0.75 + fall * r * 0.85
   disk(x, ay, r * 0.22, orange); ring(x, ay, r * 0.22, ink, 2.5)
   arrow(x - r * 0.45, y - r * 0.5, x - r * 0.45, y + r * 0.15, green, 4, 1)
   arrow(x + r * 0.45, y - r * 0.5, x + r * 0.45, y + r * 0.15, green, 4, 1)
   break
  }
  case 'magnetic_field':
  case 'magnet': {
   rect(x - r * 0.55, y - r * 0.16, r * 0.55, r * 0.32, '#d62828', 4)
   rect(x, y - r * 0.16, r * 0.55, r * 0.32, blue, 4)
   text('N', x - r * 0.28, y, r * 0.22, '#fff', 40, 1)
   text('S', x + r * 0.28, y, r * 0.22, '#fff', 40, 1)
   if (id === 'magnetic_field') {
    g.strokeStyle = green; g.lineWidth = 2.5
    for (const s of [-1, 1]) {
     for (const h of [0.45, 0.78]) {
      g.beginPath(); g.moveTo(x - r * 0.4, y + s * r * 0.16)
      g.bezierCurveTo(x - r * 0.55, y + s * r * h * 1.4, x + r * 0.55, y + s * r * h * 1.4, x + r * 0.4, y + s * r * 0.16)
      g.stroke()
     }
    }
   }
   break
  }
  case 'atom': {
   disk(x, y, r * 0.16, orange); disk(x - 8, y + 6, r * 0.1, blue); disk(x + 8, y - 5, r * 0.1, orange)
   for (let k = 0; k < 3; k++) {
    const rot = (k * pi) / 3
    g.save(); g.translate(x, y); g.rotate(rot)
    g.strokeStyle = blue + 'aa'; g.lineWidth = 2.5
    g.beginPath(); g.ellipse(0, 0, r * 0.85, r * 0.3, 0, 0, 2 * pi); g.stroke()
    const a = t * 2.2 + k * 2.1
    disk(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.3, 7, green)
    g.restore()
   }
   break
  }
  case 'molecule': {
   const a = Math.sin(t * 0.8) * 0.15
   g.save(); g.translate(x, y); g.rotate(a)
   g.strokeStyle = ink; g.lineWidth = 6
   g.beginPath(); g.moveTo(-r * 0.45, r * 0.32); g.lineTo(0, -r * 0.15); g.lineTo(r * 0.45, r * 0.32); g.stroke()
   disk(0, -r * 0.15, r * 0.28, '#e63946')
   disk(-r * 0.48, r * 0.35, r * 0.2, blue)
   disk(r * 0.48, r * 0.35, r * 0.2, blue)
   g.restore()
   break
  }
  case 'electricity': {
   halo(x, y, r * 0.9, '#ffd16666')
   g.fillStyle = '#ffb703'; g.strokeStyle = ink; g.lineWidth = 3.5
   g.beginPath()
   g.moveTo(x + r * 0.12, y - r * 0.82); g.lineTo(x - r * 0.35, y + r * 0.05)
   g.lineTo(x + r * 0.02, y + r * 0.05); g.lineTo(x - r * 0.14, y + r * 0.82)
   g.lineTo(x + r * 0.38, y - r * 0.08); g.lineTo(x + r * 0.02, y - r * 0.08)
   g.closePath(); g.fill(); g.stroke()
   break
  }
  case 'battery': {
   rect(x - r * 0.55, y - r * 0.32, r * 1.05, r * 0.64, dark ? '#1e3a5f' : '#eef5fb', 10)
   g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x - r * 0.55, y - r * 0.32, r * 1.05, r * 0.64)
   rect(x + r * 0.5, y - r * 0.14, r * 0.12, r * 0.28, ink, 4)
   const bars = Math.max(1, Math.ceil(u * 4))
   for (let k = 0; k < bars; k++) rect(x - r * 0.46 + k * r * 0.23, y - r * 0.22, r * 0.18, r * 0.44, green, 4)
   break
  }
  case 'circuit': {
   g.strokeStyle = ink; g.lineWidth = 4
   g.strokeRect(x - r * 0.72, y - r * 0.52, r * 1.44, r * 1.04)
   rect(x - r * 0.82, y - r * 0.2, r * 0.2, r * 0.4, orange, 4)
   halo(x + r * 0.72, y, r * 0.36, '#ffd166aa')
   disk(x + r * 0.72, y, r * 0.2, '#ffd166'); ring(x + r * 0.72, y, r * 0.2, ink, 3)
   const f = (t * 0.5) % 1
   const per = f * 4
   let dx = 0, dy = 0
   if (per < 1) { dx = -r * 0.72 + per * r * 1.44; dy = -r * 0.52 }
   else if (per < 2) { dx = r * 0.72; dy = -r * 0.52 + (per - 1) * r * 1.04 }
   else if (per < 3) { dx = r * 0.72 - (per - 2) * r * 1.44; dy = r * 0.52 }
   else { dx = -r * 0.72; dy = r * 0.52 - (per - 3) * r * 1.04 }
   disk(x + dx, y + dy, 7, blue)
   break
  }
  case 'light_ray': {
   g.fillStyle = '#93ddeb55'; g.strokeStyle = ink; g.lineWidth = 3.5
   g.beginPath(); g.moveTo(x, y - r * 0.65); g.lineTo(x - r * 0.55, y + r * 0.55); g.lineTo(x + r * 0.55, y + r * 0.55); g.closePath(); g.fill(); g.stroke()
   arrow(x - r * 0.98, y + r * 0.05, x - r * 0.24, y - r * 0.08, '#f59e0b', 6, 1)
   const cols = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6']
   cols.forEach((c, k) => arrow(x + r * 0.2, y - r * 0.04, x + r * 0.96, y - r * 0.22 + k * r * 0.16, c, 4, u))
   break
  }
  case 'sound_wave': {
   g.fillStyle = ink
   g.beginPath(); g.moveTo(x - r * 0.72, y - r * 0.18); g.lineTo(x - r * 0.45, y - r * 0.18)
   g.lineTo(x - r * 0.18, y - r * 0.45); g.lineTo(x - r * 0.18, y + r * 0.45)
   g.lineTo(x - r * 0.45, y + r * 0.18); g.lineTo(x - r * 0.72, y + r * 0.18); g.closePath(); g.fill()
   for (let k = 1; k <= 3; k++) {
    g.strokeStyle = k % 2 ? blue : green; g.lineWidth = 4
    g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 3 - k * 0.6))
    g.beginPath(); g.arc(x - r * 0.12, y, k * r * 0.26, -0.35 * pi, 0.35 * pi); g.stroke()
   }
   break
  }
  case 'water_cycle': {
   rect(x - r * 0.85, y + r * 0.45, r * 1.7, r * 0.35, '#1d84b5', 8)
   // Cloud
   disk(x - r * 0.15, y - r * 0.48, r * 0.24, '#e2e8f0')
   disk(x + r * 0.12, y - r * 0.54, r * 0.28, '#f8fafc')
   disk(x + r * 0.35, y - r * 0.45, r * 0.22, '#e2e8f0')
   // Evaporation arrows left
   arrow(x - r * 0.45, y + r * 0.35, x - r * 0.32, y - r * 0.15, orange, 4, (t * 0.7) % 1)
   // Rain drops right
   for (let k = 0; k < 3; k++) {
    const ry = y - r * 0.18 + (((t * 1.1 + k * 0.33) % 1) * r * 0.55)
    disk(x + r * 0.05 + k * r * 0.18, ry, 5, blue)
   }
   break
  }
  case 'force_arrow': {
   arrow(x - r * 0.85, y, x + r * 0.85, y, orange, 12, u)
   break
  }
  case 'temperature': {
   rect(x - r * 0.14, y - r * 0.72, r * 0.28, r * 1.15, dark ? '#1e3a5f' : '#eef5fb', 16)
   g.strokeStyle = ink; g.lineWidth = 3.5; g.strokeRect(x - r * 0.14, y - r * 0.72, r * 0.28, r * 1.15)
   const level = params.level ?? (0.35 + 0.45 * u)
   const mh = r * 0.9 * level
   rect(x - r * 0.06, y + r * 0.38 - mh, r * 0.12, mh, '#e63946', 4)
   disk(x, y + r * 0.52, r * 0.24, '#e63946'); ring(x, y + r * 0.52, r * 0.24, ink, 3.5)
   break
  }

  // === TECHNOLOGY ===
  case 'computer': {
   rect(x - r * 0.72, y - r * 0.58, r * 1.44, r * 0.92, ink, 10)
   rect(x - r * 0.62, y - r * 0.48, r * 1.24, r * 0.72, dark ? '#16354d' : '#dbeafe', 6)
   rect(x - r * 0.12, y + r * 0.34, r * 0.24, r * 0.18, ink, 2)
   rect(x - r * 0.4, y + r * 0.5, r * 0.8, r * 0.1, ink, 5)
   rect(x - r * 0.46, y - r * 0.3, r * 0.5, r * 0.1, blue, 4)
   rect(x - r * 0.46, y - r * 0.1, r * 0.86 * u, r * 0.1, green, 4)
   break
  }
  case 'mobile_phone': {
   rect(x - r * 0.38, y - r * 0.75, r * 0.76, r * 1.5, ink, 14)
   rect(x - r * 0.31, y - r * 0.62, r * 0.62, r * 1.22, dark ? '#16354d' : '#e0f2fe', 8)
   disk(x, y + r * 0.67, 5, '#94a3b8')
   rect(x - r * 0.2, y - r * 0.38, r * 0.4, r * 0.22, blue, 6)
   rect(x - r * 0.2, y - r * 0.04, r * 0.4, r * 0.12, orange, 4)
   break
  }
  case 'microchip': {
   rect(x - r * 0.48, y - r * 0.48, r * 0.96, r * 0.96, '#1e293b', 10)
   rect(x - r * 0.26, y - r * 0.26, r * 0.52, r * 0.52, blue, 6)
   for (let k = -2; k <= 2; k++) {
    const o = k * r * 0.16
    rect(x + o - 3, y - r * 0.72, 6, r * 0.24, '#eab308', 2)
    rect(x + o - 3, y + r * 0.48, 6, r * 0.24, '#eab308', 2)
    rect(x - r * 0.72, y + o - 3, r * 0.24, 6, '#eab308', 2)
    rect(x + r * 0.48, y + o - 3, r * 0.24, 6, '#eab308', 2)
   }
   break
  }
  case 'robot': {
   g.strokeStyle = ink; g.lineWidth = 4
   g.beginPath(); g.moveTo(x, y - r * 0.45); g.lineTo(x, y - r * 0.72); g.stroke()
   disk(x, y - r * 0.76, 8, orange)
   rect(x - r * 0.45, y - r * 0.45, r * 0.9, r * 0.65, blue, 14)
   disk(x - r * 0.18, y - r * 0.16, 10, '#fff'); disk(x + r * 0.18, y - r * 0.16, 10, '#fff')
   rect(x - r * 0.2, y + r * 0.02, r * 0.4, 8, '#fff', 4)
   rect(x - r * 0.35, y + r * 0.26, r * 0.7, r * 0.46, green, 10)
   break
  }
  case 'ai_network': {
   const layers = [[-0.65, [-0.4, 0, 0.4]], [0, [-0.5, -0.17, 0.17, 0.5]], [0.65, [-0.3, 0.3]]]
   g.strokeStyle = blue + '77'; g.lineWidth = 2.5
   for (let l = 0; l < layers.length - 1; l++) {
    const [x1, ys1] = layers[l] as [number, number[]]
    const [x2, ys2] = layers[l + 1] as [number, number[]]
    for (const y1 of ys1) for (const y2 of ys2) {
     g.beginPath(); g.moveTo(x + x1 * r, y + y1 * r); g.lineTo(x + x2 * r, y + y2 * r); g.stroke()
    }
   }
   for (let l = 0; l < layers.length; l++) {
    const [lx, ys] = layers[l] as [number, number[]]
    for (const ly of ys) {
     disk(x + lx * r, y + ly * r, 12, l === 1 ? orange : green)
     ring(x + lx * r, y + ly * r, 12, ink, 2)
    }
   }
   break
  }
  case 'internet_network': {
   const nodes = [[0, 0], [-0.68, -0.45], [0.68, -0.42], [-0.62, 0.52], [0.64, 0.48]]
   g.strokeStyle = blue; g.lineWidth = 3
   for (let k = 1; k < nodes.length; k++) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + nodes[k][0] * r, y + nodes[k][1] * r); g.stroke()
    const f = (t * 0.6 + k * 0.2) % 1
    disk(x + nodes[k][0] * r * f, y + nodes[k][1] * r * f, 6, orange)
   }
   nodes.forEach(([nx, ny], k) => {
    disk(x + nx * r, y + ny * r, k === 0 ? 18 : 13, k === 0 ? orange : green)
    ring(x + nx * r, y + ny * r, k === 0 ? 18 : 13, ink, 2.5)
   })
   break
  }
  case 'wifi_signal': {
   disk(x, y + r * 0.42, 10, blue)
   for (let k = 1; k <= 3; k++) {
    g.strokeStyle = blue; g.lineWidth = 7; g.lineCap = 'round'
    g.globalAlpha = 0.3 + 0.7 * (((t * 1.4 - k * 0.25) % 1 + 1) % 1)
    g.beginPath(); g.arc(x, y + r * 0.42, k * r * 0.3, -0.75 * pi, -0.25 * pi); g.stroke()
   }
   break
  }
  case 'server': {
   for (let k = 0; k < 3; k++) {
    const sy = y - r * 0.58 + k * r * 0.42
    rect(x - r * 0.68, sy, r * 1.36, r * 0.32, '#334155', 6)
    rect(x - r * 0.54, sy + r * 0.11, r * 0.5, r * 0.1, '#cbd5e1', 3)
    disk(x + r * 0.46, sy + r * 0.16, 6, (t * 2 + k) % 2 < 1 ? '#22c55e' : '#f59e0b')
   }
   break
  }
  case 'cloud_computing': {
   g.fillStyle = dark ? '#3b82f6' : '#bae6fd'; g.strokeStyle = blue; g.lineWidth = 4
   g.beginPath()
   g.arc(x - r * 0.28, y, r * 0.32, pi * 0.5, pi * 1.5)
   g.arc(x, y - r * 0.24, r * 0.36, pi, 2 * pi)
   g.arc(x + r * 0.34, y, r * 0.28, pi * 1.5, pi * 0.5)
   g.closePath(); g.fill(); g.stroke()
   arrow(x - r * 0.18, y + r * 0.68, x - r * 0.18, y + r * 0.28, green, 5, 1)
   arrow(x + r * 0.18, y + r * 0.28, x + r * 0.18, y + r * 0.68, orange, 5, 1)
   break
  }
  case 'electric_vehicle': {
   rect(x - r * 0.78, y - r * 0.08, r * 1.56, r * 0.46, blue, 14)
   g.fillStyle = '#38bdf8'
   g.beginPath(); g.moveTo(x - r * 0.45, y - r * 0.08); g.lineTo(x - r * 0.22, y - r * 0.44)
   g.lineTo(x + r * 0.3, y - r * 0.44); g.lineTo(x + r * 0.52, y - r * 0.08); g.closePath(); g.fill()
   disk(x - r * 0.42, y + r * 0.38, r * 0.2, ink); disk(x + r * 0.42, y + r * 0.38, r * 0.2, ink)
   disk(x - r * 0.42, y + r * 0.38, r * 0.09, '#e2e8f0'); disk(x + r * 0.42, y + r * 0.38, r * 0.09, '#e2e8f0')
   break
  }

  // === GENERAL EDUCATIONAL ELEMENTS ===
  case 'clock': {
   const hours = Number(params.hours ?? 24)
   const minutes = Number(params.minutes ?? 0)
   const readout = params.readout || (hours + 'h ' + String(minutes).padStart(2, '0') + 'm')
   const cr = r * 0.66
   disk(x, y - r * 0.08, cr, dark ? '#132b43' : '#ffffff')
   ring(x, y - r * 0.08, cr, params.color || blue, 6)
   for (let k = 0; k < 12; k++) {
    const a = (k * pi) / 6
    g.strokeStyle = ink; g.lineWidth = k % 3 === 0 ? 4 : 2
    g.beginPath(); g.moveTo(x + Math.cos(a) * cr * 0.78, y - r * 0.08 + Math.sin(a) * cr * 0.78)
    g.lineTo(x + Math.cos(a) * cr * 0.92, y - r * 0.08 + Math.sin(a) * cr * 0.92); g.stroke()
   }
   const handSweep = u * ((hours * 60 + minutes) / 60)
   const mAngle = -pi / 2 + handSweep * 2 * pi
   const hAngle = -pi / 2 + (handSweep / 12) * 2 * pi
   g.strokeStyle = ink; g.lineWidth = 6; g.lineCap = 'round'
   g.beginPath(); g.moveTo(x, y - r * 0.08); g.lineTo(x + Math.cos(hAngle) * cr * 0.48, y - r * 0.08 + Math.sin(hAngle) * cr * 0.48); g.stroke()
   g.strokeStyle = orange; g.lineWidth = 4
   g.beginPath(); g.moveTo(x, y - r * 0.08); g.lineTo(x + Math.cos(mAngle) * cr * 0.72, y - r * 0.08 + Math.sin(mAngle) * cr * 0.72); g.stroke()
   disk(x, y - r * 0.08, 6, ink)
   text(readout, x, y + r * 0.78, 34, params.color || blue, 260, 1)
   break
  }
  case 'timeline': {
   g.strokeStyle = blue; g.lineWidth = 5; g.lineCap = 'round'
   g.beginPath(); g.moveTo(x - r * 0.8, y); g.lineTo(x + r * 0.8, y); g.stroke()
   ;[-0.55, 0, 0.55].forEach((ox, k) => {
    const cx = x + ox * r, col = k % 2 ? orange : green
    disk(cx, y, 11, col); ring(cx, y, 11, ink, 2.5)
    rect(cx - 24, y + (k % 2 ? 22 : -46), 48, 22, col + '33', 6)
   })
   break
  }
  case 'comparison_chart': {
   const vals = Array.isArray(params.values) ? params.values : [24, 24.65]
   const maxV = Math.max(...vals, 1)
   g.strokeStyle = ink; g.lineWidth = 4
   g.beginPath(); g.moveTo(x - r * 0.75, y - r * 0.55); g.lineTo(x - r * 0.75, y + r * 0.55); g.lineTo(x + r * 0.8, y + r * 0.55); g.stroke()
   vals.slice(0, 4).forEach((v: number, k: number) => {
    const bw = (r * 1.1) / Math.max(2, vals.length)
    const bx = x - r * 0.55 + k * (bw + 18)
    const bh = (v / maxV) * r * 0.9 * u
    rect(bx, y + r * 0.55 - bh, bw, bh, k % 2 ? orange : blue, 6)
   })
   break
  }
  case 'progress_bar': {
   const pct = unit(Number(params.percent ?? 0.75)) * u
   rect(x - r * 0.82, y - r * 0.16, r * 1.64, r * 0.32, dark ? '#1e3a5f' : '#e2e8f0', 14)
   rect(x - r * 0.82, y - r * 0.16, Math.max(16, r * 1.64 * pct), r * 0.32, green, 14)
   text(Math.round(pct * 100) + '%', x, y + r * 0.36, 30, ink, 140, 1)
   break
  }
  case 'number_counter': {
   const start = Number(params.start ?? 0), end = Number(params.end ?? 39), suffix = params.suffix || ''
   const val = Math.round(start + (end - start) * u)
   rect(x - r * 0.75, y - r * 0.38, r * 1.5, r * 0.76, dark ? '#16354d' : '#eef6ff', 14)
   g.strokeStyle = blue; g.lineWidth = 4; g.strokeRect(x - r * 0.75, y - r * 0.38, r * 1.5, r * 0.76)
   text(String(val) + suffix, x, y, 52, orange, 240, 1)
   break
  }
  case 'map': {
   const im = art.get('atlas')
   if (im) g.drawImage(im, x - r * 0.9, y - r * 0.65, r * 1.8, r * 1.3)
   else {
    rect(x - r * 0.85, y - r * 0.58, r * 1.7, r * 1.16, '#bae6fd', 12)
    disk(x - r * 0.25, y - r * 0.1, r * 0.28, '#4ade80')
    disk(x + r * 0.3, y + r * 0.1, r * 0.24, '#4ade80')
   }
   disk(x + r * 0.1, y - r * 0.15, 10, '#ef4444')
   break
  }
  case 'direction_arrow': {
   arrow(x - r * 0.8, y, x + r * 0.8, y, green, 9, u)
   break
  }
  case 'measurement': {
   rect(x - r * 0.85, y - r * 0.2, r * 1.7, r * 0.4, '#fcd34d', 6)
   g.strokeStyle = ink; g.lineWidth = 3
   for (let k = -4; k <= 4; k++) {
    const tx = x + k * r * 0.18
    g.beginPath(); g.moveTo(tx, y - r * 0.2); g.lineTo(tx, y - (k % 2 ? r * 0.02 : -r * 0.06)); g.stroke()
   }
   break
  }
  case 'math_symbol': {
   disk(x, y, r * 0.62, dark ? '#16354d' : '#eef2ff')
   ring(x, y, r * 0.62, blue, 4)
   text(String(params.symbol || '+'), x, y, 64, orange, 120, 1)
   break
  }
  case 'question_mark': {
   const sc = 0.94 + 0.06 * Math.sin(t * 3)
   g.save(); g.translate(x, y); g.scale(sc, sc)
   disk(0, 0, r * 0.62, orange + '22'); ring(0, 0, r * 0.62, orange, 5)
   text('?', 0, 4, r * 0.9, orange, 120, 1)
   g.restore()
   break
  }
  case 'checkmark': {
   disk(x, y, r * 0.62, green + '24'); ring(x, y, r * 0.62, green, 5)
   g.strokeStyle = green; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round'
   g.beginPath()
   g.moveTo(x - r * 0.28, y + r * 0.02)
   g.lineTo(x - r * 0.05, y + r * 0.26)
   g.lineTo(x + r * 0.34, y - r * 0.24)
   g.stroke()
   break
  }
  case 'warning_symbol': {
   g.fillStyle = '#fbbf2433'; g.strokeStyle = '#d97706'; g.lineWidth = 5
   g.beginPath(); g.moveTo(x, y - r * 0.65); g.lineTo(x - r * 0.65, y + r * 0.52); g.lineTo(x + r * 0.65, y + r * 0.52); g.closePath(); g.fill(); g.stroke()
   text('!', x, y + r * 0.14, r * 0.72, '#d97706', 80, 1)
   break
  }
  case 'callout': {
   rect(x - r * 0.82, y - r * 0.48, r * 1.64, r * 0.82, dark ? '#16354d' : '#ffffff', 16)
   g.strokeStyle = blue; g.lineWidth = 4; g.strokeRect(x - r * 0.82, y - r * 0.48, r * 1.64, r * 0.82)
   if (el.label) text(el.label, x, y - r * 0.06, 32, ink, r * 1.45, 1)
   break
  }
  default:
   g.restore()
   return false
 }

 if (el.label && id !== 'callout') {
  text(el.label, x, y + r * 0.96, 34, ink, Math.max(220, size * 1.35), u)
 }
 g.restore()
 return true
}
