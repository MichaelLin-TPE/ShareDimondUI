<script setup lang="ts">
// 天堂元寶儲值(2026-12-10):輸入遊戲帳號密碼 → 遊戲伺服器比對 → 選金額 → 綠界付款 → 遊戲伺服器自動派發到「線上即時領取」
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAlert } from '@/utils/alerts'

const API = import.meta.env.VITE_RECHARGE_API || (import.meta.env.DEV ? 'http://localhost:8099' : 'https://api.gameshare-system.com')
const route = useRoute()

const accountName = ref('')
const password = ref('')
const showPassword = ref(false)
const amount = ref(2000)
const token = ref('')
const verifiedAccount = ref('')
const verifying = ref(false)
const busy = ref(false)
const open = ref(true)
const loaded = ref(false)
const step = ref(2000)
const max = ref(100000)
const presets = [2000, 4000, 10000, 20000, 50000, 100000]

const currentStep = computed(() => (token.value ? 2 : 1))
const amountOk = computed(() => !!amount.value && amount.value >= step.value && amount.value <= max.value && amount.value % step.value === 0)

const resultBanner = computed(() => {
  switch (route.query.r) {
    case 'paid':
      return { cls: 'ok', title: '付款成功', text: '金元寶會在 1 分鐘內送到,請進遊戲到奇岩廣場「線上即時領取獎勵專員」領取。' }
    case 'failed':
      return { cls: 'bad', title: '付款沒有完成', text: '沒有扣款的話可以重新儲值;若已扣款請聯繫客服。' }
    default:
      return null
  }
})

onMounted(async () => {
  try {
    const s = await (await fetch(`${API}/recharge/status`)).json()
    open.value = !!s.open
    step.value = s.step || 2000
    max.value = s.max || 100000
  } catch {
    open.value = false
  } finally {
    loaded.value = true
  }
})

async function postJson(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || '系統錯誤,請稍後再試')
  return data
}

async function handleVerify() {
  if (verifying.value) return
  if (!accountName.value.trim() || !password.value) {
    useAlert.error('請輸入帳號和密碼')
    return
  }
  verifying.value = true
  try {
    const data = await postJson('/recharge/verify', { accountName: accountName.value.trim(), password: password.value })
    if (data.valid) {
      token.value = data.token
      verifiedAccount.value = accountName.value.trim().toLowerCase()
      password.value = '' // 驗證完就不留在畫面上
    } else {
      useAlert.error(data.message || '帳號或密碼錯誤')
    }
  } catch (err: any) {
    useAlert.error(err.message)
  } finally {
    verifying.value = false
  }
}

function resetAccount() {
  token.value = ''
  verifiedAccount.value = ''
}

async function handleCheckout() {
  if (!amountOk.value) {
    useAlert.error(`金額要是 ${step.value.toLocaleString()} 的倍數,最多 ${max.value.toLocaleString()}`)
    return
  }
  busy.value = true
  try {
    const data = await postJson('/recharge/checkout', { token: token.value, amount: amount.value })
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = data.action
    for (const [key, value] of Object.entries(data.fields)) {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = key
      input.value = value as string
      form.appendChild(input)
    }
    document.body.appendChild(form)
    form.submit()
  } catch (err: any) {
    if (String(err.message).includes('驗證已過期')) resetAccount()
    useAlert.error(err.message)
    busy.value = false
  }
}
</script>

