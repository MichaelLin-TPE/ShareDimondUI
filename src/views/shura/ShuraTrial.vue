<script setup lang="ts">
// 試刀:在網頁上玩一次修羅的「靈魂 / 烙印」循環。機率、消耗、倍率、冷卻照 ShuraRules;傷害用「普通攻擊 = 100」示意。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { SHURA_SKILLS } from '@/data/aegis/shura'
import { asset } from './shared'

const HP = 2400
const SOUL_MAX = 10, BRAND_MAX = 5, BRAND_MS = 8000
const souls = ref(0)
const brand = ref(0)
const brandUntil = ref(0)
const hp = ref(HP)
const me = ref(55)
const kills = ref(0)
const bound = ref(0)
const now = ref(Date.now())
const cdUntil = ref<Record<string, number>>({})
const log = ref<{ id: number; t: string; k: string }[]>([])
const pops = ref<{ id: number; t: string; crit: boolean; x: number }[]>([])
const shake = ref(0)
const scene = ref('')
let uid = 0
let timer: ReturnType<typeof setInterval> | undefined

const say = (t: string, k = '') => { log.value = [{ id: ++uid, t, k }, ...log.value].slice(0, 5) }
const layers = computed(() => (now.value < brandUntil.value ? brand.value : 0))
const brandLeft = computed(() => (layers.value ? Math.ceil((brandUntil.value - now.value) / 1000) : 0))
const hpPct = computed(() => Math.max(0, (hp.value / HP) * 100))
const isBound = computed(() => now.value < bound.value)

const soul = (d: number) => { souls.value = Math.max(0, Math.min(SOUL_MAX, souls.value + d)) }
const addBrand = () => { brand.value = Math.min(BRAND_MAX, layers.value + 1); brandUntil.value = Date.now() + BRAND_MS; now.value = Date.now() }
const roll = (pct: number) => Math.random() * 100 < pct

// 動畫 webp 每次都要從第一格播:先抓成 blob,每放一次給一個新的網址
const blobs = new Map<string, Blob>()
let url = ''
const play = async (fx: string) => {
  try {
    let b = blobs.get(fx)
    if (!b) { b = await (await fetch(asset(`fx/${fx}.webp`))).blob(); blobs.set(fx, b) }
    const old = url
    url = URL.createObjectURL(b)
    scene.value = url
    if (old) setTimeout(() => URL.revokeObjectURL(old), 1500)
  } catch { /* 抓不到動畫不影響試刀 */ }
}
const hit = (mult: number, crit = false) => {
  const d = Math.round(100 * mult * (0.92 + Math.random() * 0.16))
  hp.value -= d
  const id = ++uid
  pops.value = [...pops.value.slice(-5), { id, t: String(d), crit, x: 50 + (Math.random() - 0.5) * 26 }]
  setTimeout(() => { pops.value = pops.value.filter((p) => p.id !== id) }, 900)
  shake.value++
  if (hp.value <= 0) {
    kills.value++
    say(`擊倒!第 ${kills.value} 名`, 'r')
    hp.value = HP
    bound.value = 0
    me.value = 55
  }
  return d
}
const bindIt = () => { const s = 1 + Math.floor(Math.random() * 4); bound.value = Date.now() + s * 1000; return s }

