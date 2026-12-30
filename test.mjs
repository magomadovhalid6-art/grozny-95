import { build } from 'esbuild'
import { strict as assert } from 'node:assert'
const { outputFiles } = await build({
  entryPoints: ['src/world.js'],
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
})
const { car, place, drive, locations, track } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
for (const p of locations) {
  place(p)
  for (let i = 0; i < 90; i++) assert.equal(drive(0.01, { up: true }), undefined)
  assert.ok(car.onRoad && car.speed > 6, p[0])
}
for (const prior of [true, false]) {
  car.pr = prior
  place(locations[5])
  for (const [x, z] of track) {
    let j = 0
    while (Math.hypot(x - car.x, z - car.z) > 12 && j < 3500) {
      const delta = Math.atan2(z - car.z, x - car.x) - car.a
      const msg = drive(0.01, { up: car.speed < 24, right: delta > 0.015, left: delta < -0.015 })
      assert.equal(msg, undefined)
      j++
    }
    assert.ok(j < 3500, 'Missed gate ' + x + ', ' + z)
  }
  place(locations[0])
  for (let i = 0; i < 260; i++) drive(0.01, { up: true })
  let points = car.drift
  for (let i = 0; i < 68; i++) drive(0.01, { hand: true, left: true })
  assert.ok(car.drift > points)
  place(locations[0])
  for (let i = 0; i < 45; i++) drive(0.01, { down: true })
  assert.ok(car.vx < 0)
}
console.log('All starts, both cars, 12 gates, reverse and handbrake drift passed.')

// Decode the actual compressed model. Only image bitmap creation is stubbed
// in Node; the GLTF hierarchy, vertex data and transforms are the game's.
globalThis.self = globalThis
globalThis.createImageBitmap = async (blob) => {
  assert.ok(blob.size > 1000)
  return { width: 1, height: 1 }
}
const modelBuild = await build({
  stdin: {
    contents: "export {rigLada} from './src/lada.js'; export {car} from './src/world.js'",
    resolveDir: process.cwd(),
  },
  loader: { '.glb': 'binary' },
  platform: 'browser',
  target: 'es2020',
  bundle: true,
  format: 'esm',
  write: false,
})
const app = await import(
  'data:text/javascript;base64,' + Buffer.from(modelBuild.outputFiles[0].contents).toString('base64')
)
const { root, wheels, move, steering } = await app.rigLada()
root.updateMatrixWorld(true)
let triangles = 0
root.traverse((o) => {
  if (o.isMesh) triangles += o.geometry.index.count / 3
})
assert.equal(triangles, 106933)
for (const [i, { hub, radius }] of wheels.entries()) {
  const position = hub.getWorldPosition(hub.position.clone())
  assert.ok(Math.abs(position.z - (i < 2 ? -1.427 : 1.016)) < 0.003)
  assert.ok(Math.abs(position.y - radius) < 0.001 && Math.abs(radius - 0.287) < 0.003)
  assert.ok(Math.abs(Math.abs(position.x) - 0.704) < 0.02)
}
Object.assign(app.car, { steer: 1, a: 0, vx: 5, vz: 0, speed: 5 })
move(0.1, false)
assert.ok(wheels[0].hub.rotation.y < 0 && wheels[2].hub.rotation.y === 0)
assert.ok(steering.quaternion.w < 1)
assert.ok(wheels.every((w) => w.spin.rotation.z < 0))
app.car.vx = -5
move(0.1, true)
assert.ok(wheels.every((w) => Math.abs(w.spin.rotation.z) < 1e-6 && !w.hub.visible))
assert.ok(!root.getObjectByName('Glass_4').visible)
move(0.01, false)
assert.ok(root.getObjectByName('Glass_4').visible)
console.log('VAZ-2107 geometry, wheel placement, steering, reverse and cabin passed.')
