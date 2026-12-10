<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAlert } from '@/utils/alerts.ts'
import { generateSignature } from '@/utils/SignTools.ts'
import { resetSession } from '@/utils/session'

// 會長的「方案與付款」頁(綠界)。血盟過期也進得來:登入時過期的會長會被直接帶到這裡續約。
const API = 'https://api.gameshare-system.com'
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

interface Offer {
  yearly: boolean
  plan: string
  amount: number
  label: string
}
interface AutoRenew {
  merchantTradeNo: string
  yearly: boolean
  amount: number
  paidTimes: number
  lastFailed: boolean
  lastMessage: string | null
}
interface Awaiting {
  merchantTradeNo: string
  amount: number
  paymentType: string | null
  bankCode: string | null
  vAccount: string | null
  paymentNo: string | null
  barcodes: string[] | null
  payExpire: string | null
}
interface HistoryRow {
  receivedAt: string
  amount: number
  plan: string | null
  days: number
}
interface BillingStatus {
  onlinePaymentEnabled: boolean
  clanName: string
  expiresAtMs: number | null
  expired: boolean
  activeMembers: number
  large: boolean
  offers: Offer[]
  autoRenew: AutoRenew | null
  awaiting: Awaiting[]
  history: HistoryRow[]
}

const status = ref<BillingStatus | null>(null)
const loading = ref(true)
const loadError = ref('')
const yearly = ref(false)
const busy = ref(false)

const resultBanner = computed(() => {
  switch (route.query.r) {
    case 'paid':
      return { cls: 'ok', text: '付款成功,使用期限已延長。' }
    case 'awaiting':
      return { cls: 'info', text: '已取得繳費資訊,請在期限內完成繳費;繳費完成後會自動延長。' }
    case 'failed':
      return { cls: 'bad', text: '付款沒有完成,請再試一次。' }
    default:
      return null
  }
})

const selectedOffer = computed(() => status.value?.offers.find((o) => o.yearly === yearly.value) ?? null)
const monthlyOffer = computed(() => status.value?.offers.find((o) => !o.yearly) ?? null)
const yearlyOffer = computed(() => status.value?.offers.find((o) => o.yearly) ?? null)
const yearlySaving = computed(() => {
  const m = monthlyOffer.value
  const y = yearlyOffer.value
  return m && y ? m.amount * 12 - y.amount : 0
})

const daysLeft = computed(() => {
  const ms = status.value?.expiresAtMs
  if (!ms) return null
  return Math.ceil((ms - Date.now()) / 86400000)
})

function fmtDate(ms: number | null | undefined) {
  if (!ms) return '—'
  const d = new Date(ms)
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
}
function fmtMoney(n: number) {
  return `NT$ ${Number(n).toLocaleString()}`
}
function planName(plan: string | null) {
  switch (plan) {
    case 'MONTHLY':
      return '月繳'
    case 'YEARLY':
      return '年繳'
    case 'LARGE_MONTHLY':
      return '大型公會月繳'
    case 'LARGE_YEARLY':
      return '大型公會年繳'
    default:
      return '其他'
  }
}
function payTypeName(t: string | null) {
  if (!t) return '繳費資訊'
  if (t.startsWith('ATM')) return 'ATM 轉帳'
  if (t.startsWith('CVS')) return '超商代碼繳費'
  if (t.startsWith('BARCODE')) return '超商條碼繳費'
  return t
}

function authHeaders() {
  const ts = Math.floor(Date.now() / 1000).toString()
  return {
    Authorization: `Bearer ${authStore.authToken}`,
    'Content-Type': 'application/json',
    Sign: generateSignature(ts),
    TimeStamp: ts,
  }
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const res = await fetch(`${API}/billing/status`, { headers: authHeaders() })
    const data = await res.json()
    if (!res.ok) {
      loadError.value = data.message || '讀取失敗'
      return
    }
    status.value = data
    if (data.autoRenew) yearly.value = data.autoRenew.yearly
  } catch {
    loadError.value = '讀取失敗,請稍後再試'
  } finally {
    loading.value = false
  }
}