interface Act { id: string; name: string; key: string; sub: string; kind: 'r' | 'v' | '' }
const ACTS: Act[] = [
  { id: 'atk', name: '揮刀', key: '1', sub: '10% 烙印、20% 靈魂', kind: '' },
  { id: 'brandblade', name: '烙印之刃', key: '2', sub: '+1 烙印', kind: 'r' },
  { id: 'guillotine', name: '斷頭台', key: '3', sub: '烙印 −1', kind: 'r' },
  { id: 'mirage', name: '渾沌蜃景', key: '4', sub: '血越少越痛', kind: '' },
  { id: 'break', name: '靈魂破壞', key: '5', sub: '靈魂 −2', kind: 'v' },
  { id: 'domain', name: '渾沌領域', key: '6', sub: '靈魂 −3', kind: 'v' },
  { id: 'burn', name: '靈魂灼燒', key: '7', sub: '燒光回血', kind: 'v' },
]
const CD: Record<string, number> = { brandblade: 3, mirage: 5, domain: 6 }
const cdLeft = (id: string) => Math.max(0, (cdUntil.value[id] ?? 0) - now.value)
const why = (id: string) => {
  if (cdLeft(id) > 0) return '冷卻中'
  if (id === 'guillotine' && layers.value < 1) return '沒有烙印'
  if (id === 'break' && souls.value < 2) return '靈魂不夠(要 2 顆)'
  if (id === 'domain' && souls.value < 3) return '靈魂不夠(要 3 顆)'
  if (id === 'burn' && souls.value < 1) return '沒有靈魂'
  return ''
}
const act = (id: string) => {
  now.value = Date.now()
  const no = why(id)
  if (no) { say(no); return }
  if (CD[id]) cdUntil.value = { ...cdUntil.value, [id]: now.value + CD[id]! * 1000 }
  if (id === 'atk') {
    const mk = roll(10)
    const d = hit(mk ? 2 : 1, mk)
    let fx = ''
    if (mk) { addBrand(); fx = 'mark'; say(`印記!${d} 傷害,烙印 ${layers.value} 層`, 'r') }
    if (roll(20)) { soul(1); fx = fx || 'reap'; say(`靈魂收割,靈魂 ${souls.value}/10`, 'v') }
    else if (!mk) say(`揮刀 ${d}`)
    play(fx || 'cleave')
  } else if (id === 'brandblade') {
    const d = hit(1.5); addBrand(); play('brandblade'); say(`烙印之刃 ${d},烙印 ${layers.value} 層`, 'r')
  } else if (id === 'guillotine') {
    brand.value = layers.value - 1
    const d = hit(2.4, true), s = bindIt(); play('guillotine'); say(`斷頭台 ${d},定身 ${s} 秒`, 'r')
  } else if (id === 'mirage') {
    const m = Math.min(2.5, 1.5 + 0.1 * Math.floor((100 - hpPct.value) / 10))
    const d = hit(m, m > 2); play('mirage'); say(`渾沌蜃景 ${d}(${m.toFixed(1)} 倍)`)
  } else if (id === 'break') {
    soul(-2); const d = hit(1.8); play('break'); say(`靈魂破壞 ${d}`, 'v')
  } else if (id === 'domain') {
    soul(-3); const s = bindIt(); play('domain'); say(`渾沌領域,定身 ${s} 秒`, 'v')
  } else {
    const h = souls.value * 3
    me.value = Math.min(100, me.value + h); souls.value = 0; play('burn'); say(`靈魂灼燒,回復 ${h}% 體力`, 'v')
  }
}

const box = ref<HTMLElement | null>(null)
const onKey = (e: KeyboardEvent) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  const r = box.value?.getBoundingClientRect()
  if (!r || r.bottom < 120 || r.top > window.innerHeight - 120) return // 看得到試刀區才收按鍵
  const a = ACTS.find((x) => x.key === e.key)
  if (a) act(a.id)
}
onMounted(() => {
  timer = setInterval(() => { now.value = Date.now() }, 100)
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  clearInterval(timer)
  window.removeEventListener('keydown', onKey)
  if (url) URL.revokeObjectURL(url)
})
const icon = (id: string) => (SHURA_SKILLS.some((s) => s.id === id) ? asset(`crystal/${id}.webp`) : '')
</script>

