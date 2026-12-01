<script setup lang="ts">
// 太刀六階:刀是用 SVG 照規格畫的(刀身弧度、刃文、鍔、柄卷、紅穗),顏色照遊戲裡每一階的圖示。
import { computed, ref } from 'vue'
import { SHURA_KATANAS } from '@/data/aegis/shura'
import { asset, reduced } from './shared'

const i = ref(5)
const k = computed(() => SHURA_KATANAS[i.value]!)

type P = [number, number]
// 中心線:柄 x 60~300、刀身 300~1140,刀身往上翹(反り)
const mid = (x: number): P => {
  if (x < 300) { const s = (300 - x) / 240; return [x, 190 + 6 * s * s] }
  const t = (x - 300) / 840
  return [x, 190 - 118 * Math.pow(t, 1.85)]
}
const nrm = (x: number): P => { const a = mid(x - 1), b = mid(x + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
/** 中心線往刃側(正)/ 背側(負)偏 d */
const off = (x: number, d: number): P => { const m = mid(x), n = nrm(x); return [m[0] + n[0] * d, m[1] + n[1] * d] }
const f = (p: P) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, j) => a + ((b - a) * j) / n)
const w = (x: number) => 15 - 4.5 * ((x - 300) / 840)
const X0 = 316, XK = 1078, XT = 1140
const back = range(X0, XT, 44).map((x) => off(x, -w(x)))
const tip = off(XT, -w(XT))
const edge = range(XK, X0, 40).map((x) => off(x, w(x)))
const kis = range(XT, XK, 10).map((x) => { const t = (x - XK) / (XT - XK); return off(x, w(x) - 2 * w(x) * Math.pow(t, 2.1)) })
const blade = `M${back.map(f).join(' L')} L${f(tip)} L${kis.map(f).join(' L')} L${edge.map(f).join(' L')} Z`
const spine = `M${back.map(f).join(' L')} L${range(XT - 8, X0, 40).map((x) => f(off(x, -w(x) * 0.45))).join(' L')} Z`
const shinogi = `M${range(X0, XK + 20, 40).map((x) => f(off(x, -w(x) * 0.42))).join(' L')}`
const hamon = `M${range(X0, XK + 34, 120).map((x) => f(off(x, w(x) * 0.36 + 2.4 * Math.sin(x / 11) + 1.3 * Math.sin(x / 4.7)))).join(' L')} L${edge.map(f).join(' L')} Z`
const edgeLine = `M${kis.slice().reverse().map(f).join(' L')}`
const edge2 = `M${edge.map(f).join(' L')}`
const yok = `M${f(off(XK, -w(XK) * 0.42))} L${f(off(XK - 5, w(XK)))}`
const habaki = `M${f(off(300, -16))} L${f(off(330, -15.4))} L${f(off(330, 15.4))} L${f(off(300, 16))} Z`
const gripPath = `M${range(62, 292, 20).map((x) => f(off(x, -13.5))).join(' L')} L${range(292, 62, 20).map((x) => f(off(x, 13.5))).join(' L')} Z`
const cap = `M${f(off(50, -15))} L${f(off(70, -14.5))} L${f(off(70, 14.5))} L${f(off(50, 15))} Z`
const wraps = range(78, 270, 8).map((x) => [`M${f(off(x, -13.5))} L${f(off(x + 24, 13.5))}`, `M${f(off(x, 13.5))} L${f(off(x + 24, -13.5))}`]).flat()
const studs = range(90, 282, 8).map((x) => mid(x))
const gc = mid(296)
const bars = computed(() => [
  { n: '小型傷害', v: String(k.value.small), p: k.value.small / 31 },
  { n: '大型傷害', v: String(k.value.large), p: k.value.large / 31 },
  { n: '命中', v: `+${k.value.hit}`, p: k.value.hit / 13 },
  { n: '額外傷害', v: `+${k.value.dmg}`, p: k.value.dmg / 17 },
])
</script>

