import * as T from 'three'
import { car, cos, sin, canvas, clamp } from './world'
import { texture, glow } from './art'
export function tires(scene) {
  const n = 96,
    geo = new T.BufferGeometry(),
    positions = new T.Float32BufferAttribute(new Float32Array(n * 3).fill(-400), 3)
  const age = new Float32Array(n).fill(2),
    colors = new T.Float32BufferAttribute(new Float32Array(n * 4), 4)
  geo.setAttribute('position', positions)
  geo.setAttribute('color', colors)
  const c = canvas(64)
  glow(c, 32, 32, 32, '#dcdff0')
  let steam = new T.Points(
    geo,
    new T.PointsMaterial({
      map: texture(c, false),
      size: 2.5,
      depthWrite: false,
      transparent: true,
      vertexColors: true,
    }),
  )
  steam.frustumCulled = false
  scene.add(steam)
  const marks = new T.BufferGeometry(),
    count = 350
  const vertices = new T.Float32BufferAttribute(new Float32Array(count * 6 * 3), 3)
  marks.setAttribute('position', vertices)
  const line = new T.Mesh(
    marks,
    new T.MeshBasicMaterial({
      color: 0x151629,
      transparent: true,
      opacity: 0.43,
      side: T.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  )
  line.frustumCulled = false
  scene.add(line)
  let cur = 0,
    st = 0,
    prev = null
  return (dt) => {
    const { x, z, a, speed, slip, onRoad } = car,
      c = cos(a),
      s = sin(a)
    const strength = clamp(slip * 2 + (onRoad ? 0 : 0.45), 0, 1)
    let drift = strength > 0.26 && speed > 3.5
    for (let k = 0; k < n; k++) {
      if (age[k] > 1) continue
      age[k] += dt
      colors.setXYZW(k, 0.96, 0.96, 1, Math.max(0, 1 - age[k]) * 0.21)
      positions.setY(k, positions.getY(k) + dt * (0.33 + (k % 6) * 0.19))
    }
    let slices = []
    for (let side of [-0.725, 0.725]) {
      let X = x - c * 1.25 - s * side,
        Z = z - s * 1.25 + c * side
      if (drift) {
        for (let j = 0; j < 2; j++) {
          let i = cur++ % n
          age[i] = 0
          positions.setXYZ(i, X + Math.random() * 0.7 - 0.35, 0.25, Z + Math.random() * 0.7 - 0.35)
        }
      }
      slices.push([
        [X - s * 0.105, 0.011, Z + c * 0.105],
        [X + s * 0.105, 0.011, Z - c * 0.105],
      ])
    }
    if (prev && drift) {
      let D = Math.hypot(slices[0][0][0] - prev[0][0][0], slices[0][0][2] - prev[0][0][2])
      if (D > 0.13 && D < 8) {
        for (let j = 0; j < 2; j++) {
          let [a, b] = prev[j],
            [c, d] = slices[j]
          let i = (st++ % count) * 6
          for (let v of [a, b, c, b, d, c]) vertices.setXYZ(i++, ...v)
        }
        vertices.needsUpdate = true
      } else if (D < 0.13) slices = prev
    }
    prev = drift ? slices : null
    positions.needsUpdate = colors.needsUpdate = true
  }
}
