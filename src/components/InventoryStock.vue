<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useBiddingTreasureStore, type RawTreasure } from '@/stores/biddingTreasure.ts'
import { useAuthStore } from '@/stores/auth.ts'
import { REMARK_WAREHOUSE } from '@/composables/remarkOptions.ts'
import { useAlert } from '@/utils/alerts.ts'
import { generateSignature } from '@/utils/SignTools.ts'

const biddingStore = useBiddingTreasureStore()
const authStore = useAuthStore()
let unsubscribeWS: (() => void) | null = null

// 只認備註「已繳倉庫」,其餘一律不算庫存(不看 status)
const isWarehouse = (remark?: string) => (remark || '').trim() === REMARK_WAREHOUSE

interface StockItem {
  itemName: string
  count: number
}

// 全盟彙總:把所有「已繳倉庫」的道具,依物品名統計件數
const stocks = computed<StockItem[]>(() => {
  const map = new Map<string, number>()
  for (const t of biddingStore.rawTreasures) {
    if (!isWarehouse(t.remark)) continue
    const name = t.itemName || '(未知)'
    map.set(name, (map.get(name) ?? 0) + 1)
  }
  // 依物品名排序(穩定),不依件數 — 入庫/出庫後件數會變,但位置維持不動
  return [...map]
    .map(([itemName, count]) => ({ itemName, count }))
    .sort((a, b) => a.itemName.localeCompare(b.itemName))
})

const totalPieces = computed(() => stocks.value.reduce((s, i) => s + i.count, 0))
const totalKinds = computed(() => stocks.value.length)

// 道具太多不好找:依物品名即時過濾(大小寫不拘)
const keyword = ref('')
const filteredStocks = computed<StockItem[]>(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return stocks.value
  return stocks.value.filter((s) => s.itemName.toLowerCase().includes(k))
})

// ===== 入庫待競標(預約競標):+1 名單已鎖定,等幹部按「開始競標」 =====
const reservedTickets = computed<RawTreasure[]>(() =>
  biddingStore.rawTreasures.filter((t) => t.status === 'STOCKED'),
)
const typeLabel = (t: RawTreasure) => (t.treasureType === 'RANDOM_BUYER' ? '固定金額' : '出價競標')
const attendeeNames = (t: RawTreasure) =>
  (t.treasureAttendanceList || []).map((a) => a.userName).join('、') || '(沒有人)'

