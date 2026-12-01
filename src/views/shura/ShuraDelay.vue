<script setup lang="ts">
// 跳脫原生延遲:同一串按鍵丟給兩套規則,看誰放得出來。
// 原生 = 全部技能共用一個延遲(施法動作做完才解鎖);修羅 = 每招自己的冷卻 + 兩招之間 0.3 秒(ShuraRules.GCD_MS)。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { SHURA_SKILLS } from '@/data/aegis/shura'
import { asset, reduced } from './shared'

const LEN = 6, HOLD = 2.4
/** 原生一次鎖多久:修羅施法動作(動作 18)28 拍 x 40ms */
const LOCK = 1.12
const CD: Record<string, number> = { brandblade: 1, guillotine: 2, mirage: 5, domain: 6 }
/** 開場滿魂 20 顆就按得完的一輪 */
const KEYS: [number, string][] = [[0, 'chaosblade'], [0.3, 'power'], [0.6, 'arm'], [0.9, 'brandblade'], [1.2, 'break'], [1.5, 'mirage'], [1.8, 'guillotine'], [2.1, 'brandblade'], [2.4, 'domain'], [2.7, 'cleave'], [3.1, 'brandblade'], [3.4, 'break'], [3.8, 'guillotine'], [4.1, 'brandblade'], [4.4, 'break'], [5.1, 'brandblade'], [5.8, 'guillotine']]
const BAR = ['brandblade', 'guillotine', 'break', 'mirage', 'domain', 'power', 'arm', 'chaosblade', 'cleave']
const run = (native: boolean) => { // 按下去有沒有放出來
  let free = -1
  return KEYS.map(([t, k]) => { const ok = !native || t >= free; if (ok) free = t + LOCK; return { t, k, ok } })
}
const A = run(true), B = run(false)
const name = (k: string) => SHURA_SKILLS.find((s) => s.id === k)!.name
const root = ref<HTMLElement | null>(null)
const t = ref(reduced ? LEN : 0)
let raf = 0, s0 = 0, vis = false
let io: IntersectionObserver | null = null
const tick = (now: number) => {
  raf = requestAnimationFrame(tick)
  if (!vis) { s0 = now - t.value * 1000; return }
  const q = (now - s0) / 1000
  if (q > LEN + HOLD) { s0 = now; t.value = 0 } else t.value = q
}
onMounted(() => {
  if (reduced) return
  io = new IntersectionObserver(([e]) => { vis = !!e?.isIntersecting }, { threshold: 0.25 })
  if (root.value) io.observe(root.value)
  raf = requestAnimationFrame(tick)
})
onUnmounted(() => { cancelAnimationFrame(raf); io?.disconnect() })
/** 某一格現在還剩多少冷卻(0~1)、剩幾秒 */
const cool = (native: boolean, k: string) => {
  const L = (native ? A : B).filter((x) => x.ok && x.t <= t.value && (native || x.k === k))
  const last = L[L.length - 1], cd = native ? LOCK : (CD[k] ?? 0)
  const left = last ? cd - (t.value - last.t) : 0
  return left > 0 ? { p: left / cd, s: left >= 1 ? String(Math.ceil(left)) : left.toFixed(1) } : null
}
const lit = (native: boolean, k: string) => (native ? A : B).some((x) => x.ok && x.k === k && t.value >= x.t && t.value - x.t < 0.18)
const rows = computed(() => [
  { key: 'a', native: true, title: '原生延遲', sub: '放一招,整排一起等', list: A },
  { key: 'b', native: false, title: '修羅', sub: '每一招各轉各的', list: B },
].map((r) => ({ ...r, n: r.list.filter((x) => x.ok && x.t <= t.value).length, bar: BAR.map((k) => ({ k, c: cool(r.native, k), h: lit(r.native, k) })) })))
</script>

