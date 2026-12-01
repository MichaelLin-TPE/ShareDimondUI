<script setup lang="ts">
// 新職業「修羅」獨立節點 #/shura:主視覺 → 序章 → 拔刀 → 跳脫原生延遲 → 造型展示台 → 連招主片 → 四系技能 → 太刀六階 → 成長之路 → 收尾。
// 左邊那條紅穗照捲動進度往下垂、越來越紅(職業故事:每斬下一名強敵,紅穗的顏色就更深一分)。
// ⚠️ 根節點不能用 .ag-root(overflow-x: hidden 會讓序章的 sticky 失效),這裡用 overflow-x: clip。
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { SHURA_MILESTONES, SHURA_OPEN, SHURA_SKILLS, SHURA_TRIALS } from '@/data/aegis/shura'
import { asset, reduced } from './shared'
import ShuraStory from './ShuraStory.vue'
import ShuraSkills from './ShuraSkills.vue'
import ShuraKatana from './ShuraKatana.vue'
import ShuraFilm from './ShuraFilm.vue'
import ShuraModel from './ShuraModel.vue'
import ShuraCombo from './ShuraCombo.vue'
import ShuraDelay from './ShuraDelay.vue'

const status = SHURA_OPEN ? '現已開放' : '即將登場'
const root = ref<HTMLElement | null>(null)
const prog = ref(0)
const solid = ref(false)
const film = ref(false)
const mx = ref(0), my = ref(0)

const path = computed(() => [
  ...SHURA_SKILLS.map((s) => ({ lv: s.lv, name: s.name, note: s.hook, id: s.id, school: s.school as string })),
  ...SHURA_MILESTONES.map((m) => ({ ...m, id: '', school: '' })),
].sort((a, b) => a.lv - b.lv))

const onScroll = () => {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  prog.value = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)))
  solid.value = r.top < -40
}
const onMove = (e: PointerEvent) => {
  if (reduced || e.pointerType === 'touch') return
  mx.value = e.clientX / window.innerWidth - 0.5
  my.value = e.clientY / window.innerHeight - 0.5
}
const to = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
/** 紅穗的顏色:褪色的灰紅 → 血紅 */
const thread = computed(() => `rgb(${Math.round(96 + 159 * prog.value)}, ${Math.round(70 - 46 * prog.value)}, ${Math.round(74 - 30 * prog.value)})`)

// 羽毛與火星:只在主視覺畫面看得到時跑
const cv = ref<HTMLCanvasElement | null>(null)
let raf = 0
let stop = false
const startFeathers = (c: HTMLCanvasElement) => {
  const x = c.getContext('2d')
  if (!x) return
  let W = 0, H = 0
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0) }
  size()
  window.addEventListener('resize', size)
  const N = W < 800 ? 12 : 26
  const R = Math.random
  const fs = Array.from({ length: N }, () => ({ x: R() * W, y: R() * H, s: 9 + R() * 20, v: 14 + R() * 26, a: R() * 6.28, w: (R() - 0.5) * 1.3, p: R() * 6.28, red: R() < 0.4 }))
  const em = Array.from({ length: N * 2 }, () => ({ x: R() * W, y: R() * H, r: 0.7 + R() * 1.7, v: 16 + R() * 34, p: R() * 6.28 }))
  let last = performance.now()
  const step = (t: number) => {
    if (stop) { window.removeEventListener('resize', size); return }
    raf = requestAnimationFrame(step)
    const dt = Math.min(0.05, (t - last) / 1000); last = t
    if (c.getBoundingClientRect().bottom < 0) return
    x.clearRect(0, 0, W, H)
    for (const e of em) {
      e.y -= e.v * dt; e.x += Math.sin(t / 900 + e.p) * 12 * dt
      if (e.y < -5) { e.y = H + 5; e.x = R() * W }
      x.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t / 600 + e.p)); x.fillStyle = '#ff5a36'
      x.beginPath(); x.arc(e.x, e.y, e.r, 0, 6.3); x.fill()
    }
    for (const f of fs) {
      f.y += f.v * dt; f.x += Math.sin(t / 1100 + f.p) * 24 * dt; f.a += f.w * dt
      if (f.y > H + 30) { f.y = -30; f.x = R() * W }
      x.save(); x.translate(f.x, f.y); x.rotate(f.a); x.scale(1, 0.55 + 0.45 * Math.sin(t / 700 + f.p))
      x.globalAlpha = 0.82; x.fillStyle = f.red ? '#8e0f20' : '#0b090b'
      x.beginPath(); x.moveTo(-f.s, 0); x.quadraticCurveTo(0, -f.s * 0.5, f.s, 0); x.quadraticCurveTo(0, f.s * 0.34, -f.s, 0); x.fill()
      x.globalAlpha = 0.5; x.strokeStyle = f.red ? '#ff4a5c' : '#4a4148'; x.lineWidth = 0.8
      x.beginPath(); x.moveTo(-f.s * 1.25, 0); x.lineTo(f.s * 0.9, 0); x.stroke(); x.restore()
    }
    x.globalAlpha = 1
  }
  raf = requestAnimationFrame(step)
}

