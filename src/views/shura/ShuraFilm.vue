<script setup lang="ts">
// 序章短片:全螢幕播放 film.mp4(有聲音),字幕照時間軸;Esc / 點外面 / 播完 都會關。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { SHURA_FILM, SHURA_STORY } from '@/data/aegis/shura'
import { asset } from './shared'

const emit = defineEmits<{ close: [] }>()
const t = ref(0)
const v = ref<HTMLVideoElement | null>(null)
const muted = ref(false)
const SUBS = SHURA_STORY.flatMap((s, i) => s.lines.map((text, k) => ({
  text, a: i * SHURA_FILM.shot + 0.5 + k * 2.1, b: k === s.lines.length - 1 ? (i + 1) * SHURA_FILM.shot - 0.25 : i * SHURA_FILM.shot + 0.5 + (k + 1) * 2.1 - 0.15,
})))
const sub = computed(() => SUBS.find((s) => t.value >= s.a && t.value < s.b)?.text ?? '')
const title = computed(() => t.value >= SHURA_FILM.title)
const toggle = () => { muted.value = !muted.value; if (v.value) v.value.muted = muted.value }
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('close') }
let raf = 0
const loop = () => { if (v.value) t.value = v.value.currentTime; raf = requestAnimationFrame(loop) }
onMounted(() => {
  window.addEventListener('keydown', onKey)
  // 有些瀏覽器不准有聲自動播:被擋就改靜音播
  v.value?.play().catch(() => { muted.value = true; if (v.value) { v.value.muted = true; v.value.play().catch(() => {}) } })
  raf = requestAnimationFrame(loop)
})
onUnmounted(() => { window.removeEventListener('keydown', onKey); cancelAnimationFrame(raf) })
</script>

<template>
  <div class="fl" role="dialog" aria-modal="true" aria-label="修羅序章" @click.self="emit('close')">
    <div class="fr">
      <video ref="v" :src="asset('film.mp4')" :poster="asset('clip/moon.jpg')" playsinline @ended="emit('close')"></video>
      <p v-if="sub" :key="sub" class="sub">{{ sub }}</p>
      <div v-if="title" class="ti"><b>修羅</b><span>一旦拔刀,便不再回頭</span></div>
    </div>
    <div class="ops">
      <button type="button" @click="toggle">{{ muted ? '開聲音' : '關聲音' }}</button>
      <button type="button" @click="emit('close')">跳過</button>
    </div>
  </div>
</template>

<style scoped>
.fl { position: fixed; inset: 0; z-index: 200; background: #000; display: grid; place-items: center; animation: in 0.5s ease both; }
@keyframes in { from { opacity: 0; } }
.fr { position: relative; width: min(100vw, 177.8vh); aspect-ratio: 16 / 9; overflow: hidden; container-type: inline-size; }
.fr video { width: 100%; height: 100%; object-fit: cover; }
.sub { position: absolute; left: 4%; right: 4%; bottom: 13%; text-align: center; font-family: var(--sr-serif); font-weight: 700; font-size: clamp(15px, 2.7cqw, 38px); line-height: 1.5; letter-spacing: 0.06em; color: #fff; text-shadow: 0 2px 18px #000, 0 0 50px #000; animation: s 0.7s ease both; }
@keyframes s { from { opacity: 0; filter: blur(6px); transform: translateY(8px); } }
.ti { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqw; }
.ti b { font-family: var(--sr-brush); font-weight: 400; font-size: 21cqw; line-height: 1; color: #fff; text-shadow: 0 0 60px rgba(255, 30, 60, 0.9); animation: t 1.1s cubic-bezier(0.1, 0.9, 0.2, 1) both; }
.ti span { font-family: var(--sr-serif); font-weight: 700; font-size: clamp(14px, 2.2cqw, 30px); letter-spacing: 0.3em; text-indent: 0.3em; color: #fff; animation: s 0.8s 0.7s ease both; }
@keyframes t { from { opacity: 0; transform: scale(1.5); filter: blur(18px); } }
.ops { position: absolute; right: 24px; top: 20px; display: flex; gap: 10px; }
.ops button { all: unset; cursor: pointer; padding: 10px 18px; font-size: 14px; color: #fff; background: rgba(0, 0, 0, 0.5); border: 1px solid rgba(255, 255, 255, 0.35); }
.ops button:hover { background: #7d0a1a; border-color: #7d0a1a; } .ops button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
@media (max-width: 800px) and (orientation: portrait) { .sub { bottom: 8%; } }
</style>
