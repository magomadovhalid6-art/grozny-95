import { canvas, PI, car, cos, sin, randomSeq } from './world'
import { gradient, glow } from './art'
export function dialScale(c, r, range, count, caption, lit) {
  function label(value, x, y, size, color, weight = 500) {
    c.font = weight + ' ' + size + 'px Arial'
    c.fillStyle = color
    c.textAlign = 'center'
    c.fillText(value, x, y)
  }
  for (let i = 0; i <= count * 4; i++) {
    let a = PI * 0.77 + (PI * 1.46 * i) / (count * 4)
    let l = i % 4 === 0 ? r * 0.15 : r * 0.066
    c.save()
    c.rotate(a)
    c.fillStyle = i > count * 3.35 && range === 8 ? '#fb4536' : lit
    c.fillRect(r - l - 6, -1, l, i % 4 === 0 ? 2.45 : 1.26)
    c.restore()
    if (i % 4 === 0) {
      c.shadowColor = lit
      c.shadowBlur = 3
      label(
        String(Math.round((i * range) / (count * 4))),
        cos(a) * r * 0.61,
        sin(a) * r * 0.61 + 4,
        r > 50 ? 11 : 8,
        lit,
        600,
      )
      c.shadowBlur = 0
    }
  }
  label(caption, 0, r * 0.355, r > 50 ? 10 : 7, '#c7cacf')
}

