<script setup lang="ts">
// 預約首屏的動態主視覺:一張靜態圖 + 權重圖(R 披風 / G 火光 / B 霧),用 WebGL 讓披風飄、遠方火光閃、山谷霧流動、劍光脈動,
// 上面再疊一層 2D 餘燼粒子。不支援 WebGL、或使用者設定「減少動態」時就只顯示靜態圖。
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  src: string
  flow: string
  /** 劍身起點、劍尖(0~1 圖片座標) */
  sword: [number, number, number, number]
  /** 跟 object-position 一樣:畫面裁切時對齊圖片的哪裡(0~1) */
  focus?: [number, number]
}>()

const wrap = ref<HTMLDivElement | null>(null)
const gl$ = ref<HTMLCanvasElement | null>(null)
const fx$ = ref<HTMLCanvasElement | null>(null)
const live = ref(false)

const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(p, 0.0, 1.0); }`
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D img, flow;
uniform vec2 sc, of;          // 畫面座標 -> 圖片座標(cover 裁切)
uniform float t;
uniform vec4 sw;              // 劍:起點 xy、劍尖 zw(圖片 px)
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++){ s += a * n(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
void main(){
  vec2 u = v * sc + of;
  vec3 f = texture2D(flow, u).rgb;
  // 披風:往左後方飄的波 + 一點亂流
  float cw = f.r;
  vec2 d = vec2((fbm(u * vec2(5.0, 8.0) + vec2(-t * 0.35, t * 0.1)) - 0.5) * 0.02 + sin(u.y * 26.0 - t * 1.7) * 0.0035,
                (fbm(u * 7.0 - t * 0.22) - 0.5) * 0.007) * cw;
  vec3 c = texture2D(img, u + d).rgb;
  // 布料被風吹出的明暗
  c *= 1.0 + cw * (sin(u.y * 26.0 - t * 1.7 + u.x * 9.0) * 0.06);
  // 遠方火光閃爍
  float fl = fbm(u * vec2(42.0, 26.0) + vec2(0.0, t * 1.3)) * 0.75 + 0.25 * sin(t * 3.1 + u.x * 40.0);
  c += c * f.g * (fl * 1.2 - 0.42) + vec3(1.0, 0.45, 0.12) * f.g * fl * 0.18;
  // 山谷霧
  float m = fbm(u * vec2(2.4, 6.0) + vec2(t * 0.02, 0.0)) * 0.6 + fbm(u * vec2(5.0, 11.0) - vec2(t * 0.035, t * 0.004)) * 0.4;
  float fo = smoothstep(0.38, 0.8, m) * f.b;
  c = mix(c, vec3(0.66, 0.55, 0.53), fo * 0.4);
  // 劍光:呼吸 + 一道光從劍根掃到劍尖
  vec2 P = u * vec2(1920.0, 1080.0), A = sw.xy, B = sw.zw, ab = B - A;
  float s = clamp(dot(P - A, ab) / dot(ab, ab), 0.0, 1.0);
  float dist = length(P - A - ab * s);
  float pulse = 0.65 + 0.35 * sin(t * 1.6);
  float sweep = exp(-pow((s - fract(t * 0.22) * 1.4 + 0.2) * 7.0, 2.0)) * exp(-dist / 7.0);
  c += vec3(1.0, 0.66, 0.3) * ((exp(-dist / 16.0) * 0.32 + exp(-dist / 70.0) * 0.12) * pulse + sweep * 0.9);
  gl_FragColor = vec4(c, 1.0);
}`

let raf = 0
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let visible = true
let cleanup: (() => void) | null = null

function load(url: string) {
  return new Promise<HTMLImageElement>((ok, bad) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = bad
    im.src = url
  })
}

