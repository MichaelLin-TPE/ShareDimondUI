<script setup lang="ts">
// 贊助介紹:神盾通行證(30 天)的用途 + 元寶 1:1。
// 數字來源(L1Server,改了要回來改這裡):能力 w_道具脫穿賦予狀態 240112、簽到 w_npc每日簽到控制 + DollService + PolyScrollRules、
// 副本 DungeonRules、直達 BossWarpRules、限時地圖 MapTimeRules、分解 AffixDissolveCap、懸賞 BountyRules、禮包 PassShopRules、世界首領 WorldRaid、賽季 SeasonRules。
import { onMounted, onUnmounted, ref } from 'vue'
import AgPage from './ui/AgPage.vue'

const ic = (n: string) => `${import.meta.env.BASE_URL}aegis/sponsor/${n}.png`
const PRICE = 2000, DAYS = 30
/** 簽到每天送的召喚卷 x2(50 元寶)+ 紫變自選 x2(30 元寶),第幾天超過售價 */
const BACK = Math.ceil(PRICE / (2 * 50 + 2 * 30))

const STATS = [
  ['經驗', '30', '%'], ['近距離傷害', '5', ''], ['遠距離傷害', '5', ''], ['傷害減免', '5', ''],
  ['魔法攻擊', '3', ''], ['最大體力', '120', ''], ['最大魔力', '200', ''],
] as const

const ROWS = [
  ['副本完整獎勵', '每個難度 1 次', '每個難度 2 次'],
  ['世界首領討伐獎勵', '1 份', '2 份'],
  ['賽季等級獎勵', '1 份', '2 份'],
  ['王直達', '200 ~ 600 元寶', '每天 3 趟免費'],
  ['不死魔族拋棄之地(週末)', '30 分鐘', '60 分鐘'],
  ['詞綴結晶分解上限', '10,000', '12,000'],
  ['懸賞令免費刷新', '1 次', '2 次'],
  ['升階禮包限購', '2 包', '3 包'],
] as const

const SIGN_ITEMS = [['gold', '天幣', '150,000'], ['crystal', '詞綴結晶', '200'], ['ticket', '娃娃召喚卷', '2'], ['pick', '紫變自選卷軸', '2']] as const
const STEPS = ['加 LINE 找客服', '奇岩獎勵專員領元寶', '元寶商人買通行證', '雙擊戴上']

const on = ref(false)
const card = ref<HTMLElement | null>(null)
let io: IntersectionObserver | null = null
let timer = 0
onMounted(() => { // 先看到沒戴的樣子,再自動戴上
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { on.value = true; return }
  io = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return
    io?.disconnect()
    timer = window.setTimeout(() => { on.value = true }, 1100)
  }, { threshold: 0.4 })
  if (card.value) io.observe(card.value)
})
onUnmounted(() => { io?.disconnect(); clearTimeout(timer) })
const flip = () => { clearTimeout(timer); on.value = !on.value }
</script>