<template>
  <div ref="root" class="dl">
    <div v-for="r in rows" :key="r.key" class="row" :class="r.key">
      <div class="tt"><b>{{ r.title }}</b><span>{{ r.sub }}</span></div>
      <div class="bar">
        <i v-for="b in r.bar" :key="b.k" :class="{ h: b.h, dim: r.native && b.c }"><img :src="asset(`icon/${b.k}.png`)" :alt="name(b.k)" /><template v-if="b.c && !r.native"><u :style="{ '--d': (1 - b.c.p) * 360 + 'deg' }"></u><em>{{ b.c.s }}</em></template></i>
      </div>
      <div class="num"><b>{{ r.n }}</b><span>招</span></div>
      <div class="tl" aria-hidden="true">
        <i v-for="x in r.list" v-show="x.t <= t" :key="x.t" :class="{ no: !x.ok }" :style="{ left: (x.t / LEN) * 100 + '%' }"><img v-if="x.ok" :src="asset(`icon/${x.k}.png`)" alt="" /></i>
        <s :style="{ left: Math.min(100, (t / LEN) * 100) + '%' }"></s>
      </div>
    </div>
    <p class="fn">同一雙手,同樣按 {{ KEYS.length }} 下,同樣 {{ LEN }} 秒。從滿魂 20 顆開始,原生以施法動作 1.1 秒計。</p>
  </div>
</template>

<style scoped>
.dl { background: #0c0608; border: 1px solid rgba(255, 255, 255, 0.12); }
.row { display: grid; grid-template-columns: 190px minmax(0, 1fr) 130px; align-items: center; gap: 20px 34px; padding: 34px 38px 30px; } .row.a { border-bottom: 1px solid rgba(255, 255, 255, 0.12); } .row.b { background: linear-gradient(100deg, rgba(224, 20, 47, 0.22), rgba(224, 20, 47, 0.05) 60%, transparent); }
.tt b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: 32px; line-height: 1.3; color: var(--sr-bone-60); } .b .tt b { color: #fff; } .tt span { font-size: 16px; color: var(--sr-bone-60); } .b .tt span { color: var(--sr-red-l); }
.bar { display: flex; gap: 4px; } .bar i { position: relative; flex: 0 0 64px; height: 64px; background: #000; overflow: hidden; outline: 1px solid #3a3034; } .bar img { display: block; width: 100%; height: 100%; image-rendering: pixelated; transition: filter 0.12s; }
.dim img { filter: brightness(0.28); } .bar .h { outline: 2px solid #fff; z-index: 1; }
.bar u { position: absolute; inset: 0; background: conic-gradient(transparent 0 var(--d), rgba(4, 4, 8, 0.74) var(--d) 360deg); } .bar em { position: absolute; inset: 0; display: grid; place-items: center; font-style: normal; font-weight: 700; font-size: 23px; color: #fff; text-shadow: 0 0 3px #000, 0 0 3px #000, 0 0 4px #000; font-variant-numeric: tabular-nums; }
.num { text-align: right; white-space: nowrap; } .num b { font-family: var(--sr-serif); font-weight: 900; font-size: 84px; line-height: 1; color: var(--sr-bone-60); font-variant-numeric: tabular-nums; } .num span { font-size: 20px; margin-left: 6px; color: var(--sr-bone-60); } .b .num b { color: #fff; text-shadow: 0 0 40px rgba(255, 40, 70, 0.9); }
.tl { grid-column: 1 / -1; position: relative; height: 38px; margin-right: 34px; border-bottom: 2px solid rgba(255, 255, 255, 0.16); } .tl i { position: absolute; bottom: 4px; width: 32px; height: 32px; } .tl img { display: block; width: 32px; height: 32px; image-rendering: pixelated; animation: pop 0.2s both; } @keyframes pop { from { transform: translateY(-12px); opacity: 0; } }
.tl .no::before { content: ''; position: absolute; left: 12px; bottom: 6px; width: 8px; height: 8px; background: #6a5558; transform: rotate(45deg); } .tl s { position: absolute; bottom: -2px; height: 14px; width: 2px; background: var(--sr-red); }
.fn { padding: 18px 38px; font-size: 15px; color: var(--sr-bone-60); border-top: 1px solid rgba(255, 255, 255, 0.12); }
@media (max-width: 1150px) {
  .row { grid-template-columns: minmax(0, 1fr) auto; gap: 14px 16px; padding: 22px 16px 20px; } .bar { grid-column: 1 / -1; grid-row: 2; gap: 2px; } .bar i { flex: 1 1 0; height: auto; aspect-ratio: 1; max-width: 64px; } .bar em { font-size: 15px; }
  .tt b { font-size: 26px; } .tt span { font-size: 15px; } .num b { font-size: 54px; } .num span { font-size: 16px; } .tl { margin-right: 20px; height: 26px; } .tl i, .tl img { width: 18px; height: 18px; } .tl .no::before { left: 6px; width: 6px; height: 6px; } .fn { padding: 14px 16px; font-size: 14px; line-height: 1.7; }
}
@media (prefers-reduced-motion: reduce) { .tl img { animation: none; } }
</style>
