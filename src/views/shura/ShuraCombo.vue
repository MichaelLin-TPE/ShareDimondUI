<script setup lang="ts">
// 連招主片:一套閉環。魂 / 烙印的燈和招式名照影片時間亮(SHURA_COMBO = 產影片那支 combo.py 輸出的 combo.json)。
import { onMounted, onUnmounted, ref } from 'vue'
import { SHURA_COMBO } from '@/data/aegis/shura'
import { asset, reduced } from './shared'

const v = ref<HTMLVideoElement | null>(null)
const i = ref(0)
const p = ref(0)
const playing = ref(false)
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
  i.value = k
}
const toggle = () => { const el = v.value; if (!el) return; if (el.paused) { held = false; el.play().catch(() => {}) } else { held = true; el.pause() } }
const seek = (e: MouseEvent) => { const el = v.value, r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (el?.duration) el.currentTime = ((e.clientX - r.left) / r.width) * el.duration }
onMounted(() => {
  raf = requestAnimationFrame(tick)
  io = new IntersectionObserver(([e]) => { if (e?.isIntersecting && !held) v.value?.play().catch(() => {}); else v.value?.pause() }, { threshold: 0.3 })
  if (v.value) io.observe(v.value)
})
onUnmounted(() => { cancelAnimationFrame(raf); io?.disconnect() })
</script>

<template>
  <figure class="cb">
    <video ref="v" :src="asset('clip/combo.mp4')" :poster="asset('clip/combo.jpg')" muted loop playsinline preload="metadata" @play="playing = true" @pause="playing = false" @click="toggle"></video>
    <div class="cap" aria-hidden="true"><Transition name="c"><div v-if="SHURA_COMBO[i]?.label" :key="SHURA_COMBO[i]!.label + i"><b>{{ SHURA_COMBO[i]!.label }}</b><span>{{ SHURA_COMBO[i]!.note }}</span></div></Transition></div>
    <div class="hud" aria-hidden="true">
      <div class="g s"><em>靈魂</em><i v-for="n in 10" :key="n" :class="{ on: n <= SHURA_COMBO[i]!.souls }"></i></div>
      <div class="g b"><em>烙印</em><i v-for="n in 5" :key="n" :class="{ on: n <= SHURA_COMBO[i]!.brand }"></i></div>
    </div>
    <button v-if="!playing" type="button" class="pl" aria-label="播放連招示範" @click="toggle"><svg viewBox="0 0 20 20"><path d="M5 3 L17 10 L5 17 Z" /></svg></button>
    <div class="pg" @click="seek"><i :style="{ transform: `scaleX(${p})` }"></i></div>
  </figure>
</template>

<style scoped>
.cb { position: relative; margin: 0; overflow: hidden; background: #0b0d14; box-shadow: 0 40px 120px -40px #000, 0 0 90px -30px rgba(224, 20, 47, 0.6); }
video { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; cursor: pointer; }
.cap { position: absolute; left: 34px; top: 28px; pointer-events: none; } .cap > div { position: absolute; left: 0; top: 0; white-space: nowrap; }
.cap b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: clamp(26px, 4.4vw, 58px); line-height: 1.2; color: #fff; text-shadow: 0 2px 18px #000, 0 0 40px rgba(224, 20, 47, 0.8); } .cap span { font-size: clamp(14px, 1.5vw, 19px); color: var(--sr-bone); text-shadow: 0 1px 10px #000; }
.c-enter-active { transition: opacity 0.18s, transform 0.28s cubic-bezier(0.1, 0.9, 0.2, 1); } .c-leave-active { transition: opacity 0.15s; } .c-enter-from { opacity: 0; transform: translateX(-26px); } .c-leave-to { opacity: 0; }
.hud { position: absolute; left: 34px; right: 34px; bottom: 30px; display: flex; flex-wrap: wrap; gap: 10px 44px; pointer-events: none; }
.g { display: flex; align-items: center; gap: 9px; } .g em { font-style: normal; font-weight: 700; font-size: 16px; color: #fff; margin-right: 6px; text-shadow: 0 1px 8px #000; }
.g i { width: 17px; height: 17px; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.4); transition: background 0.2s, box-shadow 0.2s, border-color 0.2s; } .s i { border-radius: 50%; } .b i { transform: rotate(45deg) scale(0.86); }
.s .on { background: radial-gradient(circle at 40% 36%, #fff, #a98bff 42%, #5a2bff); border-color: #cdbcff; box-shadow: 0 0 14px #7b4dff; } .b .on { background: radial-gradient(circle at 40% 36%, #fff3d8, #ff8a3c 42%, #d81d10); border-color: #ffc59a; box-shadow: 0 0 14px #ff5a1e; }
.pl { all: unset; cursor: pointer; position: absolute; left: 50%; top: 50%; width: 84px; height: 84px; margin: -42px 0 0 -42px; display: grid; place-items: center; background: rgba(224, 20, 47, 0.9); } .pl svg { width: 34px; fill: #fff; } .pl:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.pg { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; cursor: pointer; display: flex; align-items: flex-end; } .pg i { display: block; width: 100%; height: 4px; background: var(--sr-red); transform-origin: left; }
@media (max-width: 700px) {
  .cap { left: 16px; top: 14px; } .hud { position: static; padding: 14px 16px 22px; gap: 10px 26px; background: #0d0608; } .g i { width: 14px; height: 14px; } .g { gap: 7px; } .g em { font-size: 14.5px; } .pl { top: 28%; width: 64px; height: 64px; margin: -32px 0 0 -32px; }
}
</style>