/** 後端回綠界表單 → 建一個 form 直接送出,瀏覽器跳到綠界付款頁 */
function submitToEcpay(action: string, fields: Record<string, string>) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = action
  form.acceptCharset = 'UTF-8'
  Object.entries(fields).forEach(([k, v]) => {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = k
    input.value = v
    form.appendChild(input)
  })
  document.body.appendChild(form)
  form.submit()
}

async function pay(method: 'CREDIT' | 'OFFLINE') {
  if (busy.value) return
  busy.value = true
  try {
    const res = await fetch(`${API}/billing/checkout`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ yearly: yearly.value, method }),
    })
    const data = await res.json()
    if (!res.ok) {
      useAlert.error(data.message || '建立訂單失敗')
      busy.value = false
      return
    }
    submitToEcpay(data.action, data.fields)
    // 頁面會跳走,busy 保持 true 避免重複點
  } catch {
    useAlert.error('建立訂單失敗,請稍後再試')
    busy.value = false
  }
}

async function cancelAutoRenew() {
  const ok = await useAlert.confirm('取消後不會再自動扣款,已付的期限照常使用到到期日。確定取消?', '取消自動續扣')
  if (!ok.isConfirmed) return
  busy.value = true
  try {
    const res = await fetch(`${API}/billing/cancel-auto-renew`, { method: 'POST', headers: authHeaders() })
    const data = await res.json()
    if (!res.ok) {
      useAlert.error(data.message || '取消失敗')
      return
    }
    useAlert.success(data.message || '已取消自動續扣')
    await load()
  } catch {
    useAlert.error('取消失敗,請稍後再試')
  } finally {
    busy.value = false
  }
}

function goBack() {
  router.replace('/clan/dashboard')
}
function logout() {
  resetSession()
  router.replace('/login')
}

onMounted(() => {
  if (!authStore.authToken) {
    router.replace('/login')
    return
  }
  load()
})
</script>

