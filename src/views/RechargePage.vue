<script setup lang="ts">
// 天堂元寶儲值(2026-12-10):輸入遊戲帳號密碼 → 遊戲伺服器比對 → 選金額 → 綠界付款 → 遊戲伺服器自動派發到「線上即時領取」
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAlert } from '@/utils/alerts'

const API = import.meta.env.VITE_RECHARGE_API || (import.meta.env.DEV ? 'http://localhost:8099' : 'https://api.gameshare-system.com')
const route = useRoute()

const accountName = ref('')
const password = ref('')
const amount = ref(2000)
const token = ref('')
const verifying = ref(false)
const busy = ref(false)
const open = ref(true)
const step = ref(2000)
const max = ref(100000)
const presets = [2000, 4000, 10000, 20000, 50000, 100000]

const resultBanner = computed(() => {
  switch (route.query.r) {
    case 'paid':
      return { cls: 'ok', text: '✓ 付款成功!金元寶會在 1 分鐘內送到,請進遊戲到奇岩廣場「線上即時領取獎勵專員」領取。' }
    case 'failed':
      return { cls: 'bad', text: '✗ 付款沒有完成,沒有扣款就可以重新儲值。' }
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
  if (!accountName.value.trim() || !password.value) {
    useAlert.error('請輸入帳號和密碼')
    return
  }
  verifying.value = true
  try {
    const data = await postJson('/recharge/verify', { accountName: accountName.value.trim(), password: password.value })
    if (data.valid) {
      token.value = data.token
      password.value = ''   // 驗證完就不留在畫面上
      useAlert.success('帳號驗證成功')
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
}

async function handleCheckout() {
  if (!amount.value || amount.value < step.value || amount.value > max.value || amount.value % step.value !== 0) {
    useAlert.error(`金額要是 ${step.value} 的倍數,最多 ${max.value.toLocaleString()}`)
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
    if (String(err.message).includes('驗證已過期')) token.value = ''
    useAlert.error(err.message)
    busy.value = false
  }
}
</script>

<template>
  <div class="recharge-container">
    <div v-if="resultBanner" :class="`banner ${resultBanner.cls}`">
      {{ resultBanner.text }}
    </div>

    <div class="form-card">
      <h2>🎁 天堂元寶儲值</h2>
      <p class="subtitle">1 元 = 1 金元寶 · 付款完成後自動送到遊戲「線上即時領取」</p>

      <p v-if="!open" class="closed">儲值目前沒有開放,請稍後再來。</p>

      <template v-else-if="!token">
        <div class="form-group">
          <label>天堂帳號</label>
          <input v-model="accountName" type="text" autocomplete="username" placeholder="輸入遊戲登入帳號" />
        </div>
        <div class="form-group">
          <label>密碼</label>
          <input v-model="password" type="password" autocomplete="current-password" placeholder="輸入遊戲密碼" @keyup.enter="handleVerify" />
        </div>
        <div class="btn-verify">
          <button @click="handleVerify" :disabled="verifying">
            {{ verifying ? '向遊戲伺服器確認中…' : '驗證帳號' }}
          </button>
        </div>
      </template>

      <template v-else>
        <p class="who">儲值帳號:<b>{{ accountName.trim().toLowerCase() }}</b> <a href="#" @click.prevent="resetAccount">換帳號</a></p>
        <div class="form-group">
          <label>儲值金額({{ step }} 的倍數)</label>
          <div class="presets">
            <button v-for="p in presets.filter((x) => x <= max)" :key="p" type="button"
                    :class="{ on: amount === p }" @click="amount = p">{{ p.toLocaleString() }}</button>
          </div>
          <div class="amount-input">
            <input v-model.number="amount" type="number" :min="step" :max="max" :step="step" />
            <span class="display-amount">= {{ (amount || 0).toLocaleString() }} 金元寶</span>
          </div>
        </div>
        <div class="btn-checkout">
          <button @click="handleCheckout" :disabled="busy">
            {{ busy ? '前往綠界…' : `前往付款 NT$ ${(amount || 0).toLocaleString()}` }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.recharge-container {
  max-width: 500px;
  margin: 2rem auto;
  padding: 1rem;
}

.banner {
  padding: 1rem;
  margin-bottom: 1rem;
  border-radius: 4px;
  text-align: center;
  font-weight: bold;
}

.banner.ok {
  background: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.banner.bad {
  background: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.form-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.form-card h2 {
  margin-top: 0;
  color: #333;
}

.subtitle {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: bold;
  color: #333;
}

.form-group input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 1rem;
  box-sizing: border-box;
}

.amount-input {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.amount-input input {
  flex: 1;
}

.display-amount {
  color: #666;
  font-size: 0.9rem;
}

.btn-verify,
.btn-checkout {
  display: flex;
}

button {
  flex: 1;
  padding: 0.75rem 1rem;
  font-size: 1rem;
  font-weight: bold;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: #007bff;
  color: white;
  transition: background 0.3s;
}

button:hover:not(:disabled) {
  background: #0056b3;
}

button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.closed {
  color: #721c24;
  text-align: center;
}

.form-card,
.form-card label,
.who {
  color: #333;
}

.who {
  margin-bottom: 1rem;
}

.who a {
  color: #1a5fb4;
  margin-left: 0.5rem;
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.presets button {
  flex: 1 0 28%;
  width: auto;
  color: #333;
  padding: 0.4rem 0.8rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
}

.presets button.on {
  border-color: #c69c2d;
  background: #fff6dc;
  font-weight: bold;
}
</style>
