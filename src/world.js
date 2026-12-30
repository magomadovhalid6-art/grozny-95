import geo from './map.json'
export const { roads, buildings, river, lamps, trees } = geo
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b)),
  mix = (a, b, t) => a + (b - a) * t
export const { sin, cos, hypot, PI, atan2, abs, exp } = Math
export function randomSeq(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function canvas(w, h = w) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', { willReadFrequently: true })
}
export function path(ctx, ps, close = false) {
  ctx.beginPath()
  for (let i = 0; i < ps.length; i++) {
    const [x, z] = ps[i]
    if (i) ctx.lineTo(x, z)
    else ctx.moveTo(x, z)
  }
  if (close) ctx.closePath()
}
export const locations = [
  ['Проспект Путина', -184, -80, 0.64],
  ['Сердце Чечни', -95, -14, 0.64],
  ['Грозный-Сити', 155, 183, 0.83],
  ['Лесное кольцо', -2310, -1610, -2.61],
  ['Западный бульвар', -2060, -1444, 0.617],
  ['Начало проспекта', -1331, -927, 0.62],
]
export const mosque = [-4, -77],
  city = [300, 188]
export const towers = [
  [298, 211, 42, 146, 1],
  [224, 118, 39, 106, 0],
  [344, 172, 34, 98, 0],
  [388, 148, 34, 94, 0],
  [317, 87, 39, 124, 0],
  [392, 40, 44, 110, 0],
  [438, 125, 32, 93, 0],
]
export const track = [
  [-1140, -795],
  [-949, -655],
  [-758, -511],
  [-566, -363],
  [-383, -227],
  [-208, -98],
  [-44, 24],
  [96, 127],
  [182, 219],
  [300, 396],
  [431, 590],
  [504, 705],
]
export const bounds = [-3300, -1980, 1900, 2010]
const cells = new Map()
function register(x, z, r, obj) {
  for (let i = Math.floor((x - r) / 64); i <= Math.floor((x + r) / 64); i++)
    for (let j = Math.floor((z - r) / 64); j <= Math.floor((z + r) / 64); j++) {
      let k = i * 500 + j
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(obj)
    }
}
function segments(ps, kind, r, name = '') {
  for (let i = 1; i < ps.length; i++) {
    const [x, z] = ps[i - 1],
      [u, v] = ps[i],
      dx = u - x,
      dz = v - z,
      len = hypot(dx, dz)
    if (len < 0.01) continue
    register((u + x) / 2, (v + z) / 2, len / 2 + r + (kind === 'road' ? 30 : 4), {
      x,
      z,
      dx,
      dz,
      kind,
      r,
      name,
      len,
    })
  }
}
for (const [n, w, , ps] of roads) segments(ps, 'road', w / 2, n)
for (const ps of river) segments(ps, 'water', 18)
for (const [ps] of buildings) segments([...ps, ps[0]], 'wall', 0.1)
for (const [x, z, d] of towers) register(x, z, d, { x, z, kind: 'wall', r: d * 0.64 })
register(-2, -100, 54, { x: -2, z: -100, kind: 'wall', r: 47 })
for (const [x, z, h] of trees) if (h > 9) register(x, z, 3, { x, z, kind: 'wall', r: 0.31 })
let state = {
  x: 0,
  z: 0,
  a: 0,
  vx: 0,
  vz: 0,
  speed: 0,
  steer: 0,
  rate: 0,
  slip: 0,
  drift: 0,
  distance: 0,
  road: '',
  onRoad: true,
  brake: false,
}
export const car = state
function probe(x, z) {
  let edge = 1e6,
    street = '',
    wall = null,
    depth = 0,
    wet = false,
    nearest
  for (const s of cells.get(Math.floor(x / 64) * 500 + Math.floor(z / 64)) || []) {
    const t = s.len ? clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / (s.len * s.len), 0, 1) : 0
    const dx = x - s.x - (s.dx || 0) * t,
      dz = z - s.z - (s.dz || 0) * t,
      d = hypot(dx, dz),
      e = d - s.r
    if (s.kind === 'road' && e < edge) {
      edge = e
      street = s.name
      nearest = [x - dx, z - dz, atan2(s.dz, s.dx)]
    } else if (s.kind === 'water' && e < 0) wet = true
    else if (s.kind === 'wall' && e - 1.22 < depth) {
      depth = e - 1.22
      wall = [dx / d, dz / d]
    }
  }
  return { edge, street, wall, depth, wet: wet && edge > 1.3, nearest }
}
let lastSafe = locations[0],
  safeTimer = 0
