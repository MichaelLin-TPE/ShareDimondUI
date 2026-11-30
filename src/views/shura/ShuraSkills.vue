<script setup lang="ts">
// 四系技能:左邊選、右邊看遊戲裡的特效動畫;沒有特效的被動顯示技能水晶。
import { computed, ref } from 'vue'
import { SHURA_SCHOOLS, SHURA_SKILLS, type ShuraSchool } from '@/data/aegis/shura'
import { asset } from './shared'

const school = ref<ShuraSchool>('brand')
const list = computed(() => SHURA_SKILLS.filter((s) => s.school === school.value))
const id = ref(list.value[1]!.id)
const cur = computed(() => SHURA_SKILLS.find((s) => s.id === id.value)!)
const sc = computed(() => SHURA_SCHOOLS.find((s) => s.key === school.value)!)
const pick = (k: ShuraSchool) => {
  school.value = k
  id.value = (list.value.find((s) => s.kind !== '被動') ?? list.value[0]!).id
}
</script>

<template>
  <div class="sk" :class="school">
    <div class="tabs" role="tablist" aria-label="技能系別">
      <button v-for="s in SHURA_SCHOOLS" :key="s.key" type="button" role="tab" :aria-selected="s.key === school" :class="[s.key, { on: s.key === school }]" @click="pick(s.key)">
        <b>{{ s.name }}</b>
      </button>
    </div>
    <div class="body">
      <img class="bg" :key="school" :src="asset(`bg/${school}.jpg`)" alt="" />
      <div class="left">
        <p class="line">{{ sc.line }}</p>
        <div class="list">
          <button v-for="s in list" :key="s.id" type="button" :class="{ on: s.id === id }" :aria-pressed="s.id === id" @click="id = s.id">
            <img :src="asset(`crystal/${s.id}.webp`)" alt="" />
            <span><b>{{ s.name }}</b><i>{{ s.kind }}</i></span>
            <em>Lv {{ s.lv }}</em>
          </button>
        </div>
      </div>
      <div class="right" :key="cur.id">
        <div class="stage" :class="{ none: !cur.fx }">
          <img v-if="cur.fx" :src="asset(`fx/${cur.fx}.webp`)" :alt="cur.name + ' 特效'" />
          <img v-else class="cry" :src="asset(`crystal/${cur.id}.webp`)" alt="" />
          <p v-if="cur.fxNote" class="fn">{{ cur.fxNote }}</p>
        </div>
        <div class="txt">
          <h3>{{ cur.name }}<small>{{ cur.hook }}</small></h3>
          <p v-for="e in cur.effect" :key="e">{{ e }}</p>
          <dl><div><dt>學習等級</dt><dd>{{ cur.lv }}</dd></div><div><dt>消耗</dt><dd>{{ cur.cost }}</dd></div><div><dt>冷卻</dt><dd>{{ cur.cd }}</dd></div><div class="src"><dt>水晶來源</dt><dd>{{ cur.from }}<template v-if="cur.rare">,掉落全服廣播</template></dd></div></dl>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sk { --c: #ff3b2e; }
.sk.soul { --c: #a97dff; } .sk.chaos { --c: #ff5f9d; } .sk.shura { --c: #ffb347; }
.tabs { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid rgba(255, 255, 255, 0.16); }
.tabs button { all: unset; cursor: pointer; padding: 18px 0 20px; text-align: center; position: relative; color: var(--sr-bone-60); transition: color 0.25s; }
.tabs b { font-family: var(--sr-brush); font-weight: 400; font-size: clamp(26px, 4vw, 46px); line-height: 1.1; }
.tabs button::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--c); transform: scaleX(0); transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
.tabs button:hover { color: #fff; } .tabs .on { color: #fff; text-shadow: 0 0 30px var(--c); } .tabs .on::after { transform: scaleX(1); }
.tabs button:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
.body { position: relative; isolation: isolate; display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 44px; padding: 40px 0 0; min-height: 640px; }
.bg { position: absolute; inset: 0; left: 50%; width: 100vw; height: 100%; transform: translateX(-50%); object-fit: cover; opacity: 0.34; z-index: -1; -webkit-mask-image: linear-gradient(to bottom, transparent, #000 22%, #000 62%, transparent); mask-image: linear-gradient(to bottom, transparent, #000 22%, #000 62%, transparent); animation: bgin 0.8s ease both; }
@keyframes bgin { from { opacity: 0; } }
.line { font-family: var(--sr-serif); font-weight: 700; font-size: 18px; line-height: 1.75; color: #fff; margin-bottom: 22px; }
.list { display: flex; flex-direction: column; }
.list button { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 14px; height: 66px; padding: 0 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); transition: background 0.2s, padding 0.25s; }
.list img { width: 44px; height: 44px; object-fit: contain; filter: saturate(0.8) brightness(0.85); transition: filter 0.2s; }
.list span { flex: 1; display: flex; align-items: baseline; gap: 10px; } .list b { font-size: 17px; font-weight: 700; color: var(--sr-bone); } .list i { font-style: normal; font-size: 12.5px; color: var(--sr-bone-60); }
.list em { font-style: normal; font-size: 13px; color: var(--sr-bone-60); font-variant-numeric: tabular-nums; }
.list button:hover { background: rgba(255, 255, 255, 0.05); } .list .on { background: rgba(0, 0, 0, 0.5); padding-left: 22px; } .list .on b { color: #fff; } .list .on img { filter: drop-shadow(0 0 10px var(--c)); } .list .on em { color: var(--c); }
.list button:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
.right { animation: rin 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
@keyframes rin { from { opacity: 0; transform: translateX(22px); } }
.stage { position: relative; aspect-ratio: 5 / 3; background: #1d1a16; border: 1px solid rgba(255, 255, 255, 0.14); display: grid; place-items: center; overflow: hidden; box-shadow: 0 30px 80px -30px #000, 0 0 70px -24px var(--c); }
.stage img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
.fn { position: absolute; left: 0; right: 0; bottom: 18px; text-align: center; font-size: 14.5px; color: var(--sr-bone); text-shadow: 0 1px 8px #000; }
.stage.none { background: radial-gradient(circle at 50% 46%, color-mix(in srgb, var(--c) 34%, #14090c), #0a0607 70%); }
.stage .cry { inset: auto; position: static; width: 176px; height: 176px; object-fit: contain; image-rendering: auto; filter: drop-shadow(0 0 34px var(--c)); animation: fl 4s ease-in-out infinite alternate; }
@keyframes fl { from { transform: translateY(7px); } to { transform: translateY(-9px); } }
.txt { padding-top: 26px; }
.txt h3 { font-family: var(--sr-serif); font-weight: 900; font-size: 32px; line-height: 1.3; color: #fff; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 18px; margin-bottom: 12px; }
.txt small { font-family: var(--sr-sans); font-size: 17px; font-weight: 400; color: var(--c); }
.txt p { font-size: 16px; line-height: 1.85; color: var(--sr-bone); }
.txt dl { display: flex; flex-wrap: wrap; gap: 10px 40px; margin: 20px 0 0; padding-top: 16px; border-top: 1px solid rgba(255, 255, 255, 0.12); }
.txt dl div { display: flex; gap: 12px; font-size: 14.5px; } .txt dt { color: var(--sr-bone-60); white-space: nowrap; } .txt dl .src { flex-basis: 100%; } .txt dd { margin: 0; color: #fff; font-weight: 700; }
@media (max-width: 900px) {
  .body { grid-template-columns: minmax(0, 1fr); gap: 24px; padding-top: 26px; min-height: 0; }
  .list { flex-direction: row; overflow-x: auto; scrollbar-width: none; gap: 8px; margin: 0 -20px; padding: 0 20px 4px; }
  .list::-webkit-scrollbar { display: none; }
  .list button, .list .on { flex: none; flex-direction: column; justify-content: center; gap: 4px; width: 106px; height: 112px; padding: 0 6px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(0, 0, 0, 0.45); }
  .list span { flex: none; } .list b { font-size: 14px; white-space: nowrap; } .list i { display: none; } .list em { font-size: 12px; } .list .on { border-color: var(--c); }
  .fn { font-size: 13px; bottom: 10px; } .stage .cry { width: 120px; height: 120px; } .txt h3 { font-size: 27px; }
}
@media (prefers-reduced-motion: reduce) { .right, .stage .cry, .bg { animation: none; } }
</style>