<template>
  <div ref="box" class="tr">
    <div class="stage" :class="{ bound: isBound }">
      <div :key="shake" class="cam"><img v-if="scene" :src="scene" alt="" /><div v-else class="idle">按下「揮刀」,或鍵盤 1 ~ 7</div></div>
      <div class="pops"><b v-for="p in pops" :key="p.id" :class="{ crit: p.crit }" :style="{ left: p.x + '%' }">{{ p.t }}</b></div>
      <div class="foe">
        <span>木人樁</span>
        <div class="hp"><i :style="{ width: hpPct + '%' }"></i></div>
        <em>{{ isBound ? '定身中' : `擊倒 ${kills}` }}</em>
      </div>
    </div>

    <div class="side">
      <div class="res">
        <div class="rl"><b>靈魂</b><span>{{ souls }} / {{ SOUL_MAX }}</span></div>
        <div class="orbs"><i v-for="k in SOUL_MAX" :key="k" :class="{ on: k <= souls }"></i></div>
      </div>
      <div class="res">
        <div class="rl r"><b>烙印</b><span>{{ layers }} / {{ BRAND_MAX }}<template v-if="brandLeft">,剩 {{ brandLeft }} 秒</template></span></div>
        <div class="marks"><i v-for="k in BRAND_MAX" :key="k" :class="{ on: k <= layers }"></i></div>
      </div>
      <div class="res">
        <div class="rl h"><b>自己的體力</b><span>{{ me }}%</span></div>
        <div class="hp me"><i :style="{ width: me + '%' }"></i></div>
      </div>
      <ul class="log" aria-live="polite"><li v-for="l in log" :key="l.id" :class="l.k">{{ l.t }}</li><li v-if="!log.length" class="dim">先揮幾刀,靈魂和烙印會自己疊起來。</li></ul>
    </div>

    <div class="acts">
      <button v-for="a in ACTS" :key="a.id" type="button" class="act" :class="[a.kind, { off: !!why(a.id), main: a.id === 'atk' }]" @click="act(a.id)">
        <img v-if="icon(a.id)" :src="icon(a.id)" alt="" />
        <svg v-else viewBox="0 0 40 40" aria-hidden="true"><path d="M6 33 C16 27 27 17 34 5 C29 20 20 30 8 36 Z" /></svg>
        <b>{{ a.name }}</b><span>{{ a.sub }}</span><kbd>{{ a.key }}</kbd>
        <i v-if="cdLeft(a.id) > 0" class="cd" :style="{ height: (cdLeft(a.id) / ((CD[a.id] ?? 1) * 1000)) * 100 + '%' }"></i>
      </button>
    </div>
    <p class="note">簡化版試刀:傷害以普通攻擊 100 示意,沒有計算裝備、命中與魔力;機率、消耗、倍率與冷卻跟遊戲裡的設計相同。</p>
  </div>
</template>