<template>
  <AgPage eyebrow="SPONSOR // 贊助介紹" title="神盾通行證。" sub="戴上 30 天,每天都多一份。">
    <section class="ag-section">
      <div class="ag-wrap">
        <div ref="card" class="pass" :class="{ on }">
          <div class="cd">
            <img class="gem" :src="ic('pass')" alt="神盾通行證的遊戲圖示" />
            <p class="pr"><img :src="ic('yuanbao')" alt="" />2,000 元寶<span>{{ DAYS }} 天</span></p>
            <button type="button" class="sw" role="switch" aria-label="戴上神盾通行證" :aria-checked="on" @click="flip"><span :class="{ cur: !on }">沒戴</span><span :class="{ cur: on }">戴上</span></button>
          </div>
          <div class="st">
            <div v-for="[k, v, u] in STATS" :key="k" class="s"><span>{{ k }}</span><b>+{{ on ? v : 0 }}<small v-if="u">{{ u }}</small></b></div>
          </div>
        </div>
      </div>
    </section>

    <section class="ag-section">
      <div class="ag-wrap">
        <h2>每天的差別</h2>
        <div class="cmp">
          <div v-for="[t, x, y] in ROWS" :key="t" class="r"><h3>{{ t }}</h3><p><em>{{ x }}</em><i aria-hidden="true">→</i><b>{{ y }}</b></p></div>
        </div>
      </div>
    </section>

    <section class="ag-section">
      <div class="ag-wrap">
        <h2>每天簽到多領這些,第 {{ BACK }} 天就回本</h2>
        <div class="sign"><div v-for="[i, t, v] in SIGN_ITEMS" :key="i" class="it"><i><img :src="ic(i)" alt="" /></i><span>{{ t }}</span><b>+{{ v }}</b></div></div>
        <p class="cap">跟免費簽到分開領。回本只算召喚卷和紫變自選卷軸的元寶商人售價。</p>
      </div>
    </section>

    <section class="ag-section">
      <div class="ag-wrap">
        <div class="ratio">
          <div class="one"><div><b>1</b><span>台幣</span></div><i>:</i><div><b>1</b><span>元寶</span></div></div>
          <ol><li v-for="x in STEPS" :key="x">{{ x }}</li></ol>
          <RouterLink class="ag-btn primary" to="/aegis/contact">聯絡客服 <span class="arr">→</span></RouterLink>
        </div>
        <p class="cap">買到起算 {{ DAYS }} 天,戴著才有效,不能交易。角色 50 級送一張 7 天體驗版,賽季雙份限正式版。</p>
      </div>
    </section>
  </AgPage>
</template>

<style scoped>
.ag-section { padding: 26px 0; } .ag-section:first-of-type { padding-top: 0; } .ag-section:last-of-type { padding-bottom: 72px; }
h2 { font-size: clamp(1.35rem, 2.2vw, 1.75rem); font-weight: 500; line-height: 1.4; } .ag-root .ag-wrap > h2 { margin-bottom: 18px; }
img { image-rendering: pixelated; } .cap { font-size: 15.5px; line-height: 1.8; color: var(--ag-ink-60); text-wrap: pretty; } .ag-root .cap { margin-top: 14px; }
.pass, .cmp, .sign { background: rgba(4, 4, 4, 0.84); border: 1px solid var(--ag-line-soft); }