// 進畫面才亮 / 才播
const vid = ref<HTMLVideoElement | null>(null)
let io: IntersectionObserver | null = null
let prevTitle = ''
onMounted(() => {
  prevTitle = document.title
  document.title = '新職業 修羅｜神盾天堂'
  const FID = 'sr-fonts'
  if (!document.getElementById(FID)) {
    const l = document.createElement('link')
    l.id = FID; l.rel = 'stylesheet'
    // 毛筆字只下載用得到的那幾個字
    l.href = `https://fonts.googleapis.com/css2?family=Yuji+Boku&text=${encodeURIComponent('修羅烙印靈魂渾沌壹貳參肆伍刀')}&display=swap`
    document.head.appendChild(l)
    const s = document.createElement('link')
    s.rel = 'stylesheet'
    s.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@700;900&family=Noto+Sans+TC:wght@400;500;700&display=swap'
    document.head.appendChild(s)
  }
  document.body.scrollTop = 0
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0
  document.addEventListener('scroll', onScroll, { passive: true, capture: true })
  window.addEventListener('resize', onScroll)
  onScroll()
  if (!reduced && cv.value) startFeathers(cv.value)
  const els = Array.from(root.value?.querySelectorAll('.rv') ?? [])
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
  io = new IntersectionObserver((en) => en.forEach((e) => {
    if (e.target === vid.value) { if (e.isIntersecting && !reduced) vid.value?.play().catch(() => {}); else vid.value?.pause(); return }
    if (e.isIntersecting) e.target.classList.add('in')
  }), { threshold: 0.12 })
  els.forEach((e) => io!.observe(e))
  if (vid.value) io.observe(vid.value)
})
onUnmounted(() => {
  stop = true
  cancelAnimationFrame(raf)
  io?.disconnect()
  document.removeEventListener('scroll', onScroll, { capture: true })
  window.removeEventListener('resize', onScroll)
  document.title = prevTitle
})
const redraw = () => { if (vid.value) { vid.value.currentTime = 0.2; vid.value.play().catch(() => {}) } }
const NAV = [['story', '序章'], ['delay', '無延遲'], ['model', '造型'], ['combo', '連招'], ['skills', '技能'], ['katana', '太刀'], ['path', '成長']] as const
</script>

