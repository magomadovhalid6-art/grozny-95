let engine, level, osc, slide
export function toggle() {
  if (!engine) {
    engine = new (window.AudioContext || window.webkitAudioContext)()
    level = engine.createGain()
    level.gain.value = 0.05
    level.connect(engine.destination)
    const filter = engine.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 400
    filter.connect(level)
    osc = [1, 2.01, 0.5].map((r) => {
      let o = engine.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = 32 * r
      o.connect(filter)
      o.start()
      return o
    })
    let n = engine.createBuffer(1, engine.sampleRate, engine.sampleRate),
      d = n.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    let o = engine.createBufferSource()
    o.buffer = n
    o.loop = true
    slide = engine.createGain()
    slide.gain.value = 0
    let bp = engine.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1200
    o.connect(bp)
    bp.connect(slide)
    slide.connect(engine.destination)
    o.start()
  }
  if (toggle.on) engine.suspend()
  else engine.resume()
  return (toggle.on = !toggle.on)
}
export function updateSound(rpm, gas, slip, stop) {
  if (!toggle.on) return
  const t = engine.currentTime
  level.gain.setTargetAtTime(stop ? 0 : gas ? 0.062 : 0.026, t, 0.06)
  slide.gain.setTargetAtTime(stop ? 0 : Math.min(0.24, slip * 0.46), t, 0.07)
  osc.forEach((o, i) => o.frequency.setTargetAtTime((rpm / 30) * [1, 2.01, 0.5][i], t, 0.03))
}
