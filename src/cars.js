import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { texture, glow, gradient } from './art'
import { PI, canvas, car, sin, cos, mix, randomSeq } from './world'
const V = T.Vector3
export function env() {
  let c = canvas(1024, 512),
    r = randomSeq(710)
  c.fillStyle = gradient(c, 0, 0, 0, 512, '#86a4ca', '#bbc6dd', '#ffeedd', '#35425d', '#3b3b40')
  c.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 54; i++) {
    const y = 165 + r() * 103
    c.fillStyle = r() < 0.5 ? '#20283d' : '#3e4253'
    c.fillRect(i * 20, y, 22, 342 - y)
    c.fillStyle = '#827478'
    c.fillRect(i * 20, y, 21, 3)
    for (let j = y + 10; j < 300; j += 17) if (r() > 0.3) c.fillRect(i * 20, j, 8, 7)
  }
  c.filter = 'blur(7px)'
  c.drawImage(c.canvas, 0, 0)
  let t = texture(c)
  t.mapping = T.EquirectangularReflectionMapping
  return t
}
export function plate(pr) {
  let c = canvas(512, 112)
  c.fillStyle = '#151520'
  c.fillRect(0, 0, 512, 112)
  c.fillStyle = '#fffef2'
  c.fillRect(6, 6, 500, 100)
  c.fillStyle = '#151420'
  c.font = 'bold 77px Arial'
  c.fillText(pr ? 'А 217 РА' : 'К 007 РА', 22, 86, 335)
  c.fillRect(370, 6, 5, 104)
  c.font = 'bold 63px Arial'
  c.fillText('95', 403, 64)
  c.font = 'bold 28px Arial'
  c.fillText('RUS', 384, 96)
  c.fillStyle = '#1853aa'
  c.fillRect(449, 80, 46, 8)
  c.fillStyle = '#e53135'
  c.fillRect(449, 88, 46, 8)
  return texture(c)
}
function lens(pr) {
  let c = canvas(384, 192)
  c.fillStyle = '#460c16'
  c.fillRect(0, 0, 384, 192)
  let n = pr ? 1 : 3
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++) {
      let w = 384 / n,
        x = i * w
      let col = pr
        ? j
          ? '#ff1622'
          : '#cf0718'
        : j
          ? ['#ec0616', '#f10c13', '#ca0915'][i]
          : ['#e68809', '#eee8d8', '#e20e21'][i]
      c.fillStyle = gradient(c, 0, 96 * j, 0, j * 96 + 90, col, '#54111d', col)
      c.fillRect(x + 3, j * 96 + 4, w - 6, 86)
      glow(c, x + w / 2, j * 96 + 45, w * 0.66, col)
    }
  if (pr) {
    c.fillStyle = '#eee0cd'
    c.fillRect(0, 79, 384, 39)
  }
  for (let i = 0; i < 384; i += 7) {
    c.fillStyle = '#29041455'
    c.fillRect(i, 0, 2, 192)
  }
  for (let i = 0; i < 192; i += 5) {
    c.fillStyle = '#fff7e33a'
    c.fillRect(0, i, 384, 1)
  }
  return texture(c)
}
function label(t) {
  let c = canvas(512, 80)
  c.fillStyle = '#181926'
  c.fillRect(0, 0, 512, 80)
  c.fillStyle = '#eee9e0'
  c.font = 'italic bold 60px Arial'
  c.textAlign = 'center'
  c.fillText(t, 256, 61, 490)
  return texture(c)
}
export function vehicle(pr) {
  const root = new T.Group(),
    chassis = new T.Group(),
    front = [],
    wheels = [],
    batches = new Map(),
    pal = new Map()
  root.add(chassis)
  const map = env(),
    body = new T.MeshPhongMaterial({
      envMap: map,
      color: pr ? 0x20232b : 0xeeeae0,
      reflectivity: pr ? 0.186 : 0.18,
      combine: T.MixOperation,
      shininess: 85,
      specular: 0xeeeeff,
      side: T.DoubleSide,
    })
  const glass = new T.MeshPhongMaterial({
      envMap: map,
      color: 0x0b121e,
      reflectivity: 0.145,
      combine: T.MixOperation,
      side: T.DoubleSide,
    }),
    chrome = body.clone()
  chrome.color.set(0x90939c)
  chrome.reflectivity = 0.76
  const rubber = '#13141a',
    black = '#0c0c12',
    edge = '#363441',
    trim = pr ? rubber : chrome
  function add(g, m, x = 0, y = 0, z = 0) {
    if (typeof m === 'string') {
      if (!pal.has(m)) pal.set(m, new T.MeshBasicMaterial({ color: m, side: T.DoubleSide }))
      m = pal.get(m)
    }
    if (!batches.has(m)) batches.set(m, [])
    g.translate(x, y, z)
    batches.get(m).push(g.index ? g.toNonIndexed() : g)
    return g
  }
  const box = (x, y, z, w, h, d, m, r = 0, a = 0) =>
    add((r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)).rotateY(a), m, x, y, z)
  function face(a, b, c, d, mat) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
    g.computeVertexNormals()
    add(g, mat)
  }
  function line(ps, r, m) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(ps.map((p) => new V(...p))),
        Math.max(3, ps.length * 2),
        r,
        5,
      ),
      m,
    )
  }
  const length = pr ? 2.176 : 2.073,
    w = pr ? 0.842 : 0.81
  const frontZ = pr ? -1.31 : -1.35,
    backZ = pr ? 1.18 : 1.074
  // Body cross sections, bumper to bumper. z, half width, shoulder, centre
  let profile = pr
    ? [
        [-2.176, 0.58, 0.64, 0.73],
        [-2.09, 0.75, 0.7, 0.79],
        [-1.85, 0.813, 0.766, 0.84],
        [-1.28, 0.842, 0.831, 0.898],
        [-0.83, 0.849, 0.855, 0.92],
        [-0.1, 0.846, 0.89, 0.953],
        [0.78, 0.845, 0.951, 1.015],
        [1.44, 0.838, 0.975, 1.034],
        [1.95, 0.813, 0.968, 1.026],
        [2.125, 0.731, 0.942, 1.014],
        [2.176, 0.553, 0.942, 1.004],
      ]
    : [
        [-2.073, 0.768, 0.812, 0.84],
        [-2.012, 0.796, 0.824, 0.854],
        [-1.3, 0.81, 0.851, 0.881],
        [-0.79, 0.811, 0.873, 0.904],
        [0.18, 0.81, 0.878, 0.902],
        [1.25, 0.81, 0.884, 0.914],
        [1.93, 0.808, 0.882, 0.908],
        [2.073, 0.785, 0.87, 0.903],
      ]
  function sample(z) {
    let i = 1
    while (i < profile.length - 1 && profile[i][0] < z) i++
    let [a, ...p] = profile[i - 1],
      [b, ...q] = profile[i]
    return p.map((v, k) => mix(v, q[k], (z - a) / (b - a)))
  }
  const radius = pr ? 0.319 : 0.308
  let cuts = [...profile.map((p) => p[0])]
  for (let z of [frontZ, backZ]) for (let i = 0; i <= 18; i++) cuts.push(z - 0.366 * cos((PI * i) / 18))
  cuts.sort((a, b) => a - b)
  const arch = (z) => Math.max(0, 0.366 ** 2 - Math.min((z - frontZ) ** 2, (z - backZ) ** 2)) ** 0.5
  for (let sign of [-1, 1]) {
    let prev
    for (let z of cuts) {
      let [x, y, t] = sample(z),
        a = arch(z),
        b = radius - 0.035 + a
      let points = [
        [sign * (x - 0.066), b - 0.037, z],
        [sign * (x - 0.014 + a * 0.119), b, z],
        [sign * (x + a * 0.086), b + 0.056, z],
        [sign * x, y - 0.087, z],
        [sign * (x - 0.018), y, z],
        [sign * (x - 0.09), t - 0.008, z],
        [0, t, z],
      ]
      if (prev)
        for (let k = 0; k < 6; k++)
          face(prev[k], points[k], points[k + 1], prev[k + 1], k === 0 ? rubber : body)
      prev = points
    }
    const sillZ = (frontZ + backZ) / 2
    box(sign * (w - 0.036), 0.282, sillZ, 0.087, 0.104, backZ - frontZ - 0.63, body, 0.026)
    box(sign * (w - 0.01), 0.31, sillZ, 0.04, 0.027, backZ - frontZ - 0.69, trim)
    if (!pr) box(sign * (w + 0.003), 0.572, -0.115, 0.019, 0.042, 3.98, rubber, 0.007)
    for (let z of [-0.89, 0.117, 1.03]) {
      let x = sign * (w + 0.005),
        top = sample(z)[1]
      line(
        [
          [x, top - 0.012, z],
          [x, 0.603, z],
          [x, 0.43, z > 0.5 ? 0.862 : z + 0.018],
          [x, 0.308, z > 0.5 ? 0.79 : z + 0.035],
        ],
        0.005,
        edge,
      )
    }
    for (let z of [-0.08, 0.853]) {
      let y = sample(z)[1] - 0.11
      box(sign * (w + 0.014), y, z, 0.031, 0.05, 0.164, pr ? body : black, 0.015)
      box(sign * (w + 0.026), y + 0.008, z, 0.024, 0.021, 0.134, chrome, 0.009)
    }
    box(sign * (w + 0.047), 0.958, -0.652, 0.192, 0.044, 0.067, rubber, 0.016)
    box(sign * (w + 0.132), 0.994, -0.69, 0.211, 0.12, 0.112, pr ? body : rubber, 0.044, 0.22 * sign)
    box(sign * (w + 0.135), 0.995, -0.63, 0.18, 0.088, 0.012, chrome, 0.006)
  }
  box(0, 0.366, -0.094, w * 1.72, 0.24, 3.85, rubber, 0.055)
  box(0, 0.582, sillCenter(), w * 1.9, 0.517, 1.71, body, 0.08)
  function sillCenter() {
    return (frontZ + backZ) / 2
  }
  // A, B and C pillars framing the greenhouse
  const sections = pr
    ? [
        [-1, 0.91, 0.766],
        [-0.89, 0.992, 0.743],
        [-0.373, 1.354, 0.642],
        [-0.22, 1.399, 0.634],
        [0.165, 1.426, 0.63],
        [0.617, 1.407, 0.627],
        [0.813, 1.355, 0.625],
        [1.505, 1.022, 0.758],
      ]
    : [
        [-0.814, 0.903, 0.738],
        [-0.751, 0.962, 0.729],
        [-0.332, 1.393, 0.646],
        [-0.268, 1.419, 0.64],
        [0.24, 1.434, 0.636],
        [0.851, 1.422, 0.643],
        [0.924, 1.385, 0.651],
        [1.361, 0.911, 0.739],
      ]
  for (let j of [-1, 1]) {
    let prev
    for (let i = 0; i < sections.length; i++) {
      const [z, y, x] = sections[i]
      const row = [
        [0, y + 0.021, z],
        [j * (x - 0.054), y, z],
        [j * x, y - 0.031, z],
        [j * (sample(z)[0] - 0.046), sample(z)[1] + 0.002, z],
      ]
      if (prev) {
        for (let k = 0; k < 2; k++)
          face(prev[k], row[k], row[k + 1], prev[k + 1], i === 2 || i === 7 ? glass : body)
        face(prev[2], row[2], row[3], prev[3], body)
      }
      prev = row
    }
    const xp = (y) => j * ((pr ? 0.849 : 0.805) - (y - 0.865) * (pr ? 0.354 : 0.28))
    const poly = (ps, m) => face(...ps.map(([z, y]) => [xp(y), y, z]), m)
    const base = pr ? 0.923 : 0.92
    const frontGlass = [
      [-0.729, base],
      [0.112, base + 0.009],
      [0.112, 1.365],
      [-0.306, 1.331],
    ]
    const rearGlass = [
      [0.179, base + 0.013],
      [pr ? 1.15 : 1.125, pr ? 1.005 : 0.946],
      [pr ? 0.622 : 0.814, 1.337],
      [0.179, 1.365],
    ]
    for (let v of [frontGlass, rearGlass]) {
      poly(v, glass)
      for (let i = 0; i < 4; i++) {
        let p = v[i],
          q = v[(i + 1) % 4]
        line(
          [p, q].map(([z, y]) => [xp(y), y, z]),
          0.014,
          rubber,
        )
      }
    }
    line(
      [
        [xp(base), base - 0.018, -0.78],
        [xp(base), base - 0.01, 0.16],
        [xp(pr ? 1 : 0.936), pr ? 0.991 : 0.927, 1.16],
      ],
      0.011,
      chrome,
    )
    line(
      sections.slice(1).map(([z, y, x]) => [j * x, y - 0.013, z]),
      0.014,
      trim,
    )
    if (!pr)
      for (let k = 0; k < 5; k++)
        line(
          [
            [j * (0.676 + k * 0.007), 1.287 - k * 0.023, 1.016 + k * 0.017],
            [j * (0.679 + k * 0.007), 1.282 - k * 0.023, 1.104 + k * 0.017],
          ],
          0.007,
          rubber,
        )
  }
  const [rz, ry, rw] = sections[6],
    [bz, by] = sections[7]
  // The fine defroster lines use a mipmapped texture to avoid aliasing on small screens.
  const pane = canvas(768, 384)
  pane.fillStyle = gradient(pane, 0, 0, 0, 384, '#22283c', '#45506a', '#222838', '#111625')
  pane.fillRect(0, 0, 768, 384)
  pane.fillStyle = '#141926a6'
  for (let i of [68, 532]) {
    pane.beginPath()
    pane.roundRect(i, 251, 168, 121, 29)
    pane.fill()
  }
  pane.fillStyle = '#070b1a99'
  pane.fillRect(0, 340, 768, 44)
  for (let y = 35; y < 384; y += 28) {
    pane.fillStyle = '#e6935c55'
    pane.fillRect(0, y, 768, 2.4)
  }
  pane.fillStyle = '#090d18aa'
  pane.fillRect(0, 0, 768, 16)
  pane.fillStyle = '#bccefa11'
  pane.beginPath()
  pane.moveTo(420, 0)
  pane.lineTo(768, 0)
  pane.lineTo(768, 63)
  pane.lineTo(0, 246)
  pane.lineTo(0, 176)
  pane.fill()
  const windowMat = new T.MeshBasicMaterial({ map: texture(pane, false), side: T.DoubleSide })
  face(
    [-0.692, by + 0.041, bz + 0.007],
    [0.692, by + 0.041, bz + 0.007],
    [rw - 0.048, ry + 0.027, rz + 0.015],
    [-rw + 0.048, ry + 0.027, rz + 0.015],
    windowMat,
  )
  line(
    [
      [-0.711, by + 0.037, bz + 0.011],
      [0, by + 0.042, bz + 0.011],
      [0.711, by + 0.037, bz + 0.011],
    ],
    0.009,
    rubber,
  )
  // Tail, grille, side markers and registration
  let rear = length,
    ft = -length
  box(
    0,
    pr ? 0.696 : 0.645,
    rear - (pr ? 0.13 : 0.072),
    pr ? 1.251 : 1.571,
    pr ? 0.602 : 0.487,
    pr ? 0.265 : 0.146,
    body,
    pr ? 0.066 : 0.026,
  )
  box(0, 0.59, ft + 0.118, pr ? 1.5 : 1.566, 0.456, 0.227, body, 0.057)
  const lampMap = lens(pr),
    brakes = new T.MeshBasicMaterial({ map: lampMap, side: T.DoubleSide })
  const flat = (map) => new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  const plateMat = flat(plate(pr))
  const decal = (x, y, z, w, h, m, rot = 0) => add(new T.PlaneGeometry(w, h).rotateY(rot), m, x, y, z)
  for (let j of [-1, 1]) {
    if (pr) {
      face(
        [j * 0.49, 0.31, 2.17],
        [j * 0.79, 0.31, 2.112],
        [j * 0.78, 0.94, 2.109],
        [j * 0.495, 0.96, 2.169],
        body,
      )
      const f = (inset, m) =>
        face(
          [j * 0.493, 0.56, 2.196 + inset],
          [j * 0.801, 0.59, 2.129 + inset],
          [j * 0.794, 0.922, 2.12 + inset],
          [j * 0.556, 0.921, 2.193 + inset],
          m,
        )
      f(0.007, brakes)
      face(
        [j * 0.803, 0.59, 2.136],
        [j * 0.849, 0.66, 1.834],
        [j * 0.846, 0.907, 1.864],
        [j * 0.798, 0.922, 2.127],
        brakes,
      )
    } else {
      box(j * 0.551, 0.663, 2.08, 0.46, 0.184, 0.046, black, 0.012)
      decal(j * 0.551, 0.663, 2.105, 0.438, 0.164, brakes, j === 1 ? 0 : PI)
    }
    box(
      j * 0.541,
      pr ? 0.661 : 0.698,
      ft + 0.012,
      pr ? 0.44 : 0.42,
      pr ? 0.16 : 0.185,
      0.057,
      chrome,
      0.029,
    )
    box(j * 0.541, 0.696, ft - 0.019, 0.382, 0.142, 0.017, '#fef5d6', 0.007)
    box(j * 0.747, 0.699, ft + 0.006, 0.057, 0.151, 0.05, '#f4a541', 0.01)
  }
  for (let j of [-1, 1]) {
    let z = j * length
    box(
      0,
      0.409,
      z - (pr ? 0.068 * j : 0),
      pr ? 1.628 : 1.664,
      pr ? 0.304 : 0.138,
      pr ? 0.298 : 0.191,
      pr ? body : rubber,
      pr ? 0.12 : 0.035,
    )
    if (!pr) box(0, 0.45, z + j * 0.096, 1.607, 0.034, 0.017, chrome, 0.007)
    box(0, 0.263, z - j * 0.069, 1.468, 0.111, 0.135, pr ? rubber : body, 0.039)
  }
  box(0, 0.679, ft - 0.037, 0.685, 0.293, 0.051, chrome, 0.022)
  box(0, 0.679, ft - 0.068, 0.638, 0.266, 0.018, black, 0.008)
  for (let k = 0; k < 8; k++) box(0, 0.576 + k * 0.03, ft - 0.082, 0.62, 0.011, 0.014, trim)
  box(0, 0.727, ft - 0.1, 0.077, 0.088, 0.027, chrome, 0.01)
  box(0, pr ? 0.703 : 0.655, rear + 0.014, 0.569, 0.158, 0.046, rubber, 0.011)
  decal(0, pr ? 0.703 : 0.655, rear + 0.039, 0.522, 0.112, plateMat)
  decal(0, 0.385, ft - (pr ? 0.093 : 0.1), 0.519, 0.109, plateMat, PI)
  if (!pr) {
    box(0, 0.835, rear + 0.012, 1.52, 0.009, 0.012, edge)
    decal(-0.557, 0.789, rear + 0.017, 0.221, 0.039, flat(label('LADA  2107')))
    box(0, 0.793, rear + 0.019, 0.03, 0.03, 0.02, chrome, 0.009)
  } else {
    decal(-0.36, 0.814, rear + 0.008, 0.179, 0.033, flat(label('L A D A')))
    decal(0.361, 0.811, rear + 0.009, 0.205, 0.034, flat(label('P R I O R A')))
    add(new T.TorusGeometry(0.039, 0.008, 5, 24).scale(1.7, 0.8, 1), chrome, 0, 0.842, rear + 0.015)
    box(0, 0.566, rear + 0.013, 1.433, 0.013, 0.024, rubber)
  }
  add(new T.CylinderGeometry(0.043, 0.043, 0.19, 20).rotateX(PI / 2), chrome, -0.51, 0.196, length)
  add(new T.CircleGeometry(0.036, 20), black, -0.51, 0.196, length + 0.098)
  for (let [m, gs] of batches) {
    const o = new T.Mesh(mergeGeometries(gs), m)
    chassis.add(o)
  }
  for (let j of [-1, 1])
    for (let z of [frontZ, backZ]) {
      const hub = new T.Group(),
        wheel = new T.Group()
      root.add(hub)
      hub.add(wheel)
      hub.position.set(j * (w - 0.093), radius, z)
      if (z === frontZ) front.push(hub)
      wheels.push(wheel)
      const ring = (r, h, off, m) => {
        let g = new T.CylinderGeometry(r, r, h, 36).rotateZ(PI / 2),
          o = new T.Mesh(g, m)
        o.position.x = j * off
        wheel.add(o)
      }
      ring(radius, 0.193, 0, pal.get(rubber))
      ring(0.205, 0.198, 0, chrome)
      ring(0.183, 0.202, 0, pal.get(edge))
      ring(0.075, 0.212, 0, chrome)
      for (let n = 0; n < (pr ? 7 : 5); n++) {
        let a = (n * 2 * PI) / (pr ? 7 : 5),
          spoke = new T.Mesh(new T.BoxGeometry(0.016, 0.047, 0.142), chrome)
        spoke.rotation.x = a
        spoke.position.set(j * 0.11, -sin(a) * 0.12, cos(a) * 0.12)
        wheel.add(spoke)
      }
    }
  let c = canvas(128)
  glow(c, 64, 64, 64, '#ff1111', 0.86)
  let flares = []
  for (let j of [-1, 1]) {
    let m = new T.SpriteMaterial({
      map: texture(c, false),
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    })
    let o = new T.Sprite(m)
    root.add(o)
    o.position.set(j * 0.59, pr ? 0.742 : 0.658, length + 0.13)
    o.scale.set(1.33, 0.75, 1)
    flares.push(m)
  }
  return {
    root,
    update(dt) {
      for (let h of front) h.rotation.y = car.steer * -0.43
      for (let w of wheels)
        w.rotation.x -= ((dt * car.speed) / radius) * Math.sign(cos(car.a) * car.vx + sin(car.a) * car.vz)
      chassis.rotation.z = car.steer * Math.min(0.044, car.speed * 0.0023)
      for (let m of flares) m.opacity = car.brake ? 1 : 0.36
      brakes.color.setScalar(car.brake ? 2 : 0.83)
    },
  }
}
