import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import data from '../assets/lada_2107.glb'
import { glow, texture } from './art'
import { dialScale } from './interior'
import { env, plate } from './cars'
import { PI, car, canvas, sin, cos } from './world'

// Work in the model's original axes (forward +X, up +Y). Attach each
// assembly before rotating the entire vehicle to face -Z in game space.
export async function rigLada() {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer, '')
  scene.updateMatrixWorld(true)
  const part = (name) => scene.getObjectByName(T.PropertyBinding.sanitizeNodeName(name))
  const pivot = (parent, at) => {
    const group = new T.Group()
    parent.add(group)
    if (at) group.position.copy(at)
    return group
  }
  const root = new T.Group(),
    frame = pivot(root),
    body = pivot(frame)
  body.add(scene)
  const wheels = ['FL', 'FR', 'RL', 'RR'].map((side, i) => {
    const tire = part('KAMA_E224_' + side + '_' + (19 + i))
    const bounds = new T.Box3().setFromObject(tire, true)
    const hub = pivot(frame, bounds.getCenter(new T.Vector3()))
    const spin = pivot(hub)
    spin.attach(tire)
    hub.attach(part('Brakes_' + side + '_' + (12 + i)))
    return { hub, spin, radius: (bounds.max.y - bounds.min.y) / 2 }
  })
  const steering = pivot(body, new T.Vector3(0.563, 0.84, -0.325))
  const column = new T.Vector3(-0.94, 0.342, 0).normalize()
  steering.attach(part('Steering wheel_8'))
  const glass = part('Glass_4')
  frame.rotation.y = PI / 2
  frame.position.y = wheels[0].radius - wheels[0].hub.position.y
  function move(dt, inside) {
    let travel = dt * (car.vx * cos(car.a) + car.vz * sin(car.a))
    wheels.forEach(({ spin, hub, radius }, i) => {
      if (i < 2) hub.rotation.y = -car.steer * 0.43
      spin.rotation.z -= travel / radius
      hub.visible = !inside
    })
    body.rotation.x = inside ? 0 : -car.steer * Math.min(0.033, car.speed * 0.002)
    glass.visible = !inside
    steering.quaternion.setFromAxisAngle(column, -car.steer * 1.72)
  }
  return { root, body, move, wheels, steering }
}

