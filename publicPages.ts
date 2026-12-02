// 公開頁的靜態進入點:打包完替每一頁產一份自己的 index.html(標題、說明、分享圖),
// LINE / FB / Google 直接抓網址就讀得到,不必先跑程式。路由那邊見 src/router/publicUrl.ts。
// 加公開頁:router 加一行之後,這裡也加一筆(沒加的話直接打網址會是 404 再轉過去,分享卡出不來)。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

const SITE = 'https://gameshare-system.com'
const STILL = '/aegis/hero-still.jpg'
interface Page { path: string; title: string; desc: string; image?: string; tpl?: 'index' | 'reserve' }

const PAGES: Page[] = [
  { path: 'aegis', title: '暮光天堂 TWILIGHT｜長期經營的經典天堂', desc: '不賣裝備、不開短期,強大靠自己打。王裝、符文、娃娃全部從怪身上掉,倍率與機率全部公開。' },
  { path: 'aegis/news', title: '最新消息｜暮光天堂', desc: '暮光天堂每一版更新的新內容、調整與修正。' },
  { path: 'aegis/classes', title: '職業介紹｜暮光天堂', desc: '君主、騎士、妖精、法師、黑妖,加上全新職業修羅。' },
  { path: 'aegis/features', title: '遊戲特色｜暮光天堂', desc: '這裡才有的玩法:副本、屠龍遠征、龍之魔眼、房地產、擂台、賽季,每一項都有完整規則。' },
  { path: 'aegis/drops', title: '打寶查詢｜暮光天堂', desc: '查道具從哪隻怪掉、哪張地圖打得到。' },
  { path: 'aegis/server', title: '伺服器設置｜暮光天堂', desc: '倍率、等級上限、衝裝機率,全部公開。' },
  { path: 'aegis/skills', title: '技能介紹｜暮光天堂', desc: '各職業的技能與平衡算法。' },
  { path: 'aegis/sponsor', title: '贊助介紹 神盾通行證｜暮光天堂', desc: '神盾通行證:經驗 +30%、副本多一次、王直達每天 3 趟免費、簽到與討伐多一份。元寶比值 1:1。' },
  { path: 'aegis/contact', title: '聯絡客服｜暮光天堂', desc: '加 LINE 找暮光天堂客服。' },
  { path: 'aegis/play', title: '點我玩遊戲｜暮光天堂', desc: '下載登入器、解壓、點兩下,更新跑完就進遊戲。' },
  { path: 'shura', title: '全新職業 修羅｜暮光天堂', desc: '一旦拔刀,便不再回頭。不向神祈禱,也不借龍的力量,她只相信手中那把太刀。', image: '/shura/og.jpg' },
  { path: 'reserve/create', title: '預約創角｜暮光天堂 事前預約', desc: '建立帳號、創角、先搶名字,開服直接登入。', tpl: 'reserve' },
  { path: 'reserve/td', title: '天堂塔防｜暮光天堂 事前預約', desc: '用預約帳號就能玩,守住女神像,排行前面的開服有獎。', tpl: 'reserve' },
]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function render(tpl: string, p: Page) {
  const url = `${SITE}/${p.path}/`
  const img = SITE + (p.image ?? STILL)
  const t = esc(p.title), d = esc(p.desc)
  const head = `<title>${t}</title>
    <meta name="description" content="${d}">
    <link rel="canonical" href="${url}">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="zh_TW">
    <meta property="og:site_name" content="暮光天堂 TWILIGHT">
    <meta property="og:title" content="${t}">
    <meta property="og:description" content="${d}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${img}">
    <meta property="og:image:alt" content="${t}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${t}">
    <meta name="twitter:description" content="${d}">
    <meta name="twitter:image" content="${img}">`
  // 先拿掉範本(主站 / 預約站)自己的標題、說明、分享卡、結構化資料、無 JS 內文,再放這一頁的
  const out = tpl
    .replace(/<title>[\s\S]*?<\/title>/, '@@HEAD@@')
    .replace(/<meta\s+(?:name="(?:description|keywords|author|robots|twitter:[^"]*)"|property="og:[^"]*")[^>]*>\s*/g, '')
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="/favicon.ico">')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')
    .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><h1>${t}</h1><p>${d}</p></noscript>`)
  if (!out.includes('@@HEAD@@')) throw new Error(`公開頁 ${p.path}:範本裡找不到 <title>`)
  return out.replace('@@HEAD@@', () => head)
}

export function publicPages(): Plugin {
  let out = 'dist'
  return {
    name: 'public-pages',
    apply: 'build',
    configResolved(c) { out = c.build.outDir },
    closeBundle() {
      const tpl = { index: readFileSync(join(out, 'index.html'), 'utf8'), reserve: readFileSync(join(out, 'reserve/index.html'), 'utf8') }
      for (const p of PAGES) {
        const f = join(out, p.path, 'index.html')
        mkdirSync(dirname(f), { recursive: true })
        writeFileSync(f, render(tpl[p.tpl ?? 'index'], p))
      }
    },
  }
}