<template>
  <div class="kt" :style="{ '--g': k.c.glow }">
    <div class="show">
      <svg viewBox="0 20 1200 330" role="img" :aria-label="k.name">
        <defs>
          <linearGradient id="kb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d737f" /><stop offset=".45" stop-color="#c9ced8" /><stop offset=".62" stop-color="#f4f6fa" /><stop offset="1" stop-color="#aeb5c2" /></linearGradient>
          <linearGradient id="ks" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0" /><stop offset=".5" stop-color="#fff" stop-opacity=".95" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>
          <clipPath id="kc"><path :d="blade" /></clipPath>
          <filter id="kg" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="16" /></filter>
        </defs>
        <path :d="blade" :fill="k.c.glow" filter="url(#kg)" class="aura" />
        <path v-if="i >= 2" :d="edge2" fill="none" :stroke="k.c.glow" stroke-width="18" filter="url(#kg)" class="aura b" />
        <path :d="blade" fill="url(#kb)" />
        <path :d="spine" :fill="k.c.spine" opacity=".85" />
        <path :d="hamon" fill="#fff" opacity=".78" />
        <path :d="shinogi" fill="none" stroke="#3d424d" stroke-width="1.2" opacity=".7" />
        <path :d="yok" fill="none" stroke="#5c6370" stroke-width="1.2" opacity=".7" />
        <path :d="edge2" fill="none" stroke="#fff" stroke-width="1.6" /><path :d="edgeLine" fill="none" stroke="#fff" stroke-width="1.6" />
        <g clip-path="url(#kc)"><rect :key="i" x="-260" y="0" width="240" height="330" fill="url(#ks)" class="glint" /></g>
        <path :d="habaki" :fill="k.c.guard" />
        <path :d="gripPath" :fill="k.c.grip" />
        <circle v-for="(s, j) in studs" :key="j" :cx="s[0]" :cy="s[1]" r="3" :fill="k.c.guard" opacity=".8" />
        <path v-for="(d, j) in wraps" :key="'w' + j" :d="d" :stroke="k.c.wrap" stroke-width="7.5" fill="none" />
        <path :d="cap" :fill="k.c.guard" />
        <ellipse :cx="gc[0]" :cy="gc[1]" rx="9" :ry="38 + i * 2.4" :fill="k.c.guard" /><ellipse :cx="gc[0] + 2" :cy="gc[1]" rx="4" :ry="30 + i * 2.2" fill="#000" opacity=".28" />
        <g class="tassel" :style="{ '--r': `rgb(${90 + i * 33}, ${34 - i * 3}, ${44 - i * 2})` }">
          <path d="M54 197 C 30 214, 26 236, 34 258" fill="none" stroke="var(--r)" stroke-width="4" />
          <circle cx="34" cy="261" r="7" fill="var(--r)" />
          <path d="M27 264 C 22 300, 20 322, 24 344 L 30 322 L 33 348 L 37 322 L 42 345 C 48 320, 45 296, 41 264 Z" fill="var(--r)" />
        </g>
      </svg>
      <div class="nm"><h3>{{ k.name }}</h3><p>{{ k.line }}</p></div>
    </div>

    <div class="tabs" role="tablist" aria-label="太刀">
      <button v-for="(x, j) in SHURA_KATANAS" :key="x.name" type="button" role="tab" :aria-selected="j === i" :class="{ on: j === i }" @click="i = j">
        <i :style="{ background: j < 2 ? x.c.guard : x.c.spine }"></i>{{ x.name }}
      </button>
    </div>

    <div class="nums">
      <div class="big"><b>{{ k.ignore }}<small>%</small></b><span>無視迴避機率</span><p>揮一刀骰一次,中了就無視目標的一切迴避:一般迴避、娃娃閃避、暗影閃避都躲不掉。</p><p v-if="k.perk" class="perk">{{ k.perk }}</p><p v-if="k.from" class="perk f">{{ k.from }}</p></div>
      <ul>
        <li v-for="b in bars" :key="b.n"><span>{{ b.n }}</span><i><em :style="{ width: b.p * 100 + '%' }"></em></i><b>{{ b.v }}</b></li>
        <li v-if="k.str"><span>力量</span><i><em style="width: 100%"></em></i><b>+{{ k.str }}</b></li>
      </ul>
    </div>

    <div v-if="k.proc" class="proc" :key="k.proc.clip">
      <video :src="asset(`clip/${k.proc.clip}.mp4`)" :poster="asset(`clip/${k.proc.clip}.jpg`)" :autoplay="!reduced" :controls="reduced" muted loop playsinline preload="metadata" :aria-label="k.proc.name"></video>
      <div><span>{{ k.name }}的武器魔法</span><h4>{{ k.proc.name }}</h4><p>{{ k.proc.line }}</p><p class="pc">揮刀 <b>{{ k.proc.pct }}%</b> 發動,傷害看力量,不看對方的抗魔。</p></div>
    </div>
  </div>