export function place(p = lastSafe) {
  let [, x, z, a] = p
  let b = probe(x, z)
  if (b.edge > -0.8 && b.nearest) {
    ;[x, z] = b.nearest
    b = probe(x, z)
  }
  Object.assign(car, {
    x,
    z,
    a,
    vx: 0,
    vz: 0,
    speed: 0,
    steer: 0,
    rate: 0,
    slip: 0,
    onRoad: true,
    road: b.street || p[0],
    brake: false,
  })
  lastSafe = [car.road, x, z, a]
  safeTimer = 0
}
export function jumpNear(x, z) {
  const p = probe(x, z)
  if (!p.nearest || p.edge > 32) return false
  place([p.street, ...p.nearest])
  return true
}
export function drive(dt, keys) {
  const p = car,
    s = sin(p.a),
    c = cos(p.a),
    speed = p.speed
  let forward = p.vx * c + p.vz * s,
    side = -p.vx * s + p.vz * c
  const gas = keys.up,
    back = keys.down,
    hand = keys.hand,
    turn = +!!keys.right - +!!keys.left
  p.brake = hand || (back && forward > 0)
  p.steer = mix(p.steer, turn, 1 - exp(-dt * (turn ? 6.6 : 10)))
  let slow = clamp(speed / 4, 0, 1),
    sliding = hand && speed > 4
  let rate =
    (p.pr ? 0.88 : 1) *
    p.steer *
    slow *
    (0.47 + 1.1 / (1 + speed * 0.051) + (sliding ? 0.75 : 0)) *
    Math.sign(forward || 1)
  p.rate = mix(p.rate, rate, 1 - exp(-dt * 6))
  let acc = (gas ? (forward < -0.6 ? 16 : p.pr ? 9.6 : 8.1) : 0) - (back ? (forward > 0.7 ? 17 : 5) : 0)
  if (back && gas) acc = -Math.sign(forward) * 14
  if (hand) acc = -Math.sign(forward) * 6.5
  // Front-wheel traction follows steering input, rear-wheel traction loosens the rear axle.
  if (gas && forward > 0 && p.pr) {
    const delta = p.steer * 0.4
    side += sin(delta) * acc * dt
    acc *= cos(delta)
  }
  forward = clamp(forward + acc * dt, -11, 62)
  forward *= exp(-dt * (0.045 + 0.002 * speed + (!p.onRoad ? 0.68 : 0) + (!gas && !back ? 0.065 : 0)))
  if ((!gas && !back) || hand) forward = Math.sign(forward) * Math.max(0, abs(forward) - dt * 1.12)
  const grip = sliding
    ? p.pr
      ? 1.5
      : 0.92
    : p.onRoad
      ? p.pr
        ? 7.4
        : 5.8 - (gas ? 1.8 * abs(p.steer) * slow : 0)
      : 3
  side *= exp(-grip * dt)
  p.a += p.rate * dt
  p.vx = forward * c - side * s
  p.vz = forward * s + side * c
  let x = p.x + p.vx * dt,
    z = p.z + p.vz * dt
  let hit = probe(x, z)
  if (hit.wet || x < bounds[0] || x > bounds[2] || z < bounds[1] || z > bounds[3]) {
    place()
    return 'Возврат на дорогу'
  }
  if (hit.wall) {
    const [nx, nz] = hit.wall,
      dot = p.vx * nx + p.vz * nz
    x -= nx * hit.depth
    z -= nz * hit.depth
    if (dot < 0) {
      p.vx -= 1.32 * dot * nx
      p.vz -= 1.32 * dot * nz
    }
  }
  p.x = x
  p.z = z
  p.speed = hypot(p.vx, p.vz)
  p.distance += p.speed * dt
  p.onRoad = hit.edge < 0.45
  p.road = p.onRoad ? hit.street || 'Городская улица' : hit.edge < 7 ? 'Обочина' : 'За пределами дороги'
  p.slip = abs(side) / Math.max(1, speed)
  if (p.slip > 0.17 && speed > 6 && p.onRoad) p.drift += dt * p.slip * speed * 12
  safeTimer += dt
  if (safeTimer > 1 && hit.edge < -0.9 && hit.nearest) {
    let [cx, cz, a] = hit.nearest
    if (cos(p.a - a) < 0) a += PI
    lastSafe = [hit.street, cx, cz, a]
    safeTimer = 0
  }
}
place(locations[0])
