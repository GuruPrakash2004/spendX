import { createRouter, createWebHistory } from 'vue-router'

// Lazy-loaded routes — each page is a separate chunk for faster initial load
const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard'
    },
    {
      path: '/dashboard',
      name: 'Dashboard',
      component: () => import('./components/Dashboardview.vue'),
      meta: { title: 'Dashboard' }
    },
    {
      path: '/expenses',
      name: 'Expenses',
      component: () => import('./components/Expensesview.vue'),
      meta: { title: 'All Expenses' }
    },
    {
      path: '/add',
      name: 'AddExpense',
      component: () => import('./components/Addexpenseview.vue'),
      meta: { title: 'Add Expense' }
    },
    {
      path: '/analytics',
      name: 'Analytics',
      component: () => import('./components/Analyticsview.vue'),
      meta: { title: 'Analytics' }
    }
  ]
})

// Update document title on each navigation
router.afterEach(to => {
  document.title = `${to.meta.title} — SpendX`
})

export default router