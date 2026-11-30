// 修羅頁共用:檔案路徑、要不要減少動態
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
// ?v= 是快取版本號,換圖 / 換影片就 +1
export const asset = (f: string) => `${base}/shura/${f}?v=2`
export const reduced = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