const startingCode = ref('')
const startBidding = async (t: RawTreasure) => {
  if (startingCode.value) return
  const count = t.treasureAttendanceList?.length ?? 0
  const result = await useAlert.confirm(
    `「${t.itemName}」開始${typeLabel(t)}?底價 ${Number(t.lowestPrice).toLocaleString()} ${t.currency},只有分紅名單 ${count} 人能${t.treasureType === 'RANDOM_BUYER' ? '登記' : '出價'},時間照血盟競標設定。`,
    '開始競標',
  )
  if (!result.isConfirmed) return
  startingCode.value = t.treasureCode
  try {
    const ts = Math.floor(Date.now() / 1000).toString()
    const res = await fetch('https://api.gameshare-system.com/start-stocked-bidding', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authStore.authToken}`,
        'Content-Type': 'application/json',
        Sign: generateSignature(ts),
        TimeStamp: ts,
      },
      body: JSON.stringify({ ticketCode: t.treasureCode }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      useAlert.error(data?.message ?? '開始競標失敗,請再試一次')
      return
    }
    useAlert.success(data?.message ?? '已開始競標!')
  } catch (e) {
    console.error(e)
    useAlert.error('開始競標失敗,請再試一次')
  } finally {
    startingCode.value = ''
    biddingStore.refresh()
  }
}

onMounted(() => {
  biddingStore.refresh()
  const clanId = authStore?.member?.clanId
  if (clanId) unsubscribeWS = biddingStore.subscribe(clanId)
})
onUnmounted(() => {
  unsubscribeWS?.()
  unsubscribeWS = null
})
</script>

<template>
  <div class="inv-wrap">
    <div class="inv-head">
      <h2>🗃️ 目前庫存</h2>
      <span class="inv-total" v-if="totalPieces > 0">
        {{ totalKinds }} 種 · 共 {{ totalPieces }} 件
      </span>
    </div>

    <section v-if="reservedTickets.length > 0" class="rsv-wrap">
      <div class="rsv-head">
        <h3>📦 入庫待競標</h3>
        <span class="rsv-count">{{ reservedTickets.length }} 件</span>
      </div>
      <p class="inv-hint">
        開單時選「先入庫」的道具,分紅名單已鎖定。時間到了按「開始競標」,只有名單上的人能出價。
      </p>
      <div class="rsv-list">
        <div v-for="t in reservedTickets" :key="t.treasureCode" class="rsv-card">
          <div class="rsv-top">
            <span class="rsv-name">{{ t.itemName }}</span>
            <span class="rsv-type">{{ typeLabel(t) }}</span>
          </div>
          <div class="rsv-row">
            <span class="rsv-label">底價</span>
            <span class="rsv-value rsv-price">
              {{ Number(t.lowestPrice).toLocaleString() }} {{ t.currency }}
            </span>
          </div>
          <div class="rsv-row">
            <span class="rsv-label">首領 / 開單者</span>
            <span class="rsv-value">{{ t.bossName }} · {{ t.ticketOwerName }}</span>
          </div>
          <div class="rsv-row">
            <span class="rsv-label">分紅名單 {{ t.treasureAttendanceList?.length ?? 0 }} 人</span>
            <span class="rsv-value">{{ attendeeNames(t) }}</span>
          </div>
          <div class="rsv-row">
            <span class="rsv-label">備註</span>
            <span class="rsv-value" :class="{ 'rsv-warn': !isWarehouse(t.remark) }">
              {{ t.remark || '無' }}{{ isWarehouse(t.remark) ? '' : '(還沒繳倉庫)' }}
            </span>
          </div>
          <button
            class="rsv-btn"
            :disabled="startingCode === t.treasureCode"
            @click="startBidding(t)"
          >
            {{ startingCode === t.treasureCode ? '開標中...' : '🔔 開始競標' }}
          </button>
        </div>
      </div>
    </section>

    <p class="inv-hint">
      統計所有已繳交至倉庫(備註「已繳倉庫」)的道具,依物品彙總目前持有件數。此區僅幹部以上可見。
    </p>

    <div v-if="stocks.length > 0" class="search-bar">
      <input
        v-model="keyword"
        type="text"
        placeholder="🔍 搜尋道具名稱..."
        class="search-input"
      />
      <span v-if="keyword.trim()" class="inv-search-count">符合 {{ filteredStocks.length }} 種</span>
    </div>

    <div v-if="stocks.length === 0" class="inv-empty">
      <span class="inv-empty-icon">📭</span>
      <p>目前倉庫沒有任何已入庫的道具。</p>
    </div>

    <div v-else-if="filteredStocks.length === 0" class="inv-empty">
      <span class="inv-empty-icon">🔍</span>
      <p>找不到符合「{{ keyword.trim() }}」的道具。</p>
    </div>

    <div v-else class="inv-grid">
      <div v-for="s in filteredStocks" :key="s.itemName" class="inv-tile">
        <span class="inv-item-name">{{ s.itemName }}</span>
        <span class="inv-item-count">×{{ s.count }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inv-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.inv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.inv-head h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 800;
  color: #f8fafc;
}
.inv-total {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  background: rgba(var(--c-light-rgb), 0.12);
  color: var(--c-light);
  border: 1px solid rgba(var(--c-light-rgb), 0.35);
  white-space: nowrap;
}
.inv-hint {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
  line-height: 1.5;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
}
.search-input {
  flex: 1;
  height: 42px;
  padding: 0 14px;
  background: #0f111a;
  border: 1px solid #2e3147;
  border-radius: 10px;
  color: #e2e8f0;
  font-size: 0.9rem;
  outline: none;
  transition: border-color 0.12s, box-shadow 0.12s;
}
.search-input:focus {
  border-color: var(--c-light);
  box-shadow: 0 0 0 3px rgba(var(--c-light-rgb), 0.15);
}
.search-input::placeholder {
  color: #475569;
}
.inv-search-count {
  flex-shrink: 0;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--c-light);
  white-space: nowrap;
}

.inv-empty {
  text-align: center;
  padding: 48px 16px;
  color: #94a3b8;
}
.inv-empty-icon {
  font-size: 2.4rem;
  display: block;
  margin-bottom: 10px;
}
.inv-empty p {
  margin: 0;
  font-size: 0.95rem;
}

.inv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}
.inv-tile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  background: #1a1f2e;
  border: 1px solid #334155;
  border-radius: 12px;
  transition: border-color 0.12s, background 0.12s;
}
.inv-tile:hover {
  border-color: var(--c-light);
  background: #131c30;
}
.inv-item-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: #e2e8f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.inv-item-count {
  flex-shrink: 0;
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--c-light);
  font-variant-numeric: tabular-nums;
}

.rsv-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid rgba(251, 191, 36, 0.35);
  border-radius: 14px;
  background: rgba(251, 191, 36, 0.05);
}
.rsv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.rsv-head h3 {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: #fbbf24;
}
.rsv-count {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fbbf24;
  border: 1px solid rgba(251, 191, 36, 0.45);
  white-space: nowrap;
}
.rsv-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}
.rsv-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  background: #1a1f2e;
  border: 1px solid #334155;
  border-radius: 12px;
  min-width: 0;
}
.rsv-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}
.rsv-name {
  font-size: 1rem;
  font-weight: 700;
  color: #f8fafc;
  min-width: 0;
  overflow-wrap: anywhere;
}
.rsv-type {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--c-light);
  background: rgba(var(--c-light-rgb), 0.12);
}
.rsv-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  font-size: 0.82rem;
  line-height: 1.5;
}
.rsv-label {
  flex-shrink: 0;
  color: #94a3b8;
}
.rsv-value {
  min-width: 0;
  color: #e2e8f0;
  text-align: right;
  overflow-wrap: anywhere;
}
.rsv-price {
  font-weight: 800;
  color: #fbbf24;
  font-variant-numeric: tabular-nums;
}
.rsv-warn {
  color: #f87171;
}
.rsv-btn {
  /* 卡片等高時按鈕一律貼底,左右兩張的按鈕才會對齊 */
  margin-top: auto;
  height: 40px;
  border: none;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 700;
  color: #1a1207;
  background: #fbbf24;
  cursor: pointer;
  transition: filter 0.12s;
}
.rsv-btn:hover:not(:disabled) {
  filter: brightness(1.08);
}
.rsv-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

@media (max-width: 768px) {
  .inv-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
