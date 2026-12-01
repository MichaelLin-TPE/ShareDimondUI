<script setup lang="ts">
// 造型展示台:玩家客戶端裡的 .spr 原圖(含影子),8 方向、每一格的時間照造型清單,2 倍整數放大、不補點。拖曳 / 箭頭 = 轉方向。
// 圖是 SDGen/site_shura_ig 的 sheets.py 產的:一組武器 x 動作一張(列 = 方向,欄 = 格),要看到才載。
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { asset } from './shared'

type Sheet = { t: number[]; w: number; h: number; x: number; y: number }
const WEAPONS = [['k', '太刀'], ['o', '單手劍'], ['d', '匕首'], ['w', '弓'], ['e', '空手']] as const
const ACTS = [['atk', '攻擊'], ['walk', '奔跑'], ['idle', '待機'], ['dmg', '受擊'], ['castn', '施法'], ['pick', '拾取'], ['die', '倒下']] as const
/** 走一格在畫面上的位移(遊戲點),0 = 左上,順時針 */
const STEP = [[-24, -12], [0, -24], [24, -12], [48, 0], [24, 12], [0, 24], [-24, 12], [-48, 0]] as const
const Z = 2, TICK = 40

const w = ref<string>('k'), act = ref<string>('atk'), dir = ref(4)
const touched = ref(false)
const cv = ref<HTMLCanvasElement | null>(null)
let meta: Record<string, Sheet> | null = null
const imgs = new Map<string, HTMLImageElement>()
const img = (f: string) => {
  let i = imgs.get(f)
  if (!i) { i = new Image(); i.src = asset(`act/${f}.webp`); imgs.set(f, i) }
  return i.complete && i.naturalWidth ? i : null
}
const common = (a: string) => a === 'castn' || a === 'pick' || a === 'die'
const keyOf = (a: string) => `${common(a) ? 'x' : w.value}_${a}`
const turn = (n: number) => { touched.value = true; dir.value = (dir.value + n + 8) % 8 }
let t0 = 0, raf = 0, vis = false, io: IntersectionObserver | null = null
let px = 0, py = 0, last = 0
watch([w, act], () => { t0 = performance.now(); px = py = 0 })

const draw = (now: number) => {
  raf = requestAnimationFrame(draw)
  const c = cv.value
  if (!c || !vis || !meta) return
  const g = c.getContext('2d')
  if (!g) return
  // 畫布 = 遊戲點,CSS 放大 2 倍(image-rendering: pixelated)
  const W = Math.round(c.clientWidth / Z), H = Math.round(c.clientHeight / Z)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const dt = Math.min(0.1, (now - last) / 1000); last = now
  const fx = W >> 1, fy = Math.round(H * 0.6)
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
  const hall = img('hall')
  if (hall) g.drawImage(hall, fx - 420, fy - 240)
  if (act.value === 'walk') { // 跑出畫面就從對面跑回來;一步 16 拍走一格
    const s = STEP[dir.value]!, k = dt / ((16 * TICK) / 1000)
    px += s[0] * k; py += s[1] * k
    const mx = W / 2 + 50, top = -fy - 10, bot = H - fy + 70
    if (px > mx) px = -mx; else if (px < -mx) px = mx
    if (py > bot) py = top; else if (py < top) py = bot
  }
  const cell = (a: string, i: number) => {
    const m = meta![keyOf(a)], im = img(keyOf(a))
    if (!m || !im) return false
    g.drawImage(im, i * m.w, dir.value * m.h, m.w, m.h, Math.round(fx + px) - m.x, Math.round(fy + py) - m.y, m.w, m.h)
    return true
  }
  const at = (a: string, gap: number) => {
    const m = meta![keyOf(a)]!, n = m.t.reduce((x, y) => x + y, 0)
    let q = ((now - t0) / TICK) % (n + gap)
    for (let j = 0; j < m.t.length; j++) { if (q < m.t[j]!) return j; q -= m.t[j]! }
    return -1
  }
  const i = at(act.value, act.value === 'walk' || act.value === 'idle' ? 0 : act.value === 'atk' ? 6 : 18)
  if (i < 0 || !cell(act.value, i)) cell('idle', Math.max(0, at('idle', 0)))
}