.pass { display: grid; grid-template-columns: 320px minmax(0, 1fr); transition: border-color 0.5s, box-shadow 0.5s; } .pass.on { border-color: #1c7fc4; box-shadow: 0 0 90px -20px rgba(38, 150, 255, 0.6); }
.cd { padding: 36px 32px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.gem { width: 160px; height: 155px; filter: grayscale(1) brightness(0.5); transition: filter 0.5s; } .on .gem { filter: drop-shadow(0 0 26px rgba(48, 160, 255, 0.85)); }
.pr { display: flex; align-items: center; gap: 10px; font-size: 21px; font-weight: 500; white-space: nowrap; } .ag-root .pr { margin: 22px 0 18px; } .pr img { width: 30px; height: 20px; } .pr span { font-weight: 400; font-size: 17px; color: var(--ag-ink-60); }
.ag-root .sw { position: relative; display: grid; grid-template-columns: 1fr 1fr; width: 220px; height: 48px; border: 1px solid var(--ag-line); }
.sw::before { content: ''; position: absolute; inset: 0 50% 0 0; background: rgba(255, 255, 255, 0.14); transition: transform 0.35s, background 0.35s; } .on .sw::before { transform: translateX(100%); background: #0f78c8; }
.sw span { position: relative; display: grid; place-items: center; font-size: 16px; color: var(--ag-ink-60); transition: color 0.3s; } .sw .cur { color: #fff; font-weight: 600; }
.ag-root .sw:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.st { display: grid; grid-template-columns: repeat(3, 1fr); border-left: 1px solid var(--ag-line-soft); }
.s { padding: 16px 32px; display: flex; flex-direction: column; justify-content: center; border-top: 1px solid var(--ag-line-soft); } .s:nth-child(3n), .s:nth-child(3n + 1):not(:first-child) { border-left: 1px solid var(--ag-line-soft); } .s:first-child { grid-column: 1 / -1; border-top: 0; } .s span { font-size: 16px; color: var(--ag-ink-60); margin-bottom: 6px; }
.s b { font-weight: 300; font-size: 42px; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; color: var(--ag-ink-35); transition: color 0.4s, text-shadow 0.4s; } .s:first-child b { font-size: 84px; } .s small { font-size: 0.5em; margin-left: 4px; }
.on .s b { color: #fff; text-shadow: 0 0 34px rgba(48, 160, 255, 0.75); }

.cmp { display: grid; grid-template-columns: 1fr 1fr; } .r { padding: 18px 28px; border-top: 1px solid var(--ag-line-soft); } .r:nth-child(-n + 2) { border-top: 0; } .r:nth-child(even) { border-left: 1px solid var(--ag-line-soft); }
.r h3 { font-size: 16px; font-weight: 400; line-height: 1.5; color: var(--ag-ink-72); } .r p { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 12px; font-size: 18px; line-height: 1.6; font-variant-numeric: tabular-nums; } .r em { font-style: normal; color: var(--ag-ink-50); } .r i { font-style: normal; color: #4db8ff; } .r b { font-weight: 600; font-size: 22px; color: #fff; }

.sign { display: grid; grid-template-columns: repeat(4, 1fr); } .it { padding: 24px 12px 22px; display: flex; flex-direction: column; align-items: center; } .it + .it { border-left: 1px solid var(--ag-line-soft); } .it i { height: 64px; display: grid; place-items: center; } .it i img { zoom: 2; display: block; } .it span { font-size: 16px; color: var(--ag-ink-72); margin: 12px 0 4px; } .it b { font-size: 30px; font-weight: 400; line-height: 1.2; font-variant-numeric: tabular-nums; }

.ratio { display: flex; align-items: center; justify-content: space-between; gap: 40px; padding: 34px 48px; border: 1px solid #8a5523; background: linear-gradient(100deg, rgba(232, 132, 42, 0.26), rgba(232, 132, 42, 0.05)), rgba(4, 4, 4, 0.8); }
.one { display: flex; align-items: center; gap: 30px; } .one div { text-align: center; } .one b { display: block; font-size: 96px; font-weight: 300; line-height: 1; } .one span { font-size: 17px; color: var(--ag-ink-72); } .one i { font-style: normal; font-size: 58px; line-height: 1; font-weight: 300; color: var(--ag-ember); margin-bottom: 34px; }
ol { list-style: none; counter-reset: s; margin: 0; padding: 0; display: grid; grid-template-columns: auto auto; gap: 14px 44px; } ol li { counter-increment: s; font-size: 17px; line-height: 1.5; white-space: nowrap; } ol li::before { content: counter(s); color: var(--ag-ember); font-weight: 600; margin-right: 10px; }
.ratio .ag-btn { font-size: 15px; height: 52px; padding: 0 30px; }

@media (max-width: 1060px) { .ratio { flex-direction: column; gap: 26px; padding: 32px 22px; } }
@media (max-width: 860px) { .pass { grid-template-columns: 1fr; } .st { border-left: 0; border-top: 1px solid var(--ag-line-soft); } }
@media (max-width: 640px) {
  .s { padding: 14px 12px; text-align: center; } .s span { font-size: 14.5px; } .s b { font-size: 30px; } .s:first-child b { font-size: 66px; }
  .cmp { grid-template-columns: 1fr; } .r { padding: 12px 18px; } .r:nth-child(2) { border-top: 1px solid var(--ag-line-soft); } .r:nth-child(even) { border-left: 0; } .r h3 { font-size: 15px; } .r p { font-size: 16.5px; } .r b { font-size: 19px; }
  .sign { grid-template-columns: 1fr 1fr; } .it:nth-child(3) { border-left: 0; } .it:nth-child(n + 3) { border-top: 1px solid var(--ag-line-soft); } .it { padding: 18px 8px; } .it b { font-size: 26px; }
  ol { grid-template-columns: 1fr; gap: 8px; } .ratio .ag-btn { width: 100%; justify-content: center; }
}
</style>
