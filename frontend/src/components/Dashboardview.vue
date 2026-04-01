<template>
  <div class="dashboard">

    <!-- ── Header ── -->
    <div class="page-header">
      <div>
        <p class="page-label">Good {{ greeting }}, Analyst 👋</p>
        <h1 class="page-title">Dashboard</h1>
      </div>
      <div class="header-right">
        <span class="live-badge">● LIVE</span>
        <span class="date-badge">{{ today }}</span>
      </div>
    </div>

    <!-- ── Loading ── -->
    <div v-if="store.loading && !store.expenses.length" class="loading-state">
      <div class="loader"></div>
      <p>Fetching your expenses…</p>
    </div>

    <template v-else>

      <!-- ── KPI Cards ── -->
      <div class="kpi-grid">
        <div class="kpi-card kpi-card--blue">
          <div class="kpi-icon">💳</div>
          <div class="kpi-body">
            <p class="kpi-label">This Month</p>
            <p class="kpi-value">₹{{ store.monthlyTotal.toLocaleString('en-IN') }}</p>
            <div class="kpi-bar">
              <div class="kpi-bar-fill" :style="{ width: store.monthlyUsagePercent + '%' }"></div>
            </div>
            <p class="kpi-sub">{{ store.monthlyUsagePercent }}% of ₹{{ store.budgetLimit.monthly.toLocaleString('en-IN') }} budget</p>
          </div>
        </div>

        <div class="kpi-card kpi-card--green">
          <div class="kpi-icon">📊</div>
          <div class="kpi-body">
            <p class="kpi-label">All Time</p>
            <p class="kpi-value">₹{{ store.allTimeTotal.toLocaleString('en-IN') }}</p>
            <p class="kpi-sub">{{ store.expenses.length }} total expenses</p>
          </div>
        </div>

        <div class="kpi-card kpi-card--orange">
          <div class="kpi-icon">🏆</div>
          <div class="kpi-body">
            <p class="kpi-label">Top Category</p>
            <p class="kpi-value">{{ topCategory?.category || '—' }}</p>
            <p class="kpi-sub">₹{{ (topCategory?.total || 0).toLocaleString('en-IN') }} spent</p>
          </div>
        </div>

        <div class="kpi-card kpi-card--purple">
          <div class="kpi-icon">📅</div>
          <div class="kpi-body">
            <p class="kpi-label">Avg / Expense</p>
            <p class="kpi-value">₹{{ avgExpense.toLocaleString('en-IN') }}</p>
            <p class="kpi-sub">this month</p>
          </div>
        </div>
      </div>

      <!-- ── Charts Row ── -->
      <div class="charts-row">

        <!-- Donut Chart -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">Spending by Category</h3>
            <span class="card-badge">Donut</span>
          </div>
          <div class="donut-wrap" v-if="store.categorySummary.length">
            <Doughnut :data="donutData" :options="donutOptions" />
          </div>
          <div class="empty-chart" v-else>No data yet</div>
          <!-- Legend -->
          <div class="donut-legend">
            <div v-for="item in store.categorySummary" :key="item.category" class="legend-item">
              <span class="legend-dot" :style="{ background: CATEGORY_COLORS[item.category] }"></span>
              <span class="legend-label">{{ item.category }}</span>
              <span class="legend-pct">{{ item.percentage }}%</span>
            </div>
          </div>
        </div>

        <!-- Monthly Trend -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">Monthly Trend</h3>
            <span class="card-badge">6M</span>
          </div>
          <div class="bar-wrap">
            <Bar :data="barData" :options="barOptions" />
          </div>
        </div>

      </div>

      <!-- ── Recent Expenses ── -->
      <div class="card recent-card">
        <div class="card-header">
          <h3 class="card-title">Recent Expenses</h3>
          <RouterLink to="/expenses" class="view-all-link">View All →</RouterLink>
        </div>
        <div class="recent-list">
          <div v-for="exp in store.recentExpenses" :key="exp.id" class="recent-item">
            <div class="recent-icon" :style="{ background: CATEGORY_COLORS[exp.category] + '22', color: CATEGORY_COLORS[exp.category] }">
              {{ categoryEmoji(exp.category) }}
            </div>
            <div class="recent-info">
              <p class="recent-title">{{ exp.title }}</p>
              <p class="recent-meta">{{ exp.category }} · {{ formatDate(exp.date) }}</p>
            </div>
            <p class="recent-amount" :style="{ color: CATEGORY_COLORS[exp.category] }">
              ₹{{ Number(exp.amount).toLocaleString('en-IN') }}
            </p>
          </div>
          <div v-if="!store.recentExpenses.length" class="empty-state">
            No expenses yet. <RouterLink to="/add">Add your first →</RouterLink>
          </div>
        </div>
      </div>

    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { Doughnut, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement, Title
} from 'chart.js'
import { useExpenseStore } from '../Expence'
import { CATEGORY_COLORS } from '../IndexDTO'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title)

