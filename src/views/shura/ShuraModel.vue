<script setup lang="ts">
// 造型展示台:遊戲裡那一套造型(8 方向、每一格的時間照造型清單)。拖曳 = 轉身(24 個角度),放開停在最近的方向。
// 圖是 C:\Users\User\Tools\SDGen\site_shura_live 的 sheets.py 產的,一個方向一張,要看到才載。
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { asset, reduced } from './shared'

type Cell = [number, number, number, number] // 一格寬、高、腳底 x、腳底 y
type Act = { t: number[]; d: Cell[] }
const WEAPONS = [['k', '太刀'], ['o', '單手劍'], ['d', '短刀'], ['e', '空手']] as const
const ACTS = [['atk', '攻擊'], ['walk', '奔跑'], ['idle', '待機'], ['dmg', '受擊'], ['castn', '施法'], ['pick', '拾取'], ['die', '倒下']] as const
/** 走一格在畫面上的位移(遊戲點),0 = 左上,順時針 */
const STEP = [[-24, -12], [0, -24], [24, -12], [48, 0], [24, 12], [0, 24], [-24, 12], [-48, 0]] as const
const Z = 4.5, TICK = 40

const w = ref<string>('k'), act = ref<string>('atk'), dir = ref(5)
const ready = ref(false), drag = ref(false), touched = ref(false)
const cv = ref<HTMLCanvasElement | null>(null)
let meta: Record<string, Act | Cell> = {}
const imgs = new Map<string, HTMLImageElement>()
const img = (f: string) => {
  let i = imgs.get(f)
  if (!i) { i = new Image(); i.src = asset(`act/${f}.webp`); imgs.set(f, i) }
  return i.complete && i.naturalWidth ? i : null
}
const common = (a: string) => a === 'castn' || a === 'pick' || a === 'die'
const keyOf = (a: string) => `${common(a) ? 'x' : w.value}_${a}`

let ang = 0 // 0~24,一格 15 度;0 = 方向 4
const setDir = (d: number) => { dir.value = ((d % 8) + 8) % 8; ang = (((dir.value - 4 + 8) % 8) * 3) % 24; t0 = performance.now() }
const turn = (n: number) => { spin = 0; touched.value = true; setDir(dir.value + n) }
let t0 = 0, raf = 0, spin = 0, vis = false, io: IntersectionObserver | null = null
let px = 0, py = 0, last = 0
watch([w, act], () => { t0 = performance.now() })

const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.6, v: 0.02 + Math.random() * 0.05, p: Math.random() * 6.28 }))
let pat: CanvasPattern | null = null