<template>
  <div class="billing-page">
    <div class="billing-wrap">
      <header class="bp-header">
        <div>
          <h1>方案與付款</h1>
          <p class="bp-sub">{{ status?.clanName ?? authStore.member?.clanName ?? '' }}</p>
        </div>
        <button v-if="status && !status.expired" class="bp-link" @click="goBack">回血盟大廳</button>
        <button v-else class="bp-link" @click="logout">登出</button>
      </header>

      <div v-if="resultBanner" class="bp-banner" :class="resultBanner.cls">{{ resultBanner.text }}</div>

      <div v-if="loading" class="bp-card bp-muted">讀取中…</div>
      <div v-else-if="loadError" class="bp-card bp-error">{{ loadError }}</div>

      <template v-else-if="status">
        <!-- 使用期限 -->
        <section class="bp-card bp-expiry" :class="{ expired: status.expired }">
          <div class="bp-expiry-label">使用期限</div>
          <div class="bp-expiry-date">{{ fmtDate(status.expiresAtMs) }}</div>
          <div class="bp-expiry-note">
            <template v-if="status.expired">已到期,續約後全盟成員即可恢復使用</template>
            <template v-else-if="daysLeft !== null">還剩 {{ daysLeft }} 天</template>
          </div>
        </section>

        <!-- 自動續扣中 -->
        <section v-if="status.autoRenew" class="bp-card">
          <div class="bp-row">
            <div>
              <div class="bp-title">信用卡自動續扣中</div>
              <div class="bp-muted">
                {{ status.autoRenew.yearly ? '每年' : '每月' }}自動扣 {{ fmtMoney(status.autoRenew.amount) }} ·
                已扣 {{ status.autoRenew.paidTimes }} 期
              </div>
              <div v-if="status.autoRenew.lastFailed" class="bp-warn">
                上次扣款失敗:{{ status.autoRenew.lastMessage || '請確認信用卡狀態' }}
              </div>
            </div>
            <button class="bp-btn ghost" :disabled="busy" @click="cancelAutoRenew">取消自動續扣</button>
          </div>
        </section>

        <!-- 待繳費 -->
        <section v-for="a in status.awaiting" :key="a.merchantTradeNo" class="bp-card">
          <div class="bp-title">待繳費:{{ payTypeName(a.paymentType) }}</div>
          <dl class="bp-info">
            <template v-if="a.vAccount">
              <dt>銀行代碼</dt>
              <dd>{{ a.bankCode }}</dd>
              <dt>虛擬帳號</dt>
              <dd class="mono">{{ a.vAccount }}</dd>
            </template>
            <template v-if="a.paymentNo">
              <dt>繳費代碼</dt>
              <dd class="mono">{{ a.paymentNo }}</dd>
            </template>
            <template v-if="a.barcodes">
              <dt>條碼</dt>
              <dd class="mono">
                <div v-for="(b, i) in a.barcodes" :key="i">{{ b }}</div>
              </dd>
            </template>
            <dt>金額</dt>
            <dd>{{ fmtMoney(a.amount) }}</dd>
            <dt>繳費期限</dt>
            <dd>{{ a.payExpire }}</dd>
          </dl>
          <div class="bp-muted small">繳費完成後會自動延長使用期限,不用回來通知。</div>
        </section>

        <!-- 選方案 + 付款 -->
        <section class="bp-card">
          <div class="bp-title">{{ status.expired ? '續約' : '延長使用期限' }}</div>
          <div v-if="status.large" class="bp-muted small">
            目前成員 {{ status.activeMembers }} 人,適用大型公會方案
          </div>

          <div class="bp-seg">
            <button class="bp-seg-btn" :class="{ active: !yearly }" @click="yearly = false">
              月繳 {{ monthlyOffer ? monthlyOffer.amount.toLocaleString() + ' 元' : '' }}
            </button>
            <button class="bp-seg-btn" :class="{ active: yearly }" @click="yearly = true">
              年繳 {{ yearlyOffer ? yearlyOffer.amount.toLocaleString() + ' 元' : '' }}
              <span v-if="yearlySaving > 0" class="bp-save">省 {{ yearlySaving.toLocaleString() }}</span>
            </button>
          </div>

          <div v-if="!status.onlinePaymentEnabled" class="bp-warn">線上付款尚未開放,請聯絡客服。</div>

          <div class="bp-pay">
            <button
              class="bp-btn primary"
              :disabled="busy || !status.onlinePaymentEnabled || !!status.autoRenew"
              @click="pay('CREDIT')"
            >
              信用卡 · 自動續扣
            </button>
            <button class="bp-btn" :disabled="busy || !status.onlinePaymentEnabled" @click="pay('OFFLINE')">
              ATM / 超商 · 單次付款
            </button>
          </div>
          <ul class="bp-notes">
            <li>信用卡:先扣 {{ selectedOffer ? fmtMoney(selectedOffer.amount) : '' }},之後{{ yearly ? '每年' : '每月' }}同一天自動扣款並延長,可隨時取消。</li>
            <li>ATM / 超商:付一期延長一期,不會自動扣款;到期前請再付。</li>
            <li v-if="selectedOffer && selectedOffer.amount > 20000">超商繳費單筆上限 2 萬元,此方案請用 ATM 或信用卡。</li>
            <li v-if="status.autoRenew">已有自動續扣中的方案;要換方案請先取消自動續扣。</li>
            <li>付款由綠界科技處理,本站不會經手你的卡號。</li>
          </ul>
        </section>

        <!-- 付款紀錄 -->
        <section v-if="status.history.length" class="bp-card">
          <div class="bp-title">付款紀錄</div>
          <table class="bp-table">
            <tbody>
              <tr v-for="(h, i) in status.history" :key="i">
                <td>{{ h.receivedAt.slice(0, 10).replace(/-/g, '/') }}</td>
                <td>{{ planName(h.plan) }}</td>
                <td class="num">{{ fmtMoney(h.amount) }}</td>
                <td class="num bp-muted">+{{ h.days }} 天</td>
              </tr>
            </tbody>
          </table>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.billing-page {
  min-height: 100vh;
  background: #0f111a;
  color: #e2e8f0;
  display: flex;
  justify-content: center;
  padding: 24px 16px 48px;
  box-sizing: border-box;
}
.billing-wrap {
  width: 100%;
  max-width: 560px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.bp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.bp-header h1 {
  margin: 0;
  font-size: 1.4rem;
}
.bp-sub {
  margin: 2px 0 0;
  color: #94a3b8;
  font-size: 0.85rem;
}
.bp-link {
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid #2e3147;
  background: transparent;
  color: #cbd5e1;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
  line-height: 1;
}
.bp-banner {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 0.9rem;
  border: 1px solid;
}
.bp-banner.ok {
  background: rgba(34, 197, 94, 0.12);
  border-color: rgba(34, 197, 94, 0.4);
  color: #86efac;
}
.bp-banner.info {
  background: rgba(59, 130, 246, 0.12);
  border-color: rgba(59, 130, 246, 0.4);
  color: #93c5fd;
}
.bp-banner.bad {
  background: rgba(239, 68, 68, 0.12);
  border-color: rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}
.bp-card {
  background: #171a26;
  border: 1px solid #2e3147;
  border-radius: 14px;
  padding: 16px;
  box-sizing: border-box;
}
.bp-title {
  font-weight: 700;
  margin-bottom: 6px;
}
.bp-muted {
  color: #94a3b8;
  font-size: 0.88rem;
}
.small {
  font-size: 0.8rem;
}
.bp-error {
  color: #fca5a5;
}
.bp-warn {
  margin-top: 8px;
  color: #fbbf24;
  font-size: 0.85rem;
}
.bp-expiry {
  text-align: center;
}
.bp-expiry.expired {
  border-color: rgba(239, 68, 68, 0.5);
}
.bp-expiry-label {
  color: #94a3b8;
  font-size: 0.8rem;
}
.bp-expiry-date {
  font-size: 1.8rem;
  font-weight: 700;
  margin: 4px 0;
  font-variant-numeric: tabular-nums;
}
.bp-expiry.expired .bp-expiry-date {
  color: #fca5a5;
}
.bp-expiry-note {
  color: #cbd5e1;
  font-size: 0.88rem;
}
.bp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.bp-seg {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 4px;
  gap: 4px;
  margin: 12px 0;
  background: #0f111a;
  border: 1px solid #2e3147;
  border-radius: 10px;
  box-sizing: border-box;
  overflow: hidden;
}
.bp-seg-btn {
  flex: 1 1 0;
  min-width: 0;
  height: 38px; /* 48 - 4*2 padding - 1*2 border */
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #94a3b8;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  line-height: 1;
  white-space: nowrap;
}
.bp-seg-btn.active {
  background: #2e3147;
  color: #f8fafc;
}
.bp-save {
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.18);
  color: #86efac;
}
.bp-pay {
  display: flex;
  align-items: stretch;
  gap: 10px;
  margin-top: 12px;
}
.bp-btn {
  flex: 1 1 0;
  min-width: 0;
  height: 48px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid #2e3147;
  background: #1f2333;
  color: #e2e8f0;
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  box-sizing: border-box;
}
.bp-btn.primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}
.bp-btn.ghost {
  flex: 0 0 auto;
  height: 36px;
  background: transparent;
  color: #fca5a5;
  border-color: rgba(239, 68, 68, 0.4);
  font-size: 0.85rem;
}
.bp-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.bp-notes {
  margin: 12px 0 0;
  padding-left: 18px;
  color: #94a3b8;
  font-size: 0.8rem;
  line-height: 1.6;
}
.bp-info {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 14px;
  margin: 8px 0;
  font-size: 0.92rem;
}
.bp-info dt {
  color: #94a3b8;
}
.bp-info dd {
  margin: 0;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: 0.5px;
}
.bp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}
.bp-table td {
  padding: 7px 4px;
  border-top: 1px solid #23263a;
}
.bp-table tr:first-child td {
  border-top: none;
}
.bp-table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 420px) {
  .bp-seg-btn {
    font-size: 0.82rem;
    gap: 4px;
  }
  .bp-save {
    padding: 2px 4px;
  }
  .bp-pay {
    flex-direction: column;
  }
  .bp-btn {
    flex: 0 0 auto;
  }
  .bp-row {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