<template>
  <div class="rc-page">
    <div class="rc-bg" aria-hidden="true"></div>
    <div class="rc-glow" aria-hidden="true"></div>

    <main class="rc-wrap">
      <header class="rc-head">
        <img class="rc-logo" src="/recharge/logo.png" alt="暮光天堂" width="300" height="190" />
        <h1>自動贊助系統</h1>
        <p>1 元 = 1 金元寶 · 付款完成自動送進遊戲</p>
      </header>

      <div v-if="resultBanner" :class="['rc-result', resultBanner.cls]">
        <strong>{{ resultBanner.cls === 'ok' ? '✓' : '!' }} {{ resultBanner.title }}</strong>
        <span>{{ resultBanner.text }}</span>
      </div>

      <section class="rc-card">
        <ol class="rc-steps">
          <li :class="{ on: currentStep >= 1, done: currentStep > 1 }"><i>1</i>驗證帳號</li>
          <li class="bar" :class="{ on: currentStep > 1 }"></li>
          <li :class="{ on: currentStep >= 2 }"><i>2</i>選擇金額</li>
          <li class="bar"></li>
          <li><i>3</i>綠界付款</li>
        </ol>

        <div v-if="!loaded" class="rc-closed">載入中…</div>

        <div v-else-if="!open" class="rc-closed">
          <strong>儲值暫時關閉</strong>
          <span>遊戲伺服器維護中,請稍後再來。</span>
        </div>

        <!-- 第 1 步:帳號密碼 -->
        <form v-else-if="!token" class="rc-form" @submit.prevent="handleVerify">
          <label class="rc-field">
            <span>遊戲帳號</span>
            <input v-model="accountName" type="text" autocomplete="username" placeholder="登入遊戲用的帳號" maxlength="50" />
          </label>
          <label class="rc-field">
            <span>遊戲密碼</span>
            <div class="rc-pw">
              <input v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="登入遊戲用的密碼" maxlength="50" />
              <button type="button" class="rc-eye" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'" @click="showPassword = !showPassword">
                {{ showPassword ? '隱藏' : '顯示' }}
              </button>
            </div>
          </label>
          <button type="submit" class="rc-btn" :disabled="verifying">
            <span v-if="verifying" class="rc-spin"></span>
            {{ verifying ? '向遊戲伺服器確認中…' : '驗證帳號' }}
          </button>
          <p class="rc-note">密碼只用來向遊戲伺服器確認身分,網站不會保存。</p>
        </form>

        <!-- 第 2 步:金額 -->
        <div v-else class="rc-form">
          <div class="rc-who">
            <span class="rc-ok">✓</span>
            <span>儲值帳號 <b>{{ verifiedAccount }}</b></span>
            <button type="button" class="rc-link" @click="resetAccount">換帳號</button>
          </div>

          <div class="rc-presets">
            <button v-for="p in presets.filter((x) => x <= max)" :key="p" type="button"
                    :class="['rc-preset', { on: amount === p }]" @click="amount = p">
              <b>{{ p.toLocaleString() }}</b>
              <small>金元寶</small>
            </button>
          </div>

          <label class="rc-field">
            <span>自訂金額({{ step.toLocaleString() }} 的倍數)</span>
            <input v-model.number="amount" type="number" :min="step" :max="max" :step="step" inputmode="numeric" />
          </label>

          <div class="rc-sum">
            <span>獲得</span>
            <b>{{ (amount || 0).toLocaleString() }}</b>
            <span>金元寶</span>
          </div>

          <button type="button" class="rc-btn" :disabled="busy || !amountOk" @click="handleCheckout">
            <span v-if="busy" class="rc-spin"></span>
            {{ busy ? '前往綠界…' : `前往付款 NT$ ${(amount || 0).toLocaleString()}` }}
          </button>
          <p class="rc-note">付款由綠界科技處理,可用 ATM、超商、街口、綠界 Pay 等方式。</p>
        </div>
      </section>

      <section class="rc-how">
        <h2>領取方式</h2>
        <ol>
          <li>付款完成後,金元寶會自動送到你的帳號(約 1 分鐘內)。</li>
          <li>角色在線上會跳出「儲值完成」通知。</li>
          <li>到奇岩廣場找「線上即時領取獎勵專員」,按領取就會放進背包。</li>
        </ol>
      </section>
    </main>
  </div>
</template>

<style scoped>
.rc-page {
  --gold: #e9c46a;
  --gold-deep: #b8892e;
  --ink: #f3ead7;
  --muted: #a99f8c;
  --panel: rgba(24, 20, 16, 0.92);
  --line: rgba(233, 196, 106, 0.22);
  /* 外層 App 會把內容夾成窄欄;儲值頁要整個視窗都是背景 */
  position: fixed;
  inset: 0;
  z-index: 10;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 32px 16px 64px;
  color: var(--ink);
  background: #0e0c0a;
  font-family: system-ui, -apple-system, 'Segoe UI', 'Microsoft JhengHei', 'PingFang TC', sans-serif;
}

/* 官網主視覺當背景,往下漸暗讓表單看得清楚 */
.rc-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to bottom, rgba(14, 12, 10, 0.25) 0%, rgba(14, 12, 10, 0.7) 45%, #0e0c0a 85%),
    url('/recharge/bg.jpg') center top / cover no-repeat;
}

.rc-glow {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(rgba(233, 196, 106, 0.08) 1px, transparent 1px);
  background-size: 22px 22px;
  mask-image: linear-gradient(to bottom, black, transparent 70%);
}

.rc-wrap {
  position: relative;
  max-width: 460px;
  margin: 0 auto;
}

/* ---- 標題 ---- */
.rc-head {
  text-align: center;
  margin-bottom: 24px;
}

.rc-logo {
  display: block;
  width: min(300px, 80vw);
  height: auto;
  margin: 0 auto 4px;
  filter: drop-shadow(0 8px 24px rgba(0, 0, 0, 0.6));
}

.rc-head h1 {
  margin: 0;
  font-size: 24px;
  letter-spacing: 8px;
  color: var(--gold);
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.8), 0 0 18px rgba(233, 196, 106, 0.35);
}

.rc-head p {
  margin: 8px 0 0;
  color: #d8ccb4;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
  font-size: 14px;
}

/* ---- 付款結果 ---- */
.rc-result {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
}

.rc-result.ok {
  background: rgba(46, 160, 90, 0.15);
  border: 1px solid rgba(80, 200, 120, 0.5);
  color: #bdf0cc;
}

