import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { isPublic, prepareUrl } from './publicUrl'
import LoginView from '../views/LoginView.vue'
import ForgotPassword from '@/views/ForgotPassword.vue'
import ResetPassowrd from '@/views/ResetPassowrd.vue'
import DashBoard from '@/views/DashBoard.vue'
import ClanLayout from '@/layouts/ClanLayout.vue'
import ShareHistory from '@/views/ShareHistory.vue'
import TransferPage from '@/views/TransferPage.vue'
import WithdrawPage from '@/views/WithdrawPage.vue'
import MemberRolePage from '@/views/MemberRolePage.vue'
import VerifyWithdrawPage from '@/views/VerifyWithdrawPage.vue'
import CreateGuild from '@/views/CreateGuild.vue'
import DistributionPage from '@/views/DistributionPage.vue'
import ApprovalPage from '@/views/ApprovalPage.vue'
import ClanSettingsPage from '@/views/ClanSettingsPage.vue'
import AllMemberBalance from '@/components/AllMemberBalance.vue'
import KickMemberPage from '@/components/KickMemberPage.vue'
import PersonalMarketPage from '@/views/PersonalMarketPage.vue'
import PersonalLog from '@/components/PersonalLog.vue'
import TicketManagement from '@/components/TicketManagement.vue'
import BossTimerPage from '@/views/BossTimerPage.vue'
import Game1A2BPage from '@/views/Game1A2BPage.vue'
import ItemPriceManagePage from '@/views/ItemPriceManagePage.vue'
import LootTrackerPage from '@/views/LootTrackerPage.vue'
import ItemPriceTrendPage from '@/views/ItemPriceTrendPage.vue'
import SettingsPage from '@/views/SettingsPage.vue'
import AdminPage from '@/views/AdminPage.vue'
import BotMonitorPage from '@/views/BotMonitorPage.vue'
import AttendancePage from '@/views/AttendancePage.vue'
import AuditLogPage from '@/views/AuditLogPage.vue'
import FeaturePermissionPage from '@/views/FeaturePermissionPage.vue'
import JackpotDistributePage from '@/views/JackpotDistributePage.vue'
import SlotMachinePage from '@/views/SlotMachinePage.vue'
import DiceGamePage from '@/views/DiceGamePage.vue'
import RouletteGamePage from '@/views/RouletteGamePage.vue'
import ThirteenGamePage from '@/views/ThirteenGamePage.vue'
import NiuNiuGamePage from '@/views/NiuNiuGamePage.vue'
import ScratchGamePage from '@/views/ScratchGamePage.vue'
import HoldemGamePage from '@/views/HoldemGamePage.vue'
import { GAMES_HIDDEN, GAME_PATHS } from '@/config/games'
import DepositPage from '@/views/DepositPage.vue'
import VerifyDepositPage from '@/views/VerifyDepositPage.vue'