<template>
  <div ref="root" class="sr" @pointermove="onMove">
    <nav class="top" :class="{ solid }">
      <RouterLink to="/aegis" class="home">← 神盾天堂官網</RouterLink>
      <div class="lk"><button v-for="[k, n] in NAV" :key="k" type="button" @click="to(k)">{{ n }}</button></div>
      <RouterLink to="/aegis/play" class="go">進入遊戲</RouterLink>
    </nav>

    <div class="thread" aria-hidden="true" :style="{ '--p': prog, '--t': thread }">
      <i></i>
      <svg viewBox="0 0 24 70"><circle cx="12" cy="8" r="5" /><path d="M8 11 C3 34 3 48 6 64 L10 48 L12 69 L14 48 L18 64 C21 48 21 34 16 11 Z" /></svg>
    </div>

    <div class="hero">
      <div class="bg" :style="{ transform: `translate(${mx * -14}px, ${my * -10}px) scale(1.06)` }"><img :src="asset('bg/hero.jpg')" alt="" /></div>
      <div class="word" :style="{ transform: `translate(${mx * -34}px, ${my * -20}px)` }" aria-hidden="true"><b>修</b><b>羅</b></div>
      <canvas ref="cv" class="cv" aria-hidden="true"></canvas>
      <div class="fig" :style="{ transform: `translate(${mx * 26}px, ${my * 12}px)` }"><img :src="asset('hero.webp')" alt="修羅:銀髮黑衣、手持太刀的女劍士" /></div>
      <div class="fog"></div>
      <div class="hin">
        <div class="st">全新職業<em>{{ status }}</em></div>
        <h1><span class="vh">修羅</span><span class="l a">一旦拔刀,</span><span class="l b">便不再回頭。</span></h1>
        <p>不向神祈禱,也不借龍的力量。她只相信手中那把太刀,和刀柄上那一縷越來越紅的穗。</p>
        <button type="button" class="nd" @click="to('delay')"><b>首創</b>跳脫原生延遲,每一招各自冷卻</button>
        <div class="cta">
          <button type="button" class="bt pri" @click="film = true"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3 L17 10 L5 17 Z" /></svg>播放序章</button>
          <button type="button" class="bt" @click="to('model')">看她的刀</button>
        </div>
      </div>
      <button type="button" class="down" aria-label="往下看故事" @click="to('story')"><i></i></button>
    </div>

    <ShuraStory />

    <section id="draw" class="draw">
      <div class="wrap dg">
        <div class="vd rv"><video ref="vid" :src="asset('slash.mp4')" :poster="asset('slash.jpg')" muted loop playsinline preload="metadata"></video></div>
        <div class="dt rv">
          <h2>舉刀、踏步、沉腰,<br />一刀到底。</h2>
          <p class="big">近身持刀的劍士,不舉盾,不退後。她的防禦,就是下一刀。</p>
          <dl>
            <div><dt>武器</dt><dd>太刀、單手劍、匕首、弓(技能要拿太刀)</dd></div>
            <div><dt>資源</dt><dd>靈魂 20 顆、烙印 5 層</dd></div>
            <div><dt>出招</dt><dd>不走原生延遲,兩招之間只隔 0.3 秒</dd></div>
            <div><dt>專長</dt><dd>近戰爆發、收割殘血、定身</dd></div>
            <div><dt>職業本能</dt><dd>尖銳之刃:拿太刀近戰傷害最高 +15%</dd></div>
            <div><dt>加速</dt><dd>生命之樹果實,跑速與攻速都吃得到</dd></div>
            <div><dt>一般魔法</dt><dd>1 ~ 3 級都學得會</dd></div>
          </dl>
          <button type="button" class="bt" @click="redraw">再拔一次刀</button>
        </div>
      </div>
    </section>

    <section id="delay" class="sec dly">
      <div class="wrap">
        <div class="rv"><h2><em>首創</em>跳脫原生延遲</h2>
          <p class="big">原生的規則:放一招,整排技能一起變暗,等它跑完,才輪得到下一招。<br />修羅不吃這一套。每一招自己算自己的冷卻,誰也不拖累誰。手跟得上,刀就跟得上。</p></div>
        <div class="rv"><ShuraDelay /></div>
        <ul class="pts rv">
          <li><b>0.3<small>秒</small></b><span>兩招之間只隔這麼久,技能就是連著出</span></li>
          <li><b>5<small>招</small></b><span>十個能放的技能,有一半完全沒有冷卻</span></li>
          <li><b>0<small>拖累</small></b><span>斷頭台還在轉,靈魂破壞照砍、蜃景照穿</span></li>
        </ul>
        <p class="ft rv">每一招剩幾秒,直接在你的快捷鍵上轉圈倒數,轉完閃一下,就能再出。</p>
      </div>
    </section>

    <section id="model" class="sec mdl">
      <div class="wrap">
        <div class="hd rv"><h2>這就是你的修羅</h2><p>玩家客戶端裡的原圖,進遊戲看到的就是這樣。換把武器、揮一刀、跑一段,八個方向都看得到。</p></div>
        <div class="rv"><ShuraModel /></div>
      </div>
    </section>

    <section id="combo" class="core">
      <div class="wrap">
        <h2 class="rv">她的身上只有兩樣東西</h2>
        <div class="two">
          <article class="soul rv"><img :src="asset('bg/soul.jpg')" alt="" loading="lazy" /><div><b>靈魂</b><p>砍中敵人,魂就跟過來,敵人倒下再收兩顆,最多 20 顆。兩顆換一層烙印,兩顆連砍兩刀,五顆鎖住全場,全部燒掉就是一口血。</p></div></article>
          <article class="brand rv"><img :src="asset('bg/brand.jpg')" alt="" loading="lazy" /><div><b>烙印</b><p>殺意疊在自己身上,最多 5 層。不管先砍的是誰,疊出幾層,就能對任何人落下幾次斷頭台,疊得越多,第一刀越痛。</p></div></article>
        </div>
        <h3 class="loop rv">魂換烙印,烙印換命,命再換魂</h3>
        <div class="rv"><ShuraCombo /></div>
        <ol class="flow rv">
          <li><b>收</b><span>普攻 25% 收 1 顆魂,回 4 魔力</span></li>
          <li><b>烙</b><span>烙印之刃,2 顆魂換 1 層烙印,1 秒一發</span></li>
          <li><b>斬</b><span>斷頭台,烙印越多層越痛,最高 2.3 倍,2 秒一發</span></li>
          <li><b>還</b><span>敵人倒下,收回 2 顆魂、3 魔力,下一輪開始</span></li>
        </ol>
      </div>
    </section>

    <section id="skills" class="sec sks">
      <div class="wrap">
        <div class="hd rv"><h2>十七式</h2><p>四個系,全部專屬於修羅,握著太刀才使得出來。每一招都是遊戲裡的原畫面,直接打給你看。</p></div>
        <ShuraSkills />
      </div>
    </section>

    <section id="katana" class="sec kat">
      <div class="wrap">
        <div class="hd rv"><h2>六把太刀</h2><p>只有修羅拿得起來。每一階都更準、更重,也更躲不掉。</p></div>
        <div class="rv"><ShuraKatana /></div>
      </div>
    </section>

    <section id="path" class="sec">
      <div class="wrap">
        <div class="hd rv"><h2>成為修羅的路</h2><p>四關職業試煉送三把太刀、四個保命的技能;其他招式從怪物身上掉修羅水晶,學會就是你的。</p></div>
        <ol class="tri rv">
          <li v-for="q in SHURA_TRIALS" :key="q.lv"><span>{{ q.lv }} 級試煉</span><b>{{ q.name }}</b><em>送 {{ q.get }}</em></li>
        </ol>
        <ol class="path">
          <li v-for="p in path" :key="p.lv + p.name" class="rv" :class="p.school || 'ms'">
            <span class="lv">{{ p.lv }}</span>
            <img v-if="p.id" :src="asset(`crystal/${p.id}.webp`)" alt="" loading="lazy" /><i v-else></i>
            <div><b>{{ p.name }}</b><em>{{ p.note }}</em></div>
          </li>
        </ol>
      </div>
    </section>

    <section class="end">
      <img class="ebg" :src="asset('bg/end.jpg')" alt="" loading="lazy" />
      <div class="ein rv">
        <b class="br" aria-hidden="true">修羅</b>
        <h2>當紅穗紅得像血的那一天,</h2>
        <p>踏入無人到過境界的人,會是你。</p>
        <div class="cta">
          <RouterLink to="/aegis/play" class="bt pri">進入遊戲</RouterLink>
          <RouterLink to="/aegis/news" class="bt">最新消息</RouterLink>
        </div>
        <small v-if="!SHURA_OPEN">修羅即將登場,開放時間請看最新消息。職業內容以正式開放時為準。</small>
      </div>
    </section>

    <ShuraFilm v-if="film" @close="film = false" />
  </div>