const draw = (now: number) => {
  raf = requestAnimationFrame(draw)
  const c = cv.value
  if (!c || !vis || !ready.value) return
  const g = c.getContext('2d')
  if (!g) return
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  const k = Math.min(1.5, H / 470, W / 430) // 畫面上放大幾倍
  const fx = W / 2, fy = H * 0.72
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'

  if (spin > 0) { // 進場轉一圈
    spin -= dt * 13; ang = (ang + dt * 13) % 24
    if (spin <= 0) { spin = 0; setDir(Math.round(ang / 3) + 4) }
  }
  const moving = !drag.value && !spin && act.value === 'walk'
  if (moving) { const s = STEP[dir.value]!; px -= (s[0] * Z * k * dt) / (16 * TICK / 1000); py -= (s[1] * Z * k * dt) / (16 * TICK / 1000) }

  // 地面
  const snow = img('snow')
  if (snow) {
    pat ??= g.createPattern(snow, 'repeat')
    if (pat) {
      const z = (k * Z) / 3.5
      pat.setTransform(new DOMMatrix().translate(fx + px, fy + py).scale(z))
      g.fillStyle = pat; g.fillRect(0, 0, W, H)
    }
  } else { g.fillStyle = '#1b2230'; g.fillRect(0, 0, W, H) }
  const R = Math.max(W, H) * 0.62
  let gr = g.createRadialGradient(fx, fy - 60 * k, 20, fx, fy - 60 * k, R)
  gr.addColorStop(0, 'rgba(6,3,4,0)'); gr.addColorStop(0.35, 'rgba(6,3,4,.18)'); gr.addColorStop(1, 'rgba(6,3,4,.94)')
  g.fillStyle = gr; g.fillRect(0, 0, W, H)
  gr = g.createRadialGradient(fx, fy, 10, fx, fy, 300 * k)
  gr.addColorStop(0, 'rgba(255,40,60,.26)'); gr.addColorStop(1, 'rgba(255,30,50,0)')
  g.save(); g.globalCompositeOperation = 'screen'; g.translate(fx, fy); g.scale(1, 0.5); g.translate(-fx, -fy); g.fillStyle = gr; g.fillRect(0, fy - H * 2, W, H * 4); g.restore()

  const cell = (f: string, m: Cell, i: number, cols: number) => {
    const im = img(f)
    if (!im) return false
    const [cw, ch, ax, ay] = m
    g.drawImage(im, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch, fx - ax * k, fy - ay * k, cw * k, ch * k)
    return true
  }
  const idle = (tk: number) => {
    const a = meta[`${w.value}_idle`] as Act
    return cell(`${w.value}_idle_${dir.value}`, a.d[dir.value]!, Math.floor(tk / 4) % 12, 4)
  }
  const still = () => cell(`${w.value}_turn`, meta[`${w.value}_turn`] as Cell, Math.round(ang) % 24, 6)
  if (drag.value || spin > 0) still()
  else {
    const tk = (now - t0) / TICK, a = meta[keyOf(act.value)] as Act
    if (act.value === 'idle') { if (!idle(tk)) still() }
    else {
      const n = a.t.reduce((x, y) => x + y, 0), gap = act.value === 'walk' ? 0 : act.value === 'atk' ? 5 : 16
      let q = tk % (n + gap), i = -1
      for (let j = 0; j < a.t.length; j++) { if (q < a.t[j]!) { i = j; break } q -= a.t[j]! }
      const ok = i < 0 ? idle(tk) : cell(`${keyOf(act.value)}_${dir.value}`, a.d[dir.value]!, i, 4)
      if (!ok && !idle(tk)) still()
    }
    for (const d of [1, 7]) img(`${keyOf(act.value)}_${(dir.value + d) % 8}`) // 先載左右兩個方向
  }

  g.fillStyle = 'rgba(222,230,245,.7)'
  for (const s of flakes) {
    s.y += s.v * dt * 4; s.x += Math.sin(now / 1400 + s.p) * 0.0004
    if (moving) { const st = STEP[dir.value]!; s.x -= st[0] * dt * 0.0025; s.y -= st[1] * dt * 0.004 }
    s.x -= Math.floor(s.x); s.y -= Math.floor(s.y)
    g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 6.3); g.fill()
  }
}