</template>

<style scoped>
.show { position: relative; }
svg { display: block; width: 100%; height: auto; overflow: visible; }
.aura { animation: au 3.4s ease-in-out infinite alternate; } .aura.b { animation-delay: -1.7s; }
@keyframes au { from { opacity: 0.5; } to { opacity: 1; } }
.aura, .blade, svg path { transition: fill 0.4s, stroke 0.4s; }
.glint { animation: gl 1.5s 0.15s cubic-bezier(0.3, 0, 0.2, 1) both; }
@keyframes gl { to { transform: translateX(1700px); } }
.tassel { transform-origin: 54px 197px; animation: sw 4.2s ease-in-out infinite alternate; }
@keyframes sw { from { transform: rotate(-5deg); } to { transform: rotate(7deg); } }
.nm { position: absolute; right: 0; bottom: 4%; text-align: right; }
.nm h3 { font-family: var(--sr-serif); font-weight: 900; font-size: clamp(26px, 4vw, 54px); line-height: 1.2; color: #fff; }
.nm p { font-size: 16px; color: var(--sr-bone-60); margin-top: 6px; }
.tabs { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1px; margin-top: 26px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.12); }
.tabs button { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; height: 58px; background: #0b0809; font-size: 15px; color: var(--sr-bone-60); transition: color 0.2s, background 0.2s; white-space: nowrap; }
.tabs i { width: 4px; height: 20px; transform: skewX(-18deg); }
.tabs button:hover { color: #fff; } .tabs .on { background: #2a0a10; color: #fff; box-shadow: inset 0 -2px 0 var(--sr-red); }
.tabs button:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
.nums { display: grid; grid-template-columns: 1fr 1.2fr; gap: 56px; align-items: center; padding-top: 40px; }
.big b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: clamp(64px, 9vw, 120px); line-height: 1; color: #fff; text-shadow: 0 0 46px var(--g); font-variant-numeric: tabular-nums; transition: text-shadow 0.4s; } .big small { font-size: 0.42em; font-weight: 900; margin-left: 4px; }
.big span { display: block; margin: 10px 0 12px; font-size: 17px; color: var(--sr-red-l); font-weight: 700; } .big p { font-size: 15.5px; line-height: 1.8; color: var(--sr-bone-60); max-width: 40ch; }
.big .perk { margin-top: 14px; color: #ffb35c; font-weight: 700; } .big .perk.f { color: var(--sr-bone); font-weight: 400; }
.nums ul { list-style: none; margin: 0; padding: 0; }
.nums li { display: grid; grid-template-columns: 84px 1fr 52px; align-items: center; gap: 16px; height: 48px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); font-size: 15.5px; color: var(--sr-bone-60); }
.nums li i { height: 4px; background: rgba(255, 255, 255, 0.1); } .nums li em { display: block; height: 100%; background: linear-gradient(90deg, #7d0a1a, #ff3048); transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
.nums li b { text-align: right; color: #fff; font-weight: 700; font-size: 18px; font-variant-numeric: tabular-nums; }
.proc { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); align-items: center; gap: 48px; margin-top: 64px; } .proc video { display: block; width: 100%; aspect-ratio: 5 / 3; object-fit: cover; box-shadow: 0 30px 90px -30px #000, 0 0 80px -24px var(--g); }
.proc span { font-size: 16px; color: var(--sr-bone-60); } .proc h4 { font-family: var(--sr-serif); font-weight: 900; font-size: clamp(34px, 4.6vw, 64px); line-height: 1.25; color: #fff; text-shadow: 0 0 40px var(--g); margin: 4px 0 12px; } .proc p { font-size: 17px; line-height: 1.85; color: var(--sr-bone); } .proc .pc { margin-top: 10px; color: var(--sr-bone-60); } .proc .pc b { color: #fff; font-size: 24px; margin: 0 2px; }
@media (max-width: 800px) {
  .proc { grid-template-columns: 1fr; gap: 20px; margin-top: 40px; }
  .nm { position: static; text-align: left; margin-top: 12px; }
  .tabs { grid-template-columns: repeat(3, 1fr); } .tabs button { height: 50px; font-size: 14.5px; }
  .nums { grid-template-columns: 1fr; gap: 26px; padding-top: 30px; }
}
@media (prefers-reduced-motion: reduce) { .aura, .glint, .tassel { animation: none; } }
</style>
