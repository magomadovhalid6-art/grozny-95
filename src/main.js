import { texture, glow } from './art'
import { tires } from './effects'
import * as T from 'three'
import {
  car,
  place,
  locations,
  drive,
  clamp,
  sin,
  cos,
  hypot,
  PI,
  track,
  jumpNear,
  mix,
  randomSeq,
  canvas,
} from './world'
import { vehicle } from './cars'
import { lada2107 } from './lada'
import { cityScene, time } from './city'
import { ground } from './ground'
import { cockpit } from './interior'
import { nav, gauge, makeMap } from './nav'
import { toggle, updateSound } from './audio'
const $ = (id) => document.getElementById(id)
const body = document.body,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.075, 1600)
let renderer,
  floor,
  updateCity,
  models,
  frame = 0,
  last = 0,
  mode = 0,
  paused = false,
  ready = false,
  quality = 1,
  snowing = true
let touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
let keys = {},
  pressed = new Map(),
  toastTimer,
  race = false,
  clock = 0,
  next = 0,
  high = 0,
  orbit = 0,
  orbitGrab,
  camAngle = 0,
  driftTimer = 0,
  driftTotal = 0,
  rpm = 900
let camDirty = true,
  redraw = true,
  focus = new T.Vector3(),
  inside = cockpit($('inside')),
  lastMap = 0
let tireFX,
  mainSun,
  fill,
  snow,
  marker,
  gear = 'N'
