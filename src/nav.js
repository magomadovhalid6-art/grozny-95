import {
  roads,
  river,
  buildings,
  track,
  locations,
  mosque,
  city,
  car,
  path,
  PI,
  canvas,
  sin,
  cos,
} from './world'
let sheet = canvas(3250, 2500)
export function makeMap() {
  const c = sheet
  c.scale(0.625, 0.625)
  c.translate(3300, 1980)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (let [ps] of buildings) {
    c.fillStyle = '#849ab533'
    path(c, ps, true)
    c.fill()
  }
  for (let ps of river) {
    path(c, ps)
    c.lineWidth = 28
    c.strokeStyle = '#397eb2'
    c.stroke()
  }
  for (let [name, w, k, p, l] of roads) {
    path(c, p)
    c.strokeStyle =
      name === 'Проспект Путина' || name === 'Западный бульвар'
        ? '#65f6f7'
        : l === 3
          ? '#e7b577'
          : l
            ? '#bdccdb'
            : '#8992a4'
    c.lineWidth = l === 2 ? 10 : l ? 7 : 4
    c.stroke()
  }
}
function arrow(c, s, x, y, dir) {
  c.save()
  c.translate(x, y)
  c.rotate(dir + PI / 2)
  c.scale(s, s)
  c.shadowBlur = 6
  c.shadowColor = '#080c2b'
  c.fillStyle = 'white'
  c.lineWidth = 0.095
  c.strokeStyle = '#1f2c39'
  path(
    c,
    [
      [0, -1],
      [0.71, 0.84],
      [0, 0.53],
      [-0.71, 0.84],
    ],
    true,
  )
  c.fill()
  c.stroke()
  c.restore()
}
export function nav(el, big, race, checkpoint, angle = car.a) {
  const c = el.getContext('2d')
  c.clearRect(0, 0, el.width, el.height)
  c.save()
  if (big) {
    c.fillStyle = '#0f192a'
    c.fillRect(0, 0, 1300, 1000)
    c.scale(0.25, 0.25)
    c.translate(3300, 1980)
  } else {
    c.translate(215, 237)
    c.rotate(-angle - PI / 2)
    c.scale(0.74, 0.74)
    c.translate(-car.x, -car.z)
  }
  c.drawImage(sheet.canvas, -3300, -1980, 5200, 4000)
  if (race) {
    path(c, track)
    c.strokeStyle = '#ffdd67'
    c.lineWidth = 7
    c.stroke()
    let [x, z] = track[checkpoint]
    c.fillStyle = '#ffcf59'
    c.beginPath()
    c.arc(x, z, 16, 0, 2 * PI)
    c.fill()
  }
  for (let [i, [x, z]] of [mosque, city].entries()) {
    c.save()
    c.translate(x, z)
    if (!big) c.rotate(angle + PI / 2)
    c.strokeStyle = '#ffdfa8'
    c.lineWidth = 3.1
    c.fillStyle = '#102239'
    if (i) {
      for (let j of [-1, 0, 1]) {
        c.fillRect(j * 16 - 7, -28 + 14 * j * j, 14, 54 - 14 * j * j)
        c.strokeRect(j * 16 - 7, -28 + 14 * j * j, 14, 54 - 14 * j * j)
      }
    } else {
      c.beginPath()
      c.arc(0, 0, 18, PI, 2 * PI)
      c.lineTo(18, 16)
      c.lineTo(-18, 16)
      c.closePath()
      c.fill()
      c.stroke()
      for (let j of [-1, 1]) {
        path(c, [
          [j * 23, 16],
          [j * 23, -28],
          [j * 26, -15],
        ])
        c.stroke()
      }
    }
    c.restore()
  }
  arrow(c, big ? 57 : 37, car.x, car.z, car.a)
  c.restore()
  if (big) {
    locations.forEach(([, x, z], i) => {
      x = (x + 3300) * 0.25
      z = (z + 1980) * 0.25
      c.beginPath()
      c.arc(x, z, 16, 0, PI * 2)
      c.fillStyle = '#48ebf1'
      c.strokeStyle = '#0b1325'
      c.lineWidth = 3
      c.fill()
      c.stroke()
      c.fillStyle = '#12192d'
      c.font = 'bold 20px Arial'
      c.textAlign = 'center'
      c.fillText(i + 1, x, z + 7)
    })
    c.fillStyle = '#dde9f6'
    c.font = 'bold 21px Arial'
    c.fillText('ЛЕСНОЕ КОЛЬЦО', 164, 446)
    c.fillText('РЕКА СУНЖА', 970, 467)
  } else {
    c.textAlign = 'center'
    c.font = 'bold 25px Arial'
    c.fillStyle = '#fff'
    c.fillText('С', 215 - cos(angle) * 184, 220 + sin(angle) * 179)
  }
}
export function gauge(el, rpm) {
  let c = el.getContext('2d')
  c.clearRect(0, 0, 600, 280)
  for (let i = 0; i < 36; i++) {
    c.strokeStyle = i / 36 < rpm / 8000 ? '#64f8ff' : i > 30 ? '#ff8b67' : '#e6f4f8e6'
    c.lineWidth = i / 36 < rpm / 8000 ? 11 : 6
    c.beginPath()
    c.arc(336, 377, 328, PI * 1.14 + i * 0.049, PI * 1.14 + i * 0.049 + 0.038)
    c.stroke()
  }
}