.rc-result.bad {
  background: rgba(200, 60, 60, 0.15);
  border: 1px solid rgba(230, 90, 90, 0.5);
  color: #f6c4c4;
}

.rc-result strong {
  font-size: 15px;
}

/* ---- 卡片 ---- */
.rc-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 24px 22px 22px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(6px);
}

/* 步驟 */
.rc-steps {
  display: flex;
  align-items: center;
  list-style: none;
  margin: 0 0 22px;
  padding: 0;
  font-size: 13px;
  color: var(--muted);
}

.rc-steps li {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.rc-steps li i {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-style: normal;
  font-size: 12px;
  border: 1px solid var(--line);
  color: var(--muted);
}

.rc-steps li.on {
  color: var(--ink);
}

.rc-steps li.on i {
  background: var(--gold);
  border-color: var(--gold);
  color: #2a1d06;
  font-weight: 700;
}

.rc-steps li.done i {
  background: transparent;
  color: var(--gold);
}

.rc-steps li.bar {
  flex: 1;
  height: 1px;
  margin: 0 8px;
  background: var(--line);
}

.rc-steps li.bar.on {
  background: var(--gold);
}

/* 表單 */
.rc-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rc-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rc-field > span {
  font-size: 13px;
  color: var(--muted);
}

.rc-field input,
.rc-pw input {
  width: 100%;
  box-sizing: border-box;
  height: 46px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.35);
  color: var(--ink);
  font-size: 16px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.rc-field input::placeholder,
.rc-pw input::placeholder {
  color: #6f675a;
}

.rc-field input:focus,
.rc-pw input:focus {
  border-color: var(--gold);
  box-shadow: 0 0 0 3px rgba(233, 196, 106, 0.18);
}

.rc-pw {
  position: relative;
}

.rc-pw input {
  padding-right: 64px;
}

.rc-eye {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: auto;
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.rc-eye:hover {
  color: var(--ink);
}

/* 主按鈕 */
.rc-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 50px;
  margin-top: 4px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(180deg, #f2d27f, var(--gold) 45%, var(--gold-deep));
  color: #2a1d06;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 1px;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(233, 196, 106, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  transition: transform 0.1s, filter 0.15s;
}

.rc-btn:hover:not(:disabled) {
  filter: brightness(1.07);
}

.rc-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.rc-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.rc-spin {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid rgba(42, 29, 6, 0.3);
  border-top-color: #2a1d06;
  animation: rc-spin 0.8s linear infinite;
}

@keyframes rc-spin {
  to {
    transform: rotate(360deg);
  }
}

.rc-note {
  margin: -4px 0 0;
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

/* 已驗證帳號 */
.rc-who {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(80, 200, 120, 0.08);
  border: 1px solid rgba(80, 200, 120, 0.3);
  font-size: 14px;
}

.rc-who b {
  color: var(--gold);
}

.rc-ok {
  color: #6fdc95;
  font-weight: 700;
}

.rc-link {
  margin-left: auto;
  width: auto;
  padding: 0;
  border: none;
  background: none;
  color: var(--muted);
  font-size: 13px;
  text-decoration: underline;
  cursor: pointer;
}

.rc-link:hover {
  color: var(--ink);
}

/* 金額 */
.rc-presets {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.rc-preset {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: auto;
  padding: 12px 4px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.3);
  color: var(--ink);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, transform 0.1s;
}

.rc-preset b {
  font-size: 17px;
}

.rc-preset small {
  font-size: 11px;
  color: var(--muted);
}

.rc-preset:hover {
  border-color: rgba(233, 196, 106, 0.5);
}

.rc-preset.on {
  border-color: var(--gold);
  background: rgba(233, 196, 106, 0.14);
  box-shadow: 0 0 0 1px var(--gold) inset;
}

.rc-preset.on b {
  color: var(--gold);
}

.rc-sum {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  color: var(--muted);
  font-size: 14px;
}

.rc-sum b {
  font-size: 30px;
  color: var(--gold);
  text-shadow: 0 2px 10px rgba(233, 196, 106, 0.3);
}

/* 關閉 / 載入 */
.rc-closed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  padding: 20px 0 8px;
  color: var(--muted);
  font-size: 14px;
}

.rc-closed strong {
  color: #f0b4a0;
  font-size: 16px;
}

/* 領取說明 */
.rc-how {
  margin-top: 18px;
  padding: 16px 20px;
  border-radius: 14px;
  border: 1px dashed var(--line);
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.rc-how h2 {
  margin: 0 0 6px;
  font-size: 14px;
  color: var(--ink);
}

.rc-how ol {
  margin: 0;
  padding-left: 20px;
}

@media (max-width: 420px) {
  .rc-page {
    padding-top: 28px;
  }

  .rc-card {
    padding: 20px 16px;
  }

  .rc-steps {
    font-size: 12px;
  }

  .rc-steps li.bar {
    margin: 0 4px;
  }
}
</style>
