<script setup lang="ts">
// 儲值對帳(2026-12-11):每日總表 → 點一天看明細;異常另外列;明細可匯出 CSV(Excel 直接開)
import { computed, onMounted, ref } from 'vue'
import { useAdminClient, fmtMoney, API_BASE } from '@/composables/adminClient'

const { callApi, showToast, copy, adminToken } = useAdminClient()

type Day = {
  date: string
  created: number
  unpaid: number
  failed: number
  paidCount: number
  paidAmount: number
  deliveredCount: number
  deliveredAmount: number
  claimedCount: number
  claimedAmount: number
  paidByMethod: Record<string, number>
  paidCountByMethod: Record<string, number>
}
type Row = {
  merchantTradeNo: string
  account: string
  amount: number
  status: string
  statusLabel: string
  paymentType: string
  paymentGroup: string
  ecpayTradeNo: string
  lastRtnCode: string
  lastRtnMsg: string
  createdAt: string
  paidAt: string
  deliveredAt: string
  claimedAt: string
  grantId: number | null
  claimCharacter: string
  problems: string[]
}
type Report = { from: string; to: string; days: Day[]; total: Day; anomalies: Row[]; generatedAt: string }

function ymd(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const today = new Date()
const from = ref(ymd(new Date(today.getTime() - 29 * 86400000)))
const to = ref(ymd(today))

const report = ref<Report | null>(null)
const loading = ref(false)

const STATUS_OPTIONS = [
  { v: 'all', t: '全部' },
  { v: 'money', t: '有收到錢的' },
  { v: 'unpaid', t: '未付款' },
  { v: 'failed', t: '付款失敗' },
  { v: 'paid', t: '已付款待派發' },
  { v: 'delivered', t: '已派發待領取' },
  { v: 'claimed', t: '已領取' },
  { v: 'problem', t: '有異常' },
]
const detailFrom = ref('')
const detailTo = ref('')
const q = ref('')
const status = ref('all')
const rows = ref<Row[]>([])
const rowsLoading = ref(false)
const rowsLoaded = ref(false)

const methods = computed(() => Object.keys(report.value?.total.paidByMethod ?? {}).sort())
const rowsTotal = computed(() => rows.value.reduce((s, r) => s + (r.paidAt ? r.amount : 0), 0))

function qs(extra: Record<string, string>) {
  const p = new URLSearchParams()
  Object.entries(extra).forEach(([k, v]) => v && p.set(k, v))
  return p.toString()
}

async function loadReport() {
  loading.value = true
  try {
    report.value = await callApi<Report>('GET', `/admin/recharge/report?${qs({ from: from.value, to: to.value })}`)
    from.value = report.value.from
    to.value = report.value.to
  } catch (e) {
    showToast('error', (e as Error).message)
  } finally {
    loading.value = false
  }
}

async function loadRows() {
  rowsLoading.value = true
  try {
    rows.value = await callApi<Row[]>(
      'GET',
      `/admin/recharge/orders?${qs({ from: detailFrom.value, to: detailTo.value, q: q.value.trim(), status: status.value })}`,
    )
    rowsLoaded.value = true
  } catch (e) {
    showToast('error', (e as Error).message)
  } finally {
    rowsLoading.value = false
  }
}

function openDay(date: string) {
  detailFrom.value = date
  detailTo.value = date
  loadRows()
}
function openRange() {
  detailFrom.value = from.value
  detailTo.value = to.value
  loadRows()
}

async function downloadCsv() {
  const f = detailFrom.value || from.value
  const t = detailTo.value || to.value
  try {
    const res = await fetch(
      `${API_BASE}/admin/recharge/csv?${qs({ from: f, to: t, q: q.value.trim(), status: status.value })}`,
      { headers: { 'X-Admin-Token': adminToken.value } },
    )
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = `recharge_${f}_${t}.csv`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    showToast('error', (e as Error).message)
  }
}

function pillClass(r: Row) {
  if (r.problems.length) return 'pill-cancelled'
  if (r.claimedAt) return 'pill-settled'
  if (r.status === 'DELIVERED') return 'pill-on'
  if (r.status === 'PAID') return 'pill-pending'
  if (r.status === 'FAILED') return 'pill-cancelled'
  return 'pill-off'
}
function nt(n: number) {
  return n ? fmtMoney(n) : '-'
}

onMounted(async () => {
  await loadReport()
  openRange()
})
defineExpose({ refresh: loadReport })
</script>

<template>
  <div class="panel">
    <!-- 查詢區間 + 合計 -->
    <div class="card">
      <div class="card-head">
        <div class="card-head-text">
          <h2>💳 儲值對帳</h2>
          <p>
            每個事件算在發生的那一天:建單看建單時間、收款看綠界付款時間、派發 / 領取看遊戲回報時間(ATM
            今天取號明天付,錢算明天)。
            <span v-if="report" class="muted small">產生時間 {{ report.generatedAt }}</span>
          </p>
        </div>
      </div>
      <div class="card-body">
        <div class="filter-grid">
          <label class="field-wrap">
            <span class="label">從</span>
            <input v-model="from" type="date" class="field" />
          </label>
          <label class="field-wrap">
            <span class="label">到</span>
            <input v-model="to" type="date" class="field" />
          </label>
          <div class="filter-action">
            <button class="btn btn-primary btn-block" :disabled="loading" @click="loadReport().then(openRange)">
              {{ loading ? '查詢中...' : '查詢' }}
            </button>
          </div>
        </div>

        <div v-if="report" class="rc-stats">
          <div class="rc-stat">
            <div class="rc-stat-label">實收金額</div>
            <div class="rc-stat-value">{{ fmtMoney(report.total.paidAmount) }}</div>
            <div class="muted small">{{ report.total.paidCount }} 筆付款成功</div>
          </div>
          <div class="rc-stat">
            <div class="rc-stat-label">已派發</div>
            <div class="rc-stat-value">{{ fmtMoney(report.total.deliveredAmount) }}</div>
            <div class="muted small">{{ report.total.deliveredCount }} 筆寫進遊戲</div>
          </div>
          <div class="rc-stat">
            <div class="rc-stat-label">玩家已領</div>
            <div class="rc-stat-value">{{ fmtMoney(report.total.claimedAmount) }}</div>
            <div class="muted small">{{ report.total.claimedCount }} 筆</div>
          </div>
          <div class="rc-stat">
            <div class="rc-stat-label">建單 / 未付 / 失敗</div>
            <div class="rc-stat-value">
              {{ report.total.created }} / {{ report.total.unpaid }} / {{ report.total.failed }}
            </div>
            <div class="muted small">
              付款率
              {{ report.total.created ? Math.round((report.total.paidCount / report.total.created) * 100) : 0 }}%
            </div>
          </div>
          <div class="rc-stat" :class="{ 'rc-bad': report.anomalies.length }">
            <div class="rc-stat-label">異常</div>
            <div class="rc-stat-value">{{ report.anomalies.length }}</div>
            <div class="muted small">{{ report.anomalies.length ? '往下看紅色區' : '沒有' }}</div>
          </div>
        </div>
        <div v-if="report && methods.length" class="rc-methods">
          <span v-for="m in methods" :key="m" class="pill pill-info">
            {{ m }}:{{ fmtMoney(report.total.paidByMethod[m]) }}({{ report.total.paidCountByMethod[m] }} 筆)
          </span>
        </div>
      </div>
    </div>

    <!-- 異常 -->
    <div v-if="report && report.anomalies.length" class="card rc-anomaly">
      <div class="card-head">
        <div class="card-head-text">
          <h2>⚠️ 異常({{ report.anomalies.length }})</h2>
          <p>不分日期,目前所有要注意的單:付款超過 5 分鐘沒派發、派發 3 天沒領、綠界成功卻沒入帳、派發重複。</p>
        </div>
      </div>
      <div class="card-body p-0">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>建單時間</th>
                <th>訂單編號</th>
                <th>帳號</th>
                <th>金額</th>
                <th>狀態</th>
                <th>問題</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in report.anomalies" :key="r.merchantTradeNo">
                <td class="muted small">{{ r.createdAt }}</td>
                <td><code class="code-tag" @click="copy(r.merchantTradeNo)">{{ r.merchantTradeNo }}</code></td>
                <td>{{ r.account }}</td>
                <td class="money">{{ fmtMoney(r.amount) }}</td>
                <td><span class="pill" :class="pillClass(r)">{{ r.statusLabel }}</span></td>
                <td class="rc-problem">{{ r.problems.join(' / ') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 每日總表 -->
    <div v-if="report" class="card">
      <div class="card-head">
        <div class="card-head-text">
          <h2>📅 每日總表</h2>
          <p>點一天看那天的明細。</p>
        </div>
      </div>
      <div class="card-body p-0">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>建單</th>
                <th>未付</th>
                <th>失敗</th>
                <th>付款成功</th>
                <th>實收</th>
                <th v-for="m in methods" :key="m">{{ m }}</th>
                <th>派發</th>
                <th>領取</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="d in report.days"
                :key="d.date"
                class="rc-day"
                :class="{ 'rc-day-empty': !d.created && !d.paidCount && !d.deliveredCount && !d.claimedCount, 'rc-day-on': detailFrom === d.date && detailTo === d.date }"
                @click="openDay(d.date)"
              >
                <td>{{ d.date }}</td>
                <td>{{ d.created || '-' }}</td>
                <td class="muted">{{ d.unpaid || '-' }}</td>
                <td class="muted">{{ d.failed || '-' }}</td>
                <td>{{ d.paidCount || '-' }}</td>
                <td class="money">{{ nt(d.paidAmount) }}</td>
                <td v-for="m in methods" :key="m" class="muted">{{ nt(d.paidByMethod[m] ?? 0) }}</td>
                <td>{{ d.deliveredCount ? `${d.deliveredCount} 筆 ${fmtMoney(d.deliveredAmount)}` : '-' }}</td>
                <td>{{ d.claimedCount ? `${d.claimedCount} 筆 ${fmtMoney(d.claimedAmount)}` : '-' }}</td>
              </tr>
              <tr class="rc-total">
                <td>合計</td>
                <td>{{ report.total.created }}</td>
                <td>{{ report.total.unpaid }}</td>
                <td>{{ report.total.failed }}</td>
                <td>{{ report.total.paidCount }}</td>
                <td class="money">{{ fmtMoney(report.total.paidAmount) }}</td>
                <td v-for="m in methods" :key="m">{{ nt(report.total.paidByMethod[m] ?? 0) }}</td>
                <td>{{ report.total.deliveredCount }} 筆 {{ fmtMoney(report.total.deliveredAmount) }}</td>
                <td>{{ report.total.claimedCount }} 筆 {{ fmtMoney(report.total.claimedAmount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 明細 -->
    <div class="card">
      <div class="card-head">
        <div class="card-head-text">
          <h2>🧾 明細 {{ detailFrom === detailTo ? detailFrom : `${detailFrom} ~ ${detailTo}` }}</h2>
          <p>
            這段期間有建單、付款、派發或領取的單。
            <span v-if="rowsLoaded">共 {{ rows.length }} 筆,其中有收到錢的合計 {{ fmtMoney(rowsTotal) }}。</span>
          </p>
        </div>
      </div>
      <div class="card-body">
        <div class="filter-grid">
          <label class="field-wrap">
            <span class="label">從</span>
            <input v-model="detailFrom" type="date" class="field" />
          </label>
          <label class="field-wrap">
            <span class="label">到</span>
            <input v-model="detailTo" type="date" class="field" />
          </label>
          <label class="field-wrap">
            <span class="label">搜尋</span>
            <input v-model="q" class="field" placeholder="帳號 / 訂單編號 / 綠界編號 / 角色 / 流水號" @keyup.enter="loadRows" />
          </label>
          <label class="field-wrap">
            <span class="label">狀態</span>
            <select v-model="status" class="field">
              <option v-for="o in STATUS_OPTIONS" :key="o.v" :value="o.v">{{ o.t }}</option>
            </select>
          </label>
          <div class="filter-action">
            <button class="btn btn-primary btn-block" :disabled="rowsLoading" @click="loadRows">查詢</button>
          </div>
          <div class="filter-action">
            <button class="btn btn-ghost btn-block" @click="downloadCsv">⬇ 匯出 CSV</button>
          </div>
        </div>
      </div>
      <div class="card-body p-0">
        <div v-if="rowsLoading" class="state state-loading">載入中...</div>
        <div v-else-if="rowsLoaded && !rows.length" class="state state-empty">
          <div class="state-emoji">📭</div>
          <div>這段期間沒有儲值單</div>
        </div>
        <div v-else-if="rows.length" class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>建單時間</th>
                <th>訂單編號</th>
                <th>帳號</th>
                <th>金額</th>
                <th>狀態</th>
                <th>付款方式</th>
                <th>綠界交易編號</th>
                <th>付款時間</th>
                <th>派發時間</th>
                <th>流水號</th>
                <th>領取時間</th>
                <th>領取角色</th>
                <th>綠界訊息</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in rows" :key="r.merchantTradeNo" :class="{ 'rc-row-bad': r.problems.length }">
                <td class="muted small">{{ r.createdAt }}</td>
                <td><code class="code-tag" @click="copy(r.merchantTradeNo)">{{ r.merchantTradeNo }}</code></td>
                <td>{{ r.account }}</td>
                <td class="money">{{ fmtMoney(r.amount) }}</td>
                <td>
                  <span class="pill" :class="pillClass(r)" :title="r.problems.join('\n')">{{ r.statusLabel }}</span>
                  <div v-if="r.problems.length" class="rc-problem small">{{ r.problems.join(' / ') }}</div>
                </td>
                <td>
                  {{ r.paymentGroup || '-' }}
                  <div v-if="r.paymentType" class="muted small">{{ r.paymentType }}</div>
                </td>
                <td>
                  <code v-if="r.ecpayTradeNo" class="code-tag" @click="copy(r.ecpayTradeNo)">{{ r.ecpayTradeNo }}</code>
                  <span v-else class="muted">-</span>
                </td>
                <td class="muted small">{{ r.paidAt || '-' }}</td>
                <td class="muted small">{{ r.deliveredAt || '-' }}</td>
                <td class="muted small">{{ r.grantId ?? '-' }}</td>
                <td class="muted small">{{ r.claimedAt || '-' }}</td>
                <td>{{ r.claimCharacter || '-' }}</td>
                <td class="muted small">{{ r.lastRtnCode ? `${r.lastRtnCode} ${r.lastRtnMsg}` : '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rc-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin-top: 16px;
}
.rc-stat {
  border: 1px solid rgba(127, 127, 127, 0.25);
  border-radius: 10px;
  padding: 12px 14px;
}
.rc-stat-label {
  font-size: 12px;
  opacity: 0.7;
}
.rc-stat-value {
  font-size: 22px;
  font-weight: 700;
  margin: 4px 0;
}
.rc-bad {
  border-color: #e5484d;
  color: #e5484d;
}
.rc-methods {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.rc-anomaly {
  border: 1px solid #e5484d;
}
.rc-problem {
  color: #e5484d;
}
.rc-day {
  cursor: pointer;
}
.rc-day:hover {
  background: rgba(127, 127, 127, 0.08);
}
.rc-day-empty {
  opacity: 0.45;
}
.rc-day-on {
  background: rgba(80, 140, 255, 0.12);
}
.rc-total {
  font-weight: 700;
  border-top: 2px solid rgba(127, 127, 127, 0.35);
}
td.small,
td.money {
  white-space: nowrap;
}
.rc-row-bad {
  background: rgba(229, 72, 77, 0.07);
}
</style>
