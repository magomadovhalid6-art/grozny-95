import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildings, lamps, trees, towers, canvas, PI, cos, sin, hypot, randomSeq, car } from './world.js'
import { texture, facade, treeTexture, glow, skyTexture } from './art.js'
const V = T.Vector3
function basic(color) {
  return new T.MeshBasicMaterial({ color, side: T.DoubleSide })
}
function batch(root) {
  const bins = new Map(),
    pal = new Map()
  function add(g, m, x = 0, y = 0, z = 0) {
    if (typeof m === 'string') {
      if (!pal.has(m)) pal.set(m, basic(m))
      m = pal.get(m)
    }
    if (!bins.has(m)) bins.set(m, [])
    g.translate(x, y, z)
    bins.get(m).push(g.index ? g.toNonIndexed() : g)
  }
  function box(x, y, z, w, h, d, m, a = 0) {
    add(new T.BoxGeometry(w, h, d).rotateY(-a), m, x, y, z)
  }
  function cylinder(x, y, z, rt, rb, h, m, n = 12) {
    add(new T.CylinderGeometry(rt, rb, h, n), m, x, y, z)
  }
  function ball(x, y, z, r, h, m) {
    add(
      new T.SphereGeometry(
        r,
        r < 1 ? 7 : r < 4 ? 12 : 20,
        r < 1 ? 3 : r < 4 ? 6 : 12,
        0,
        PI * 2,
        0,
        PI * 0.5,
      ).scale(1, h / r, 1),
      m,
      x,
      y,
      z,
    )
  }
  function finish() {
    for (let [m, gs] of bins) {
      const mesh = new T.Mesh(mergeGeometries(gs), m)
      root.add(mesh)
    }
  }
  return { box, cylinder, ball, finish, add }
}
function landmarks(root, materials) {
  const { box, cylinder: cy, ball, finish, add } = batch(root)
  const cream = '#ffe1a0',
    amber = '#ffad51',
    stone = '#cb9773',
    dark = '#293652',
    lit = '#fff4c4'
  const group = new T.Group()
  root.add(group)
  const mosque = batch(group)
  group.rotation.y = -0.31
  group.position.set(-4, 0, -77)
  const b = mosque.box,
    t = mosque.cylinder,
    s = mosque.ball
  function dome(x, y, z, r) {
    t(x, y, z, r, r, 2, materials[3], 32)
    t(x, y + 1, z, r + 0.3, r + 0.3, 0.45, lit, 32)
    s(x, y + 1.1, z, r, r * 0.86, dark)
    for (let i = 0; i < 16; i++) {
      let a = (i * PI) / 8
      let g = new T.TorusGeometry(r, 0.08, 4, 12, PI * 0.5).scale(1, 0.86, 1).rotateY(a)
      mosque.add(g, '#8190a3', x, y + 1.1, z)
    }
    t(x, y + 1.5 + r * 0.86, z, 0.02, r * 0.066, 1.9, cream)
  }
  b(0, 1, -17, 47, 2, 80, stone)
  b(0, 9, 0, 38, 16, 39, materials[3])
  b(0, 17, 0, 39, 0.7, 40, lit)
  t(0, 20, 0, 15, 19, 6, stone, 8)
  t(0, 23, 0, 15, 15, 0.8, lit, 16)
  dome(0, 26, 0, 12.4)
  for (let i = 0; i < 4; i++) {
    let a = (PI * i) / 2
    dome(13 * cos(a), 18, 13 * sin(a), 7.6)
  }
  for (let j of [-1, 1]) {
    for (let h of [3, 11, 15]) {
      b(0, h, 19.5 * j, 39, 0.32, 0.61, cream)
      b(19 * j, h, 0, 0.61, 0.32, 39, cream)
    }
    for (let i = -3; i <= 3; i++) {
      let x = i * 5.85
      t(x, 7, j * 19.7, 0.3, 0.49, 12, cream, 8)
      t(j * 19.3, 7, x, 0.3, 0.49, 12, cream, 8)
    }
    for (let k of [-1, 1]) {
      dome(j * 14, 16, k * 14, 5.1)
      let x = j * 22,
        z = k === 1 ? 20 : -45
      t(x, 5, z, 2.1, 3.8, 10, stone)
      t(x, 30, z, 1.03, 1.96, 50, cream, 16)
      for (let h of [26, 39, 50]) {
        t(x, h - 1, z, 2.31, 1.23, 2, stone)
        t(x, h, z, 2.4, 2.4, 0.74, lit)
        t(x, h + 0.56, z, 2, 2, 0.49, amber)
      }
      t(x, 59, z, 0.05, 1.5, 11, dark)
      t(x, 65, z, 0.04, 0.22, 2.7, lit)
      mosque.add(new T.TorusGeometry(0.7, 0.13, 5, 16, PI * 1.65).rotateZ(0.45), cream, x, 67, z)
    }
    b(j * 19, 5, -34, 5, 9, 32, materials[3])
    b(j * 19, 10, -34, 5, 0.45, 33, lit)
    for (let i = 0; i < 5; i++) dome(j * 19, 10, -21 - 6 * i, 2.8)
  }
  b(0, 5, -47, 35, 10, 6, materials[3])
  b(0, 10, -47, 35, 0.5, 6.4, lit)
  for (let i = -2; i <= 2; i++) dome(i * 7, 10, -47, 3.5)
  mosque.finish()
  for (let [x, z, w, h, clock] of towers) {
    const n = clock ? 8 : 12
    let g = new T.CylinderGeometry(w * 0.51, w * 0.54, h, n, 1).rotateY(0.18)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 1.5)
    add(g, materials[4], x, h / 2, z)
    for (let i = 0; i < n; i++) {
      let a = (i * PI * 2) / n + 0.18
      let rib = new T.CylinderGeometry(0.39, 0.5, h, 5).rotateX((-0.03 * w) / h).rotateY(a)
      add(rib, i % 3 ? '#87c9e8' : lit, x + sin(a) * w * 0.53, h / 2, z + cos(a) * w * 0.53)
    }
    for (let y of [h - 10, h - 33, h * 0.52, h * 0.25]) cy(x, y, z, w * 0.55, w * 0.55, 0.39, lit, 16)
    for (let j = 0; j < 3; j++) {
      cy(x, h + j * 3, z, w * (0.5 - j * 0.065), w * (0.5 - j * 0.065), 3, dark, n)
      cy(x, h + j * 3 + 1.5, z, w * (0.51 - j * 0.065), w * (0.51 - j * 0.065), 0.56, lit, n)
    }
    if (clock) {
      cy(x, h + 16, z, 0, 3, 18, cream)
      const c = canvas(256)
      c.fillStyle = '#182744'
      c.fillRect(0, 0, 256, 256)
      c.translate(128, 128)
      c.strokeStyle = '#ffdc87'
      c.lineWidth = 7
      c.beginPath()
      c.arc(0, 0, 121, 0, 2 * PI)
      c.stroke()
      for (let i = 0; i < 12; i++) {
        c.fillStyle = '#ffdc87'
        c.fillRect(-3, -111, 6, 15)
        c.rotate(PI / 6)
      }
      c.beginPath()
      c.moveTo(-44, -36)
      c.lineTo(0, 0)
      c.lineTo(70, -38)
      c.stroke()
      for (let i = 0; i < 4; i++) {
        let a = 0.18 + PI / 8 + (PI / 2) * i
        let plane = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({ map: texture(c) }))
        plane.position.set(x + sin(a) * w * 0.5, h - 10, z + cos(a) * w * 0.5)
        plane.rotation.y = a
        root.add(plane)
      }
    } else ball(x, h + 7, z, w * 0.32, 7, '#476484')
  }
  finish()
}
export const time = { value: 0 }
function bg(scene) {
  let sky = new T.Mesh(
    new T.SphereGeometry(1300, 48, 36),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { stage: time, pan: { value: skyTexture() } },
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float stage;uniform sampler2D pan;varying vec3 dir;void main(){
 vec3 d=normalize(dir);vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,clamp(.24+d.y*.92,.003,.996));
 gl_FragColor=texture2D(pan,uv);
 if(stage>0.5){gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.39,.55,.73),vec3(.21,.56,.91),.54)+vec3(.18,.18,.17)*max(0.,1.-d.y*3.);}
 if(stage<-.5){gl_FragColor.rgb*=vec3(.023,.055,.134);gl_FragColor.rgb+=vec3(.003,.004,.015);}
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = -10
  scene.add(sky)
  return sky
}
function blocks(root, mats) {
  let groups = new Map(),
    rng = randomSeq(65)
  for (const [ps, k, kind] of buildings) {
    const x = ps[0][0],
      z = ps[0][1],
      key = Math.floor(x / 230) * 100 + Math.floor(z / 230)
    if (!groups.has(key)) groups.set(key, [[], [], [], [], []])
    const style = kind === 'avenue' ? 1 : kind === 'historic' || kind === 'mall' ? 2 : k > 10 ? 4 : 0
    const h = k * 3.35 + 1.5,
      col = (0.66 + rng() * 0.32) * (style ? 1 : 0.86)
    const a = groups.get(key)[style]
    for (let i = 0; i < ps.length; i++) {
      const [u, v] = ps[i],
        [w, q] = ps[(i + 1) % ps.length],
        len = hypot(w - u, q - v)
      if (len < 0.1) continue
      const repeat = style === 4 ? len / 32 : Math.max(1, Math.round(len / 3.2)) / 6
      const light = col * (0.76 + 0.24 * Math.abs((w - u) / len))
      a.push(
        u,
        0,
        v,
        0,
        0,
        light,
        w,
        0,
        q,
        repeat,
        0,
        light,
        w,
        h,
        q,
        repeat,
        style === 4 ? 1 : style === 0 ? Math.min(k, 8) / 8 : 1,
        light,
        u,
        h,
        v,
        0,
        style === 4 ? 1 : style === 0 ? Math.min(k, 8) / 8 : 1,
        light,
      )
    }
    const r = groups.get(key)[3]
    const tris = T.ShapeUtils.triangulateShape(
      ps.map(([x, z]) => new T.Vector2(x, z)),
      [],
    )
    for (const [i, j, l] of tris) for (const v of [i, j, l, l]) r.push(ps[v][0], h, ps[v][1], 0, 0, 0.8)
  }
  let chunks = []
  for (let arr of groups.values()) {
    const group = new T.Group()
    root.add(group)
    for (let j = 0; j < 5; j++) {
      const a = arr[j]
      if (!a.length) continue
      const geom = new T.BufferGeometry(),
        pos = [],
        uv = [],
        cols = [],
        idx = []
      for (let i = 0; i < a.length; i += 6) {
        pos.push(a[i], a[i + 1], a[i + 2])
        uv.push(a[i + 3], a[i + 4])
        cols.push(a[i + 5], a[i + 5], a[i + 5])
        if (i % 24 === 0) {
          let l = i / 6
          idx.push(l, l + 1, l + 2, l, l + 2, l + 3)
        }
      }
      geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geom.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
      geom.setIndex(idx)
      geom.computeBoundingSphere()
      const mat = j === 3 ? basic('#b1b7cf') : mats[j].clone()
      mat.vertexColors = true
      group.add(new T.Mesh(geom, mat))
    }
    let box = new T.Box3().setFromObject(group)
    chunks.push([group, box.getCenter(new V()), box.getSize(new V()).length() / 2])
  }
  return () => {
    for (let [g, v, r] of chunks) g.visible = (car.x - v.x) ** 2 + (car.z - v.z) ** 2 < (480 + r) ** 2
  }
}
function decorations(root, mats) {
  const { box, cylinder, ball, finish } = batch(root)
  for (const [ps, k, style] of buildings) {
    if (style !== 'avenue' && style !== 'historic') continue
    const h = k * 3.35 + 1.5
    for (let i = 0; i < ps.length; i++) {
      let [x, z] = ps[i],
        [x2, z2] = ps[(i + 1) % ps.length],
        a = Math.atan2(z2 - z, x2 - x),
        l = hypot(x2 - x, z2 - z)
      if (l < 1) continue
      const line = (y, w, d, col) => box((x + x2) / 2, y, (z + z2) / 2, l + 0.35, w, d, col, a)
      line(h, 0.55, 1, '#ffeecc')
      line(h - 0.68, 0.26, 0.95, '#ffb953')
      line(4.1, 0.46, 0.74, '#b68d74')
      if (style === 'avenue' && l < 16 && l > 6)
        for (let y = 7; y < h - 2; y += 3.5) line(y, 0.22, 0.74, '#ffdc84')
    }
    if (style === 'avenue') {
      for (let i of [1, ps.length - 4]) {
        let [x, z] = ps[i]
        cylinder(x, h + 0.7, z, 3.05, 3.05, 2.6, '#9b795d', 10)
        for (let i = 0; i < 8; i++) {
          let a = (PI * i) / 4
          cylinder(x + 2.97 * cos(a), h + 0.79, z + 2.97 * sin(a), 0.28, 0.28, 2.15, '#352f42', 6)
        }
        cylinder(x, h + 2.1, z, 3.15, 3.15, 0.42, '#ffedbb', 10)
        ball(x, h + 2.31, z, 3.1, 1.85, '#37354a')
        cylinder(x, h + 4.4, z, 0.03, 0.17, 1.6, '#ffd894', 6)
      }
    }
  }
  // Metal railings on the bridge and at the edge of the garden
  function railing(x, z, a, length) {
    let c = cos(a),
      s = sin(a)
    for (let j = 0; j < 2; j++)
      box(
        x + (c * length) / 2,
        0.27 + j * 0.87,
        z + (s * length) / 2,
        length,
        0.09,
        0.13,
        j ? '#f4dfb2' : '#394555',
        a,
      )
    for (let t = 0; t <= length; t += 2.05) box(x + t * c, 0.61, z + t * s, 0.16, 1.22, 0.16, '#424554', a)
  }
  for (let side of [-1, 1]) {
    railing(58.5 - 9.2 * side, 94.6 + 11.64 * side, 0.666, 77)
    railing(-124 - 12 * side, -41 + 16 * side, 0.644, 192)
  }
  // Street signs with Cyrillic lettering
  function streetSign(x, z, a, title) {
    let c = canvas(768, 144)
    c.fillStyle = '#f6fbf8'
    c.fillRect(0, 0, 768, 144)
    c.fillStyle = '#164481'
    c.fillRect(7, 7, 754, 130)
    c.textAlign = 'center'
    c.fillStyle = '#f6fbf8'
    c.font = 'bold 62px Arial'
    c.fillText(title, 380, 95, 728)
    box(x, 2.1, z, 0.098, 4.2, 0.098, '#374055')
    let plane = new T.Mesh(
      new T.PlaneGeometry(5.4, 1.01),
      new T.MeshBasicMaterial({ map: texture(c, false), side: T.DoubleSide }),
    )
    plane.position.set(x, 3.8, z)
    plane.rotation.y = -PI / 2 - a
    root.add(plane)
  }
  streetSign(-166, -47, 0.646, 'проспект ПУТИНА')
  streetSign(-1255, -863, 0.632, 'проспект ПУТИНА')
  streetSign(44, 100, 0.66, 'ЛЕНИНСКИЙ МОСТ')
  streetSign(-1980, -1379, 0.62, 'ГРОЗНЫЙ    ↑')
  for (let j of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      let a = 0.64,
        c = cos(a),
        d = sin(a),
        side = 22 * j,
        t = 16 + i * 5.25
      let x = -141 + t * c - side * d,
        z = -53 + t * d + side * c
      box(x, 0.24, z, 4.4, 0.48, 1.35, '#535369', a)
      box(x, 0.51, z, 4.42, 0.09, 1.38, '#cac9d9', a)
      for (let k of [-1.4, 0, 1.4]) {
        ball(x + c * k, 0.57, z + d * k, 0.68, 0.77, '#263747')
        ball(x + c * k, 0.75, z + d * k, 0.61, 0.69, '#dce0e7')
      }
    }
  }
  // Pavilion roofs along the central promenade
  for (let x = -2110; x < -1400; x += 110) {
    let z = 0.708 * x - 1
    for (let j of [-1, 1])
      for (let k of [-1, 1])
        cylinder(
          x + j * 2.5 * 0.816 - k * 1.4 * 0.578,
          1.55,
          z + j * 2.5 * 0.578 + k * 1.4 * 0.816,
          0.09,
          0.11,
          3.1,
          '#f8deb4',
          6,
        )
    box(x, 3.14, z, 6, 0.25, 3.6, '#ffdfb4', 0.616)
    ball(x, 3.26, z, 2.8, 1.45, '#34445e')
  }
  finish()
}
function instanced(root, model, n) {
  let parts = [],
    dummy = new T.Object3D(),
    tmp = new T.Matrix4()
  model.traverse((o) => {
    if (o.isMesh) {
      o.updateWorldMatrix(true, false)
      let copy = new T.InstancedMesh(o.geometry, o.material, n)
      copy.frustumCulled = false
      root.add(copy)
      if (o.material.transparent) copy.userData.lit = true
      parts.push([copy, o.matrixWorld.clone()])
    }
  })
  return (ps) => {
    for (let i = 0; i < ps.length; i++) {
      let [x, y, z, ang, scale] = ps[i]
      dummy.position.set(x, y, z)
      dummy.scale.set(scale, scale, scale)
      dummy.rotation.y = ang
      dummy.updateMatrix()
      for (let [mesh, m] of parts) mesh.setMatrixAt(i, tmp.multiplyMatrices(dummy.matrix, m))
    }
    for (let [mesh] of parts) {
      mesh.count = ps.length
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
function props(root) {
  let lamp = new T.Group(),
    { cylinder, box, ball, finish } = batch(lamp),
    iron = '#262637'
  cylinder(0, 4, 0, 0.062, 0.105, 8, iron, 5)
  cylinder(0, 0.68, 0, 0.11, 0.21, 1.36, iron, 5)
  for (let j of [-1, 1]) {
    const tube = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new V(0, 6.8, 0),
          new V(0.51 * j, 7.8, 0),
          new V(1.35 * j, 7.97, 0),
          new V(1.59 * j, 7.58, 0),
        ]),
        5,
        0.054,
        3,
      ),
      basic(iron),
    )
    lamp.add(tube)
    cylinder(1.59 * j, 7.52, 0, 0.14, 0.41, 0.26, iron, 5)
    cylinder(1.59 * j, 7.24, 0, 0.31, 0.16, 0.34, '#fffada', 6)
  }
  finish()
  const g = canvas(128)
  glow(g, 64, 64, 64, '#ff8b38', 0.65)
  glow(g, 64, 64, 27, '#ffc471', 0.95)
  glow(g, 64, 64, 12, '#fff7dd')
  const halo = new T.Mesh(
    new T.PlaneGeometry(5, 5),
    new T.MeshBasicMaterial({
      map: texture(g, false),
      transparent: true,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  )
  const plant = [0, 1].map((i) =>
    instanced(
      root,
      new T.Mesh(
        new T.PlaneGeometry(0.76, 1),
        new T.MeshBasicMaterial({ map: treeTexture(i), alphaTest: 0.39, side: T.DoubleSide }),
      ),
      4600,
    ),
  )
  const post = instanced(root, lamp, 520),
    shine = instanced(root, halo, 1040)
  let prevX = 9999,
    prevZ = 9999,
    prevA = 99,
    pl,
    hl
  return (a) => {
    if (hypot(car.x - prevX, car.z - prevZ) > 16) {
      prevX = car.x
      prevZ = car.z
      pl = [[], []]
      hl = []
      let ls = []
      for (let [x, z, h, k] of trees)
        if (Math.hypot(x + 166, z + 47) > 6 && (x - car.x) ** 2 + (z - car.z) ** 2 < 420 ** 2)
          pl[k].push([x, h / 2, z, 0, h])
      for (let [x, z, d] of lamps)
        if ((x - car.x) ** 2 + (z - car.z) ** 2 < 305 ** 2) {
          ls.push([x, 0, z, -d - PI / 2, 1])
          for (let j of [-1, 1]) hl.push([x - sin(d) * 1.59 * j, 7.25, z + cos(d) * 1.59 * j, 0, 1])
        }
      post(ls.slice(0, 520))
      prevA = 99
    }
    if (Math.abs(prevA - a) > 0.08) {
      prevA = a
      for (let list of [pl[0], pl[1], hl]) for (let item of list) item[3] = PI / 2 - a
      plant[0](pl[0])
      plant[1](pl[1])
      shine(hl.slice(0, 1040))
    }
  }
}
export function cityScene(root) {
  let mats = [0, 1, 2, 3, 4].map((i) => new T.MeshBasicMaterial({ map: facade(i), side: T.DoubleSide }))
  let sky = bg(root),
    update = blocks(root, mats),
    propsUpdate = props(root)
  landmarks(root, mats)
  decorations(root, mats)
  let seen = new Set()
  root.traverse((o) => {
    const m = o.material
    if (!m || !m.isMeshBasicMaterial || seen.has(m)) return
    seen.add(m)
    m.onBeforeCompile = (shader) => {
      shader.uniforms.stage = time
      shader.fragmentShader =
        'uniform float stage;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float warm=smoothstep(.35,.94,outgoingLight.r);
 if(stage<-.5)outgoingLight*=mix(vec3(.085,.112,.23),vec3(1.,.87,.69),warm);
 if(stage>.5)outgoingLight=mix(outgoingLight*vec3(1.34,1.54,1.72),vec3(.77,.74,.71),warm*.48);
 #include <opaque_fragment>`,
        )
    }
  })
  return (cam, a) => {
    for (let g of root.children) if (g.userData.lit) g.visible = time.value !== 1
    sky.position.copy(cam.position)
    update()
    propsUpdate(a)
  }
}