const store = useExpenseStore()

onMounted(() => store.fetchExpenses())

// ── Greeting ──
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
})

const today = computed(() =>
  new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
)

// ── KPI computeds ──
const topCategory = computed(() => store.categorySummary[0])

const avgExpense = computed(() => {
  const now = new Date()
  const monthly = store.expenses.filter(e => {
    const d = new Date(e.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  if (!monthly.length) return 0
  return Math.round(monthly.reduce((s, e) => s + Number(e.amount), 0) / monthly.length)
})

// ── Donut chart data ──
const donutData = computed(() => ({
  labels: store.categorySummary.map(c => c.category),
  datasets: [{
    data: store.categorySummary.map(c => c.total),
    backgroundColor: store.categorySummary.map(c => CATEGORY_COLORS[c.category] + 'CC'),
    borderColor: store.categorySummary.map(c => CATEGORY_COLORS[c.category]),
    borderWidth: 2,
    hoverOffset: 8
  }]
}))

const donutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx: any) => ` ₹${Number(ctx.parsed).toLocaleString('en-IN')}`
      }
    }
  }
}

// ── Bar chart data ──
const barData = computed(() => ({
  labels: store.monthlyTrend.map(m => m.month),
  datasets: [{
    label: 'Spending',
    data: store.monthlyTrend.map(m => m.total),
    backgroundColor: 'rgba(0, 212, 255, 0.25)',
    borderColor: '#00D4FF',
    borderWidth: 2,
    borderRadius: 8,
    borderSkipped: false
  }]
}))

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: {
      grid: { color: 'rgba(0,212,255,0.06)' },
      ticks: { color: '#8BA3C0', font: { size: 11 } }
    },
    y: {
      grid: { color: 'rgba(0,212,255,0.06)' },
      ticks: {
        color: '#8BA3C0',
        font: { size: 11 },
        callback: (v: any) => '₹' + Number(v).toLocaleString('en-IN')
      }
    }
  }
}

// ── Helpers ──
function categoryEmoji(cat: string): string {
  const map: Record<string, string> = {
    FOOD: '🍜', TRAVEL: '✈️', UTILITIES: '⚡', ENTERTAINMENT: '🎬',
    HEALTH: '💊', SHOPPING: '🛍️', OTHER: '📦'
  }
  return map[cat] || '💰'
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
</script>

<style scoped>
.dashboard { padding: 32px 36px; max-width: 1200px; }

/* ── Header ── */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
}
.page-label { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px; }
.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 800;
  background: linear-gradient(90deg, var(--blue-primary) 0%, var(--text-primary) 60%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.header-right { display: flex; align-items: center; gap: 12px; }
.live-badge {
  font-size: 0.72rem; font-weight: 700; color: var(--accent-green);
  background: rgba(0,255,148,0.1); padding: 4px 10px; border-radius: 99px;
  border: 1px solid rgba(0,255,148,0.3); animation: pulse 2s infinite;
}
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
.date-badge {
  font-size: 0.78rem; color: var(--text-muted);
  background: var(--bg-card); padding: 6px 14px;
  border-radius: 99px; border: 1px solid var(--border);
}

/* ── KPI Grid ── */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  gap: 14px;
  align-items: flex-start;
  transition: all var(--transition);
  position: relative;
  overflow: hidden;
}
.kpi-card::before {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity var(--transition);
}
.kpi-card:hover::before { opacity: 1; }
.kpi-card:hover { transform: translateY(-2px); box-shadow: var(--shadow); }

