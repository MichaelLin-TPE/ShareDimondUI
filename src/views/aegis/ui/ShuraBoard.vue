<script setup lang="ts">
// 新職業「修羅」的廣告看板,點了進 /shura。
// poster = 首頁首屏右上的直式海報(寬螢幕才出現);banner = 橫幅(首頁首屏下面、職業介紹頁)。
import { SHURA_OPEN } from '@/data/aegis/shura'
defineProps<{ kind: 'poster' | 'banner' }>()
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const st = SHURA_OPEN ? '現已開放' : '即將登場'
</script>

<template>
  <RouterLink to="/shura" class="sb" :class="kind" :aria-label="`全新職業 修羅 ${st},看職業介紹`">
    <span class="bg"><img :src="`${base}/shura/bg/hero.jpg?v=2`" alt="" /></span>
    <span class="fig"><img :src="`${base}/shura/hero.webp?v=2`" alt="" /></span>
    <span class="cut"></span>
    <span class="sh"></span>
    <span class="tx">
      <span class="st">全新職業<em>{{ st }}</em></span>
      <span class="nm">修羅</span>
      <span class="ln">一旦拔刀,便不再回頭。</span>
      <span class="nd">首創 跳脫原生延遲</span>
      <span class="go">看她的故事 →</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.sb { position: relative; display: block; overflow: hidden; isolation: isolate; color: #fff; background: #0a0305; border: 1px solid rgba(255, 60, 80, 0.4); transition: border-color 0.3s, box-shadow 0.3s; }
.sb:hover { border-color: #ff3148; box-shadow: 0 0 60px -8px rgba(255, 30, 60, 0.6); }
.sb:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.sb span { display: block; }
.bg { position: absolute; inset: 0; } .bg img { width: 100%; height: 100%; object-fit: cover; transition: transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1); } .sb:hover .bg img { transform: scale(1.06); }
.fig { position: absolute; } .fig img { width: 100%; height: 100%; object-fit: contain; object-position: bottom; filter: drop-shadow(0 0 30px rgba(200, 10, 40, 0.55)); transition: transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1); } .sb:hover .fig img { transform: translateY(-1.5%) scale(1.025); }
.sh { position: absolute; inset: 0; }
/* 刀光:每隔幾秒從左下斜切到右上 */
.cut { position: absolute; left: -30%; top: 50%; width: 160%; height: 2px; background: linear-gradient(90deg, transparent, #fff 45%, #ff4a5c 60%, transparent); transform: rotate(-32deg) translateX(-100%); box-shadow: 0 0 24px 3px rgba(255, 50, 80, 0.8); animation: cut 5.5s 1.4s cubic-bezier(0.7, 0, 0.2, 1) infinite; z-index: 2; }
@keyframes cut { 0% { transform: rotate(-32deg) translateX(-100%); opacity: 1; } 12% { transform: rotate(-32deg) translateX(100%); opacity: 1; } 12.1%, 100% { transform: rotate(-32deg) translateX(100%); opacity: 0; } }
.tx { position: absolute; z-index: 3; }
.st { font-size: 13.5px; font-weight: 500; letter-spacing: 0.04em; } .st em { font-style: normal; font-weight: 700; font-size: 12.5px; background: #e0142f; padding: 2px 9px; margin-left: 10px; }
.nm { font-family: 'Noto Serif TC', 'PMingLiU', serif; font-weight: 900; line-height: 1.1; text-shadow: 0 0 40px rgba(255, 20, 50, 0.9), 0 2px 12px #000; letter-spacing: 0.06em; }
.ln { font-weight: 400; text-shadow: 0 1px 10px #000; } .nd { font-weight: 700; color: #ffd9a0; text-shadow: 0 1px 10px #000; margin-top: 4px; }
.go { font-weight: 700; color: #ff8590; } .sb:hover .go { color: #fff; }

.poster { width: 268px; height: 392px; }
.poster .bg img { object-position: 66% 40%; } .poster .fig { right: -30px; bottom: -50px; width: 290px; height: 432px; } .poster .sh { background: linear-gradient(to top, rgba(6, 2, 4, 0.97) 6%, rgba(6, 2, 4, 0.72) 30%, transparent 56%); }
.poster .tx { left: 20px; right: 20px; bottom: 18px; } .poster .nm { font-size: 54px; margin: 4px 0 6px; } .poster .ln { font-size: 15px; } .poster .nd { font-size: 15px; } .poster .go { font-size: 14px; margin-top: 10px; } .poster .st { position: absolute; left: 0; bottom: 100%; white-space: nowrap; text-shadow: 0 1px 8px #000; }

.banner { width: 100%; height: clamp(250px, 27vw, 360px); }
.banner .bg img { object-position: 50% 34%; } .banner .fig { right: 9%; top: -4%; height: 178%; aspect-ratio: 768 / 1280; } .banner .sh { background: linear-gradient(to right, rgba(6, 2, 4, 0.92), rgba(6, 2, 4, 0.5) 46%, transparent 74%); }
.banner .tx { left: clamp(22px, 5vw, 64px); top: 50%; transform: translateY(-50%); } .banner .nm { font-size: clamp(60px, 8.4vw, 116px); margin: 6px 0 8px; } .banner .ln { font-size: clamp(16px, 1.7vw, 22px); } .banner .nd { font-size: clamp(16px, 1.6vw, 20px); } .banner .go { font-size: 15.5px; margin-top: 18px; }
@media (max-width: 700px) {
  .banner { height: 330px; } .banner .fig { right: -18%; top: 0; height: 150%; } .banner .tx { top: auto; bottom: 22px; transform: none; } .banner .sh { background: linear-gradient(to top, rgba(6, 2, 4, 0.96) 12%, rgba(6, 2, 4, 0.5) 48%, transparent 76%); }
}
@media (prefers-reduced-motion: reduce) { .cut { animation: none; opacity: 0; } }
</style>
