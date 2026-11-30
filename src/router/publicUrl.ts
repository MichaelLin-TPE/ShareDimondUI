// 公開頁(官網 / 修羅 / 事前預約)走沒有 # 的網址,分寶後台照舊走 #。
// 2026-11-30 使用者:「不要再有 # 這個了 在 LINE 會顯示不出來」—— # 後面的字不會送到伺服器,LINE 抓不到那一頁的標題和圖。
// 後台不能跟著改:後端寄的重設密碼信、推播通知的連結都寫死 /#/...。
const PUBLIC = /^\/(aegis|shura|reserve)(\/|$)/

export const isPublic = (path: string) => PUBLIC.test(path)

/** 舊錨點 /aegis/features#eye → /aegis/features?at=eye;結尾斜線拿掉 */
function clean(full: string) {
  const u = new URL(full, location.origin)
  if (u.hash.length > 1) u.searchParams.set('at', decodeURIComponent(u.hash.slice(1)))
  const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname
  return path + u.search
}

/** 建路由之前先把網址整理好;回傳這次要不要用沒有 # 的路由。 */
export function prepareUrl(): boolean {
  const h = location.hash
  if (h.startsWith('#/')) {
    const target = h.slice(1)
    if (isPublic(target.split(/[?#]/)[0]!)) {
      // 舊連結 /#/aegis/... 、/reserve/#/reserve/create:外層的 ?參數 也帶過去(廣告追蹤碼)
      const u = new URL(target, location.origin)
      new URLSearchParams(location.search).forEach((v, k) => { if (!u.searchParams.has(k)) u.searchParams.set(k, v) })
      history.replaceState(null, '', clean(u.pathname + u.search + u.hash))
    } else if (isPublic(location.pathname)) {
      location.replace('/' + h) // 從公開頁的網址進後台:換回根目錄
      return false
    }
  } else if (isPublic(location.pathname)) {
    history.replaceState(null, '', clean(location.pathname + location.search + h))
  }
  return isPublic(location.pathname)
}