.kpi-card--blue  { border-top: 2px solid var(--blue-primary); }
.kpi-card--green { border-top: 2px solid var(--accent-green); }
.kpi-card--orange{ border-top: 2px solid var(--accent-orange); }
.kpi-card--purple{ border-top: 2px solid var(--accent-purple); }

.kpi-icon { font-size: 1.4rem; margin-top: 2px; }
.kpi-body { flex: 1; min-width: 0; }
.kpi-label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-bottom: 6px; }
.kpi-value {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--text-primary);
  margin-bottom: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kpi-sub { font-size: 0.72rem; color: var(--text-muted); }
.kpi-bar { height: 4px; background: var(--bg-input); border-radius: 99px; margin-bottom: 6px; overflow: hidden; }
.kpi-bar-fill { height: 100%; background: linear-gradient(90deg, var(--blue-primary), var(--blue-secondary)); border-radius: 99px; transition: width 0.8s ease; }

/* ── Charts Row ── */
.charts-row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 20px; margin-bottom: 24px; }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 22px;
  transition: border-color var(--transition);
}
.card:hover { border-color: var(--border-hover); }

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}
.card-title {
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 700;
}
.card-badge {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--blue-primary);
  background: var(--blue-glow);
  padding: 3px 8px;
  border-radius: 99px;
  border: 1px solid var(--border);
}

.donut-wrap { height: 180px; margin-bottom: 16px; }
.bar-wrap   { height: 220px; }
.empty-chart { height: 180px; display: grid; place-items: center; color: var(--text-muted); font-size: 0.85rem; }

.donut-legend {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
}
.legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.legend-label { flex: 1; color: var(--text-secondary); }
.legend-pct { color: var(--text-primary); font-weight: 600; }

/* ── Recent Expenses ── */
.recent-card { margin-bottom: 24px; }
.view-all-link { font-size: 0.8rem; color: var(--blue-primary); text-decoration: none; }
.view-all-link:hover { text-decoration: underline; }

.recent-list { display: flex; flex-direction: column; gap: 2px; }
.recent-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 10px;
  border-radius: var(--radius-sm);
  transition: background var(--transition);
}
.recent-item:hover { background: var(--bg-card-hover); }

.recent-icon {
  width: 38px; height: 38px;
  border-radius: 10px;
  display: grid; place-items: center;
  font-size: 1rem;
  flex-shrink: 0;
}
.recent-info { flex: 1; min-width: 0; }
.recent-title { font-size: 0.88rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.recent-meta  { font-size: 0.72rem; color: var(--text-muted); margin-top: 2px; }
.recent-amount { font-family: var(--font-display); font-size: 0.92rem; font-weight: 700; flex-shrink: 0; }

.empty-state { text-align: center; padding: 32px; color: var(--text-muted); font-size: 0.85rem; }
.empty-state a { color: var(--blue-primary); }

/* ── Loading ── */
.loading-state { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px; color: var(--text-muted); }
.loader {
  width: 36px; height: 36px;
  border: 3px solid var(--border);
  border-top-color: var(--blue-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 1100px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
  .charts-row { grid-template-columns: 1fr; }
}

@media (max-width: 767px) {
  .dashboard { padding: 16px; }
  .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  .page-title { font-size: 1.8rem; }
  .header-right { flex-direction: column; gap: 8px; align-items: flex-start; }
  .kpi-grid { grid-template-columns: 1fr; gap: 12px; }
  .kpi-card { padding: 16px; flex-direction: column; text-align: center; }
  .kpi-icon { margin-top: 0; }
  .charts-row { gap: 16px; }
  .card { padding: 16px; }
  .donut-wrap { height: 150px; }
  .bar-wrap { height: 180px; }
  .recent-item { padding: 10px 8px; }
  .recent-title { font-size: 0.82rem; }
  .recent-meta { font-size: 0.7rem; }
  .recent-amount { font-size: 0.85rem; }
}
</style>