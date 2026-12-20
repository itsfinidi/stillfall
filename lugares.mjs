// Hitos del viaje sobre el horizonte. Cada lugar entra por la derecha entre la
// bruma, se demora frente al viajero y sale por la izquierda: la posición es
// continua entre tramos (índice + paso), nunca salta.
const { sin, cos, PI, abs, min, max, floor, sqrt } = Math
const tau = 2 * PI, H = 565
export const LUGARES = ['pueblo', 'puente', 'pesca', 'molino', 'bosque', 'observatorio', 'cascada', 'tren', 'ruinas', 'globos', 'arbol']
// Semiancho de cada hito en unidades de dibujo (escala 1).
export const MEDIDAS = { pueblo: 375, puente: 575, pesca: 245, molino: 222, bosque: 420, observatorio: 228, cascada: 312, tren: 705, ruinas: 335, globos: 385, arbol: 315 }
// Ventana de visibilidad de cada hito en tramos: entra 0.35 antes y sale 0.35 después.
const ANTES = .35, DESPUES = 1.35

const fr = x => x - floor(x)
const azar = i => fr(sin(i * 12.9898 + 4.1) * 43758.5453)
const suave = (a, b, x) => { const f = min(1, max(0, (x - a) / (b - a))); return f * f * (3 - 2 * f) }
const mezcla = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
const css = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`
const BLANCO = [255, 252, 240], LAMPARA = [255, 210, 132], NEGRO = [24, 16, 42]

// Posición horizontal del hito j cuando el viaje va por u (continua).
export function recorrido(v, w, R) {
  const q = (v + ANTES) / (DESPUES + ANTES)
  const qq = q + .075 * sin(tau * q) // se demora en el centro de la pantalla
  return { x: w + R - qq * (w + 2 * R), q: qq }
}

function paleta(s, a) {
  const l = s.l || { cielo: Array(6).fill([255, 220, 190]), roca: [[150, 110, 140], [200, 150, 160], [130, 90, 130], [190, 130, 150], [110, 70, 110], [190, 120, 140]], mar: [[60, 60, 100], [30, 30, 60]], estrellas: 0, sol: 1, noche: 0 }
  const hz = l.cielo[5], r4 = l.roca[4], r5 = l.roca[5]
  const enc = suave(.2, .75, l.estrellas)
  const e = s.escena || {}
  return {
    a, hz, enc, noche: l.noche || 0, sol: l.sol || 0,
    brisa: e.brisa ?? .5,
    oscuro: mezcla(r4, NEGRO, .3),
    medio: mezcla(r4, r5, .35),
    claro: mezcla(r5, hz, .5),
    bruma: mezcla(r5, hz, .55),
    muro: mezcla(mezcla(mezcla(hz, BLANCO, .45), r5, .3), r4, .42 * (l.noche || 0)),
    muroSombra: mezcla(mezcla(hz, r4, .55), NEGRO, .1),
    teja: mezcla([196, 96, 78], r4, .4),
    verde: mezcla([84, 126, 104], r4, .5),
    agua: mezcla(hz, BLANCO, .5),
    ventana: mezcla(r4, NEGRO, .45),
    humo: mezcla(mezcla(hz, BLANCO, .3), r5, .25),
    parpadeo: s.reducido ? 0 : 1,
    n: s.bajo ? .5 : 1,
  }
}

// ——— Primitivas ———
function alfa(c, P, x) { c.globalAlpha = max(0, min(1, P.a * x)) }
function vertical(c, y0, y1, ...cols) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), typeof s === 'string' ? s : css(s)))
  return g
}
function halo(c, P, x, y, r, col, a) {
  if (a <= .01) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, css(col, min(1, a)))
  g.addColorStop(.35, css(col, min(1, a) * .35))
  g.addColorStop(1, css(col, 0))
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function forma(c, fill, ...p) {
  c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath(); c.fill()
}
function elipse(c, x, y, rx, ry, fill, rot = 0) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, max(.1, rx), max(.1, ry), rot, 0, tau); c.fill()
}
function linea(c, col, w, ...p) {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.stroke()
}
function curva(c, col, w, x0, y0, cx, cy, x1, y1) {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke()
}
// Rama o raíz con grosor decreciente.
function cono(c, fill, x0, y0, x1, y1, w0, w1, comba = 0) {
  const dx = x1 - x0, dy = y1 - y0, L = sqrt(dx * dx + dy * dy) || 1
  const nx = -dy / L, ny = dx / L
  const mx = (x0 + x1) / 2 + nx * comba, my = (y0 + y1) / 2 + ny * comba
  c.fillStyle = fill; c.beginPath()
  c.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2)
  c.quadraticCurveTo(mx + nx * (w0 + w1) / 4, my + ny * (w0 + w1) / 4, x1 + nx * w1 / 2, y1 + ny * w1 / 2)
  c.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2)
  c.quadraticCurveTo(mx - nx * (w0 + w1) / 4, my - ny * (w0 + w1) / 4, x0 - nx * w0 / 2, y0 - ny * w0 / 2)
  c.closePath(); c.fill()
}
// Islote rocoso con facetas iluminadas a la izquierda.
function islote(c, P, x0, x1, h, semilla, forma2 = .7) {
  const n = 26, puntos = []
  for (let i = 0; i <= n; i++) {
    const f = i / n
    const env = sin(PI * f) ** forma2
    puntos.push([x0 + (x1 - x0) * f, -h * env * (.8 + .2 * azar(semilla + i)) - (i % 3 === 1 ? 2 : 0)])
  }
  c.fillStyle = vertical(c, -h, 4, P.oscuro, P.medio, P.bruma)
  c.beginPath(); c.moveTo(x0 - 6, 4)
  for (const [x, y] of puntos) c.lineTo(x, y)
  c.lineTo(x1 + 6, 4); c.closePath(); c.fill()
  for (let i = 1; i < n; i += 2) {
    if (azar(semilla + 50 + i) < .45) continue
    const [x, y] = puntos[i], d = (x1 - x0) / n
    forma(c, css(P.claro, .28), x, y, x - d * (.6 + azar(i + semilla)), y + (4 - y) * .55, x - d * .2, y + (4 - y) * .2)
  }
  return x => {
    const f = (x - x0) / (x1 - x0)
    if (f <= 0 || f >= 1) return 0
    return -h * sin(PI * f) ** forma2 * .9
  }
}
// Velo de niebla con bordes suaves.
function velo(c, P, x, y, rx, ry, col, a) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, css(col, a)); g.addColorStop(.6, css(col, a * .45)); g.addColorStop(1, css(col, 0))
  c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx)
  c.restore()
}
function humo(c, P, x, y, t, semilla, fuerza = 1) {
  const n = floor(11 * P.n)
  for (let k = 0; k < n; k++) {
    const f = fr(t * .14 + k / n + azar(semilla))
    const dx = -f * f * (50 + 70 * P.brisa) + sin(f * 7 + t * .9 + semilla) * 5 * f
    const r = 2.4 + f * 12
    alfa(c, P, .5 * fuerza * suave(0, .12, f) * (1 - f))
    elipse(c, x + dx, y - f * 100, r * 1.3, r, css(P.humo))
  }
  alfa(c, P, 1)
}
function farolillo(c, P, x, y, color, t, i, largo = 7) {
  const ang = sin(t * 1.7 + i * .9) * .16 * (.4 + .6 * P.parpadeo)
  const lx = x + sin(ang) * largo, ly = y + cos(ang) * largo
  linea(c, css(P.oscuro, .8), .7, x, y, lx, ly)
  const brillo = .25 + .75 * P.enc
  halo(c, P, lx, ly + 3, 16, mezcla(color, LAMPARA, .4), .55 * brillo * (.85 + .15 * sin(t * 5 + i) * P.parpadeo))
  elipse(c, lx, ly + 3, 3.2, 4.2, css(mezcla(mezcla(color, P.oscuro, .35), mezcla(color, BLANCO, .35), brillo)))
  linea(c, css(P.oscuro), 1.2, lx - 1.6, ly - 1, lx + 1.6, ly - 1)
}
function ventana(c, P, x, y, w, h, i, t) {
  const turno = floor(t / 13 + azar(i) * 13)
  const on = azar(i * 7.1 + turno * 3.3) > .27
  const luz = on ? P.enc : 0
  c.fillStyle = css(mezcla(P.ventana, LAMPARA, luz * .95 + (on ? .12 : 0)))
  c.fillRect(x, y, w, h)
  if (luz > .05) halo(c, P, x + w / 2, y + h / 2, 10, LAMPARA, .38 * luz)
}
function figura(c, P, x, y, paso, color, k = 1) {
  const p = sin(paso) * 2.6 * k
  linea(c, color, 1.6 * k, x - p, y, x, y - 5 * k, x + p, y)
  linea(c, color, 2.6 * k, x, y - 5 * k, x, y - 11 * k)
  elipse(c, x, y - 13.5 * k, 2.1 * k, 2.1 * k, color)
}

// ——— 1 · Pueblo costero ———
const colina = x => -122 * max(0, 1 - ((x - 30) / 300) ** 2) ** 1.25
const TONOS = [[255, 248, 236], [250, 222, 180], [244, 200, 188], [214, 226, 232], [255, 236, 206]]
const CASAS = []
for (const [fila, f, desde, hasta] of [[2, .94, -170, 240], [1, .64, -225, 290], [0, .34, -262, 318]]) {
  let x = desde, i = 0
  while (x < hasta) {
    const w = 20 + azar(fila * 50 + i) * 13 + (2 - fila) * 3
    const y = colina(x) * f + 3
    if (y < -6 && abs(x - 42) > 22) CASAS.push({ x, y, w, alto: 15 + azar(fila * 70 + i) * 15, techo: azar(fila * 90 + i) < .62 ? 0 : 1, fila, chimenea: azar(i * 3 + fila) > .62, id: fila * 100 + i })
    x += w + 3 + azar(fila * 33 + i) * 9; i++
  }
}
function casa(c, P, h, t) {
  const { x, y, w, alto, techo, id } = h
  const lado = w * .26, izq = x - w / 2
  c.fillStyle = css(mezcla(P.muro, mezcla(TONOS[id % 5], P.muro, .5), .55)); c.fillRect(izq, y - alto, w, alto + 8)
  c.fillStyle = css(P.muroSombra); c.fillRect(izq + w, y - alto + 2, lado, alto + 6)
  if (techo === 0) {
    forma(c, css(P.teja), izq - 2, y - alto, x, y - alto - w * .4, izq + w + 2, y - alto)
    forma(c, css(mezcla(P.teja, NEGRO, .3)), x, y - alto - w * .4, x + lado, y - alto - w * .4 + 2, izq + w + lado, y - alto + 2, izq + w + 2, y - alto)
  } else {
    c.fillStyle = css(mezcla(P.muro, P.muroSombra, .4)); c.fillRect(izq - 1, y - alto - 3, w + lado + 1, 3)
  }
  if (h.chimenea) {
    const cx = x + w * .22, cy = y - alto - (techo === 0 ? w * .2 : 3)
    c.fillStyle = css(P.muroSombra); c.fillRect(cx - 2.5, cy - 9, 5, 10)
  }
  const n = w > 30 ? 2 : 1
  for (let k = 0; k < n; k++) ventana(c, P, izq + (k + .5) * w / n - 2, y - alto * .68, 4.5, 6, id * 5 + k, t)
  if (azar(id + 9) > .5) { c.fillStyle = css(P.ventana); c.fillRect(izq + w * .2, y - 9, 5, 9) }
}
function ciprés(c, P, x, y, h) {
  elipse(c, x, y - h / 2, h * .16, h / 2, css(mezcla(P.verde, NEGRO, .35)))
  elipse(c, x - h * .05, y - h * .55, h * .06, h * .35, css(mezcla(P.verde, P.claro, .25), .6))
}
function pueblo(c, P, t, v) {
  halo(c, P, 30, -60, 300, LAMPARA, .14 * P.enc)
  // Promontorio con un acantilado al este.
  c.fillStyle = vertical(c, -125, 4, P.medio, P.oscuro, P.bruma)
  c.beginPath(); c.moveTo(-340, 4)
  for (let x = -340; x <= 330; x += 10) c.lineTo(x, x < -280 ? -4 - 3 * azar(x) : colina(x) - 3 * azar(x + 7))
  c.lineTo(340, -40); c.lineTo(352, -14); c.lineTo(362, 4); c.closePath(); c.fill()
  // Escaleras en zigzag que bajan al puerto.
  c.lineCap = 'round'
  linea(c, css(P.claro, .45), 1.4, -230, -6, -150, -20, -200, -38, -110, -58, -150, -80, -60, -100, 30, -112)
  for (const h of CASAS.filter(h => h.fila === 2)) casa(c, P, h, t)
  // Campanario: la campana se mece de vez en cuando.
  const tx = 42, ty = colina(42) * .97 + 2
  c.fillStyle = css(P.muro); c.fillRect(tx - 12, ty - 92, 24, 94)
  c.fillStyle = css(P.muroSombra); c.fillRect(tx + 12, ty - 90, 6, 92)
  forma(c, css(P.teja), tx - 15, ty - 92, tx, ty - 122, tx + 15, ty - 92)
  forma(c, css(mezcla(P.teja, NEGRO, .3)), tx, ty - 122, tx + 18, ty - 90, tx + 15, ty - 92)
  c.fillStyle = css(P.ventana); c.beginPath(); c.moveTo(tx - 6, ty - 66); c.lineTo(tx - 6, ty - 78); c.arc(tx, ty - 78, 6, PI, 0); c.lineTo(tx + 6, ty - 66); c.fill()
  const toque = max(0, sin(t * .33)) ** 6 * .55 * (.3 + .7 * P.parpadeo)
  c.save(); c.translate(tx, ty - 82); c.rotate(sin(t * 3.1) * toque)
  forma(c, css(mezcla(LAMPARA, P.teja, .45)), -3.5, 9, -2.5, 2, 0, 0, 2.5, 2, 3.5, 9)
  c.restore()
  halo(c, P, tx, ty - 50, 14, LAMPARA, .5 * P.enc)
  elipse(c, tx, ty - 50, 4, 4, css(mezcla(P.muroSombra, LAMPARA, .35 + .6 * P.enc)))
  for (const h of CASAS.filter(h => h.fila === 1)) casa(c, P, h, t)
  for (const [x, f, h] of [[-120, .55, 34], [150, .55, 30], [235, .6, 26], [-40, .25, 22]]) ciprés(c, P, x, colina(x) * f + 4, h)
  for (const h of CASAS.filter(h => h.fila === 0)) casa(c, P, h, t)
  // Tendedero entre dos casas del frente.
  const t0 = CASAS.filter(h => h.fila === 0)
  const [a, b] = [t0[4], t0[5]]
  if (a && b) {
    const x0 = a.x + a.w / 2, x1 = b.x - b.w / 2, y0 = a.y - a.alto * .45, y1 = b.y - b.alto * .45
    curva(c, css(P.oscuro, .6), .6, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + 4, x1, y1)
    const ropa = [[226, 120, 98], [246, 222, 180], [110, 160, 176], [236, 186, 90]]
    for (let k = 0; k < 4; k++) {
      const f = (k + 1) / 5, px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f + 4 * sin(PI * f)
      const viento = sin(t * 3 + k * 1.3) * 1.6 * (.4 + P.brisa)
      forma(c, css(mezcla(ropa[k], P.medio, .3)), px - 2, py, px + 2, py, px + 2 + viento, py + 6, px - 2 + viento, py + 6)
    }
  }
  // Humo de las chimeneas.
  for (const h of CASAS) if (h.chimenea) humo(c, P, h.x + h.w * .22, h.y - h.alto - (h.techo === 0 ? h.w * .2 : 3) - 10, t, h.id, .9)
  // Muelle, farol y barca.
  c.fillStyle = css(P.oscuro); c.fillRect(-338, -9, 96, 6)
  for (let k = 0; k < 6; k++) c.fillRect(-336 + k * 18, -9, 3, 12)
  c.fillRect(-338, -30, 2.5, 22)
  halo(c, P, -337, -33, 26, LAMPARA, (.25 + .7 * P.enc) * (.9 + .1 * sin(t * 6) * P.parpadeo))
  elipse(c, -337, -33, 2.6, 3.2, css(mezcla(P.ventana, LAMPARA, .4 + .6 * P.enc)))
  c.save(); c.translate(-300, 1 + sin(t * 1.5) * 1.2); c.rotate(sin(t * 1.1) * .05)
  forma(c, css(mezcla(P.teja, P.oscuro, .3)), -22, -9, 24, -11, 16, 2, -16, 2)
  linea(c, css(P.oscuro), 1.2, 2, -10, 2, -46)
  forma(c, css(P.muro, .9), 3, -44, 3, -13, 19, -13)
  c.restore()
}

// ——— 2 · Gran puente de piedra ———
const ARCOS = [[-330, 46], [-180, 60], [0, 74], [180, 60], [330, 46]]
function puente(c, P, t, v) {
  const D = -132, ext = 440
  islote(c, P, -560, -400, 70, 11, .6)
  islote(c, P, 400, 560, 62, 23, .6)
  // Cuerpo con los arcos calados (regla par-impar).
  const cuerpo = new Path2D()
  cuerpo.rect(-ext, D, 2 * ext, -D + 6)
  for (const [x, r] of ARCOS) {
    const sy = D + 30 + r
    cuerpo.moveTo(x - r, 6); cuerpo.lineTo(x - r, sy); cuerpo.arc(x, sy, r, PI, 0); cuerpo.lineTo(x + r, 6); cuerpo.closePath()
  }
  c.fillStyle = vertical(c, D, 6, P.medio, P.oscuro, P.bruma)
  c.fill(cuerpo, 'evenodd')
  c.save(); c.clip(cuerpo, 'evenodd')
  // Hiladas y juntas de sillería.
  c.strokeStyle = css(P.claro, .17); c.lineWidth = 1
  c.beginPath()
  for (let y = D + 9, f = 0; y < 0; y += 9, f++) {
    c.moveTo(-ext, y); c.lineTo(ext, y)
    for (let x = -ext + (f % 2) * 13; x < ext; x += 26) { c.moveTo(x, y); c.lineTo(x, y + 9) }
  }
  c.stroke()
  // Sombra del lado de poniente de cada pila.
  for (let k = 0; k < ARCOS.length - 1; k++) {
    const a = ARCOS[k][0] + ARCOS[k][1], b = ARCOS[k + 1][0] - ARCOS[k + 1][1]
    c.fillStyle = css(NEGRO, .16); c.fillRect((a + b) / 2, D + 20, (b - a) / 2, -D)
  }
  c.restore()
  // Dovelas y rosca de cada arco.
  for (const [x, r] of ARCOS) {
    const sy = D + 30 + r
    c.strokeStyle = css(P.oscuro); c.lineWidth = 4
    c.beginPath(); c.arc(x, sy, r + 1, PI, 0); c.stroke()
    c.strokeStyle = css(P.claro, .5); c.lineWidth = 1.2
    c.beginPath()
    for (let a = PI; a <= tau + .01; a += PI / 11) { c.moveTo(x + cos(a) * (r + 3), sy + sin(a) * (r + 3)); c.lineTo(x + cos(a) * (r + 13), sy + sin(a) * (r + 13)) }
    c.stroke()
    c.beginPath(); c.arc(x, sy, r + 13, PI, 0); c.stroke()
    // Hiedra que cuelga de la clave y se mece.
    for (let k = -1; k <= 1; k++) {
      const hx = x + k * r * .32, hy = sy - r * sqrt(1 - (k * .32) ** 2), largo = 12 + 10 * azar(x + k)
      const m = sin(t * 1.2 + x * .03 + k) * 3 * (.4 + P.brisa)
      curva(c, css(P.verde), 2, hx, hy, hx + m, hy + largo * .6, hx + m * 1.6, hy + largo)
    }
  }
  // Tajamares.
  for (let k = 0; k < ARCOS.length - 1; k++) {
    const px = (ARCOS[k][0] + ARCOS[k][1] + ARCOS[k + 1][0] - ARCOS[k + 1][1]) / 2
    forma(c, css(P.oscuro), px - 15, 6, px - 13, -42, px, -56, px + 13, -42, px + 15, 6)
    forma(c, css(P.claro, .3), px - 15, 6, px - 13, -42, px, -56, px, 6)
    // Balcón sobre cada pila con farola.
    forma(c, css(P.oscuro), px - 18, D - 12, px + 18, D - 12, px + 10, D + 6, px - 10, D + 6)
    c.fillStyle = css(P.oscuro); c.fillRect(px - 1.2, D - 40, 2.4, 28)
    const brillo = (.2 + .8 * P.enc) * (.9 + .1 * sin(t * 7 + k * 2) * P.parpadeo)
    halo(c, P, px, D - 43, 30, LAMPARA, .6 * brillo)
    forma(c, css(mezcla(P.ventana, LAMPARA, .35 + .65 * P.enc)), px - 3.5, D - 40, px + 3.5, D - 40, px + 2.5, D - 47, px - 2.5, D - 47)
    forma(c, css(P.oscuro), px - 4.5, D - 47, px, D - 52, px + 4.5, D - 47)
  }
  // Pretil con almenas suaves y luz rasante.
  c.fillStyle = css(P.medio); c.fillRect(-ext, D - 12, 2 * ext, 12)
  c.fillStyle = css(P.claro, .55); c.fillRect(-ext, D - 12, 2 * ext, 2)
  c.fillStyle = css(P.oscuro, .5); c.fillRect(-ext, D - 1, 2 * ext, 3)
  // Torres de entrada con estandartes.
  for (const lado of [-1, 1]) {
    const x = lado * (ext + 4)
    c.fillStyle = vertical(c, D - 64, 0, P.medio, P.oscuro, P.bruma)
    c.fillRect(x - 26, D - 64, 52, -D + 64 + 6)
    for (let k = 0; k < 4; k++) c.fillRect(x - 26 + k * 14, D - 72, 9, 9)
    c.fillStyle = css(P.claro, .35); c.fillRect(x - 26, D - 64, 8, -D + 64)
    c.fillStyle = css(P.ventana); c.beginPath(); c.moveTo(x - 9, D); c.lineTo(x - 9, D - 22); c.arc(x, D - 22, 9, PI, 0); c.lineTo(x + 9, D); c.fill()
    ventana(c, P, x - 2, D - 50, 4, 8, 700 + lado, t)
    linea(c, css(P.oscuro), 1.6, x, D - 72, x, D - 108)
    const ondas = 5, color = css(mezcla([212, 84, 70], P.medio, .25))
    c.fillStyle = color; c.beginPath(); c.moveTo(x, D - 106)
    for (let k = 0; k <= ondas; k++) {
      const f = k / ondas
      c.lineTo(x - 34 * f, D - 106 + f * 3 + sin(t * 4.2 - f * 5 + lado) * 3 * f * (.5 + P.brisa))
    }
    for (let k = ondas; k >= 0; k--) {
      const f = k / ondas
      c.lineTo(x - 34 * f, D - 96 - f * 1 + sin(t * 4.2 - f * 5 + lado) * 3 * f * (.5 + P.brisa))
    }
    c.fill()
  }
  // Un caminante con farol cruza el puente.
  const ciclo = fr(t / 46 + .3), xw = -ext + 30 + ciclo * (2 * ext - 60)
  alfa(c, P, suave(0, .06, ciclo) * suave(1, .94, ciclo))
  const ink = css(mezcla(P.oscuro, NEGRO, .3))
  figura(c, P, xw, D - 12, t * 5.5, ink, 1.1)
  const fx = xw + 5, fy = D - 22 + sin(t * 5.5) * .8
  linea(c, ink, 1, xw + 1, D - 21, fx, fy)
  halo(c, P, fx, fy + 3, 20, LAMPARA, .2 + .65 * P.enc)
  elipse(c, fx, fy + 3, 1.8, 2.4, css(LAMPARA))
  alfa(c, P, 1)
}

// ——— 3 · Pesquero con farolillos ———
const COLORES_FAROL = [[232, 92, 70], [255, 170, 72], [255, 214, 120], [226, 120, 150]]
function pesca(c, P, t, v) {
  c.scale(1.22, 1.22)
  c.save(); c.translate(-30, 2 + sin(t * 1.35) * 1.8); c.rotate(sin(t * 1.02) * .035)
  const casco = css(P.oscuro), mastil = [6, -158]
  // Botavara y red que gotea.
  linea(c, casco, 2, 6, -70, -138, -84)
  c.strokeStyle = css(P.claro, .45); c.lineWidth = .7; c.beginPath()
  for (let k = 0; k < 7; k++) {
    const x0 = -138 + k * 2.5, x1 = -150 + k * 7 + sin(t * 1.4 + k) * 2
    c.moveTo(x0, -84); c.quadraticCurveTo(x0 - 6, -40, x1, 4)
  }
  for (let y = -74; y < 0; y += 9) { c.moveTo(-142 - (y + 84) * .12, y); c.lineTo(-122 - (y + 84) * .02 + 6, y) }
  c.stroke()
  // Pescador que tira de la red.
  const tiro = sin(t * 1.5) * .5 + .5
  figura(c, P, -84, -22, 0, css(mezcla(P.oscuro, NEGRO, .4)), 1.6)
  linea(c, css(mezcla(P.oscuro, NEGRO, .4)), 2, -84, -36, -100 - tiro * 6, -48 - tiro * 10, -136, -82)
  forma(c, css(mezcla(LAMPARA, P.teja, .5)), -90, -44, -78, -44, -84, -50)
  // Casco, cabina y franja de color.
  c.fillStyle = casco; c.beginPath(); c.moveTo(-104, -24); c.quadraticCurveTo(0, -16, 110, -38)
  c.lineTo(84, 6); c.lineTo(-86, 6); c.lineTo(-100, -8); c.closePath(); c.fill()
  c.strokeStyle = css(mezcla([200, 80, 64], P.medio, .25)); c.lineWidth = 3.5
  c.beginPath(); c.moveTo(-102, -19); c.quadraticCurveTo(0, -11, 104, -31); c.stroke()
  c.fillStyle = css(P.muro); c.fillRect(-64, -50, 44, 30)
  c.fillStyle = css(P.muroSombra); c.fillRect(-26, -50, 6, 30)
  forma(c, css(P.teja), -68, -50, -16, -50, -22, -58, -62, -58)
  ventana(c, P, -58, -43, 8, 8, 31, t); ventana(c, P, -44, -43, 8, 8, 32, t)
  linea(c, casco, 3, 6, -20, ...mastil)
  linea(c, casco, 1.6, 6, -132, 22, -128)
  // Gaviota posada en el tope que abre las alas a ratos.
  const aleteo = max(0, sin(t * .6)) ** 12
  elipse(c, 6, -162, 5, 2.6, css(P.muro))
  forma(c, css(P.muro), 2, -163, -8 + aleteo * 3, -164 - aleteo * 9, 4, -161)
  forma(c, css(P.muro), 8, -163, 16 - aleteo * 2, -165 - aleteo * 8, 6, -161)
  forma(c, css(LAMPARA), 11, -162.5, 14, -161.5, 11, -161)
  // Guirnaldas de farolillos hacia proa y popa.
  for (const [ex, ey, n, sag, off] of [[108, -37, 7, 16, 0], [-102, -23, 7, 18, 10]]) {
    c.strokeStyle = css(P.oscuro, .8); c.lineWidth = .8
    const pt = f => [mastil[0] + (ex - mastil[0]) * f, mastil[1] + 8 + (ey - mastil[1] - 8) * f + sag * sin(PI * f)]
    c.beginPath(); c.moveTo(...pt(0)); for (let k = 1; k <= 20; k++) c.lineTo(...pt(k / 20)); c.stroke()
    for (let k = 1; k <= n; k++) { const [x, y] = pt(k / (n + 1)); farolillo(c, P, x, y, COLORES_FAROL[(k + off) % 4], t, k + off) }
  }
  // Lámpara de pesca colgada sobre el agua desde la proa.
  linea(c, casco, 1.6, 100, -36, 140, -72)
  const lx = 140 + sin(t * 1.3) * 2
  linea(c, css(P.oscuro, .8), .8, 140, -72, lx, -50)
  halo(c, P, lx, -46, 60, LAMPARA, .35 + .55 * P.enc)
  elipse(c, lx, -46, 3.6, 4.6, css(mezcla(LAMPARA, BLANCO, .5)))
  c.restore()
  // Bote de remos con una linterna en una pértiga.
  c.save(); c.translate(178 + sin(t * .21) * 10, 2 + sin(t * 1.7 + 1) * 1.4); c.rotate(sin(t * 1.3 + 2) * .045)
  c.fillStyle = css(P.oscuro); c.beginPath(); c.moveTo(-30, -9); c.quadraticCurveTo(0, -5, 32, -12); c.lineTo(24, 4); c.lineTo(-24, 4); c.closePath(); c.fill()
  const remo = sin(t * 1.25)
  figura(c, P, -4, -8, 0, css(mezcla(P.oscuro, NEGRO, .4)), 1.15)
  linea(c, css(mezcla(P.oscuro, NEGRO, .3)), 1.4, -4 + remo * 5, -14, -26 - remo * 10, 3)
  linea(c, css(P.oscuro), 1.2, 22, -10, 30, -46)
  farolillo(c, P, 30, -46, [255, 190, 96], t, 40, 6)
  c.restore()
}

// ——— 4 · Molino ———
function molino(c, P, t, v) {
  // Colina con un campo que ondea al viento.
  const cima = x => -58 * max(0, 1 - (x / 210) ** 2) ** 1.4
  c.fillStyle = vertical(c, -60, 4, mezcla(P.verde, P.medio, .4), P.oscuro, P.bruma)
  c.beginPath(); c.moveTo(-216, 4); for (let x = -210; x <= 210; x += 6) c.lineTo(x, cima(x)); c.lineTo(216, 4); c.fill()
  const flor = css(mezcla([164, 120, 184], P.medio, .45), .85), luzflor = css(mezcla([200, 160, 210], P.medio, .4), .85)
  c.lineWidth = 1.8; c.lineCap = 'round'
  for (let x = -180; x <= 190; x += 6) {
    for (let f = 0; f < 3; f++) {
      const y = cima(x) * (.75 - f * .22) + 2
      if (y > -6) continue
      const ola = sin(x * .045 - t * 1.9 + f) * (2.2 + 2 * P.brisa)
      c.strokeStyle = f === 0 ? luzflor : flor
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + ola, y - 4 - f - 2 * azar(x + f)); c.stroke()
    }
  }
  // Casita con humo y valla.
  const cx = 96, cy = cima(96) + 3
  c.fillStyle = css(P.muro); c.fillRect(cx - 18, cy - 20, 36, 22)
  c.fillStyle = css(P.muroSombra); c.fillRect(cx + 18, cy - 19, 8, 21)
  forma(c, css(P.teja), cx - 21, cy - 20, cx, cy - 34, cx + 21, cy - 20)
  forma(c, css(mezcla(P.teja, NEGRO, .3)), cx, cy - 34, cx + 8, cy - 32, cx + 26, cy - 19, cx + 21, cy - 20)
  c.fillStyle = css(P.muroSombra); c.fillRect(cx + 8, cy - 36, 5, 10)
  ventana(c, P, cx - 10, cy - 14, 6, 6, 61, t)
  humo(c, P, cx + 10, cy - 40, t, 4)
  for (let k = 0; k < 9; k++) { const x = -150 + k * 13; linea(c, css(P.oscuro), 1.4, x, cima(x) + 3, x, cima(x) - 6) }
  linea(c, css(P.oscuro), 1, -150, cima(-150) - 3, -46, cima(-46) - 3)
  // Torre encalada.
  const by = cima(-10) + 4
  c.fillStyle = vertical(c, -160, by, P.muro, mezcla(P.muro, P.bruma, .4))
  c.beginPath(); c.moveTo(-36, by); c.lineTo(-27, -150); c.lineTo(9, -150); c.lineTo(18, by); c.fill()
  forma(c, css(P.muroSombra), 0, by, 0, -150, 9, -150, 18, by)
  forma(c, css(P.teja), -31, -148, -9, -178, 13, -148)
  forma(c, css(mezcla(P.teja, NEGRO, .3)), -9, -178, 13, -148, 0, -148)
  linea(c, css(P.oscuro), 1, -9, -178, -9, -190)
  const veleta = sin(t * .5) * .6
  forma(c, css(P.oscuro), -9, -190, -9 + 10 * cos(veleta), -188, -9, -186)
  c.fillStyle = css(P.ventana); c.beginPath(); c.moveTo(-15, by); c.lineTo(-15, by - 13); c.arc(-9, by - 13, 6, PI, 0); c.lineTo(-3, by); c.fill()
  ventana(c, P, -12, -112, 5, 8, 62, t); ventana(c, P, -12, -80, 5, 7, 63, t)
  // Aspas: giran sin pausa, con ráfagas suaves.
  const giro = t * .78 + .35 * sin(t * .27)
  c.save(); c.translate(-9, -146)
  for (let b = 0; b < 4; b++) {
    c.save(); c.rotate(giro + b * PI / 2)
    linea(c, css(P.oscuro), 2.6, 0, 0, 94, 0)
    c.fillStyle = css(mezcla(P.agua, P.hz, .3), .88); c.fillRect(20, 1, 72, 15)
    c.strokeStyle = css(P.oscuro, .75); c.lineWidth = .8; c.beginPath()
    for (let x = 20; x <= 92; x += 9) { c.moveTo(x, 1); c.lineTo(x, 16) }
    c.moveTo(20, 8.5); c.lineTo(92, 8.5); c.moveTo(20, 16); c.lineTo(92, 16); c.stroke()
    c.restore()
  }
  elipse(c, 0, 0, 5, 5, css(P.oscuro)); elipse(c, -1, -1, 2, 2, css(P.claro))
  c.restore()
}

// ——— 5 · Bosque sumergido ———
const ARBOLES = Array.from({ length: 16 }, (_, i) => ({
  x: -350 + (i + azar(i + 300) * .8) * 44, h: 72 + azar(i + 1) * 120, inclina: (azar(i + 2) - .5) * .22,
  lejos: azar(i + 3) < .4, copa: azar(i + 4) > .45, id: i,
})).sort((a, b) => b.lejos - a.lejos)
function rama(c, P, x, y, ang, largo, grosor, prof, id, t, copa, hojas) {
  const m = sin(t * .8 + id * 1.7 + prof) * .035 * (.5 + P.brisa) * (4 - prof)
  const a = ang + m
  const x1 = x + sin(a) * largo, y1 = y - cos(a) * largo
  cono(c, css(P.tronco), x, y, x1, y1, grosor, grosor * .62, largo * .05)
  if (prof >= 3) {
    if (copa) hojas.push([x1, y1, 6 + largo * .45, id * 9 + prof])
    else if (azar(id + x1) > .6) {
      const mm = sin(t * 1.1 + id) * 2
      curva(c, css(P.verde, .7), 1, x1, y1, x1 + mm, y1 + 10, x1 + mm * 1.5, y1 + 22)
    }
    return
  }
  const n = 2 + (azar(id * 3 + prof) > .55 ? 1 : 0)
  for (let k = 0; k < n; k++) {
    const d = (k - (n - 1) / 2) * (.6 + .3 * azar(id + k + prof * 5))
    rama(c, P, x1, y1, a + d, largo * (.62 + .14 * azar(id * 7 + k + prof)), grosor * .62, prof + 1, id * 3 + k + 1, t, copa, hojas)
  }
}
function bosque(c, P, t, v) {
  const capa = (lejos) => {
    for (const a of ARBOLES.filter(a => a.lejos === lejos)) {
      const k = lejos ? .72 : 1
      const Q = { ...P, tronco: lejos ? mezcla(P.medio, P.bruma, .35) : mezcla(P.oscuro, P.medio, .3 * (1 - P.noche)) }
      const hojas = []
      c.save(); c.translate(a.x, 4); c.scale(k, k)
      rama(c, Q, 0, 0, a.inclina, a.h * .45, 9 + a.h * .05, 0, a.id + 1, t, a.copa, hojas)
      for (const [x, y, r, id] of hojas) {
        const m = sin(t * .7 + id) * 1.5
        elipse(c, x + m, y + 2, r, r * .66, css(mezcla(P.verde, lejos ? P.bruma : NEGRO, lejos ? .35 : .15), .9))
        elipse(c, x + m - r * .25, y - r * .2, r * .55, r * .35, css(mezcla(P.verde, P.claro, .45), .6))
      }
      c.restore()
    }
  }
  capa(true)
  // Bancos de niebla que se deslizan entre los troncos.
  for (let k = 0; k < 7; k++) {
    const x = -420 + fr(azar(k) + t * (.006 + .004 * azar(k + 9))) * 840
    velo(c, P, x, -14 - azar(k + 4) * 34, 110 + 80 * azar(k + 2), 12 + 8 * azar(k + 1), P.bruma, .5 + .2 * sin(t * .4 + k))
  }
  alfa(c, P, 1)
  capa(false)
  // Hojas que caen en espiral hasta el agua.
  const ocre = mezcla([228, 160, 92], P.medio, .25)
  for (let k = 0; k < floor(14 * P.n); k++) {
    const f = fr(t * .075 + azar(k + 70))
    const x = -300 + azar(k + 80) * 600 - f * 70 + sin(f * 11 + k) * 12
    const y = -170 + azar(k + 90) * 40 + f * (166 - azar(k + 90) * 40)
    alfa(c, P, suave(0, .08, f) * suave(1, .9, f))
    elipse(c, x, y, 3.4, 1.5, css(ocre), sin(t * 3 + k) * 1.2)
  }
  // Luciérnagas: de noche brillan y parpadean; de día son motas de polen.
  for (let k = 0; k < floor(34 * P.n); k++) {
    const x = -330 + 660 * azar(k + 120) + sin(t * .45 + k) * 22
    const y = -18 - 150 * azar(k + 160) + cos(t * .6 + k * 1.3) * 12
    const pulso = P.parpadeo ? (sin(t * 2.1 + k * 3) * .5 + .5) ** 3 : .6
    alfa(c, P, (.25 + .75 * P.enc) * pulso)
    halo(c, P, x, y, 9, [255, 236, 150], .9)
    elipse(c, x, y, 1.3, 1.3, css([255, 250, 214]))
  }
  alfa(c, P, 1)
}

// ——— 6 · Observatorio ———
const ESTRELLAS = [[70, -268], [102, -292], [146, -284], [176, -306], [150, -252], [200, -262]]
function observatorio(c, P, t, v) {
  // Risco con escalera de faroles que se encienden hacia la cumbre.
  const risco = [-215, 4, -170, -26, -132, -44, -104, -86, -82, -122, -66, -150, -58, -156, 60, -156, 74, -128, 98, -88, 140, -54, 176, -30, 222, 4]
  c.fillStyle = vertical(c, -156, 4, P.medio, P.oscuro, P.bruma)
  c.beginPath(); c.moveTo(risco[0], risco[1]); for (let i = 2; i < risco.length; i += 2) c.lineTo(risco[i] + sin(i * 3) * 3, risco[i + 1]); c.fill()
  forma(c, css(P.claro, .26), -104, -86, -82, -122, -70, -70, -96, -40)
  forma(c, css(P.claro, .2), -66, -150, -40, -156, -46, -104)
  const peldaños = [[-176, -24], [-120, -46], [-150, -68], [-92, -94], [-114, -118], [-70, -140], [-48, -156]]
  c.lineCap = 'round'
  linea(c, css(P.claro, .55), 1.5, ...peldaños.flat())
  peldaños.forEach(([x, y], k) => {
    const ola = P.parpadeo ? .55 + .45 * sin(t * 1.4 - k * .8) : .8
    const b = (.15 + .85 * P.enc) * ola
    halo(c, P, x, y - 5, 16, LAMPARA, .6 * b)
    elipse(c, x, y - 5, 1.8, 2.2, css(mezcla(P.ventana, LAMPARA, .3 + .7 * b)))
  })
  // Edificio y cúpula giratoria.
  c.fillStyle = css(P.muro); c.fillRect(-50, -194, 100, 40)
  c.fillStyle = css(P.muroSombra); c.fillRect(24, -194, 26, 40)
  for (let k = 0; k < 4; k++) ventana(c, P, -40 + k * 20, -182, 6, 10, 80 + k, t)
  linea(c, css(P.oscuro), 1.6, -56, -196, 56, -196)
  for (let k = -54; k <= 54; k += 9) linea(c, css(P.oscuro), 1, k, -196, k, -204)
  linea(c, css(P.oscuro), 1.2, -56, -204, 56, -204)
  const g = c.createLinearGradient(-48, 0, 48, 0)
  g.addColorStop(0, css(mezcla(P.agua, BLANCO, .3))); g.addColorStop(.55, css(P.claro)); g.addColorStop(1, css(P.oscuro))
  c.fillStyle = g; c.beginPath(); c.ellipse(0, -196, 48, 46, 0, PI, 0); c.fill()
  // La rendija recorre la cúpula y el telescopio la sigue.
  const fase = sin(t * .19), sx = 30 * fase, ancho = 7 * sqrt(1 - (sx / 48) ** 2)
  c.save(); c.beginPath(); c.ellipse(0, -196, 48, 46, 0, PI, 0); c.clip()
  c.fillStyle = css(mezcla(P.ventana, LAMPARA, .2 + .7 * P.enc)); c.fillRect(sx - ancho, -246, ancho * 2, 50)
  c.restore()
  halo(c, P, sx, -222, 34, LAMPARA, .3 * P.enc)
  const ang = -PI / 2 + .55 + fase * .45
  c.save(); c.translate(sx, -214); c.rotate(ang)
  c.fillStyle = css(mezcla(P.oscuro, P.medio, .3)); c.fillRect(0, -5.5, 56, 11)
  c.fillStyle = css(P.claro, .6); c.fillRect(0, -5.5, 56, 2.5)
  c.fillStyle = css(mezcla(P.claro, LAMPARA, .3)); c.fillRect(52, -7, 7, 14)
  c.restore()
  // Un astrónomo en la baranda que mira hacia arriba.
  figura(c, P, 38, -196, 0, css(mezcla(P.oscuro, NEGRO, .4)), 1)
  // Constelación que se dibuja trazo a trazo, de noche.
  const ciclo = fr(t / 14), noche = P.enc
  if (noche > .05) {
    const trazos = ciclo * 9
    c.strokeStyle = css(LAMPARA, .55 * noche * suave(1, .85, ciclo)); c.lineWidth = 1
    c.beginPath(); c.moveTo(...ESTRELLAS[0])
    for (let k = 1; k < ESTRELLAS.length; k++) {
      const f = min(1, max(0, trazos - k + 1))
      if (f <= 0) break
      const [ax, ay] = ESTRELLAS[k - 1], [bx, by] = ESTRELLAS[k]
      c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f)
    }
    c.stroke()
    ESTRELLAS.forEach(([x, y], k) => {
      const b = noche * (.6 + .4 * sin(t * 2 + k) * P.parpadeo)
      halo(c, P, x, y, 10, [255, 240, 200], .7 * b)
      elipse(c, x, y, 1.6, 1.6, css([255, 250, 230], b))
    })
  }
}

// ——— 7 · Cascadas ———
const SALTOS = [[-120, 26, -212, 0], [18, 44, -206, -96], [24, 58, -92, 0], [138, 16, -200, 0]]
function cascada(c, P, t, v) {
  const perfil = [-300, 4, -284, -40, -262, -110, -246, -172, -224, -206, -196, -218, -150, -214, -122, -220, -80, -212, -30, -218, 0, -210, 40, -214, 100, -208, 150, -212, 190, -204, 214, -168, 240, -104, 266, -44, 304, 4]
  c.fillStyle = vertical(c, -220, 4, P.medio, P.oscuro, P.bruma)
  c.beginPath(); c.moveTo(perfil[0], perfil[1]); for (let i = 2; i < perfil.length; i += 2) c.lineTo(perfil[i], perfil[i + 1]); c.fill()
  // Estratos verticales y repisa intermedia.
  c.strokeStyle = css(P.claro, .2); c.lineWidth = 2; c.beginPath()
  for (let k = 0; k < 24; k++) { const x = -250 + k * 21 + azar(k) * 8; c.moveTo(x, -205 + azar(k + 5) * 20); c.lineTo(x + azar(k + 9) * 6 - 3, -40 - azar(k + 2) * 60) }
  c.stroke()
  forma(c, css(P.claro, .35), -20, -96, 70, -96, 66, -90, -16, -90)
  // Vegetación en lo alto.
  for (let k = 0; k < 40; k++) {
    if (azar(k + 33) < .25) continue
    const x = -222 + k * 10.5 + azar(k + 7) * 6, y = -212 + sin(k * 1.7) * 4
    const r = 4 + azar(k) ** 2 * 11
    elipse(c, x, y - r * .3, r, r * .65, css(mezcla(P.verde, NEGRO, .25 + .15 * azar(k + 2))))
    if (azar(k + 44) > .7) curva(c, css(P.verde, .8), 1.4, x, y, x + 2, y + 10, x + sin(t + k) * 2, y + 18 + azar(k) * 16)
  }
  // Agua: velo claro con hilos que bajan.
  for (const [x, w, y0, y1] of SALTOS) {
    c.fillStyle = vertical(c, y0, y1, css(P.agua, .82), css(mezcla(P.agua, P.hz, .4), .55))
    c.beginPath(); c.moveTo(x - w / 2, y0 + 2); c.quadraticCurveTo(x, y0 - 6, x + w / 2, y0 + 2)
    c.lineTo(x + w / 2 + 3, y1); c.lineTo(x - w / 2 - 3, y1); c.closePath(); c.fill()
    c.save(); c.beginPath(); c.rect(x - w / 2 - 3, y0, w + 6, y1 - y0); c.clip()
    c.lineCap = 'butt'
    for (let k = 0; k < w / 3.2; k++) {
      const xx = x - w / 2 + k * 3.2 + 1.2
      c.setLineDash([10 + azar(k + x) * 22, 8 + azar(k + x + 1) * 18])
      c.lineDashOffset = -t * (70 + azar(k + x * 2) * 50)
      c.strokeStyle = k % 2 ? css(BLANCO, .75) : css(P.medio, .35); c.lineWidth = 1.3
      c.beginPath(); c.moveTo(xx, y0); c.lineTo(xx + (k % 3 - 1) * 2, y1); c.stroke()
    }
    c.restore()
    // Bruma que rebota al pie.
    for (let k = 0; k < floor(8 * P.n); k++) {
      const f = fr(t * .32 + k / 8 + x * .01)
      velo(c, P, x + sin(k * 2.3) * w * .7, y1 - 3 - f * 34, w * (.7 + f * 1.1), 8 + f * 12, mezcla(P.agua, BLANCO, .3), .6 * (1 - f) * suave(0, .1, f))
    }
    alfa(c, P, 1)
  }
  // Arcoíris en la bruma cuando hay sol.
  if (P.sol > .05) {
    const bandas = [[255, 120, 110], [255, 190, 110], [250, 240, 150], [140, 220, 160], [120, 170, 240], [170, 130, 220]]
    c.lineWidth = 2.2
    bandas.forEach((col, k) => {
      c.strokeStyle = css(col, .22 * P.sol * (.8 + .2 * sin(t * .5)))
      c.beginPath(); c.arc(24, 6, 70 - k * 2.2, PI * 1.1, PI * 1.9); c.stroke()
    })
  }
}

// ——— 8 · Tren por el viaducto ———
function tren(c, P, t, v) {
  const D = -146, ext = 470, vano = 62.66
  for (const lado of [-1, 1]) {
    const pts = [455, 6, 455, D - 30, 494, D - 46, 532, D - 60, 574, D - 44, 616, D - 14, 656, -54, 700, 6]
    c.fillStyle = vertical(c, D - 80, 6, P.medio, P.oscuro, P.bruma)
    c.beginPath(); c.moveTo(lado * pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(lado * (pts[i] + sin(i * 5) * 3), pts[i + 1] + (i > 2 && i < 14 ? sin(i * 7) * 5 : 0))
    c.fill()
    forma(c, css(P.claro, .25), lado * 494, D - 46, lado * 532, D - 60, lado * 522, D - 10)
  }
  const cuerpo = new Path2D()
  cuerpo.rect(-ext, D, 2 * ext, -D + 6)
  for (let k = 0; k < 15; k++) {
    const x = -ext + vano * (k + .5), r = vano / 2 - 7
    cuerpo.moveTo(x - r, 6); cuerpo.lineTo(x - r, -32); cuerpo.arc(x, -32, r, PI, 0); cuerpo.lineTo(x + r, 6); cuerpo.closePath()
    cuerpo.moveTo(x - r, -66); cuerpo.lineTo(x - r, -112); cuerpo.arc(x, -112, r, PI, 0); cuerpo.lineTo(x + r, -66); cuerpo.closePath()
  }
  c.fillStyle = vertical(c, D, 6, mezcla(P.medio, P.claro, .2), P.medio, P.bruma)
  c.fill(cuerpo, 'evenodd')
  c.save(); c.clip(cuerpo, 'evenodd')
  for (let k = 0; k < 15; k++) { c.fillStyle = css(NEGRO, .14); c.fillRect(-ext + vano * (k + 1) - 7, D, 7, -D) }
  c.restore()
  c.fillStyle = css(P.claro, .5); c.fillRect(-ext, D, 2 * ext, 2); c.fillRect(-ext, -66, 2 * ext, 1.5)
  // Bocas de túnel en los dos cabos.
  for (const lado of [-1, 1]) {
    const ext = 482
    c.fillStyle = css(mezcla(P.medio, P.claro, .3))
    c.beginPath(); c.moveTo(lado * ext - 18, D + 2); c.lineTo(lado * ext - 18, D - 26); c.arc(lado * ext, D - 26, 18, PI, 0); c.lineTo(lado * ext + 18, D + 2); c.fill()
    c.fillStyle = css(NEGRO, .8)
    c.beginPath(); c.moveTo(lado * ext - 12, D + 1); c.lineTo(lado * ext - 12, D - 24); c.arc(lado * ext, D - 24, 12, PI, 0); c.lineTo(lado * ext + 12, D + 1); c.fill()
  }
  // El tren cruza de oeste a este durante el paso del lugar.
  const frente = v => -560 + (v - .02) / .92 * 1180
  const xf = frente(v)
  c.save(); c.beginPath(); c.rect(-ext - 12, D - 120, 2 * ext + 24, 120); c.clip()
  // Vapor: bocanadas fijas en el aire donde salieron.
  const dv = .3 / 14, base = floor(v / dv)
  for (let k = 0; k < floor(18 * P.n); k++) {
    const ve = (base - k) * dv, edad = (v - ve) * 14, x0 = frente(ve) - 12
    if (x0 < -ext || x0 > ext || edad > 5) continue
    const f = edad / 5
    alfa(c, P, .62 * (1 - f) * suave(0, .04, f))
    elipse(c, x0 - edad * (10 + 14 * P.brisa), D - 32 - edad * 15 - sin(k) * 3, 5 + edad * 7, 4 + edad * 5, css(P.humo))
  }
  alfa(c, P, 1)
  const ink = css(mezcla(P.oscuro, NEGRO, .25))
  // Locomotora.
  c.fillStyle = ink
  c.fillRect(xf - 48, D - 18, 42, 14); c.beginPath(); c.arc(xf - 6, D - 11, 7, -PI / 2, PI / 2); c.fill()
  c.fillRect(xf - 62, D - 28, 18, 24); c.fillRect(xf - 64, D - 30, 22, 3)
  c.fillRect(xf - 16, D - 30, 6, 13)
  ventana(c, P, xf - 58, D - 24, 7, 7, 90, t)
  halo(c, P, xf + 2, D - 12, 34, LAMPARA, .25 + .6 * P.enc)
  elipse(c, xf + 1, D - 12, 2, 2.4, css(mezcla(LAMPARA, BLANCO, .4)))
  for (let k = 0; k < 4; k++) {
    const wx = xf - 52 + k * 13
    elipse(c, wx, D - 3, 4, 4, ink)
    const a = -t * 0 + (xf / 4) + k
    linea(c, css(P.claro, .5), .8, wx, D - 3, wx + cos(a) * 3.5, D - 3 + sin(a) * 3.5)
  }
  // Coches con ventanillas encendidas.
  for (let k = 0; k < 4; k++) {
    const x1 = xf - 68 - k * 52
    c.fillStyle = ink; c.fillRect(x1 - 48, D - 22, 48, 18)
    c.fillStyle = css(mezcla(P.teja, P.oscuro, .35)); c.fillRect(x1 - 48, D - 25, 48, 4)
    for (let j = 0; j < 5; j++) {
      c.fillStyle = css(mezcla(P.ventana, LAMPARA, .3 + .65 * P.enc)); c.fillRect(x1 - 44 + j * 9, D - 18, 6, 6)
    }
    halo(c, P, x1 - 24, D - 15, 30, LAMPARA, .3 * P.enc)
    elipse(c, x1 - 40, D - 3, 3.2, 3.2, ink); elipse(c, x1 - 8, D - 3, 3.2, 3.2, ink)
  }
  c.restore()
}

// ——— 9 · Ruinas ———
const COLUMNAS = [[-180, 128, 0], [-124, 128, 0], [-68, 74, 1], [-12, 128, 0], [44, 98, 2], [98, 46, 3]]
function ruinas(c, P, t, v) {
  c.save(); c.rotate(-.03)
  const piedra = mezcla(P.medio, P.claro, .25)
  // Gradas que se hunden en el agua.
  for (const [x0, x1, y] of [[-262, 150, -22], [-238, 140, -40], [-214, 128, -56]]) {
    c.fillStyle = vertical(c, y, y + 20, piedra, P.oscuro); c.fillRect(x0, y, x1 - x0, 26)
    c.fillStyle = css(P.claro, .45); c.fillRect(x0, y, x1 - x0, 2)
  }
  // Columnas, algunas rotas.
  for (const [x, alto, rota] of COLUMNAS) {
    const y = -56, top = y - alto
    c.fillStyle = vertical(c, top, y, piedra, P.oscuro); c.fillRect(x - 9, top, 18, alto)
    c.strokeStyle = css(NEGRO, .2); c.lineWidth = 1; c.beginPath()
    for (let k = -5; k <= 5; k += 5) { c.moveTo(x + k, top + 2); c.lineTo(x + k, y) }
    c.stroke()
    c.fillStyle = css(P.claro, .35); c.fillRect(x - 9, top, 4, alto)
    c.fillStyle = css(piedra); c.fillRect(x - 13, y - 6, 26, 6)
    if (!rota) { c.fillStyle = css(piedra); c.fillRect(x - 14, top - 7, 28, 7); c.fillStyle = css(P.claro, .5); c.fillRect(x - 14, top - 7, 28, 2) }
    else forma(c, css(P.medio), x - 9, top, x - 3, top - 7 - rota * 2, x + 2, top - 3, x + 9, top - 9)
  }
  // Dintel con signos que laten.
  c.fillStyle = vertical(c, -205, -186, piedra, P.oscuro); c.fillRect(-196, -205, 200, 21)
  forma(c, css(P.medio), 4, -205, 22, -200, 12, -184, 4, -184)
  c.fillStyle = css(P.claro, .5); c.fillRect(-196, -205, 200, 2)
  for (let k = 0; k < 6; k++) {
    const x = -176 + k * 30, y = -195, b = (.25 + .75 * P.enc) * (P.parpadeo ? .5 + .5 * sin(t * .9 - k * .7) : .8)
    halo(c, P, x, y, 14, [150, 240, 230], .5 * b)
    c.strokeStyle = css(mezcla([170, 255, 240], BLANCO, .3), .3 + .7 * b); c.lineWidth = 1.3; c.beginPath()
    if (k % 3 === 0) c.arc(x, y, 4, 0, tau)
    else if (k % 3 === 1) { c.moveTo(x - 4, y + 4); c.lineTo(x, y - 4); c.lineTo(x + 4, y + 4) }
    else { c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4) }
    c.stroke()
  }
  // Enredaderas que cuelgan del dintel.
  for (let k = 0; k < 9; k++) {
    const x = -188 + k * 23 + azar(k) * 8, l = 14 + azar(k + 4) * 28, m = sin(t * 1.1 + k) * 3 * (.5 + P.brisa)
    curva(c, css(P.verde), 1.8, x, -186, x + m, -186 + l * .6, x + m * 1.5, -186 + l)
  }
  // Fuste caído hacia el agua.
  c.save(); c.translate(-282, 2); c.rotate(-.55)
  c.fillStyle = css(piedra); c.fillRect(0, -9, 92, 18)
  c.strokeStyle = css(NEGRO, .2); c.beginPath(); c.moveTo(30, -9); c.lineTo(32, 9); c.moveTo(62, -9); c.lineTo(60, 9); c.stroke()
  c.restore()
  // Arco roto.
  // Arco roto: dovelas sueltas desde la pila derecha y un muñón a la izquierda.
  c.fillStyle = vertical(c, -140, 0, piedra, P.oscuro); c.fillRect(212, -140, 20, 140)
  forma(c, vertical(c, -80, 0, piedra, P.oscuro), 108, 0, 108, -66, 114, -74, 120, -64, 126, -70, 128, 0)
  c.fillStyle = css(P.claro, .35); c.fillRect(212, -140, 5, 140)
  for (let k = 0; k < 7; k++) {
    const a0 = -k * .3 - .02, a1 = a0 - .26, r0 = 44, r1 = 64, cx = 170, cy = -140
    const caida = k === 6 ? .25 : 0
    c.save(); c.translate(cx, cy); c.rotate(-caida * .4)
    forma(c, css(k % 2 ? piedra : mezcla(piedra, P.claro, .2)),
      cos(a0) * r0, sin(a0) * r0, cos(a0) * r1, sin(a0) * r1, cos(a1) * r1, sin(a1) * r1, cos(a1) * r0, sin(a1) * r0)
    c.restore()
  }
  c.restore()
  // Gran mano de piedra que asoma del agua.
  c.save(); c.translate(282, 0); c.rotate(.08)
  const mano = vertical(c, -170, 0, mezcla(piedra, P.claro, .2), P.medio, P.bruma)
  c.fillStyle = mano
  c.beginPath(); c.roundRect(-22, -74, 44, 80, 6); c.fill()
  c.beginPath(); c.roundRect(-27, -116, 54, 50, 12); c.fill()
  for (const [dx, h] of [[-20, 42], [-7, 52], [6, 48], [18, 36]]) { c.beginPath(); c.roundRect(dx - 5, -112 - h, 10.5, h + 6, 5); c.fill() }
  c.save(); c.translate(24, -84); c.rotate(.75); c.beginPath(); c.roundRect(-5, -36, 11, 38, 5); c.fill(); c.restore()
  c.strokeStyle = css(NEGRO, .22); c.lineWidth = 1.2; c.beginPath()
  c.moveTo(-12, -60); c.lineTo(-4, -30); c.lineTo(-9, -6); c.moveTo(-26, -98); c.quadraticCurveTo(0, -92, 20, -104); c.stroke()
  for (const [x, y, r] of [[-7, -164, 5], [6, -160, 4], [-20, -154, 4], [-24, -110, 6], [-18, -72, 5]]) elipse(c, x, y, r, r * .6, css(P.verde, .9))
  c.restore()
  // Motas de luz que suben de la palma.
  for (let k = 0; k < floor(14 * P.n); k++) {
    const f = fr(t * .11 + k / 14)
    const x = 276 + sin(f * 9 + k) * 16 * f, y = -130 - f * 120
    alfa(c, P, sin(PI * f) * (.3 + .7 * P.enc))
    halo(c, P, x, y, 8, [170, 255, 236], .8)
    elipse(c, x, y, 1.2, 1.2, css(BLANCO))
  }
  alfa(c, P, 1)
}

// ——— 10 · Globos ———
const GLOBOS = [
  { x: -250, y: -132, r: 27, col: [232, 110, 92], fase: 0, sube: 46, deriva: -26 },
  { x: -96, y: -238, r: 19, col: [246, 190, 92], fase: 1.7, sube: 60, deriva: 18 },
  { x: 48, y: -170, r: 31, col: [94, 164, 172], fase: 3.1, sube: 40, deriva: -14 },
  { x: 196, y: -276, r: 15, col: [244, 228, 204], fase: 4.4, sube: 70, deriva: 30 },
  { x: 290, y: -118, r: 22, col: [172, 104, 150], fase: 5.6, sube: 54, deriva: 10 },
  { x: -330, y: -282, r: 12, col: [226, 146, 112], fase: 2.4, sube: 66, deriva: -20 },
]
function globo(c, P, x, y, r, col, fase, t, i) {
  const base = mezcla(mezcla(col, P.medio, .16), P.oscuro, .12 * P.noche)
  const franja = mezcla(base, BLANCO, .45)
  const quema = P.parpadeo ? max(0, sin(t * .85 + fase * 3)) ** 6 : .25
  const envol = () => {
    c.beginPath(); c.moveTo(0, -r)
    c.bezierCurveTo(r * 1.36, -r, r * 1.18, r * .55, r * .3, r * 1.22)
    c.lineTo(-r * .3, r * 1.22)
    c.bezierCurveTo(-r * 1.18, r * .55, -r * 1.36, -r, 0, -r)
  }
  c.save(); c.translate(x, y); c.rotate(sin(t * .5 + fase) * .03)
  // Cestas y cuerdas.
  linea(c, css(P.oscuro, .9), .8, -r * .3, r * 1.2, -r * .17, r * 1.5, -r * .3, r * 1.2)
  linea(c, css(P.oscuro, .9), .8, r * .3, r * 1.2, r * .17, r * 1.5)
  c.fillStyle = css(mezcla([150, 100, 70], P.oscuro, .4)); c.fillRect(-r * .19, r * 1.48, r * .38, r * .28)
  if (quema > .05) {
    halo(c, P, 0, r * 1.32, r * .6, [255, 200, 110], quema)
    forma(c, css([255, 226, 140], quema), -r * .07, r * 1.42, 0, r * 1.18, r * .07, r * 1.42)
  }
  c.save(); envol(); c.clip()
  c.fillStyle = css(base); c.fillRect(-r * 1.4, -r * 1.1, r * 2.8, r * 2.5)
  elipse(c, 0, r * .1, r * .78, r * 1.25, css(franja))
  elipse(c, 0, r * .1, r * .45, r * 1.25, css(base))
  elipse(c, 0, r * .1, r * .14, r * 1.25, css(franja))
  c.fillStyle = css(mezcla(franja, base, .3)); c.fillRect(-r * 1.4, r * .55, r * 2.8, r * .12)
  const sombra = c.createLinearGradient(-r, 0, r * 1.2, 0)
  sombra.addColorStop(0, css(BLANCO, .22)); sombra.addColorStop(.45, css(BLANCO, 0)); sombra.addColorStop(1, css(NEGRO, .38))
  c.fillStyle = sombra; c.fillRect(-r * 1.4, -r * 1.1, r * 2.8, r * 2.5)
  // El quemador ilumina la tela por dentro.
  const brasa = quema * (.35 + .55 * P.enc)
  if (brasa > .02) {
    const g = c.createRadialGradient(0, r * .7, 0, 0, r * .7, r * 1.7)
    g.addColorStop(0, css([255, 214, 130], brasa)); g.addColorStop(1, css([255, 170, 90], 0))
    c.fillStyle = g; c.fillRect(-r * 1.4, -r * 1.1, r * 2.8, r * 2.5)
  }
  c.restore()
  c.restore()
}
function globos(c, P, t, v) {
  const cima = x => -30 * max(0, 1 - (x / 150) ** 2)
  islote(c, P, -160, 160, 34, 70, .5)
  c.fillStyle = css(P.verde); c.beginPath(); c.moveTo(-140, -6)
  for (let x = -140; x <= 140; x += 10) c.lineTo(x, cima(x) - 2)
  c.lineTo(140, -6); c.fill()
  // Carpa a rayas y guirnalda de banderines.
  const tx = -54, ty = cima(-54)
  forma(c, css(P.muro), tx - 26, ty + 2, tx, ty - 36, tx + 26, ty + 2)
  for (let k = -2; k <= 2; k += 2) forma(c, css(mezcla(P.teja, P.medio, .2)), tx + k * 6 - 3, ty + 2, tx, ty - 36, tx + k * 6 + 3, ty + 2)
  linea(c, css(P.oscuro), 1, tx, ty - 36, tx, ty - 44)
  linea(c, css(P.oscuro), 1.2, -110, cima(-110), -110, cima(-110) - 54)
  const p0 = [-110, cima(-110) - 52], p1 = [tx, ty - 42]
  for (let k = 0; k < 7; k++) {
    const f = (k + .5) / 7, x = p0[0] + (p1[0] - p0[0]) * f, y = p0[1] + (p1[1] - p0[1]) * f + 6 * sin(PI * f)
    const m = sin(t * 3.4 + k) * 1.6 * (.5 + P.brisa)
    forma(c, css(mezcla(COLORES_FAROL[k % 4], P.medio, .25)), x - 3, y, x + 3, y, x + m, y + 7)
  }
  curva(c, css(P.oscuro, .7), .6, ...p0, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 6, ...p1)
  // Globo que se infla en tierra, atado.
  const infla = suave(0, .75, v)
  const gr = 9 + 15 * infla
  linea(c, css(P.oscuro, .8), .8, 52, cima(52), 64, cima(64) - 12 - gr * 2.1)
  globo(c, P, 64 + sin(t * .7) * 2 * infla, cima(64) - 10 - gr * 1.6, gr, [236, 128, 96], 6.2, t, 9)
  // Globos en vuelo: suben despacio y derivan con el viento.
  for (const [i, b] of GLOBOS.entries()) {
    const x = b.x + b.deriva * v + sin(t * .21 + b.fase) * 6
    const y = b.y - b.sube * v + sin(t * .4 + b.fase) * 5
    globo(c, P, x, y, b.r, b.col, b.fase, t, i)
  }
}

// ——— 11 · Isla del árbol gigante ———
const LOBULOS = Array.from({ length: 26 }, (_, i) => {
  const a = PI * (.06 + .88 * azar(i + 500)), d = .35 + .65 * sqrt(azar(i + 520))
  return { x: -cos(a) * 225 * d, y: -196 - sin(a) * 82 * d + (azar(i + 540) - .5) * 24, r: 34 + azar(i + 560) * 30, id: i }
}).sort((a, b) => a.y - b.y)
const FLORES = Array.from({ length: 260 }, (_, i) => {
  const l = LOBULOS[i % LOBULOS.length], a = azar(i + 900) * tau, d = sqrt(azar(i + 950)) * l.r * .85
  return [l, cos(a) * d, sin(a) * d * .7 - 4]
})
function arbol(c, P, t, v) {
  const suelo = x => -54 * max(0, 1 - (x / 250) ** 2) ** .8
  islote(c, P, -270, 270, 58, 90, .55)
  c.fillStyle = css(mezcla(P.verde, P.medio, .2)); c.beginPath(); c.moveTo(-232, -10)
  for (let x = -232; x <= 232; x += 8) c.lineTo(x, suelo(x) - 2 - 2 * azar(x))
  c.lineTo(232, -10); c.fill()
  const tronco = css(mezcla(P.oscuro, [70, 46, 50], .25)), luzTronco = css(P.claro, .3)
  // Raíces que abrazan la roca.
  for (const [x1, y1, w, comba] of [[-170, -14, 16, 14], [-104, -6, 14, -8], [-40, -44, 18, 0], [86, -10, 15, 8], [168, -18, 14, -10], [36, -46, 16, 0]]) cono(c, tronco, x1 * .18, -60, x1, y1, w, 3, comba)
  // Tronco y ramas maestras.
  cono(c, tronco, 0, -40, 6, -178, 62, 30, 10)
  cono(c, luzTronco, -14, -44, -6, -170, 12, 4, 6)
  const ramas = [[-200, -205, 18], [-120, -248, 16], [16, -270, 18], [130, -244, 16], [214, -200, 16]]
  for (const [x, y, w] of ramas) cono(c, tronco, 4, -165, x, y, w, 4, (x > 0 ? -1 : 1) * 14)
  // Casita entre las raíces.
  const hx = -64, hy = suelo(-64) - 2
  c.fillStyle = css(P.muro); c.beginPath(); c.arc(hx, hy, 13, PI, 0); c.fill()
  c.fillStyle = css(mezcla(P.teja, P.verde, .3)); c.beginPath(); c.arc(hx, hy - 4, 15, PI * 1.08, -PI * .08); c.lineTo(hx, hy - 22); c.fill()
  ventana(c, P, hx - 3, hy - 9, 6, 6, 111, t)
  c.fillStyle = css(P.ventana); c.beginPath(); c.arc(hx + 7, hy, 3.5, PI, 0); c.fill()
  humo(c, P, hx + 8, hy - 22, t, 12, .8)
  // Columpio colgado de una rama.
  const sw = sin(t * 1.05) * .26 * (.5 + .5 * P.parpadeo + .2)
  c.save(); c.translate(130, -228); c.rotate(sw)
  linea(c, css(P.oscuro, .8), .9, -7, 0, -7, 110); linea(c, css(P.oscuro, .8), .9, 7, 0, 7, 110)
  c.fillStyle = css(mezcla([150, 100, 70], P.oscuro, .35)); c.fillRect(-10, 108, 20, 3.5)
  c.restore()
  // Copa en tres pasadas: sombra, cuerpo y luz; se mece con la brisa.
  const vaiven = l => [sin(t * .55 + l.x * .012) * 2.4 * (1 + l.y / -300) * (.6 + P.brisa), cos(t * .47 + l.id) * 1]
  const hoja = mezcla([82, 140, 112], P.verde, .45)
  const sombra = css(mezcla(hoja, NEGRO, .32)), cuerpo = css(hoja), luz = css(mezcla(hoja, mezcla(P.claro, [255, 200, 210], .3), .5))
  for (const l of LOBULOS) { const [dx, dy] = vaiven(l); elipse(c, l.x + dx, l.y + dy + 8, l.r, l.r * .72, sombra) }
  for (const l of LOBULOS) { const [dx, dy] = vaiven(l); elipse(c, l.x + dx, l.y + dy, l.r * .92, l.r * .66, cuerpo) }
  for (const l of LOBULOS) { const [dx, dy] = vaiven(l); elipse(c, l.x + dx - l.r * .22, l.y + dy - l.r * .22, l.r * .5, l.r * .32, luz) }
  const rosa = css(mezcla([255, 178, 194], P.hz, .25)), rosaClaro = css(mezcla([255, 222, 228], P.hz, .2))
  for (const [i, [l, fx, fy]] of FLORES.entries()) {
    const [dx, dy] = vaiven(l)
    elipse(c, l.x + dx + fx, l.y + dy + fy, 2.8, 2, i % 3 ? rosa : rosaClaro)
  }
  // Farolillos colgados de las ramas bajas.
  for (const [k, [x, y, largo]] of [[-176, -176, 16], [-104, -168, 24], [-30, -162, 14], [62, -170, 22], [176, -178, 14]].entries()) {
    const [dx] = vaiven(LOBULOS[k * 3])
    linea(c, css(P.oscuro, .7), .7, x + dx, y - 8, x + dx, y + largo - 8)
    farolillo(c, P, x + dx, y + largo - 8, COLORES_FAROL[k % 4], t, k + 50, 5)
  }
  // Pétalos que el viento arranca de la copa.
  for (let k = 0; k < floor(22 * P.n); k++) {
    const l = LOBULOS[k % LOBULOS.length], f = fr(t * .065 + azar(k + 600))
    const x = l.x - f * (180 + 120 * P.brisa) + sin(f * 10 + k) * 10, y = l.y + 10 + f * (-l.y - 8)
    alfa(c, P, suave(0, .06, f) * suave(1, .88, f))
    elipse(c, x, y, 2.6, 1.4, k % 2 ? rosa : rosaClaro, sin(t * 2.6 + k) * 1.4)
  }
  // Luciérnagas alrededor de la copa por la noche.
  for (let k = 0; k < floor(20 * P.n) && P.enc > .05; k++) {
    const x = -240 + 480 * azar(k + 700) + sin(t * .5 + k) * 14, y = -90 - 180 * azar(k + 720) + cos(t * .6 + k) * 10
    const pulso = P.parpadeo ? (sin(t * 2.3 + k * 2.1) * .5 + .5) ** 3 : .5
    alfa(c, P, P.enc * pulso)
    halo(c, P, x, y, 8, [255, 236, 150], .9)
  }
  alfa(c, P, 1)
}

const DIBUJOS = { pueblo, puente, pesca, molino, bosque, observatorio, cascada, tren, ruinas, globos, arbol }

export function lugares(c, s) {
  const e = s && s.escena
  if (!e || !e.lugar) return
  const n = LUGARES.indexOf(e.lugar)
  if (n < 0) return
  const indice = Number.isFinite(e.indice) ? e.indice : n
  const u = indice + min(1, max(0, e.paso || 0))
  const esc = (s.k || 1) * (s.w < 900 ? .86 : 1)
  const niebla = e.niebla || 0
  // El salto de la ballena y el espejo del cielo dejan el fondo limpio.
  const limpio = (1 - (s.espejo || 0)) * (1 - (e.evento === 'ballena' ? e.intensidad || 0 : 0))
  if (limpio <= .005) return
  const viaje = Number.isFinite(s.viaje) ? s.viaje : u * 14
  for (let j = indice - 1; j <= indice + 1; j++) {
    if (j < 0) continue
    const v = u - j
    if (v < -ANTES || v > DESPUES) continue
    const nombre = LUGARES[((n + j - indice) % 11 + 11) % 11]
    const R = MEDIDAS[nombre] * esc
    let { x, q } = recorrido(v, s.w, R)
    // Portada limpia: el pueblo espera fuera de cuadro y entra entre 0.3 y 3.3 s
    // de viaje, empalmando sin tirón con su recorrido normal.
    if (j === 0) {
      const entra = suave(.3, 3.3, viaje)
      x = s.w + R + (x - s.w - R) * entra
    }
    if (x - R > s.w || x + R < 0) continue
    // Solo se funde lo que ya está fuera de cuadro (humo o globos que sobresalen).
    const a = suave(0, .015, q) * (1 - suave(.985, 1, q)) * (1 - .4 * niebla) * limpio
    if (a <= .005) continue
    const P = paleta(s, a)
    c.save()
    c.translate(x, H); c.scale(esc, esc)
    c.globalAlpha = a
    c.lineCap = 'round'; c.lineJoin = 'round'
    DIBUJOS[nombre](c, P, s.t || 0, v, s)
    c.restore()
  }
}
