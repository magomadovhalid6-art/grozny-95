import * as T from 'three'
import { canvas, randomSeq, PI, sin, cos, mix } from './world.js'
export function texture(c, wrap = true) {
  const m = new T.CanvasTexture(c.canvas)
  m.colorSpace = T.SRGBColorSpace
  if (wrap) m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 4
  return m
}
export function gradient(c, x, y, u, v, ...colors) {
  let g = c.createLinearGradient(x, y, u, v)
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
  return g
}
export function glow(c, x, y, r, color = '#ffb962', power = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(0.21, color + '90')
  g.addColorStop(0.6, color + '30')
  g.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha *= power
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
export function facade(kind) {
  const c = canvas(768, 1024),
    rng = randomSeq(kind + 62),
    gold = kind === 1,
    arc = kind === 2,
    mos = kind === 3,
    glass = kind === 4
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  const grad = (x, w, ...cols) => gradient(c, x, 0, x + w, 0, ...cols)
  const strip = (y, h, col) => rect(0, y, 768, h, col)
  const lamp = (x, y, w) => {
    c.shadowColor = '#ffad45'
    c.shadowBlur = 14
    rect(x, y, w, 4, '#fffada')
    c.shadowBlur = 0
  }
  if (glass) {
    for (let y = 0; y < 1024; y += 32)
      for (let x = 0; x < 768; x += 16) {
        let lit = rng() < 0.16
        rect(x, y, 16, 32, '#486478')
        rect(
          x + 1,
          y + 1,
          14,
          30,
          lit
            ? rng() > 0.48
              ? '#ffda9a'
              : '#c3edf8'
            : ['#102741', '#142b45', '#183550', '#264361'][Math.floor(rng() * 4)],
        )
        rect(x, y + 21, 16, 9, lit ? '#64758c' : '#11253a')
        rect(x, y + 24, 16, 1, '#577188')
      }
    return texture(c)
  }
  strip(0, 1024, gold ? '#92705f' : mos ? '#d9b795' : arc ? '#ba9b84' : '#747183')
  for (let j = 0; j < 8; j++) {
    const y = j * 128
    for (let k = 0; k < 8; k++) strip(y + k * 16, 1, '#15133b32')
    for (let i = 0; i < 6; i++) {
      const x = i * 128,
        m = x + 64,
        shop = j === 7,
        bow = shop || j === 0 || mos,
        w = shop ? 96 : arc ? 58 : 68,
        l = m - w / 2
      if (gold || arc || mos) {
        rect(x, y, 128, 128, grad(x, 128, '#42345450', '#ffd79080', '#fff2c430', '#39344377'))
        rect(x - 9, y, 18, 128, grad(x - 9, 18, '#473942', '#ffe9b6', '#9d735d'))
        glow(c, x, y + 108, 88, '#ffb245', 0.78)
      }
      const top = y + (shop ? 12 : 19)
      const arch = (d, col) => {
        c.fillStyle = col
        c.beginPath()
        c.rect(
          l - d,
          top + (bow ? w * 0.48 : 0),
          w + 2 * d,
          y + (shop ? 128 : 98) - top - (bow ? w * 0.48 : 0) + d,
        )
        if (bow) c.arc(m, top + w * 0.5, w * 0.5 + d, PI, 2 * PI)
        c.fill()
      }
      arch(6, '#5d4854')
      arch(4, kind ? '#f0c996' : '#9a91a1')
      arch(1, '#302d40')
      const lit = rng() < 0.23 || shop || mos
      arch(
        -3,
        gradient(
          c,
          0,
          top,
          0,
          y + 115,
          ...(lit
            ? ['#895339', '#fcb060', '#fce0a7', '#94542d']
            : ['#10192c', '#243044', '#34415d', '#141c36']),
        ),
      )
      rect(m - 1.6, top, 3.2, shop ? 110 : 78, '#3b3040')
      rect(l, y + 54, w, 3, '#493f4a')
      if (!shop) {
        rect(l - 5, y + 98, w + 10, 7, '#675466')
        rect(l - 7, y + 97, w + 14, 3, '#d7c6ba')
        if (gold || mos) {
          rect(
            l - 6,
            y + 93,
            w + 12,
            21,
            gradient(c, 0, y + 93, 0, y + 114, '#a16a38', '#fff4ac', '#f7a543'),
          )
          lamp(l - 6, y + 110, w + 12)
          glow(c, m, y + 110, 60, '#ffb73a', 0.58)
        }
        if (arc) {
          for (let k = l - 2; k < l + w + 3; k += 5) rect(k, y + 73, 2, 24, '#1c1d2b')
          rect(l - 5, y + 73, w + 11, 3, '#333244')
        }
      } else {
        rect(l, y + 104, w, 24, '#282634')
        rect(x, y + 123, 128, 5, '#262238')
      }
    }
    if (j === 6 || j === 0) {
      strip(y + 119, 9, '#422f3e')
      strip(y + 116, 6, '#d1ac7d')
      if (kind) lamp(0, y + 116, 768)
    }
  }
  if (kind) {
    strip(0, 16, '#3e2d38')
    lamp(0, 4, 768)
    lamp(0, 11, 768)
  }
  return texture(c)
}
export function treeTexture(bare) {
  let c = canvas(384, 512),
    r = randomSeq(bare ? 378 : 415)
  c.lineCap = 'round'
  function line(x, y, u, v, w, col) {
    c.lineWidth = w
    c.strokeStyle = col
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  line(192, 510, 192, 114, bare ? 12 : 16, '#2d2534')
  if (bare) {
    function twig(x, y, a, l, k) {
      let u = x + cos(a) * l,
        v = y + sin(a) * l
      line(x, y, u, v, k * 1.6, '#342b40')
      line(x, y - 2, u, v - 2, k * 0.74, '#b3b0c6')
      if (k > 1) {
        for (let i = -1; i <= 1; i++)
          twig(u, v, a + i * (0.29 + r() * 0.4) + (r() - 0.5) * 0.4, l * (0.55 + r() * 0.29), k - 1)
      } else
        for (let j = 0; j < 3; j++) {
          c.fillStyle = j % 3 === 0 ? '#aaa8bb' : '#ede7ec'
          c.beginPath()
          c.ellipse(u + r() * 13 - 6, v + r() * 10 - 7, r() * 6 + 1, r() * 4 + 1, 0, 0, PI * 2)
          c.fill()
        }
    }
    for (let i = 0; i < 8; i++)
      twig(192, 347 - i * 20, -PI / 2 + (i % 2 === 0 ? -1 : 1) * (0.35 + r() * 0.7), 65 + r() * 26, 5)
  } else {
    for (let y = 391; y >= 34; y -= 10)
      for (let j of [-1, 1]) {
        let len = (y * 0.32 + 8) * (0.57 + r() * 0.65)
        for (let t = 0; t < 70; t++) {
          let f = t / 70,
            x = 192 + j * len * f,
            v = y + len * (0.55 * f + 0.12 * sin(PI * f)) + r() * 18
          let a = 12 + (1 - f) * 32
          line(x, v, x + j * a * 0.7, v + a, 5, '#1b2940')
          line(x, v - 5, x + j * a * 0.7, v + a * 0.58, 4, r() < 0.5 ? '#687794' : '#455777')
          if (r() > 0.36)
            line(x, v - 11, x + j * a * 0.79, v + a * 0.39, 6, r() < 0.35 ? '#f3edf1' : '#c2c7d7')
        }
      }
  }
  return texture(c, false)
}
export function skyTexture() {
  const c = canvas(4096, 1024),
    r = randomSeq(2025)
  c.fillStyle = gradient(
    c,
    0,
    0,
    0,
    805,
    '#11192e',
    '#162645',
    '#283c64',
    '#455785',
    '#6d749f',
    '#b692a9',
    '#fdbaa1',
    '#f5bd9e',
  )
  c.fillRect(0, 0, 4096, 1024)
  glow(c, 2510, 740, 490, '#ff9b72', 0.54)
  for (let i = 0; i < 2300; i++) {
    let x = r() * 4096,
      y = r() * 570
    c.fillStyle = 'rgba(255,255,255,' + r() * 0.62 + ')'
    c.fillRect(x, y, 1 + r(), 1.4)
  }
  for (let j = 0; j < 115; j++) {
    let x = r() * 4096,
      y = 270 + r() * 408
    for (let i = 0; i < 19; i++) {
      let dx = (r() - 0.5) * 400,
        v = y + dx * 0.056 + r() * 30
      c.save()
      c.translate(x + dx, v)
      c.rotate(0.06)
      c.scale(9, 0.68)
      glow(c, 0, 0, 8 + r() * 18, j % 3 ? '#ffc2bc' : '#202756', 0.043)
      c.restore()
    }
  }
  // Distant Caucasus ridgelines: displaced snow surfaces with a hazy horizon.
  for (let j = 0; j < 3; j++) {
    let m = [0, 0]
    for (let step = 0; step < 12; step++) {
      let next = []
      for (let i = 1; i < m.length; i++) {
        next.push(
          m[i - 1],
          (m[i - 1] + m[i]) * 0.5 + (r() - 0.5) * Math.min(96, 1200 * Math.pow(0.57, step)),
        )
      }
      next.push(0)
      m = next
    }
    let arr = m.map((x, i) =>
      Math.round(711 + j * 27 + Math.tanh(x / 93) * 33 + 5 * sin(i * 0.04) + r() * 3),
    )
    const strip = c.getImageData(0, 640, 4096, 240)
    for (let i = 0; i < 4096; i++) {
      const y = arr[i]
      for (let v = y; v < 880; v++) {
        let dy = v - y,
          k = (i + Math.round(0.8 * dy * sin(i / 67) + r() * 3) + 4096) % 4096
        let nx = (arr[(k + 5) % 4096] - arr[k]) / 7
        let light = Math.min(1, Math.max(0, 0.52 + 0.45 * nx + sin(0.45 * k) * 0.11 + r() * 0.21))
        let snow = j === 0 ? Math.max(0, Math.min(1, (732 - v) * 0.048 + light * 0.43 + r() * 0.39)) : 0
        let shade = snow * (0.55 + light * 0.45)
        let h = (i + (v - 640) * 4096) * 4
        let color = [116 + light * 31 - j * 18, 123 + light * 22 - j * 16, 157 + light * 17 - j * 13]
        for (let t = 0; t < 3; t++)
          strip.data[h + t] = mix(
            mix(color[t], [255, 227, 225][t], shade),
            [154, 158, 185][t],
            Math.min(1, dy / 56),
          )
      }
    }
    c.putImageData(strip, 0, 640)
  }
  return texture(c)
}
export function noiseTexture() {
  let c = canvas(512),
    im = c.createImageData(512, 512),
    r = randomSeq(123)
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = r() * 255
    im.data[i + 1] = r() * 255
    im.data[i + 2] = r() * 255
    im.data[i + 3] = 255
  }
  c.putImageData(im, 0, 0)
  let t = texture(c)
  t.colorSpace = T.NoColorSpace
  return t
}
