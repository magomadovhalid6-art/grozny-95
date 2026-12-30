import { time } from './city'
import * as T from 'three'
import { roads, river, lamps, trees, buildings, car, path, canvas, sin, cos, hypot } from './world.js'
import { glow, noiseTexture } from './art.js'
const pieces = []
for (let [n, w, k, ps, level] of roads) {
  let xs = ps.map((p) => p[0]),
    zs = ps.map((p) => p[1])
  pieces.push({
    n,
    w,
    k,
    ps,
    level,
    b: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
  })
}
export function paint(ctx, x, z, size) {
  let h = size / 2 + 39
  ctx.save()
  ctx.scale(ctx.canvas.width / size, ctx.canvas.width / size)
  ctx.translate(size / 2 - x, size / 2 - z)
  ctx.fillStyle = '#98a3b8'
  ctx.fillRect(x - h, z - h, 2 * h, 2 * h)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const stroke = (p, w, col) => {
    path(ctx, p)
    ctx.strokeStyle = col
    ctx.lineWidth = w
    ctx.stroke()
  }
  for (const ps of river) {
    stroke(ps, 43, '#5e6881')
    stroke(ps, 38, '#155879')
  }
  let visible = pieces.filter(({ b }) => b[0] < x + h && b[1] < z + h && b[2] > x - h && b[3] > z - h)
  for (const { ps, w, level } of visible) stroke(ps, w + (level === 3 ? 2 : 6), '#c4c6d0')
  for (const { ps, w } of visible) stroke(ps, w + 1, '#787984')
  for (const { ps, w } of visible) stroke(ps, w, '#222537')
  for (let [ps, k] of buildings)
    if (Math.abs(ps[0][0] - x) < h + 160 && Math.abs(ps[0][1] - z) < h + 160) {
      ctx.save()
      ctx.translate(-k * 0.64, k * 0.35)
      path(ctx, ps, true)
      ctx.fillStyle = '#19234452'
      ctx.fill()
      ctx.restore()
      stroke([...ps, ps[0]], 5, '#18234427')
    }
  for (let [x0, z0, H] of trees)
    if (Math.abs(x0 - x) < h && Math.abs(z0 - z) < h) glow(ctx, x0, z0, H * 0.47, '#27324e', 0.76)
  for (const { ps, w, k, level, n } of visible) {
    for (let i = 1; i < ps.length; i++) {
      let [u, v] = ps[i - 1],
        [u2, v2] = ps[i],
        dx = u2 - u,
        dz = v2 - v,
        l = hypot(dx, dz)
      if (
        !l ||
        Math.min(u, u2) > x + h ||
        Math.max(u, u2) < x - h ||
        Math.min(v, v2) > z + h ||
        Math.max(v, v2) < z - h
      )
        continue
      ctx.save()
      ctx.translate(u, v)
      ctx.rotate(Math.atan2(dz, dx))
      const gap = level === 3 ? 0 : Math.min(5, l * 0.16),
        a = i === 1 ? gap : 0,
        f = i === ps.length - 1 ? gap : 0
      for (let j = 0; j <= k; j++) {
        let boundary = j === 0 || j === k
        if (!boundary && !level) continue
        let off = (j / k - 0.5) * (w - 0.86)
        ctx.setLineDash(boundary ? [] : [3.8, 5.4])
        stroke(
          [
            [a, off],
            [l - f, off],
          ],
          boundary ? 0.2 : 0.18,
          boundary ? '#aeacaa' : '#d6cdbf',
        )
        if (!boundary) {
          ctx.setLineDash([])
          stroke(
            [
              [0, off + 0.48],
              [l, off + 0.48],
            ],
            0.42,
            '#46465648',
          )
        }
      }
      ctx.setLineDash([])
      if (n === 'Западный бульвар' || n === 'Проспект Путина') {
        if (l > 26 && i === 1) {
          ctx.fillStyle = '#d3cfc5'
          for (let j = -w / 2 + 0.5; j < w / 2 - 0.35; j += 1.2) ctx.fillRect(6, j, 2.7, 0.58)
        }
      }
      ctx.restore()
    }
  }
  for (let [u, v] of lamps)
    if (Math.abs(u - x) < h && Math.abs(v - z) < h) glow(ctx, u, v, 13, '#e88d46', 0.32)
  ctx.restore()
}
export function ground(scene) {
  let c = canvas(2048),
    t = new T.CanvasTexture(c.canvas)
  t.anisotropy = 8
  let far = canvas(2048)
  paint(far, -700, 0, 5500)
  let farTex = new T.CanvasTexture(far.canvas)
  const rt = new T.WebGLRenderTarget(640, 320),
    mirror = new T.PerspectiveCamera()
  const u = {
    stage: time,
    farTex: { value: farTex },
    base: { value: t },
    noiseMap: { value: noiseTexture() },
    center: { value: new T.Vector2() },
    autoPos: { value: new T.Vector4() },
    ref: { value: rt.texture },
    size: { value: new T.Vector2() },
    reflectOn: { value: 1 },
    brake: { value: 0 },
  }
  let m = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;uniform vec2 center,size; uniform vec4 autoPos;uniform float stage,reflectOn,brake;uniform sampler2D farTex,base,noiseMap,ref;
 void main(){
 vec2 uv=wp.xz;vec2 p=(uv-center)*vec2(1.,-1.)/512.+.5;
 float dist=length(wp-cameraPosition);
 vec3 a=texture2D(base,p).rgb;
 if(any(greaterThan(abs(p-.5),vec2(.5))))a=texture2D(farTex,(uv+vec2(700.,0.))*vec2(1.,-1.)/5500.+.5).rgb;
 vec3 grain=texture2D(noiseMap,uv*.106).rgb-.5;
 vec3 n=texture2D(noiseMap,uv*.023).rgb-.5;
 vec3 spot=texture2D(noiseMap,uv*.002).rgb-.5;
 float road=1.-smoothstep(.31,.53,a.b);
 float water=step(.22,a.b-a.r);
 vec2 df=uv-autoPos.xy;
 vec2 local=vec2(dot(df,autoPos.zw),dot(df,vec2(-autoPos.w,autoPos.z)));
 vec2 suv=gl_FragCoord.xy/size; suv.y=1.-suv.y;
 vec3 refl=vec3(.44,.49,.65);
 if(reflectOn>.5){
 vec2 rough=mix(vec2(.003,.051),vec2(.002,.012),water);
 vec2 offset=(grain.xy+n.yz)*rough*(.8+spot.r);
 refl=texture2D(ref,suv+offset).rgb*.53+texture2D(ref,suv-offset*.65).rgb*.29+texture2D(ref,suv+offset*.45).rgb*.18;
 refl=pow(refl,vec3(.56));
 }
 float wet=clamp(.19+spot.x*.28+n.y*.07+grain.b*.08+.14*smoothstep(3.,50.,dist),.08,.48);
 a=mix(a,refl,wet*max(road,water*1.6));
 a+=grain.r*.155+n.r*.07+spot.z*.056;
 float light=(1.-smoothstep(2.,33.,local.x))*smoothstep(1.7,4.2,local.x)*(1.-smoothstep(.5,2.25+local.x*.28,abs(local.y)));
 if(stage<-.5)a*=vec3(.51,.56,.69);
 if(stage>.5)a=a*vec3(1.22,1.25,1.27)+.05;
 if(stage<.5)a+=vec3(.41,.44,.49)*light;
 a*=.12+.88*smoothstep(.72,1.6,length(local*vec2(.45,1.01)));
 a+=vec3(.75,.024,.002)*exp(-abs(local.x+2.42)*.96-abs(abs(local.y)-.62)*3.)*(.46+brake*.54);
 a=mix(a,(stage<-.5?vec3(.09,.12,.19):stage>.5?vec3(.77,.81,.9):vec3(.61,.62,.73)),smoothstep(160.,630.,dist));
 gl_FragColor=vec4(a,1.);
 }`,
  })
  let floor = new T.Mesh(new T.PlaneGeometry(3300, 3300).rotateX(-Math.PI / 2), m)
  scene.add(floor)
  let x = 1e5,
    z = 1e5
  return (renderer, cam, focus, reflections) => {
    if (hypot(car.x - x, car.z - z) > 74) {
      x = car.x
      z = car.z
      paint(c, x, z, 512)
      t.needsUpdate = true
      u.center.value.set(x, z)
      floor.position.set(x, 0, z)
    }
    u.autoPos.value.set(car.x, car.z, cos(car.a), sin(car.a))
    u.brake.value = +!!car.brake
    renderer.getDrawingBufferSize(u.size.value)
    u.reflectOn.value = +!!reflections
    if (reflections) {
      mirror.copy(cam)
      mirror.position.y = -cam.position.y
      mirror.lookAt(focus.x, -focus.y, focus.z)
      floor.visible = false
      renderer.setRenderTarget(rt)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      floor.visible = true
    }
  }
}