// 公開頁用沒有 # 的網址,後台照舊(見 publicUrl.ts)
const noHash = prepareUrl()
const router = createRouter({
  history: noHash ? createWebHistory('/') : createWebHashHistory('/'),
  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: ForgotPassword,
      meta: {
        fullscreen: true,
      },
    },
    {
      path: '/create-guild',
      name: 'CreateGuild',
      component: CreateGuild,
      meta: {
        fullscreen: true,
      },
    },
    {
      path: '/reset-password',
      name: 'ResetPassword',
      component: ResetPassowrd,
      meta: {
        fullscreen: true,
      },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: {
        fullscreen: false,
      },
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminPage,
      meta: {
        fullscreen: true,
      },
    },
    {
      // MH 推廣頁(公開,不需登入;仿 admin 的獨立頂層 fullscreen 節點)
      // 懶載:three.js 只有進 /mh 時才下載,不拖累主站 bundle
      path: '/mh',
      name: 'mh',
      component: () => import('@/views/MhPromoPage.vue'),
      meta: {
        fullscreen: true,
      },
    },
    {
      // 神盾天堂官網(公開,不需登入;獨立頂層 fullscreen 節點,整包懶載)
      // 加入口:src/views/aegis/nav.ts 加一行 + 這裡加一個 child + 建 view
      path: '/aegis',
      component: () => import('@/views/aegis/AegisLayout.vue'),
      meta: { fullscreen: true },
      children: [
        { path: '', name: 'aegis', component: () => import('@/views/aegis/HomePage.vue') },
        { path: 'play', component: () => import('@/views/aegis/PlayPage.vue') },
        { path: 'news', component: () => import('@/views/aegis/NewsPage.vue') },
        { path: 'classes', component: () => import('@/views/aegis/ClassesPage.vue') },
        { path: 'features', component: () => import('@/views/aegis/FeaturesPage.vue') },
        { path: 'drops', component: () => import('@/views/aegis/DropsPage.vue') },
        { path: 'server', component: () => import('@/views/aegis/ServerPage.vue') },
        { path: 'skills', component: () => import('@/views/aegis/SkillsPage.vue') },
        { path: 'sponsor', component: () => import('@/views/aegis/SponsorPage.vue') },
        { path: 'contact', component: () => import('@/views/aegis/ContactPage.vue') },
        // 預約創角、塔防搬到獨立的事前預約站 /reserve,舊網址轉過去
        { path: 'prereg', redirect: '/reserve/create' },
        { path: 'td', redirect: '/reserve/td' },
      ],
    },
    {
      // 新職業「修羅」獨立節點(公開,自己的頂欄與色調,整頁懶載)
      path: '/shura',
      component: () => import('@/views/shura/ShuraPage.vue'),
      meta: { fullscreen: true },
    },
    {
      // 神盾天堂「事前預約」獨立站(公開,自己的頂欄頁尾;樣式沿用官網 aegis.css)
      path: '/reserve',
      component: () => import('@/views/reserve/ReserveLayout.vue'),
      meta: { fullscreen: true },
      children: [
        { path: '', name: 'reserve', component: () => import('@/views/reserve/ReserveHome.vue') },
        { path: 'create', component: () => import('@/views/aegis/PreregPage.vue') },
        { path: 'td', component: () => import('@/views/aegis/TowerDefensePage.vue') },
      ],
    },
    {
      path: '/bot-fleet',
      name: 'bot-fleet',
      component: () => import('@/views/BotFleetPage.vue'),
      meta: {
        fullscreen: true,
      },
    },
    {
      path: '/bot-monitor',
      name: 'bot-monitor',
      component: BotMonitorPage,
      meta: {
        fullscreen: true,
      },
    },
    // 🔥 重點：血盟主區
    {
      path: '/clan',
      component: ClanLayout, // ← 側邊欄在這
      meta: {
        fullscreen: true,
      },
      children: [
        {
          path: '',
          redirect: '/clan/dashboard', // 預設進首頁
        },
        {
          path: 'dashboard',
          component: DashBoard,
        },
        {
          path: 'treasures',
          component: ShareHistory,
        },
        {
          path: 'transfer',
          component: TransferPage,
        },
        {
          path: 'withdraw',
          component: WithdrawPage,
        },
        {
          path: 'memberRole',
          component: MemberRolePage,
        },
        {
          path: 'verifyWithdraw',
          component: VerifyWithdrawPage,
        },
        {
          path: 'distributionPage',
          component: DistributionPage,
        },
        {
          path: 'approvalPage',
          component: ApprovalPage,
        },
        {
          path: 'clanSettingsPage',
          component: ClanSettingsPage,
        },
        {
          path: 'allMemberBalance',
          component: AllMemberBalance,
        },
        {
          path: 'kickMemberPage',
          component: KickMemberPage,
        },
        {
          path: 'marketPlace',
          component: PersonalMarketPage,
        },
        {
          path: 'personalLog',
          component: PersonalLog,
        },
        {
          path: 'ticketManagement',
          component: TicketManagement
        },
        {
          path: 'bossTimer',
          component: BossTimerPage,
        },
        {
          path: 'game1a2b',
          component: Game1A2BPage,
        },
        {
          path: 'itemPriceManage',
          component: ItemPriceManagePage,
        },
        {
          path: 'lootTracker',
          component: LootTrackerPage,
        },
        {
          path: 'itemPriceTrend',
          component: ItemPriceTrendPage,
        },
        {
          path: 'attendance',
          component: AttendancePage,
        },
        {
          path: 'auditLog',
          component: AuditLogPage,
        },
        {
          path: 'featurePermission',
          component: FeaturePermissionPage,
        },
        {
          path: 'jackpotDistribute',
          component: JackpotDistributePage,
        },
        {
          path: 'settings',
          component: SettingsPage,
        },
        {
          path: 'slot',
          component: SlotMachinePage,
        },
        {
          path: 'dice',
          component: DiceGamePage,
        },
        {
          path: 'roulette',
          component: RouletteGamePage,
        },
        {
          path: 'thirteen',
          component: ThirteenGamePage,
        },
        {
          path: 'niuniu',
          component: NiuNiuGamePage,
        },
        {
          path: 'scratch',
          component: ScratchGamePage,
        },
        {
          path: 'holdem',
          component: HoldemGamePage,
        },
        {
          path: 'deposit',
          component: DepositPage,
        },
        {
          path: 'verifyDeposit',
          component: VerifyDepositPage,
        },
      ],
    },
    // 之後登入成功再打開
    // {
    //   path: '/home',
    //   name: 'home',
    //   component: () => import('../views/HomeView.vue'),
    // },
  ],
})

// 公開頁 ↔ 後台 兩種網址不能在同一個路由裡切,跨過去就整頁換網址;公開頁的 #錨點 一律改成 ?at=
router.beforeEach((to) => {
  if (isPublic(to.path) !== noHash) {
    location.assign((noHash ? '/#' : '') + to.fullPath)
    return false
  }
  if (noHash && to.hash) return { path: to.path, query: { ...to.query, at: to.hash.slice(1) }, replace: true }
})

// 小遊戲隱藏時,直接打網址也進不去,導回血盟大廳
router.beforeEach((to) => {
  if (GAMES_HIDDEN && GAME_PATHS.includes(to.path)) return '/clan/dashboard'
})

export default router