<style scoped>
.tr { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(280px, 1fr); gap: 1px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.12); }
.tr > * { background: #0b0809; }
.stage { position: relative; min-height: 400px; overflow: hidden; background: #1b1815; }
.cam { position: absolute; inset: 0; display: grid; place-items: center; animation: kick 0.22s ease-out; }
@keyframes kick { 0% { transform: translate(0); } 30% { transform: translate(7px, -3px); } 60% { transform: translate(-5px, 2px); } 100% { transform: translate(0); } }
.cam img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 88%; image-rendering: pixelated; }
.idle { font-size: 15px; color: var(--sr-bone-60); letter-spacing: 0.06em; }
.stage::after { content: ''; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.75); transition: box-shadow 0.3s; }
.stage.bound::after { box-shadow: inset 0 0 90px rgba(120, 70, 255, 0.45); }
.foe { position: absolute; left: 20px; right: 20px; top: 16px; display: flex; align-items: center; gap: 14px; font-size: 13.5px; z-index: 2; }
.foe span { color: #fff; white-space: nowrap; } .foe em { font-style: normal; color: var(--sr-bone-60); white-space: nowrap; min-width: 62px; text-align: right; }
.hp { flex: 1; height: 8px; background: rgba(0, 0, 0, 0.6); border: 1px solid rgba(255, 255, 255, 0.22); }
.hp i { display: block; height: 100%; background: linear-gradient(90deg, #7d0a1a, #ff2b47); transition: width 0.25s; }
.hp.me i { background: linear-gradient(90deg, #7a1f2c, #e8dcd6); }
.pops { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
.pops b { position: absolute; top: 34%; font-family: var(--sr-serif); font-weight: 900; font-size: 30px; color: #fff; text-shadow: 0 2px 0 #000, 0 0 16px rgba(0, 0, 0, 0.8); transform: translateX(-50%); animation: pop 0.9s ease-out both; }
.pops b.crit { font-size: 48px; color: #ff4a3d; text-shadow: 0 2px 0 #000, 0 0 26px rgba(255, 60, 30, 0.8); }
@keyframes pop { from { opacity: 0; transform: translate(-50%, 18px) scale(0.6); } 20% { opacity: 1; transform: translate(-50%, 0) scale(1.1); } to { opacity: 0; transform: translate(-50%, -70px); } }

.side { padding: 24px; display: flex; flex-direction: column; gap: 20px; }
.rl { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; color: var(--sr-bone-60); font-variant-numeric: tabular-nums; }
.rl b { font-weight: 700; color: #b99bff; } .rl.r b { color: #ff5a58; } .rl.h b { color: var(--sr-bone); }
.orbs { display: grid; grid-template-columns: repeat(10, 1fr); gap: 6px; }
.orbs i { aspect-ratio: 1; border-radius: 50%; border: 1px solid rgba(157, 120, 255, 0.35); transition: all 0.25s; }
.orbs .on { background: radial-gradient(circle at 38% 32%, #fff, #b48cff 42%, #5b2bd6 78%); box-shadow: 0 0 14px rgba(150, 100, 255, 0.85); border-color: transparent; }
.marks { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.marks i { height: 26px; background: rgba(255, 70, 60, 0.13); clip-path: polygon(8% 0, 100% 0, 92% 100%, 0 100%); transition: all 0.2s; }
.marks .on { background: linear-gradient(100deg, #7d0a1a, #ff3b2e 55%, #ffd08a); }
.log { list-style: none; margin: 0; padding: 14px 0 0; border-top: 1px solid rgba(255, 255, 255, 0.1); font-size: 14px; line-height: 1.95; min-height: 152px; color: var(--sr-bone-60); }
.log li:first-child { color: #fff; } .log .r:first-child { color: #ff7468; } .log .v:first-child { color: #c3a8ff; } .log .dim { color: var(--sr-bone-60); }

.acts { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: rgba(255, 255, 255, 0.12); }
.act { all: unset; cursor: pointer; box-sizing: border-box; position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 18px 8px 16px; background: #0b0809; text-align: center; transition: background 0.2s; user-select: none; }
.act:hover { background: #1a0f12; } .act:active { background: #2a1116; } .act:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
.act.main { background: #7d0a1a; } .act.main:hover { background: #a30f24; }
.act img, .act svg { width: 54px; height: 54px; object-fit: contain; } .act svg path { fill: #fff; }
.act b { font-size: 15px; font-weight: 700; color: #fff; } .act span { font-size: 12px; color: var(--sr-bone-60); } .act.main span { color: #f3c9cb; }
.act kbd { position: absolute; top: 8px; left: 10px; font: 12px/1 var(--sr-sans); color: var(--sr-bone-60); } .act.main kbd { color: #f3c9cb; }
.act.off img { filter: grayscale(1) brightness(0.6); } .act.off b { color: var(--sr-bone-60); }
.act .cd { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.62); pointer-events: none; }
.note { grid-column: 1 / -1; margin: 0; padding: 14px 24px; font-size: 13px; line-height: 1.7; color: var(--sr-bone-60); }
@media (max-width: 900px) {
  .tr { grid-template-columns: minmax(0, 1fr); }
  .stage { min-height: 0; aspect-ratio: 4 / 3; } .cam img { object-fit: contain; object-position: 50% 60%; }
  .acts { grid-template-columns: repeat(4, 1fr); } .act.main { grid-column: span 4; padding: 12px; flex-direction: row; justify-content: center; gap: 12px; } .act.main svg { width: 34px; height: 34px; }
  .act { grid-column: span 2; } .act kbd { display: none; } .acts .act:nth-child(n + 2) { grid-column: auto; padding: 14px 4px 12px; }
  .side { padding: 20px 16px; gap: 16px; } .log { min-height: 124px; }
}
@media (max-width: 900px) { .acts { grid-template-columns: repeat(3, 1fr); } .act.main { grid-column: span 3; } }
@media (prefers-reduced-motion: reduce) { .cam, .pops b { animation: none; } }
</style>