async function start() {
  const cv = gl$.value!, fx = fx$.value!, box = wrap.value!
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false })
  if (!gl) return
  const [im, fm] = await Promise.all([load(props.src), load(props.flow)]).catch(() => [null, null])
  if (!im || !fm) return

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const pg = gl.createProgram()!
  gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS))
  gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS))
  gl.linkProgram(pg)
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) return
  gl.useProgram(pg)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const ap = gl.getAttribLocation(pg, 'p')
  gl.enableVertexAttribArray(ap)
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0)
  const tex = (unit: number, el: HTMLImageElement, name: string) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(pg, name), unit)
  }
  tex(0, im, 'img')
  tex(1, fm, 'flow')
  const uSc = gl.getUniformLocation(pg, 'sc'), uOf = gl.getUniformLocation(pg, 'of'), uT = gl.getUniformLocation(pg, 't')
  const [sx, sy, tx, ty] = props.sword
  gl.uniform4f(gl.getUniformLocation(pg, 'sw'), sx * 1920, sy * 1080, tx * 1920, ty * 1080)

  // ---- 餘燼粒子 ----
  const cx = fx.getContext('2d')!
  type P = { x: number; y: number; r: number; vy: number; ph: number; a: number }
  let ps: P[] = []
  let W = 0, H = 0
  const spawn = (p: P, any: boolean) => {
    p.x = Math.random() * W
    p.y = any ? Math.random() * H : H + 10
    p.r = (Math.random() < 0.8 ? 0.8 + Math.random() * 1.2 : 2 + Math.random() * 1.6) * (W > 900 ? 1 : 0.8)
    p.vy = 12 + Math.random() * 34
    p.ph = Math.random() * 6.28
    p.a = 0.35 + Math.random() * 0.65
  }

  function resize() {
    const r = box.getBoundingClientRect()
    // 畫布像素上限約 1600x900,手機/高 DPI 不會太吃效能
    const k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt((1600 * 900) / Math.max(1, r.width * r.height)))
    cv.width = Math.round(r.width * k)
    cv.height = Math.round(r.height * k)
    gl!.viewport(0, 0, cv.width, cv.height)
    // object-fit: cover + object-position(focus)
    const ia = 1920 / 1080, va = r.width / r.height
    const [fx0, fy0] = props.focus ?? [0.5, 0.5]
    let scx = 1, scy = 1
    if (va > ia) scy = ia / va
    else scx = va / ia
    gl!.uniform2f(uSc, scx, scy)
    gl!.uniform2f(uOf, (1 - scx) * fx0, (1 - scy) * fy0)
    W = r.width
    H = r.height
    const dk = Math.min(window.devicePixelRatio || 1, 2)
    fx.width = Math.round(W * dk)
    fx.height = Math.round(H * dk)
    cx.setTransform(dk, 0, 0, dk, 0, 0)
    const N = W > 900 ? 70 : 34
    ps = Array.from({ length: N }, () => {
      const p = { x: 0, y: 0, r: 0, vy: 0, ph: 0, a: 0 }
      spawn(p, true)
      return p
    })
  }
  resize()
  ro = new ResizeObserver(resize)
  ro.observe(box)

  const t0 = performance.now()
  let last = t0
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible || document.hidden) { last = now; return }
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000)
    last = now
    gl!.uniform1f(uT, t)
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4)
    cx.clearRect(0, 0, W, H)
    cx.globalCompositeOperation = 'lighter'
    for (const p of ps) {
      p.y -= p.vy * dt
      p.x += Math.sin(t * 0.9 + p.ph) * 0.35 + 0.18
      if (p.y < -10 || p.x > W + 10) spawn(p, false)
      const fade = Math.min(1, p.y / (H * 0.35)) * p.a * (0.7 + 0.3 * Math.sin(t * 3 + p.ph))
      const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
      g.addColorStop(0, `rgba(255,214,150,${fade})`)
      g.addColorStop(0.25, `rgba(255,150,60,${fade * 0.7})`)
      g.addColorStop(1, 'rgba(255,110,30,0)')
      cx.fillStyle = g
      cx.beginPath()
      cx.arc(p.x, p.y, p.r * 4, 0, 6.283)
      cx.fill()
    }
  }
  raf = requestAnimationFrame((n) => {
    frame(n)
    live.value = true
  })
  io = new IntersectionObserver((en) => (visible = en[0]?.isIntersecting ?? true))
  io.observe(box)
  cleanup = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
}

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  start().catch(() => {})
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
  cleanup?.()
})
</script>

<template>
  <div ref="wrap" class="hm" :style="{ '--fx': (focus?.[0] ?? 0.5) * 100 + '%', '--fy': (focus?.[1] ?? 0.5) * 100 + '%' }">
    <div class="kb">
      <img :src="src" alt="" />
      <canvas ref="gl$" class="gl" :class="{ on: live }"></canvas>
    </div>
    <canvas ref="fx$" class="fx"></canvas>
  </div>
</template>

<style scoped>
.hm { position: absolute; inset: 0; overflow: hidden; }
/* 很慢的推近,像鏡頭往前推 */
.kb { position: absolute; inset: 0; transform-origin: var(--fx) 60%; animation: kb 38s ease-in-out infinite alternate; }
@keyframes kb { from { transform: scale(1); } to { transform: scale(1.07); } }
.kb img, .gl { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: var(--fx) var(--fy); }
.gl { opacity: 0; transition: opacity 0.8s; }
.gl.on { opacity: 1; }
.fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .kb { animation: none; } }
</style>