function notice(t, d = 1700) {
  clearTimeout(toastTimer)
  $('toast').innerText = t
  $('toast').style.opacity = 1
  toastTimer = setTimeout(() => ($('toast').style.opacity = 0), d)
}
async function init() {
  try {
    renderer = new T.WebGLRenderer({
      canvas: $('scene'),
      alpha: false,
      antialias: !touch,
      powerPreference: 'high-performance',
    })
  } catch (e) {
    $('load').innerHTML =
      '<h2>Нужен WebGL 2</h2><p>Открой игру в Safari или Chrome с аппаратным ускорением.</p>'
    return
  }
  scene.fog = new T.Fog(0x9290ac, 160, 675)
  updateCity = cityScene(scene)
  floor = ground(scene)
  const seven = await lada2107().catch((error) => {
    console.error('Ошибка загрузки lada_2107.glb', error)
    notice('Загружена упрощённая ВАЗ-2107', 6000)
    return vehicle(false)
  })
  models = [seven, vehicle(true)]
  tireFX = tires(scene)
  for (let v of models) scene.add(v.root)
  mainSun = new T.DirectionalLight(0xffe6cc, 1.56)
  mainSun.position.set(1, 2, -1)
  fill = new T.HemisphereLight(0xfafaff, 0x8992aa, 1.48)
  scene.add(mainSun, fill)
  const geom = new T.BufferGeometry(),
    ps = [],
    rand = randomSeq(47)
  for (let i = 0; i < 1650; i++) ps.push(rand() * 72 - 36, rand() * 30, rand() * 72 - 36)
  geom.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
  const flake = canvas(32)
  glow(flake, 16, 16, 16, '#ffffff')
  glow(flake, 16, 16, 11, '#ffffff')
  snow = new T.Points(
    geom,
    new T.PointsMaterial({
      map: texture(flake, false),
      color: 0xffffff,
      size: 0.091,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  )
  scene.add(snow)
  marker = new T.Group()
  scene.add(marker)
  const gateMat = new T.MeshBasicMaterial({
    color: 0x58fdfa,
    transparent: true,
    opacity: 0.85,
    side: T.DoubleSide,
  })
  for (let j of [-1, 1]) {
    let pole = new T.Mesh(new T.CylinderGeometry(0.13, 0.25, 6, 6), gateMat)
    pole.position.set(0, 3, j * 7)
    marker.add(pole)
  }
  let tip = new T.Mesh(new T.ConeGeometry(1.6, 2.1, 4), gateMat)
  tip.rotation.x = PI
  tip.position.y = 7
  marker.add(tip)
  makeMap()
  setLight(0)
  setTouch(touch)
  resize()
  syncMenu()
  setMode(0, false)
  ready = true
  requestAnimationFrame(step)
}
function resize() {
  if (!renderer) return
  let w = innerWidth,
    h = innerHeight
  camera.aspect = w / h
  let pixelCount = [490000, 1260000, 2360000][quality]
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.sqrt(pixelCount / (w * h)), 2))
  renderer.setSize(w, h, false)
  let r = Math.min(window.devicePixelRatio || 1, 1.65)
  $('inside').width = w * r
  $('inside').height = h * r
  camDirty = redraw = true
}
function setLight(v) {
  time.value = v
  scene.fog.color.setHex(v === 1 ? 0xb7cfe9 : v === 0 ? 0x9290ac : 0x131c33)
  mainSun.intensity = v === 1 ? 2.16 : v === 0 ? 1.35 : 0.52
  fill.intensity = v === 1 ? 1.91 : v === 0 ? 1.47 : 0.68
  $('light').innerHTML =
    '<svg viewBox="0 0 24 24">' +
    (v === 1
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
      : v === -1
        ? '<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z"/>'
        : '<path d="M2 17h20M6 21h12M6 14a6 6 0 0 1 12 0M12 2v3M2 13h1m18 0h1M5 5l1.5 2m12.5-2-1.5 2"/>') +
    '</svg>'
  redraw = true
}
function setTouch(v) {
  touch = v
  body.classList.toggle('touch', v)
  keys = {}
  syncMenu()
}
function setMode(n, hint = true) {
  mode = n
  orbit = n === 3 ? -0.79 : 0
  camDirty = redraw = true
  if (hint) notice(['За машиной', 'Из салона', 'С высоты', 'Осмотр машины'][n])
}
function raceEnd(msg) {
  race = false
  $('event').hidden = true
  if (msg) notice(msg, 4000)
  syncMenu()
}
function startRace() {
  if (race) {
    raceEnd('Спринт завершён')
    menu(false)
    return
  }
  teleport(locations[5])
  next = 0
  race = true
  clock = 0
  car.drift = 0
  setMode(0, false)
  $('event').hidden = false
  syncMenu()
  notice('Пересеки 12 ворот. Время пойдёт со старта.', 2600)
}
function advanceRace(dt) {
  if (!race) return
  if (car.speed > 0.2 || clock) clock += dt
  const [x, z] = track[next]
  if (hypot(car.x - x, car.z - z) < 15) {
    next++
    if (next === track.length) {
      if (!high || clock < high) {
        high = clock
        try {
          localStorage.setItem('grozny-record', String(high))
        } catch {}
      }
      raceEnd('Финиш  ·  ' + clock.toFixed(2) + ' с   /   Рекорд  ' + high.toFixed(2) + ' с')
      return
    }
  }
  let [u, v] = track[next],
    [ux, vz] = next ? track[next - 1] : locations[5].slice(1)
  marker.position.set(u, 0, v)
  marker.rotation.y = -Math.atan2(v - vz, u - ux)
  $('event').textContent =
    next + 1 + ' / 12    ' + Math.round(hypot(u - car.x, v - car.z)) + ' м    ' + clock.toFixed(2) + ' с'
}
function teleport(p) {
  if (race) raceEnd()
  clearTimeout(toastTimer)
  $('toast').style.opacity = 0
  $('drift').textContent = ''
  place(p)
  camDirty = redraw = true
  orbit = 0
  car.drift = driftTotal = driftTimer = 0
  menu(false)
}
function menu(show, map = false) {
  paused = show
  release()
  $('panel').hidden = !show
  $('mainmenu').hidden = map
  $('atlas').hidden = !map
  $('hud').hidden = show
  if (show) {
    if (map) nav($('big'), true, race, next)
    syncMenu()
    $('stat').textContent =
      (car.pr ? 'LADA Priora' : 'ВАЗ-2107') +
      '   ·   ' +
      (car.distance / 1000).toFixed(2) +
      ' км   ·   Дрифт ' +
      Math.floor(car.drift) +
      ' очк.'
    updateSound(rpm, false, 0, true)
  } else {
    last = performance.now()
    camDirty = redraw = true
    lastMap = 0
  }
}
function syncMenu() {
  $('quality').textContent = 'Графика  ·  ' + ['Лёгкая', 'Обычная', 'Высокая'][quality]
  $('race').textContent = race
    ? 'Выйти из спринта'
    : high
      ? 'Спринт  ·  ' + high.toFixed(2) + ' с'
      : 'Спринт по проспекту'
  $('flakes').textContent = 'Снег  ·  ' + (snowing ? 'Вкл' : 'Выкл')
  $('toggleTouch').textContent = touch ? 'Скрыть педали' : 'Показать педали'
}
function action(id) {
  if (!ready) return
  if (id === 'pause') return menu(!paused)
  if (id === 'map') return menu(!paused || $('atlas').hidden, true)
  if (paused) return
  if (id === 'view') setMode((mode + 1) % 3)
  if (id === 'swap') {
    car.pr = !car.pr
    notice(car.pr ? 'LADA Priora  ·  Передний привод' : 'ВАЗ-2107  ·  Задний привод')
    redraw = true
  }
  if (id === 'light') {
    let n = time.value === 0 ? -1 : time.value === -1 ? 1 : 0
    setLight(n)
    notice(['Ночь', 'Сумерки', 'День'][n + 1])
  }
  if (id === 'sound') {
    let live = toggle()
    $('waves').setAttribute('d', live ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 10l5 5m-5 0 5-5')
    notice(live ? 'Звук включён' : 'Звук выключен')
  }
  if (id === 'reset') {
    place()
    camDirty = redraw = true
    notice('На дороге')
  }
}
const moves = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  Space: 'hand',
}
const actions = {
  KeyV: 'swap',
  KeyC: 'view',
  KeyB: 'sound',
  KeyM: 'map',
  KeyT: 'light',
  Escape: 'pause',
  KeyR: 'reset',
}
function release() {
  pressed.clear()
  keys = {}
  orbitGrab = null
  document.querySelectorAll('.active').forEach((el) => el.classList.remove('active'))
}
function sync() {
  keys = {}
  for (let k of pressed.values()) keys[k] = true
  for (let el of document.querySelectorAll('[data-key]'))
    el.classList.toggle('active', !!keys[el.dataset.key])
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  let k = moves[e.code]
  if (k && !paused) {
    e.preventDefault()
    pressed.set(e.code, k)
    sync()
  }
  if (!e.repeat && actions[e.code]) {
    e.preventDefault()
    action(actions[e.code])
  }
})
addEventListener('keyup', (e) => {
  pressed.delete(e.code)
  sync()
})
for (const el of document.querySelectorAll('[data-key]')) {
  el.onpointerdown = (e) => {
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    pressed.set(e.pointerId, el.dataset.key)
    sync()
  }
  el.onpointercancel =
    el.onlostpointercapture =
    el.onpointerup =
      (e) => {
        pressed.delete(e.pointerId)
        sync()
      }
}
$('scene').onpointerdown = (e) => {
  if (mode === 1 || paused) return
  orbitGrab = { x: e.clientX, angle: orbit }
  $('scene').setPointerCapture(e.pointerId)
}
$('scene').onpointermove = (e) => {
  if (orbitGrab) orbit = orbitGrab.angle + (e.clientX - orbitGrab.x) * 0.008
}
$('scene').onpointerup = $('scene').onpointercancel = () => (orbitGrab = null)
for (let k of ['pause', 'light', 'sound', 'swap', 'view']) $(k).onclick = () => action(k)
$('radar').onclick = $('openMap').onclick = () => action('map')
$('back').onclick = () => {
  menu(false)
  action('reset')
}
$('race').onclick = startRace
$('park').onclick = () => {
  menu(false)
  setMode(3)
}
$('quality').onclick = () => {
  quality = (quality + 1) % 3
  resize()
  syncMenu()
}
$('toggleTouch').onclick = () => setTouch(!touch)
$('flakes').onclick = () => {
  snowing = !snowing
  syncMenu()
}
document.querySelectorAll('.resume').forEach((b) => (b.onclick = () => menu(false)))
locations.forEach(([n], i) => {
  let el = document.createElement('button')
  el.innerHTML = '<strong>0' + (i + 1) + '</strong> ' + n
  el.onclick = () => teleport(locations[i])
  $('places').append(el)
})
$('big').onclick = (e) => {
  let b = e.target.getBoundingClientRect(),
    x = ((e.clientX - b.left) / b.width) * 5200 - 3300,
    z = ((e.clientY - b.top) / b.height) * 4000 - 1980
  for (let p of locations)
    if (hypot(p[1] - x, p[2] - z) < 72) {
      teleport(p)
      return
    }
  if (jumpNear(x, z)) {
    if (race) raceEnd()
    clearTimeout(toastTimer)
    $('toast').style.opacity = 0
    menu(false)
  } else $('atlas').querySelector('p').textContent = 'Здесь нет дороги. Коснись линии на карте.'
}
addEventListener('resize', resize)
addEventListener('blur', release)
document.addEventListener('visibilitychange', () => {
  if (ready && document.hidden) menu(true)
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
function render(dt, now) {
  let x = car.x,
    z = car.z,
    a = car.a,
    pr = +!!car.pr
  let carMesh = models[pr]
  const cabin = mode === 1 && carMesh.cabin
  const overlay = mode === 1 && !cabin
  $('inside').hidden = !overlay
  body.classList.toggle('in', overlay)
  models[0].root.visible = !pr && !overlay
  models[1].root.visible = !!pr && !overlay
  carMesh.root.position.set(x, 0, z)
  carMesh.root.rotation.y = -a - PI / 2
  carMesh.update(dt, time.value, cabin, rpm)
  tireFX(dt)
  if (mode === 3 && car.speed > 0.6) setMode(0, false)
  if (!orbitGrab && mode !== 3) orbit *= Math.exp(-dt * 5.5)
  if (camDirty || mode === 1) camAngle = a
  else camAngle = mix(camAngle, a, 1 - Math.exp(-dt * 6))
  let portrait = innerHeight > innerWidth
  let intro = !mode && car.distance < 9 && !portrait ? -0.177 * Math.max(0, 1 - car.distance / 9) : 0
  let r = camAngle + orbit + intro
  let dist = mode === 2 ? 45 : mode === 3 ? 5.5 : 6.48 + car.speed * 0.018
  let height = mode === 2 ? 32 : mode === 3 ? 1.47 : 2.01 + car.speed * 0.006
  let ahead = mode === 2 ? 70 : mode === 3 ? 0 : 4.2
  let target = mode === 2 ? 5 : mode === 3 ? 0.85 : 1.12
  if (portrait && mode !== 1) {
    dist *= 1.33
    height *= 1.27
  }
  camera.position.set(x - cos(r) * dist, height, z - sin(r) * dist)
  focus.set(x + cos(r) * ahead, target, z + sin(r) * ahead)
  if (cabin) {
    camera.position.set(x + sin(a) * 0.325 + cos(a) * 0.065, 1.172, z - cos(a) * 0.325 + sin(a) * 0.065)
    focus.set(camera.position.x + cos(a) * 12, -1.32, camera.position.z + sin(a) * 12)
  } else if (mode === 1) {
    camera.position.set(x + sin(a) * 0.33, 1.232, z - cos(a) * 0.33)
    focus.set(camera.position.x + cos(r) * 12, 1.45, camera.position.z + sin(r) * 12)
    inside(pr, rpm, time.value)
  }
  camera.fov =
    (cabin
      ? 72
      : mode === 1
        ? 65
        : mode === 2
          ? 58
          : mode === 3
            ? 48
            : 55 + Math.min(car.speed * 0.17, 9)) + (portrait ? 19 : 0)
  camera.updateProjectionMatrix()
  camera.lookAt(focus)
  camDirty = false
  updateCity(camera, r)
  marker.visible = race
  snow.visible = false
  floor(renderer, camera, focus, quality > 0 && mode !== 2)
  if (snowing) {
    snow.visible = true
    snow.position.set(x, 0, z)
    let pos = snow.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      let u = pos.getX(i) - car.vx * dt + 0.13 * dt,
        v = pos.getY(i) - dt * (1.8 + (i % 7) * 0.42),
        l = pos.getZ(i) - (car.vz + 0.41) * dt
      pos.setXYZ(i, ((u + 108) % 72) - 36, (v + 30) % 30, ((l + 108) % 72) - 36)
    }
    pos.needsUpdate = true
  }
  renderer.render(scene, camera)
  if (now - lastMap > 66 || !lastMap) {
    nav($('mini'), false, race, next, r)
    lastMap = now
    gauge($('arc'), rpm)
    $('street').textContent = car.road
    $('speed').textContent = Math.round(car.speed * 3.6)
      .toString()
      .padStart(3, '0')
    $('gear').textContent = gear
    $('model').textContent = pr ? 'LADA PRIORA' : 'ВАЗ-2107'
    body.classList.toggle('moving', car.speed > 2)
  }
}
function step(now) {
  requestAnimationFrame(step)
  const dt = Math.min(0.09, Math.max(0, (now - last) / 1000))
  if (paused || dt < 0.008) return
  last = now
  if (!frame || car.speed > 0.00001 || Object.keys(keys).length || car.steer || car.rate || car.brake) {
    if (Math.abs(car.steer) < 0.0001 && !keys.left && !keys.right) car.steer = 0
    if (Math.abs(car.rate) < 0.0001) car.rate = 0
    let t = dt
    while (t > 0) {
      const d = Math.min(t, 1 / 100)
      let msg = drive(d, keys)
      if (msg) {
        camDirty = true
        notice(msg)
      }
      t -= d
    }
  }
  advanceRace(dt)
  let km = car.speed * 3.6,
    dir = car.vx * cos(car.a) + car.vz * sin(car.a)
  gear = km < 0.45 ? 'N' : dir < 0 ? 'R' : km < 39 ? 1 : km < 73 ? 2 : km < 112 ? 3 : km < 157 ? 4 : 5
  let ratio = [145, 145, 80, 54, 38, 30][Number(gear) || 0]
  rpm = mix(
    rpm,
    clamp(835 + km * ratio + (keys.up ? car.slip * 3300 : 0), 820, 7600),
    1 - Math.exp(-dt * 8),
  )
  updateSound(rpm, keys.up, km > 18 ? car.slip : 0, false)
  if (car.drift > driftTotal) {
    driftTimer = 1
    driftTotal = car.drift
    $('drift').textContent = 'ДРИФТ   ' + Math.floor(driftTotal)
  }
  if (driftTimer > 0) {
    driftTimer -= dt
    if (driftTimer <= 0) $('drift').textContent = ''
  }
  if (
    !redraw &&
    car.speed < 0.0001 &&
    !orbitGrab &&
    Math.abs(orbit) < 0.0001 &&
    Math.abs(car.steer) < 0.0001 &&
    !Object.keys(keys).length &&
    Math.abs(camAngle - car.a) < 0.001 &&
    !race &&
    now - lastMap < 50
  )
    return
  render(dt, now)
  redraw = false
  if (frame++ === 0) {
    $('load').hidden = true
    try {
      high = Number(localStorage.getItem('grozny-record')) || 0
    } catch {}
  }
}
$('scene').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  menu(true)
  $('load').hidden = false
  $('load').querySelector('p').textContent = 'Графика приостановлена. Ожидание восстановления…'
})
$('scene').addEventListener('webglcontextrestored', () => {
  $('load').hidden = true
  redraw = true
  resize()
})
setTimeout(init, 30)
