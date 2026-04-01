import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { expenseApi } from './Api'
import type { Expense, ExpenseRequest, BudgetLimit, Theme, CategorySummary, MonthlyTrend } from './IndexDTO'
// import { CATEGORY_COLORS } from './IndexDTO'

export const useExpenseStore = defineStore('expense', () => {

  // ─────────────────────────────────────────────────────
  // State
  // ─────────────────────────────────────────────────────
  const expenses   = ref<Expense[]>([])
  const loading    = ref(false)
  const error      = ref<string | null>(null)
  const theme      = ref<Theme>((localStorage.getItem('theme') as Theme) || 'dark')
  const showLimitModal = ref(false)

  // Budget limits — persisted to localStorage so they survive page refresh
  const budgetLimit = ref<BudgetLimit>(
    JSON.parse(localStorage.getItem('budgetLimit') || 'null') || {
      monthly: 50000,
      categories: { FOOD: 10000, TRAVEL: 8000, UTILITIES: 5000, ENTERTAINMENT: 5000, HEALTH: 8000, SHOPPING: 8000, OTHER: 6000 }
    }
  )

  // Budget exceeded alert state
  const budgetAlert = ref<{ show: boolean; type: 'monthly' | 'category'; category?: string; amount: number; limit: number }>({
    show: false, type: 'monthly', amount: 0, limit: 0
  })

  // ─────────────────────────────────────────────────────
  // Computed — analytics derived from raw expenses
  // ─────────────────────────────────────────────────────

  /** Total spent this calendar month */
  const monthlyTotal = computed(() => {
    const now = new Date()
    return expenses.value
      .filter(e => {
        const d = new Date(e.date)
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      })
      .reduce((sum, e) => sum + Number(e.amount), 0)
  })

  /** Total spent across all time */
  const allTimeTotal = computed(() =>
    expenses.value.reduce((sum, e) => sum + Number(e.amount), 0)
  )

  /** Spending grouped by category with percentages — feeds the donut chart */
  const categorySummary = computed<CategorySummary[]>(() => {
    const map: Record<string, number> = {}
    expenses.value.forEach(e => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount)
    })
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1
    return Object.entries(map)
      .map(([category, total_amount]) => ({
        category,
        total: total_amount,
        percentage: Math.round((total_amount / total) * 100),
        count: expenses.value.filter(e => e.category === category).length
      }))
      .sort((a, b) => b.total - a.total)
  })

  /** Monthly spending trend — last 6 months — feeds the line/bar chart */
  const monthlyTrend = computed<MonthlyTrend[]>(() => {
    const months: MonthlyTrend[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
      const total = expenses.value
        .filter(e => {
          const ed = new Date(e.date)
          return ed.getMonth() === d.getMonth() && ed.getFullYear() === d.getFullYear()
        })
        .reduce((sum, e) => sum + Number(e.amount), 0)
      months.push({ month: label, total })
    }
    return months
  })

  /** 5 most recent expenses for the dashboard quick-view */
  const recentExpenses = computed(() =>
    [...expenses.value]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
  )

  /** Monthly budget usage as a percentage */
  const monthlyUsagePercent = computed(() =>
    Math.min(Math.round((monthlyTotal.value / budgetLimit.value.monthly) * 100), 100)
  )

  // ─────────────────────────────────────────────────────
  // Actions
  // ─────────────────────────────────────────────────────

  async function fetchExpenses() {
    loading.value = true
    error.value = null
    try {
      expenses.value = await expenseApi.getAll()
      checkBudgetLimits()
    } catch (e: any) {
      error.value = e.response?.data?.message || 'Failed to load expenses'
    } finally {
      loading.value = false
    }
  }

  async function createExpense(data: ExpenseRequest) {
    loading.value = true
    try {
      const created = await expenseApi.create(data)
      expenses.value.unshift(created)
      checkBudgetLimits(created.category)
      return created
    } finally {
      loading.value = false
    }
  }

  async function updateExpense(id: number, data: ExpenseRequest) {
    loading.value = true
    try {
      const updated = await expenseApi.update(id, data)
      const idx = expenses.value.findIndex(e => e.id === id)
      if (idx !== -1) expenses.value[idx] = updated
      return updated
    } finally {
      loading.value = false
    }
  }

  async function deleteExpense(id: number) {
    await expenseApi.delete(id)
    expenses.value = expenses.value.filter(e => e.id !== id)
  }

  /** Check both monthly total AND per-category limits after any write */
  function checkBudgetLimits(changedCategory?: string) {
    // Check monthly overall limit
    if (monthlyTotal.value > budgetLimit.value.monthly) {
      budgetAlert.value = {
        show: true,
        type: 'monthly',
        amount: monthlyTotal.value,
        limit: budgetLimit.value.monthly
      }
      return
    }
    // Check per-category limit for the changed category
    if (changedCategory) {
      const categoryTotal = expenses.value
        .filter(e => {
          const d = new Date(e.date), now = new Date()
          return e.category === changedCategory &&
            d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        })
        .reduce((sum, e) => sum + Number(e.amount), 0)

      const catLimit = budgetLimit.value.categories[changedCategory]
      if (catLimit && categoryTotal > catLimit) {
        budgetAlert.value = {
          show: true,
          type: 'category',
          category: changedCategory,
          amount: categoryTotal,
          limit: catLimit
        }
      }
    }
  }

  function saveBudgetLimit(limits: BudgetLimit) {
    budgetLimit.value = limits
    localStorage.setItem('budgetLimit', JSON.stringify(limits))
    showLimitModal.value = false
    checkBudgetLimits()
  }

  function dismissAlert() {
    budgetAlert.value.show = false
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', theme.value)
    document.documentElement.setAttribute('data-theme', theme.value)
  }

  // Apply saved theme on store init
  document.documentElement.setAttribute('data-theme', theme.value)

  return {
    expenses, loading, error, theme, budgetLimit, budgetAlert,
    showLimitModal, monthlyTotal, allTimeTotal, categorySummary,
    monthlyTrend, recentExpenses, monthlyUsagePercent,
    fetchExpenses, createExpense, updateExpense, deleteExpense,
    saveBudgetLimit, dismissAlert, toggleTheme, checkBudgetLimits
  }
})