</template>

<style scoped>
.sr {
  --sr-red: #e0142f; --sr-red-l: #ff5a66; --sr-bone: #e9dfda; --sr-bone-60: #b3a5a2;
  --sr-brush: 'Yuji Boku', 'Noto Serif TC', 'Noto Serif CJK TC', serif;
  --sr-serif: 'Noto Serif TC', 'Noto Serif CJK TC', 'PMingLiU', serif;
  --sr-sans: 'Noto Sans TC', system-ui, -apple-system, 'Segoe UI', 'Microsoft JhengHei', sans-serif;
  position: relative; width: 100%; background: #060304; color: var(--sr-bone); font-family: var(--sr-sans); line-height: 1.6; overflow-x: clip; -webkit-font-smoothing: antialiased;
}
.sr :deep(a) { color: inherit; text-decoration: none; } .sr :deep(a:hover) { background-color: transparent; }
.wrap { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 40px; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.top { position: fixed; top: 0; left: 0; right: 0; z-index: 60; height: 64px; padding: 0 32px; display: flex; align-items: center; gap: 24px; transition: background 0.3s; background: linear-gradient(rgba(0, 0, 0, 0.6), transparent); }
.top.solid { background: rgba(6, 3, 4, 0.88); backdrop-filter: blur(10px); }
.home { font-size: 14px; color: var(--sr-bone); white-space: nowrap; } .home:hover { color: #fff; }
.lk { flex: 1; display: flex; justify-content: center; gap: 4px; }
.lk button { all: unset; cursor: pointer; padding: 10px 16px; font-size: 14.5px; color: var(--sr-bone-60); transition: color 0.2s; } .lk button:hover { color: #fff; } .lk button:focus-visible, .home:focus-visible, .go:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.go { padding: 9px 22px; font-size: 14px; font-weight: 700; background: var(--sr-red); color: #fff !important; white-space: nowrap; transition: background 0.2s; } .go:hover { background: #ff2b47 !important; }

.thread { position: fixed; left: 22px; top: 64px; bottom: 0; width: 24px; z-index: 40; pointer-events: none; }
.thread i { position: absolute; left: 11px; top: 0; width: 2px; height: calc((100% - 78px) * var(--p)); background: linear-gradient(to bottom, transparent, var(--t) 60px); }
.thread svg { position: absolute; left: 0; top: calc((100% - 78px) * var(--p)); width: 24px; height: 70px; fill: var(--t); filter: drop-shadow(0 0 10px var(--t)); transform-origin: 50% 0; animation: sway 3.6s ease-in-out infinite alternate; }
@keyframes sway { from { transform: rotate(-7deg); } to { transform: rotate(8deg); } }

.hero { position: relative; height: 100vh; height: 100svh; min-height: 640px; overflow: hidden; isolation: isolate; }
.bg { position: absolute; inset: -24px; transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); } .bg img { width: 100%; height: 100%; object-fit: cover; animation: hz 26s ease-out both; } @keyframes hz { from { transform: scale(1.12); } }
.word { position: absolute; right: 35%; top: 50%; display: flex; flex-direction: column; margin-top: -45vh; transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
.word b { font-family: var(--sr-brush); font-weight: 400; font-size: min(43vh, 25vw); line-height: 1.02; color: #f6ebe6; opacity: 0.95; animation: ink 1.5s 0.25s cubic-bezier(0.1, 0.9, 0.2, 1) both; text-shadow: 0 0 90px rgba(200, 10, 40, 0.65); } .word b + b { animation-delay: 0.6s; }
@keyframes ink { from { opacity: 0; filter: blur(26px); transform: scale(1.25) translateY(-20px); } }
.fig { position: absolute; right: 4%; bottom: -9vh; height: 108vh; aspect-ratio: 768 / 1280; transition: transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1); }
.fig img { width: 100%; height: 100%; object-fit: contain; object-position: bottom; filter: drop-shadow(0 0 44px rgba(190, 10, 40, 0.42)); animation: figin 1.4s 0.75s cubic-bezier(0.1, 0.9, 0.2, 1) both, breathe 6s 2.2s ease-in-out infinite alternate; }
@keyframes figin { from { opacity: 0; transform: translateX(60px); filter: brightness(0) drop-shadow(0 0 60px #f03); } } @keyframes breathe { to { transform: translateY(-9px); } }
.cv { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.fog { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to right, rgba(6, 3, 4, 0.9), rgba(6, 3, 4, 0.5) 34%, transparent 58%), linear-gradient(to top, #060304 1%, rgba(6, 3, 4, 0.55) 20%, transparent 46%); }
.hin { position: absolute; left: 0; bottom: 13vh; padding: 0 40px 0 80px; width: min(680px, 56%); animation: up 1.1s 1s cubic-bezier(0.1, 0.9, 0.2, 1) both; } @keyframes up { from { opacity: 0; transform: translateY(34px); } }
.st { display: inline-flex; align-items: center; gap: 12px; font-size: 15px; font-weight: 700; color: #fff; } .st em { font-style: normal; padding: 3px 12px; background: var(--sr-red); font-size: 13.5px; }
.hin h1 { font-family: var(--sr-serif); font-weight: 900; font-size: clamp(40px, 5.2vw, 80px); line-height: 1.24; color: #fff; margin: 18px 0 18px; text-shadow: 0 4px 40px #000; } .hin .l { display: block; font-weight: 900; white-space: nowrap; } .hin .b { color: #ff3148; }
.hin p { font-size: 17.5px; line-height: 1.9; max-width: 25em; color: var(--sr-bone); text-shadow: 0 1px 14px #000; }
.cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
.bt { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 12px; height: 52px; padding: 0 30px; font-family: var(--sr-sans); font-size: 16px; font-weight: 700; color: #fff; border: 1px solid rgba(255, 255, 255, 0.4); background: rgba(0, 0, 0, 0.35); transition: background 0.2s, border-color 0.2s, box-shadow 0.2s; white-space: nowrap; }
.bt:hover { border-color: #fff; background: rgba(255, 255, 255, 0.08); } .bt.pri { background: var(--sr-red); border-color: var(--sr-red); } .sr .bt.pri:hover { background: #ff2b47; box-shadow: 0 0 40px rgba(255, 30, 60, 0.5); } .bt:focus-visible { outline: 2px solid #fff; outline-offset: 3px; } .bt svg { width: 16px; fill: currentColor; }
.down { all: unset; cursor: pointer; position: absolute; left: 50%; bottom: 22px; width: 44px; height: 56px; margin-left: -22px; } .down i { position: absolute; left: 21px; top: 0; width: 2px; height: 46px; background: linear-gradient(transparent, #fff); animation: dn 2s ease-in-out infinite; transform-origin: top; } @keyframes dn { 0% { transform: scaleY(0); } 55% { transform: scaleY(1); opacity: 1; } 100% { transform: scaleY(1); opacity: 0; } } .down:focus-visible { outline: 2px solid #fff; }

.rv { opacity: 0; transform: translateY(34px); transition: opacity 0.9s ease, transform 0.9s cubic-bezier(0.1, 0.9, 0.2, 1); } .rv.in { opacity: 1; transform: none; }
.sr h2 { font-family: var(--sr-serif); font-weight: 900; color: #fff; line-height: 1.3; font-size: clamp(32px, 4.6vw, 64px); }
.sec { padding: 110px 0; } .hd { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: end; gap: 12px 44px; margin-bottom: 42px; } .hd p { font-size: 17px; line-height: 1.8; max-width: 36em; color: var(--sr-bone-60); padding-bottom: 0.5em; }

.draw { background: #000; padding: 60px 0; } .dg { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 40px; }
.vd video { display: block; width: 100%; max-height: 108vh; object-fit: contain; -webkit-mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent); mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent); }
.big { font-size: 18px; line-height: 1.9; margin: 20px 0 24px !important; max-width: 30em; } .dt dl { margin: 0 0 32px; } .dt dl div { display: grid; grid-template-columns: 110px 1fr; padding: 13px 0; border-top: 1px solid rgba(255, 255, 255, 0.14); font-size: 16px; } .dt dt { color: var(--sr-bone-60); } .dt dd { margin: 0; color: #fff; }

.core { padding: 120px 0 40px; } .core h2 { text-align: center; margin-bottom: 46px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; } .two article { position: relative; min-height: 460px; overflow: hidden; display: flex; align-items: flex-end; } .two img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 1.4s cubic-bezier(0.2, 0.8, 0.2, 1); } .two article:hover img { transform: scale(1.06); }
.two article::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(4, 2, 3, 0.96) 8%, rgba(4, 2, 3, 0.55) 45%, transparent 75%); } .two div { position: relative; z-index: 1; padding: 34px 36px; } .two b { font-family: var(--sr-brush); font-weight: 400; font-size: 68px; line-height: 1.1; } .soul b { color: #c9b0ff; } .brand b { color: #ff6a5c; } .two p { font-size: 17px; line-height: 1.85; margin-top: 8px; max-width: 30em; }
.loop { font-family: var(--sr-serif); font-weight: 900; font-size: clamp(26px, 3.6vw, 48px); line-height: 1.4; color: #fff; text-align: center; margin: 96px 0 32px; }
.mdl { background: #060304; }
.dly { background: radial-gradient(90% 60% at 50% 0, rgba(150, 10, 34, 0.5), transparent); } .dly h2 { font-size: clamp(38px, 6.4vw, 92px); line-height: 1.2; } .dly h2 em { font-style: normal; display: inline-block; vertical-align: middle; font-size: 0.3em; line-height: 1; color: #fff; background: var(--sr-red); padding: 0.34em 0.5em; margin-right: 0.8em; } .dly .big { font-size: 19px; line-height: 1.95; color: var(--sr-bone); margin: 22px 0 46px; max-width: none; }
.pts { list-style: none; margin: 2px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; } .pts li { background: #12070a; padding: 30px 32px 32px; } .pts b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: 72px; line-height: 1.1; color: #fff; } .pts small { font-size: 24px; margin-left: 8px; color: var(--sr-red-l); } .pts span { display: block; margin-top: 8px; font-size: 16px; line-height: 1.7; color: var(--sr-bone-60); } .dly .ft { margin-top: 30px; text-align: center; font-size: 18px; color: var(--sr-bone); }
.nd { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; gap: 14px; margin-top: 18px; font-size: 19px; font-weight: 700; color: #fff; text-shadow: 0 1px 10px #000; } .nd b { font-size: 15px; padding: 5px 11px; background: var(--sr-red); text-shadow: none; } .nd:hover { color: var(--sr-red-l); } .nd:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.flow { list-style: none; margin: 2px 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; } .flow li { background: #12070a; padding: 26px 24px 28px; } .flow b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: 40px; line-height: 1.2; color: var(--sr-red-l); margin-bottom: 8px; } .flow span { font-size: 15.5px; line-height: 1.75; color: var(--sr-bone); }

.sks { overflow-x: clip; } .kat { background: radial-gradient(ellipse at 50% 34%, #24060d, #060304 68%); }

.tri { list-style: none; margin: 0 0 44px; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; } .tri li { background: #14070b; padding: 24px; border-top: 2px solid var(--sr-red); } .tri span { display: block; font-size: 14px; color: var(--sr-red-l); } .tri b { display: block; font-family: var(--sr-serif); font-weight: 900; font-size: 26px; color: #fff; margin: 4px 0 8px; } .tri em { font-style: normal; font-size: 15px; color: var(--sr-bone); }
.path { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 44px; } .path li { display: grid; grid-template-columns: 52px 52px 1fr; align-items: center; gap: 14px; height: 88px; border-top: 1px solid rgba(255, 255, 255, 0.12); }
.lv { font-family: var(--sr-serif); font-weight: 900; font-size: 32px; color: #fff; font-variant-numeric: tabular-nums; } .path img { width: 50px; height: 50px; object-fit: contain; } .path i { width: 14px; height: 14px; margin: auto; background: var(--sr-bone-60); transform: rotate(45deg); } .path b { display: block; font-size: 17px; font-weight: 700; color: #fff; line-height: 1.4; } .path em { font-style: normal; font-size: 13.5px; line-height: 1.5; color: var(--sr-bone-60); display: block; }
.path .brand .lv { color: #ff5a50; } .path .soul .lv { color: #b99bff; } .path .chaos .lv { color: #ff78ab; } .path .shura .lv { color: #ffbf5e; }

.end { position: relative; min-height: 92vh; display: grid; place-items: center; overflow: hidden; text-align: center; } .ebg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .end::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(6, 3, 4, 0.72), rgba(6, 3, 4, 0.3) 62%), linear-gradient(to bottom, #060304, transparent 26%, transparent 70%, #060304); }
.ein { position: relative; z-index: 1; padding: 120px 24px; } .br { display: block; font-family: var(--sr-brush); font-weight: 400; font-size: clamp(90px, 14vw, 210px); line-height: 1; color: #fff; text-shadow: 0 0 80px rgba(255, 20, 50, 0.8); margin-bottom: 26px; } .end h2 { font-size: clamp(26px, 3.6vw, 50px); } .ein p { font-family: var(--sr-serif); font-weight: 700; font-size: clamp(18px, 2vw, 27px); margin-top: 12px; } .ein .cta { justify-content: center; } .ein small { display: block; margin-top: 30px; font-size: 14px; color: var(--sr-bone); text-shadow: 0 1px 10px #000; }

@media (max-width: 900px) {
  .wrap { padding: 0 20px; } .lk { display: none; } .top { padding: 0 16px; height: 56px; justify-content: space-between; } .thread { left: -6px; top: 56px; }
  .fig { right: -22%; height: 84vh; bottom: 4vh; } .word { right: auto; left: 14px; margin-top: 0; top: 74px; } .word b { font-size: min(21vh, 34vw); }
  .fog { background: linear-gradient(to top, #060304 18%, rgba(6, 3, 4, 0.82) 40%, transparent 70%); } .hin { width: 100%; padding: 0 20px; bottom: 9vh; } .hin h1 { font-size: clamp(36px, 11vw, 56px); margin: 12px 0; } .hin p { font-size: 16px; line-height: 1.8; } .cta { margin-top: 20px; } .hin .bt { flex: 1; padding: 0 14px; } .down { display: none; }
  .sec { padding: 72px 0; } .hd { grid-template-columns: 1fr; margin-bottom: 28px; gap: 10px; } .hd p { font-size: 16px; padding: 0; }
  .dg { grid-template-columns: minmax(0, 1fr); gap: 10px; } .vd video { max-height: 78vh; } .core { padding: 72px 0 20px; } .loop { margin: 56px 0 20px; } .dly .big { font-size: 16.5px; margin: 16px 0 30px; } .dly .big br { display: none; } .pts { grid-template-columns: 1fr; } .pts li { display: grid; grid-template-columns: 130px 1fr; align-items: center; padding: 16px; } .pts b { font-size: 46px; white-space: nowrap; } .pts small { font-size: 17px; margin-left: 4px; } .pts span { margin: 0; font-size: 15px; } .dly .ft { font-size: 16px; } .nd { font-size: 16.5px; } .two { grid-template-columns: 1fr; } .two article { min-height: 380px; } .two div { padding: 24px 20px; } .flow { grid-template-columns: 1fr 1fr; } .flow li { padding: 20px 16px; }
  .path { grid-template-columns: 1fr; } .tri { grid-template-columns: 1fr 1fr; margin-bottom: 28px; } .tri li { padding: 16px; } .tri b { font-size: 21px; } .ebg { object-position: 16% 50%; }
}
@media (min-width: 901px) and (max-width: 1150px) { .path { grid-template-columns: 1fr 1fr; } .lk button { padding: 10px; } }
@media (prefers-reduced-motion: reduce) { .sr *, .sr { animation: none !important; } .rv { opacity: 1; transform: none; transition: none; } }
</style>
