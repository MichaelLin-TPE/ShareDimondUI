<script setup lang="ts">
// 序章:往下捲一章一章演(畫面釘住,五段動態場景交叉淡入,字一行一行亮起來)。
// 影片只播「現在這一章」,其他暫停;減少動態的人看靜態圖。
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { SHURA_STORY } from '@/data/aegis/shura'
import { asset, reduced } from './shared'

const root = ref<HTMLElement | null>(null)
const p = ref(0) // 整段 0~1
const n = SHURA_STORY.length
const pos = computed(() => Math.min(n - 0.001, p.value * n))
const cur = computed(() => Math.floor(pos.value))
const inside = computed(() => pos.value - cur.value) // 這一章走到幾成
const near = ref(false)
const vids = ref<HTMLVideoElement[]>([])
const on = ref(false)

const tick = () => {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const h = window.innerHeight
  near.value = near.value || r.top < h * 2
  on.value = r.top < h && r.bottom > 0
  p.value = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - h)))
}
watch([cur, on, near], () => {
  if (reduced) return
  vids.value.forEach((v, i) => {
    if (!v) return
    if (on.value && i === cur.value) v.play().catch(() => {})
    else v.pause()
  })
}, { flush: 'post' })

onMounted(() => {
  document.addEventListener('scroll', tick, { passive: true, capture: true })
  window.addEventListener('resize', tick)
  tick()
})
onUnmounted(() => {
  document.removeEventListener('scroll', tick, { capture: true })
  window.removeEventListener('resize', tick)
})
const goTo = (i: number) => {
  const el = root.value
  if (!el) return
  const step = (el.offsetHeight - window.innerHeight) / n
  const top = el.getBoundingClientRect().top + step * (i + 0.5)
  const sc = document.body.scrollHeight > document.body.clientHeight ? document.body : document.scrollingElement!
  sc.scrollBy({ top, behavior: reduced ? 'auto' : 'smooth' })
}
/** 第 k 行字亮起來的程度:章首淡入、章尾淡出(最後一章不淡出) */
const lineStyle = (i: number, k: number) => {
  if (i !== cur.value) return { opacity: 0, transform: 'translateY(26px)' }
  const a = Math.max(0, Math.min(1, (inside.value - 0.06 - k * 0.14) / 0.16))
  const out = i === n - 1 ? 0 : Math.max(0, Math.min(1, (inside.value - 0.86) / 0.12))
  return { opacity: a * (1 - out), transform: `translateY(${(1 - a) * 26 - out * 18}px)`, filter: `blur(${(1 - a) * 6}px)` }
}
</script>

<template>
  <section id="story" ref="root" class="story" :style="{ height: `${n * 100 + 60}svh` }">
    <div class="pin">
      <div v-for="(s, i) in SHURA_STORY" :key="s.clip" class="sc" :class="{ on: i === cur }" :style="{ '--f': s.focus }">
        <img :src="asset(`clip/${s.clip}.jpg`)" alt="" loading="lazy" />
        <video
          v-if="near && !reduced" :ref="(e) => { if (e) vids[i] = e as HTMLVideoElement }" :src="asset(`clip/${s.clip}.mp4`)"
          :poster="asset(`clip/${s.clip}.jpg`)" muted loop playsinline :preload="Math.abs(i - cur) < 2 ? 'auto' : 'none'"
        ></video>
      </div>
      <div class="veil"></div>
      <div class="bar t"></div><div class="bar b"></div>

      <div v-for="(s, i) in SHURA_STORY" :key="'t' + s.clip" class="txt" :aria-hidden="i !== cur">
        <div class="no" :style="lineStyle(i, 0)"><b>{{ s.no }}</b><span>{{ s.title }}</span></div>
        <p v-for="(l, k) in s.lines" :key="l" :style="lineStyle(i, k + 1)">{{ l }}</p>
      </div>

      <div class="dots" role="tablist" aria-label="序章章節">
        <button v-for="(s, i) in SHURA_STORY" :key="'d' + s.clip" type="button" role="tab" :class="{ on: i === cur }" :aria-selected="i === cur" :aria-label="s.title" @click="goTo(i)">
          <i></i><span>{{ s.title }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.story { position: relative; }
.pin { position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; background: #000; }
.sc { position: absolute; inset: 0; opacity: 0; transition: opacity 1.1s ease; }
.sc.on { opacity: 1; }
.sc img, .sc video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: var(--f) 50%; }
.sc.on img { animation: drift 16s ease-out both; }
@keyframes drift { from { transform: scale(1); } to { transform: scale(1.08); } }
.veil { position: absolute; inset: 0; background: linear-gradient(to top, rgba(4, 2, 3, 0.92) 4%, rgba(4, 2, 3, 0.35) 42%, rgba(4, 2, 3, 0.15) 60%, rgba(4, 2, 3, 0.55) 100%); }
.bar { position: absolute; left: 0; right: 0; height: 6.5vh; background: #000; }
.bar.t { top: 0; } .bar.b { bottom: 0; }
.txt { position: absolute; left: 0; right: 0; bottom: 17vh; padding: 0 24px; text-align: center; pointer-events: none; }
.no { display: inline-flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 22px; }
.no b { font-family: var(--sr-brush); font-size: 40px; line-height: 1; color: var(--sr-red); font-weight: 400; }
.no span { font-size: 13px; letter-spacing: 0.6em; text-indent: 0.6em; color: var(--sr-bone-60); }
.txt p { font-family: var(--sr-serif); font-weight: 700; font-size: clamp(20px, 3.1vw, 40px); line-height: 1.65; letter-spacing: 0.06em; color: #fff; text-shadow: 0 2px 24px rgba(0, 0, 0, 0.9), 0 0 60px rgba(0, 0, 0, 0.7); }
.dots { position: absolute; right: 34px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 4px; }
.dots button { all: unset; cursor: pointer; display: flex; flex-direction: row-reverse; align-items: center; gap: 12px; height: 34px; }
.dots i { width: 8px; height: 8px; transform: rotate(45deg); border: 1px solid rgba(255, 255, 255, 0.5); transition: background 0.3s, border-color 0.3s; }
.dots span { font-size: 12px; letter-spacing: 0.2em; color: rgba(255, 255, 255, 0.75); opacity: 0; transition: opacity 0.3s; }
.dots .on i { background: var(--sr-red); border-color: var(--sr-red); }
.dots .on span, .dots button:hover span, .dots button:focus-visible span { opacity: 1; }
.dots button:focus-visible i { outline: 2px solid #fff; outline-offset: 3px; }
@media (max-width: 800px) {
  .dots { right: 12px; } .dots span { display: none; }
  .txt { bottom: 20vh; padding: 0 30px; }
}
@media (prefers-reduced-motion: reduce) { .sc.on img { animation: none; } .sc { transition: none; } }
</style>