let sx = 0, drag = false, sd = 0
const down = (e: PointerEvent) => { drag = true; sx = e.clientX; sd = dir.value; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
const move = (e: PointerEvent) => { if (!drag) return; const n = Math.round((e.clientX - sx) / 46); if (n) touched.value = true; dir.value = (((sd - n) % 8) + 8) % 8 }
const up = () => { drag = false }

onMounted(() => {
  io = new IntersectionObserver(async ([e]) => {
    vis = !!e?.isIntersecting
    if (!vis || meta) return
    meta = await (await fetch(asset('act/sheets.json'))).json()
    t0 = performance.now()
  }, { threshold: 0.05 })
  if (cv.value) io.observe(cv.value)
  raf = requestAnimationFrame(draw)
})
onUnmounted(() => { cancelAnimationFrame(raf); io?.disconnect() })
</script>

<template>
  <div class="md">
    <div class="stage" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
      <canvas ref="cv" role="img" aria-label="修羅的遊戲造型,可以左右拖曳換方向"></canvas>
      <button type="button" class="ar l" aria-label="往左轉" @pointerdown.stop @click="turn(1)"><svg viewBox="0 0 24 24"><path d="M15 4 L7 12 L15 20" /></svg></button>
      <button type="button" class="ar r" aria-label="往右轉" @pointerdown.stop @click="turn(-1)"><svg viewBox="0 0 24 24"><path d="M9 4 L17 12 L9 20" /></svg></button>
      <p v-if="!touched" class="tip">左右拖曳,換方向</p>
    </div>
    <div class="side">
      <h3>武器</h3>
      <div class="bt ws" role="group" aria-label="武器"><button v-for="[k, n] in WEAPONS" :key="k" type="button" :class="{ on: w === k }" :aria-pressed="w === k" @click="w = k">{{ n }}</button></div>
      <h3>動作</h3>
      <div class="bt as" role="group" aria-label="動作"><button v-for="[k, n] in ACTS" :key="k" type="button" :class="{ on: act === k }" :aria-pressed="act === k" @click="act = k">{{ n }}</button></div>
    </div>
  </div>
</template>

<style scoped>
.md { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 2px; }
.stage { position: relative; min-height: 520px; cursor: grab; touch-action: pan-y; user-select: none; background: #000; overflow: hidden; } .stage:active { cursor: grabbing; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
.ar { all: unset; box-sizing: border-box; cursor: pointer; position: absolute; top: 50%; width: 52px; height: 52px; margin-top: -26px; display: grid; place-items: center; border: 1px solid rgba(255, 255, 255, 0.4); background: rgba(6, 3, 4, 0.66); transition: border-color 0.2s, background 0.2s; } .ar.l { left: 20px; } .ar.r { right: 20px; }
.ar svg { width: 24px; fill: none; stroke: #fff; stroke-width: 2; } .ar:hover { border-color: #fff; background: rgba(224, 20, 47, 0.75); } .ar:focus-visible, .bt button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.tip { position: absolute; left: 0; right: 0; bottom: 18px; text-align: center; font-size: 15px; color: #fff; text-shadow: 0 1px 6px #000, 0 0 12px #000; pointer-events: none; }
.side { background: #12070a; padding: 34px 28px; display: flex; flex-direction: column; justify-content: center; } .side h3 { font-size: 15px; font-weight: 500; color: var(--sr-bone-60); margin: 0 0 12px; }
.bt { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; } .ws { margin-bottom: 30px; }
.bt button { all: unset; box-sizing: border-box; cursor: pointer; height: 50px; display: grid; place-items: center; font-size: 16px; color: var(--sr-bone-60); background: #1d0c11; white-space: nowrap; transition: color 0.2s, background 0.2s; }
.bt button:hover { color: #fff; background: #2a1017; } .bt .on { color: #fff; font-weight: 700; background: #56101e; }
@media (min-width: 901px) { .bt button:last-child { grid-column: 1 / -1; } }
@media (max-width: 900px) {
  .md { grid-template-columns: 1fr; } .stage { min-height: 0; height: 380px; } .ar { width: 44px; height: 44px; } .ar.l { left: 10px; } .ar.r { right: 10px; } .tip { font-size: 14px; bottom: 12px; }
  .side { padding: 20px 16px; } .ws { grid-template-columns: repeat(5, 1fr); margin-bottom: 18px; } .as { grid-template-columns: repeat(4, 1fr); } .bt button { font-size: 15px; height: 46px; }
}
</style>
