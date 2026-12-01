<script setup lang="ts">
// 連招主片:一整個 800x600 的遊戲畫面(存 2 倍,電腦上 1:1 顯示);右邊招式表照影片時間亮(SHURA_COMBO = combo.py 輸出的 combo.json),點了跳到那一招。
// 手機:只留以修羅為中心的那一塊,魂 / 烙印改畫在影片下面。
import { onMounted, onUnmounted, ref } from 'vue'
import { SHURA_COMBO } from '@/data/aegis/shura'
import { asset, reduced } from './shared'

const v = ref<HTMLVideoElement | null>(null)
const box = ref<HTMLElement | null>(null)
const i = ref(0)
const p = ref(0)
const playing = ref(false)
const rows = SHURA_COMBO.map((c, j) => ({ ...c, j })).filter((c) => c.label)
let raf = 0
let io: IntersectionObserver | null = null
/** 使用者自己按了暫停:捲回來不要又播 */
let held = reduced
const tick = () => {
  raf = requestAnimationFrame(tick)
  const el = v.value
  if (!el || !el.duration) return
  const t = el.currentTime
  p.value = t / el.duration
  let k = 0
  SHURA_COMBO.forEach((c, j) => { if (t >= c.t) k = j })
  if (k === i.value) return
  i.value = k
  const on = box.value?.querySelector<HTMLElement>(`[data-j="${k}"]`)
  if (on && box.value) box.value.scrollTo({ top: on.offsetTop - box.value.clientHeight / 2 + 30, behavior: reduced ? 'auto' : 'smooth' })
}
const toggle = () => { const el = v.value; if (!el) return; if (el.paused) { held = false; el.play().catch(() => {}) } else { held = true; el.pause() } }
const seek = (e: MouseEvent) => { const el = v.value, r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (el?.duration) el.currentTime = ((e.clientX - r.left) / r.width) * el.duration }
const jump = (t: number) => { const el = v.value; if (!el) return; el.currentTime = t; held = false; el.play().catch(() => {}) }
onMounted(() => {
  raf = requestAnimationFrame(tick)
  io = new IntersectionObserver(([e]) => { if (e?.isIntersecting && !held) v.value?.play().catch(() => {}); else v.value?.pause() }, { threshold: 0.3 })
  if (v.value) io.observe(v.value)
})
onUnmounted(() => { cancelAnimationFrame(raf); io?.disconnect() })
</script>

<template>
  <div class="cb">
    <div class="scr">
      <div class="win"><video ref="v" :src="asset('clip/combo.mp4')" :poster="asset('clip/combo.jpg')" muted loop playsinline preload="metadata" @play="playing = true" @pause="playing = false" @click="toggle"></video></div>
      <button v-if="!playing" type="button" class="pl" aria-label="播放連招示範" @click="toggle"><svg viewBox="0 0 20 20"><path d="M5 3 L17 10 L5 17 Z" /></svg></button>
      <div class="pg" @click="seek"><i :style="{ transform: `scaleX(${p})` }"></i></div>
    </div>
    <div class="hud" aria-hidden="true">
      <div class="g s"><em>靈魂</em><i v-for="n in 10" :key="n" :class="{ on: n <= SHURA_COMBO[i]!.souls }"></i></div>
      <div class="g b"><em>烙印</em><i v-for="n in 5" :key="n" :class="{ on: n <= SHURA_COMBO[i]!.brand }"></i></div>
    </div>
    <div class="side">
      <div ref="box" class="log">
        <button v-for="c in rows" :key="c.j" type="button" :data-j="c.j" :class="{ on: c.j === i }" @click="jump(c.t)"><em>{{ c.t.toFixed(1) }} 秒</em><span><b>{{ c.label }}</b>{{ c.note }}</span></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cb { display: grid; grid-template-columns: 800px minmax(0, 1fr); gap: 2px; box-shadow: 0 40px 120px -40px #000, 0 0 90px -30px rgba(224, 20, 47, 0.6); }
.scr { position: relative; background: #000; } .win { overflow: hidden; } video { display: block; width: 100%; aspect-ratio: 4 / 3; cursor: pointer; }
.hud { display: none; }
.side { position: relative; background: #12070a; } .log { position: absolute; inset: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #4a2028 #12070a; }
.log button { all: unset; box-sizing: border-box; cursor: pointer; width: 100%; display: grid; grid-template-columns: 62px minmax(0, 1fr); align-items: baseline; padding: 12px 22px; border-left: 3px solid transparent; color: var(--sr-bone-60); transition: background 0.2s, color 0.2s; } .log em { font-style: normal; font-size: 14px; font-variant-numeric: tabular-nums; } .log span { font-size: 15px; line-height: 1.55; } .log b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: 20px; line-height: 1.4; color: var(--sr-bone); }
.log button:hover { background: #1d0c11; } .log .on { background: #3a0b14; border-left-color: var(--sr-red); color: #fff; } .log .on b { color: #fff; } .log button:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
.pl { all: unset; cursor: pointer; position: absolute; left: 50%; top: 44%; width: 84px; height: 84px; margin: -42px 0 0 -42px; display: grid; place-items: center; background: rgba(224, 20, 47, 0.9); } .pl svg { width: 34px; fill: #fff; } .pl:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.pg { height: 14px; cursor: pointer; background: #1a0a0e; } .pg i { display: block; width: 100%; height: 100%; background: var(--sr-red); transform-origin: left; }
@media (max-width: 1180px) { .cb { grid-template-columns: minmax(0, 1fr); } .side { height: 300px; } }
@media (max-width: 700px) {
  .win { aspect-ratio: 1; } video { width: 190.5%; max-width: none; margin: -12.4% 0 0 -45.2%; }
  .hud { display: grid; gap: 10px; padding: 14px 16px; background: #0d0608; } .g { display: flex; align-items: center; gap: 7px; } .g em { font-style: normal; font-weight: 700; font-size: 14.5px; color: #fff; margin-right: 6px; } .g i { width: 14px; height: 14px; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.4); } .s i { border-radius: 50%; } .b i { transform: rotate(45deg) scale(0.86); }
  .s .on { background: #8454e2; border-color: #d8beff; box-shadow: 0 0 10px #7b4dff; } .b .on { background: #e23c1e; border-color: #ffbe60; box-shadow: 0 0 10px #ff5a1e; }
  .side { height: 250px; } .log button { padding: 11px 14px; } .pl { width: 64px; height: 64px; margin: -32px 0 0 -32px; }
}
</style>