let sx = 0, sa = 0
const down = (e: PointerEvent) => { spin = 0; drag.value = touched.value = true; sx = e.clientX; sa = ang; img(`${w.value}_turn`); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
const move = (e: PointerEvent) => { if (drag.value) ang = ((sa - (e.clientX - sx) / 18) % 24 + 24) % 24 }
const up = () => { if (!drag.value) return; drag.value = false; setDir(Math.round(ang / 3) + 4) }

onMounted(async () => {
  io = new IntersectionObserver(async ([e]) => {
    const first = !vis && !ready.value
    vis = !!e?.isIntersecting
    if (!vis || !first) return
    meta = await (await fetch(asset('act/sheets.json'))).json()
    img('snow'); img('k_turn'); setDir(5); ready.value = true
    if (!reduced) spin = 24
  }, { threshold: 0.05 })
  if (cv.value) io.observe(cv.value)
  raf = requestAnimationFrame(draw)
})
onUnmounted(() => { cancelAnimationFrame(raf); io?.disconnect() })
</script>

<template>
  <div class="md">
    <div class="stage" :class="{ drag }" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
      <canvas ref="cv" role="img" aria-label="修羅的遊戲造型,可以左右拖曳轉身"></canvas>
      <div class="veil" aria-hidden="true"></div>
      <button type="button" class="ar l" aria-label="往左轉" @pointerdown.stop @click="turn(1)"><svg viewBox="0 0 24 24"><path d="M15 4 L7 12 L15 20" /></svg></button>
      <button type="button" class="ar r" aria-label="往右轉" @pointerdown.stop @click="turn(-1)"><svg viewBox="0 0 24 24"><path d="M9 4 L17 12 L9 20" /></svg></button>
      <p v-if="!touched" class="tip">左右拖曳,讓她轉身</p>
    </div>
    <div class="bar">
      <div class="ws" role="group" aria-label="武器"><button v-for="[k, n] in WEAPONS" :key="k" type="button" :class="{ on: w === k }" :aria-pressed="w === k" @click="w = k">{{ n }}</button></div>
      <div class="as" role="group" aria-label="動作"><button v-for="[k, n] in ACTS" :key="k" type="button" :class="{ on: act === k }" :aria-pressed="act === k" @click="act = k">{{ n }}</button></div>
    </div>
  </div>
</template>

<style scoped>
.md { position: relative; }
.stage { position: relative; height: min(70vh, 680px); cursor: grab; touch-action: pan-y; user-select: none; background: #060304; } .stage.drag { cursor: grabbing; }
canvas { display: block; width: 100%; height: 100%; }
.veil { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to bottom, #060304, transparent 22%, transparent 78%, #060304), linear-gradient(to right, #060304, transparent 16%, transparent 84%, #060304); }
.ar { all: unset; box-sizing: border-box; cursor: pointer; position: absolute; top: 50%; width: 56px; height: 56px; margin-top: -28px; display: grid; place-items: center; border: 1px solid rgba(255, 255, 255, 0.28); background: rgba(6, 3, 4, 0.5); transition: border-color 0.2s, background 0.2s; } .ar.l { left: max(24px, calc(50% - 420px)); } .ar.r { right: max(24px, calc(50% - 420px)); }
.ar svg { width: 24px; fill: none; stroke: #fff; stroke-width: 2; } .ar:hover { border-color: #fff; background: rgba(224, 20, 47, 0.5); } .ar:focus-visible, .bar button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.tip { position: absolute; left: 0; right: 0; bottom: 34px; text-align: center; font-size: 15px; color: var(--sr-bone-60); pointer-events: none; }
.bar { position: relative; max-width: 1240px; margin: 0 auto; padding: 0 40px; display: grid; grid-template-columns: 4fr 7fr; gap: 2px 28px; }
.ws, .as { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 2px; }
.bar button { all: unset; box-sizing: border-box; cursor: pointer; height: 60px; display: grid; place-items: center; font-size: 16.5px; color: var(--sr-bone-60); background: #12070a; white-space: nowrap; transition: color 0.2s, background 0.2s; }
.bar button:hover { color: #fff; background: #1f0b10; } .bar .on { color: #fff; font-weight: 700; background: #3a0b14; box-shadow: inset 0 2px 0 var(--sr-red); }
@media (max-width: 900px) {
  .stage { height: 66vh; min-height: 420px; } .ar { width: 46px; height: 46px; } .ar.l { left: 12px; } .ar.r { right: 12px; } .tip { bottom: 16px; font-size: 14px; }
  .bar { padding: 0 20px; grid-template-columns: 1fr; gap: 10px; } .as { grid-auto-flow: row; grid-template-columns: repeat(4, 1fr); } .bar button { height: 50px; font-size: 15.5px; }
}
</style>