// Dashboard artwork is cached at screen resolution, with moving instruments drawn over it.
export function cockpit(output) {
  const g = output.getContext('2d')
  let last = '',
    back,
    steering,
    scale,
    x0
  function base(w, h, pr, stage) {
    scale = Math.min(h / 800, w / 930)
    x0 = w * (w / h > 1.3 ? 0.395 : 0.5)
    let c = (back = canvas(w, h))
    const W = w / scale,
      H = h / scale,
      C = x0 / scale
    const poly = (ps, col) => {
      c.fillStyle = col
      c.beginPath()
      for (let [x, y] of ps) c.lineTo(x, y)
      c.closePath()
      c.fill()
    }
    const rect = (x, y, w, h, r, col) => {
      c.fillStyle = col
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fill()
    }
    const disk = (x, y, r, col) => {
      c.fillStyle = col
      c.beginPath()
      c.arc(x, y, r, 0, PI * 2)
      c.fill()
    }
    const lin = (y, h, ...a) => gradient(c, 0, y, 0, y + h, ...a)
    const words = (s, x, y, size, color, weight = 500) => {
      c.font = weight + ' ' + size + 'px Arial'
      c.fillStyle = color
      c.textAlign = 'center'
      c.fillText(s, x, y)
    }
    const steel = ['#a69b90', '#464750', '#151518', '#606069', '#282934']
    const leather = ['#68626a', '#34313a', '#1a1b26', '#101118', '#302d36', '#0a0a0d']
    const lit = pr ? '#abffde' : '#d7f499'
    c.scale(scale, scale)
    rect(0, 0, W, H, 0, lin(0, H, '#0a1a367e', '#5088ac05', '#b6c8e306', '#fff8dc12'))
    for (let side of [-1, 1]) {
      c.save()
      if (side === 1) {
        c.translate(W, 0)
        c.scale(-1, 1)
      }
      poly(
        [
          [0, 0],
          [W * 0.182, 0],
          [0, H - 222],
        ],
        gradient(c, 0, 0, 136, 54, '#0c0c11', '#1d1b20', '#393136', '#181924'),
      )
      poly(
        [
          [0, 0],
          [W * 0.11, 0],
          [0, H - 390],
        ],
        '#070812',
      )
      poly(
        [
          [W * 0.18, 0],
          [W * 0.186, 0],
          [0, H - 224],
          [0, H - 204],
        ],
        '#101116',
      )
      c.restore()
    }
    poly(
      [
        [0, 0],
        [W, 0],
        [W, 57],
        [W * 0.6, 23],
        [W * 0.23, 25],
        [0, 56],
      ],
      lin(0, 57, '#18191f', '#0d0e15', '#201e23'),
    )
    c.translate(C, H - 800)
    poly(
      [
        [-C, 531],
        [10, 506],
        [W - C, 528],
        [W - C, 615],
        [-C, 615],
      ],
      lin(511, 60, pr ? '#443e45' : '#bcbad0', '#565461', '#282835'),
    )
    for (let x of [-120, 310]) {
      poly(
        [
          [x - 220, 534],
          [x + 61, 525],
          [x + 73, 527],
          [x - 212, 540],
        ],
        '#0c0c14',
      )
      poly(
        [
          [x, 535],
          [x + 6, 532],
          [x + 69, 565],
          [x + 42, 564],
        ],
        '#101017',
      )
    }
    let y = 551
    rect(-C, y, W, 329, 0, lin(y, 224, ...leather))
    rect(-C, 564, W, 2, 1, '#686270')
    rect(-C, 608, W, 144, 5, lin(608, 142, '#121219', '#39363b', '#232128', '#141415'))
    rect(-C, 651, W, 8, 2, lin(651, 8, ...steel))
    rect(-C, 714, W, 13, 3, lin(714, 13, ...leather))
    rect(-C, 680, W, 1, 1, '#8a695c')
    c.setLineDash([4, 3])
    c.strokeStyle = '#896557'
    c.beginPath()
    c.moveTo(-C, 685)
    c.lineTo(W - C, 685)
    c.stroke()
    c.setLineDash([])
    c.shadowColor = '#080712'
    c.shadowBlur = 16
    c.shadowOffsetY = 9
    rect(
      -269,
      pr ? 485 : 503,
      539,
      269,
      pr ? 108 : 33,
      lin(495, 120, '#88838a', '#48444b', '#1b1921', '#090910'),
    )
    c.shadowBlur = 0
    c.shadowOffsetY = 0
    rect(-245, 527, 489, 186, pr ? 80 : 20, lin(529, 145, '#16161e', '#0b0c11', '#36353a'))
    rect(-237, 540, 474, 158, pr ? 80 : 9, '#070a10')
    function dial(x, y, r, range, count, caption) {
      disk(x, y, r + 5, lin(y - r, 2 * r, ...steel))
      disk(x, y, r + 1, '#15141c')
      disk(x, y, r - 3, '#070a11')
      c.save()
      c.translate(x, y)
      dialScale(c, r, range, count, caption, lit)
      c.restore()
    }
    dial(-82, 618, 72, 8, 8, '×1000')
    dial(82, 618, 72, pr ? 220 : 180, pr ? 11 : 9, 'км/ч')
    for (let j of [-1, 1]) {
      dial(j * 193, 605, 30, j < 0 ? 120 : 1, j < 0 ? 3 : 1, j < 0 ? '°C' : 'F')
      rect(j * 193 - 3, 589, 3, 18, 1, '#e65543')
      disk(j * 193, 605, 4, '#a09d94')
    }
    for (let i = 0; i < 3; i++) {
      rect(-5, 568 + i * 15, 10, 6, 2, ['#7cec7a', '#48453e', '#f69745'][i])
    }
    const vents = (x, y, w, h) => {
      rect(x - 4, y - 4, w + 8, h + 8, 8, lin(y, h, ...steel))
      rect(x, y, w, h, 7, '#07080f')
      for (let k = 6; k < h - 4; k += 7)
        rect(x + 5, y + k, w - 10, 4, 1, lin(y + k, 4, '#78747a', '#16161e'))
      rect(x + w * 0.47, y + h * 0.38, 9, 16, 3, '#45414a')
    }
    vents(-416, 593, 111, 74)
    rect(301, 547, 312, 319, pr ? 51 : 20, lin(547, 264, ...(pr ? steel : leather)))
    rect(314, 558, 286, 277, pr ? 41 : 11, lin(560, 230, '#282831', '#0e1016', '#38343b'))
    vents(333, 575, 102, 67)
    vents(479, 575, 102, 67)
    rect(443, 600, 28, 25, 4, '#2d2429')
    words('△', 457, 620, 19, '#ff553f')
    rect(326, 666, 262, 91, 9, '#050713')
    rect(357, 677, 200, 62, 4, '#13232a')
    words('G R O Z N Y', 457, 704, 18, '#97dfef', 700)
    words(pr ? 'LADA   /   PRIORA' : 'ВАЗ   /   2107', 457, 725, 12, '#8e9da8')
    for (let x of [342, 575]) {
      disk(x, 705, 13, '#9b9091')
      disk(x, 705, 11, '#23232a')
    }
    for (let x of [375, 457, 539]) {
      disk(x, 798, 26, '#a6a4a8')
      disk(x, 798, 23, '#212128')
      rect(x - 1, 779, 3, 11, 1, lit)
    }
    let random = randomSeq(92)
    for (let i = 0; i < 11500; i++) rect(random() * W - C, 558 + random() * 260, 1.3, 1.2, 0, '#ffffff0d')
    if (stage === -1) rect(-C, 548, W, 270, 5, '#01062337')
    c = steering = canvas(Math.round(482 * scale))
    c.scale(scale, scale)
    c.translate(241, 241)
    c.lineWidth = 44
    c.strokeStyle = lin(-208, 416, ...leather)
    c.beginPath()
    c.arc(0, 0, 206, 0, 2 * PI)
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = '#908383'
    c.beginPath()
    c.arc(0, 0, 226, PI, 2 * PI)
    c.stroke()
    c.lineWidth = 1.6
    c.strokeStyle = '#906858'
    c.setLineDash([5, 4])
    c.beginPath()
    c.arc(0, 0, 187, 0, 2 * PI)
    c.stroke()
    c.setLineDash([])
    if (pr)
      poly(
        [
          [-37, 0],
          [-22, 202],
          [22, 202],
          [37, 0],
        ],
        lin(0, 200, ...steel),
      )
    for (let i of [-1, 1]) {
      c.save()
      c.scale(i, 1)
      poly(
        [
          [37, -38],
          [174, -58],
          [198, -71],
          [212, 5],
          [178, 12],
          [39, 45],
        ],
        lin(-50, 93, ...leather),
      )
      if (pr) {
        poly(
          [
            [79, -21],
            [171, -37],
            [162, -16],
            [70, 18],
          ],
          lin(-30, 60, ...steel),
        )
        for (let j = 0; j < 3; j++) rect(96 + 22 * j, -25 - j * 3, 18, 22, 4, '#14151e')
      }
      c.restore()
    }
    rect(-97, -66, 194, 149, pr ? 63 : 23, lin(-65, 148, ...leather))
    rect(-80, -47, 160, 91, pr ? 34 : 14, '#1f1f27')
    c.lineWidth = 3
    c.strokeStyle = '#b9b8bf'
    c.beginPath()
    c.ellipse(0, -6, 32, 16, 0, 0, PI * 2)
    c.stroke()
    words('LADA', 0, -2, 12, '#e2dfda', 800)
  }
  return function (pr, rpm, stage) {
    let w = output.width,
      h = output.height,
      k = [w, h, pr, stage].join('/')
    if (k !== last) {
      last = k
      base(w, h, pr, stage)
    }
    g.clearRect(0, 0, w, h)
    g.drawImage(back.canvas, 0, 0)
    g.save()
    g.translate(x0, h - 800 * scale)
    g.scale(scale, scale)
    for (let [x, v] of [
      [-82, rpm / 8000],
      [82, (car.speed * 3.6) / (pr ? 220 : 180)],
    ]) {
      g.save()
      g.translate(x, 618)
      g.rotate(PI * 0.77 + PI * 1.46 * Math.min(v, 1))
      g.fillStyle = '#ff614a'
      g.shadowColor = '#ff341d'
      g.shadowBlur = 5
      g.fillRect(-10, -1.2, 71, 2.4)
      g.restore()
      g.fillStyle = '#64636a'
      g.beginPath()
      g.arc(x, 618, 7, 0, 2 * PI)
      g.fill()
    }
    g.translate(0, 749)
    g.rotate(car.steer * 1.69)
    g.drawImage(steering.canvas, -241, -241, 482, 482)
    g.restore()
  }
}
