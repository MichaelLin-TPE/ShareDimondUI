import { createRouter, createWebHashHistory } from 'vue-router'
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
import RechargePage from '@/views/RechargePage.vue'

const router = createRouter({
  history: createWebHashHistory('/'),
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
      // 會長「方案與付款」(綠界)。放在 ClanLayout 外面:血盟過期的會長登入後也只進得來這頁
      path: '/billing',
      name: 'billing',
      component: () => import('@/views/BillingPage.vue'),
      meta: {
        fullscreen: true,
      },
    },
    {
      // 玩家元寶儲值(綠界)
      path: '/recharge',
      name: 'recharge',
      component: RechargePage,
      meta: {
        fullscreen: true,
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

// 小遊戲隱藏時,直接打網址也進不去,導回血盟大廳
router.beforeEach((to) => {
  if (GAMES_HIDDEN && GAME_PATHS.includes(to.path)) return '/clan/dashboard'
})

export default router