// Reuse the supplied atlases and tint. Bake the red portion of the lamp
// atlas into a separate emission mask so braking leaves the indicators off.
function materials(root) {
  const sky = env(),
    set = new Map()
  root.traverse((node) => {
    if (!node.isMesh) return
    const base = node.material,
      name = base.name
    if (!set.has(name)) {
      const glass = name === 'Glass'
      const polished = ['Grill', 'Bumper_1', 'Glass_2', 'Disc'].includes(name)
      const reflect = glass ? 0.29 : polished ? 0.52 : name === 'Body' ? 0.31 : 0
      const m = new T.MeshPhongMaterial({
        name,
        map: base.map,
        color: base.color,
        side: base.side,
        transparent: base.transparent,
        opacity: base.opacity,
        depthWrite: base.depthWrite,
        shininess: polished ? 84 : 36,
        specular: reflect ? 0x686973 : 0x16161b,
        envMap: reflect ? sky : null,
        reflectivity: reflect,
        combine: T.MixOperation,
      })
      if (name === 'Rear_Glass') {
        const mask = canvas(512)
        mask.fillStyle = '#000'
        mask.fillRect(0, 0, 512, 512)
        mask.save()
        mask.beginPath()
        mask.rect(152, 315, 232, 51)
        mask.clip()
        mask.drawImage(base.map.image, 0, 0, 512, 512)
        mask.restore()
        m.emissiveMap = texture(mask, false)
        m.emissiveMap.flipY = false
        m.emissiveMap.repeat.copy(base.map.repeat)
        m.emissiveMap.offset.copy(base.map.offset)
        m.emissiveMap.rotation = base.map.rotation
        m.emissive.setHex(0xff291c)
      }
      if (name === 'F_Glass_2' || name === 'INTERIOR_1' || name === 'Material.039') {
        m.emissiveMap = m.map
        m.emissive.setHex(name === 'F_Glass_2' ? 0xfff2d5 : 0xffffff)
      }
      if (name === 'F_Glass') m.opacity = 0.19
      set.set(name, m)
    }
    node.material = set.get(name)
  })
  return set
}
// Place live instruments over the two fixed needles in the supplied atlas.
// The panel tilts back 22 degrees, with its normal facing the driver.
function instruments(body) {
  const panel = new T.Group()
  panel.position.set(0.785, 0.889, -0.295)
  panel.rotation.order = 'YXZ'
  panel.rotation.set(-0.382, -PI / 2, 0)
  body.add(panel)
  const needles = [0, 1].map((i) => {
    const c = canvas(256)
    c.translate(128, 128)
    c.scale(1.6, 1.6)
    c.fillStyle = '#252833'
    c.fillRect(-80, -80, 160, 160)
    c.beginPath()
    c.arc(0, 0, 76, 0, 2 * PI)
    c.fillStyle = '#090d12'
    c.fill()
    dialScale(c, 76, i ? 180 : 8, i ? 9 : 8, i ? 'км/ч' : '×1000', '#defab5')
    const face = new T.Mesh(
      new T.CircleGeometry(0.058, 40),
      new T.MeshBasicMaterial({ map: texture(c, false) }),
    )
    face.position.x = (i ? 1 : -1) * 0.081
    const pointer = new T.Mesh(
      new T.PlaneGeometry(0.055, 0.0035).translate(0.019, 0, 0.002),
      new T.MeshBasicMaterial({ color: 0xff5d35 }),
    )
    face.add(pointer)
    panel.add(face)
    return pointer
  })
  return (inside, rpm) => {
    panel.visible = !!inside
    if (!inside) return
    needles[0].rotation.z = -PI * (0.77 + 1.46 * Math.min(rpm / 8000, 1))
    needles[1].rotation.z = -PI * (0.77 + 1.46 * Math.min(car.speed / 50, 1))
  }
}

export async function lada2107() {
  const { root, body, move } = await rigLada()
  const paint = materials(root)
  const gauges = instruments(body)
  const number = new T.MeshBasicMaterial({ map: plate(false) })
  for (const [x, y, angle] of [
    [-2.041, 0.686, -PI / 2],
    [2.083, 0.432, PI / 2],
  ]) {
    const sign = new T.Mesh(new T.PlaneGeometry(0.513, 0.111), number)
    sign.position.set(x, y, 0)
    sign.rotation.y = angle
    body.add(sign)
  }
  const light = canvas(128)
  glow(light, 64, 64, 64, '#ff1111', 0.84)
  const red = new T.SpriteMaterial({
    map: texture(light, false),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    let sprite = new T.Sprite(red)
    sprite.position.set(-2.056, 0.664, s * 0.542)
    sprite.scale.set(0.98, 0.56, 1)
    body.add(sprite)
  }
  return {
    root,
    cabin: true,
    update(dt, stage, inside, rpm) {
      gauges(inside, rpm)
      move(dt, inside)
      const on = stage !== 1
      paint.get('Rear_Glass').emissiveIntensity = car.brake ? 7 : on ? 2.45 : 0.23
      paint.get('F_Glass_2').emissiveIntensity = on ? 1.65 : 0
      paint.get('F_Reflector').emissive.setHex(on ? 0xfff4ce : 0)
      paint.get('INTERIOR_1').emissiveIntensity = inside ? 0.64 : 0.1
      paint.get('Material.039').emissiveIntensity = inside ? 0.5 : 0.08
      red.opacity = car.brake ? 0.94 : on ? 0.37 : 0
    },
  }
}
