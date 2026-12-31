import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'
import DashboardPage from '@/pages/DashboardPage.vue'
import OrdersPage from '@/pages/OrdersPage.vue'
import DeadlinesPage from '@/pages/DeadlinesPage.vue'
import ReceivablesPage from '@/pages/ReceivablesPage.vue'
import RecapPage from '@/pages/RecapPage.vue'
import LoginPage from '@/pages/LoginPage.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
  },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', name: 'dashboard', component: DashboardPage },
      { path: 'orders', name: 'orders', component: OrdersPage },
      { path: 'deadlines', name: 'deadlines', component: DeadlinesPage },
      { path: 'receivables', name: 'receivables', component: ReceivablesPage },
      { path: 'recap', name: 'recap', component: RecapPage },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
