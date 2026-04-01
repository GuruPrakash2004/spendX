<template>
  <div class="analytics-page">
    <div class="page-header">
      <div>
        <p class="page-label">Insights</p>
        <h1 class="page-title">Analytics</h1>
      </div>
      <div class="period-tabs">
        <button v-for="p in periods" :key="p" class="period-tab" :class="{ 'period-tab--active': activePeriod === p }" @click="activePeriod = p">{{ p }}</button>
      </div>
    </div>

    <!-- ── Summary Strip ── -->
    <div class="summary-strip">
      <div class="summary-item" v-for="item in summaryItems" :key="item.label">
        <p class="summary-label">{{ item.label }}</p>
        <p class="summary-value" :style="{ color: item.color }">{{ item.value }}</p>
      </div>
    </div>

    <!-- ── Charts Grid ── -->
    <div class="analytics-grid">

      <!-- Main Donut: All Categories -->
      <div class="card card--wide">
        <div class="card-header">
          <h3 class="card-title">Spending Breakdown</h3>
          <span class="card-badge">All Categories</span>
        </div>
        <div class="donut-layout">
          <div class="donut-container">
            <Doughnut v-if="store.categorySummary.length" :data="mainDonutData" :options="donutOptions" />
            <div class="donut-center">
              <p class="center-label">Total</p>
              <p class="center-value">₹{{ totalInPeriod.toLocaleString('en-IN') }}</p>
            </div>
            <div class="empty-chart" v-if="!store.categorySummary.length">No data</div>
          </div>
          <div class="category-breakdown">
            <div v-for="item in store.categorySummary" :key="item.category" class="breakdown-row">
              <div class="breakdown-left">
                <span class="breakdown-dot" :style="{ background: CATEGORY_COLORS[item.category] }"></span>
                <span class="breakdown-cat">{{ item.category }}</span>
                <span class="breakdown-count">{{ item.count }} items</span>
              </div>
              <div class="breakdown-right">
                <span class="breakdown-amount">₹{{ item.total.toLocaleString('en-IN') }}</span>
                <span class="breakdown-pct" :style="{ color: CATEGORY_COLORS[item.category] }">{{ item.percentage }}%</span>
              </div>
              <div class="breakdown-bar">
                <div class="breakdown-bar-fill" :style="{ width: item.percentage + '%', background: CATEGORY_COLORS[item.category] }"></div>
              </div>
              <!-- Category budget indicator -->
              <div class="breakdown-budget" v-if="store.budgetLimit.categories[item.category]">
                <span class="budget-tag" :style="getBudgetStyle(item.category, item.total)">
                  {{ getCategoryBudgetStatus(item.category, item.total) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly Trend Bar -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Monthly Trend</h3>
          <span class="card-badge">6 Months</span>
        </div>
        <div class="chart-h">
          <Bar :data="trendBarData" :options="barOptions" />
        </div>
      </div>

      <!-- Top 3 Category Donuts -->
      <div class="card card--triple">
        <div class="card-header">
          <h3 class="card-title">Top Categories Detail</h3>
        </div>
        <div class="triple-donuts">
          <div v-for="cat in topThreeCategories" :key="cat.category" class="mini-donut-wrap">
            <div class="mini-donut-chart">
              <Doughnut :data="miniDonutData(cat)" :options="miniDonutOptions" />
              <div class="mini-donut-center">
                <p class="mini-pct" :style="{ color: CATEGORY_COLORS[cat.category] }">{{ cat.percentage }}%</p>
              </div>
            </div>
            <p class="mini-cat-name" :style="{ color: CATEGORY_COLORS[cat.category] }">{{ cat.category }}</p>
            <p class="mini-cat-amount">₹{{ cat.total.toLocaleString('en-IN') }}</p>
            <div class="mini-budget-bar" v-if="store.budgetLimit.categories[cat.category]">
              <div class="mini-budget-fill"
                :style="{
                  width: Math.min((cat.total / store.budgetLimit.categories[cat.category]) * 100, 100) + '%',
                  background: CATEGORY_COLORS[cat.category]
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly Budget Gauge -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Monthly Budget Usage</h3>
        </div>
        <div class="gauge-layout">
          <div class="gauge-donut">
            <Doughnut :data="gaugeData" :options="gaugeOptions" />
            <div class="gauge-center">
              <p class="gauge-pct" :style="{ color: gaugeColor }">{{ store.monthlyUsagePercent }}%</p>
              <p class="gauge-label">used</p>
            </div>
          </div>
          <div class="gauge-info">
            <div class="gauge-row">
              <span>Spent</span>
              <strong style="color: var(--blue-primary)">₹{{ store.monthlyTotal.toLocaleString('en-IN') }}</strong>
            </div>
            <div class="gauge-row">
              <span>Budget</span>
              <strong>₹{{ store.budgetLimit.monthly.toLocaleString('en-IN') }}</strong>
            </div>
            <div class="gauge-row">
              <span>Remaining</span>
              <strong :style="{ color: remaining >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }">
                ₹{{ Math.abs(remaining).toLocaleString('en-IN') }} {{ remaining < 0 ? 'over' : 'left' }}
              </strong>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { Doughnut, Bar } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js'
import { useExpenseStore } from '../Expence'
import { CATEGORY_COLORS } from '../IndexDTO'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement)

const store = useExpenseStore()
onMounted(() => { if (!store.expenses.length) store.fetchExpenses() })

const periods = ['This Month', '3 Months', '6 Months', 'All Time']
const activePeriod = ref('This Month')

// ── Period-filtered total ──
const totalInPeriod = computed(() => store.allTimeTotal)

const remaining = computed(() => store.budgetLimit.monthly - store.monthlyTotal)

// ── Summary strip ──
const summaryItems = computed(() => [
  { label: 'Total Expenses',    value: store.expenses.length.toString(),                                       color: 'var(--blue-primary)' },
  { label: 'Monthly Spend',     value: '₹' + store.monthlyTotal.toLocaleString('en-IN'),                      color: 'var(--accent-green)' },
  { label: 'Highest Category',  value: store.categorySummary[0]?.category || '—',                             color: 'var(--accent-orange)' },
  { label: 'Budget Used',       value: store.monthlyUsagePercent + '%',                                        color: store.monthlyUsagePercent >= 80 ? 'var(--accent-red)' : 'var(--accent-green)' },
  { label: 'Avg per Expense',   value: '₹' + (store.expenses.length ? Math.round(store.allTimeTotal / store.expenses.length).toLocaleString('en-IN') : '0'), color: 'var(--accent-purple)' }
])

// ── Top 3 categories ──
const topThreeCategories = computed(() => store.categorySummary.slice(0, 3))

// ── Main donut ──
const mainDonutData = computed(() => ({
  labels: store.categorySummary.map(c => c.category),
  datasets: [{
    data: store.categorySummary.map(c => c.total),
    backgroundColor: store.categorySummary.map(c => CATEGORY_COLORS[c.category] + 'CC'),
    borderColor: store.categorySummary.map(c => CATEGORY_COLORS[c.category]),
    borderWidth: 2, hoverOffset: 10
  }]
}))

const donutOptions = {
  responsive: true, maintainAspectRatio: false, cutout: '72%',
  plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx: any) => ` ₹${Number(ctx.parsed).toLocaleString('en-IN')}` } } }
}

// ── Mini donuts for top 3 ──
function miniDonutData(cat: { category: string; percentage: number }) {
  const color = CATEGORY_COLORS[cat.category]
  return {
    datasets: [{
      data: [cat.percentage, 100 - cat.percentage],
      backgroundColor: [color + 'CC', 'rgba(255,255,255,0.05)'],
      borderColor: [color, 'transparent'],
      borderWidth: 2
    }]
  }
}
const miniDonutOptions = {
  responsive: true, maintainAspectRatio: false, cutout: '75%',
  plugins: { legend: { display: false }, tooltip: { enabled: false } }
}

// ── Monthly trend bar ──
const trendBarData = computed(() => ({
  labels: store.monthlyTrend.map(m => m.month),
  datasets: [{
    label: 'Spending',
    data: store.monthlyTrend.map(m => m.total),
    backgroundColor: store.monthlyTrend.map((_, i) =>
      i === store.monthlyTrend.length - 1 ? 'rgba(0,212,255,0.5)' : 'rgba(0,212,255,0.18)'
    ),
    borderColor: '#00D4FF', borderWidth: 2, borderRadius: 8, borderSkipped: false
  }]
}))

const barOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(0,212,255,0.05)' }, ticks: { color: '#8BA3C0', font: { size: 11 } } },
    y: { grid: { color: 'rgba(0,212,255,0.05)' }, ticks: { color: '#8BA3C0', font: { size: 11 }, callback: (v: any) => '₹' + Number(v).toLocaleString('en-IN') } }
  }
}

// ── Gauge ──
const gaugeColor = computed(() =>
  store.monthlyUsagePercent >= 100 ? 'var(--accent-red)' :
  store.monthlyUsagePercent >= 80  ? 'var(--accent-orange)' : 'var(--blue-primary)'
)
const gaugeData = computed(() => ({
  datasets: [{
    data: [store.monthlyUsagePercent, Math.max(0, 100 - store.monthlyUsagePercent)],
    backgroundColor: [
      store.monthlyUsagePercent >= 100 ? '#FF3D71CC' :
      store.monthlyUsagePercent >= 80  ? '#FF6B35CC' : '#00D4FFCC',
      'rgba(255,255,255,0.05)'
    ],
    borderColor: ['transparent', 'transparent'],
    borderWidth: 0
  }]
}))
const gaugeOptions = {
  responsive: true, maintainAspectRatio: false, cutout: '78%', rotation: -90, circumference: 180,
  plugins: { legend: { display: false }, tooltip: { enabled: false } }
}

// ── Budget helpers ──
function getCategoryBudgetStatus(category: string, spent: number): string {
  const limit = store.budgetLimit.categories[category]
  if (!limit) return ''
  const pct = Math.round((spent / limit) * 100)
  if (pct >= 100) return `⚠️ ${pct}% over`
  if (pct >= 80)  return `${pct}% used`
  return `${pct}% of ₹${limit.toLocaleString('en-IN')}`
}
function getBudgetStyle(category: string, spent: number) {
  const limit = store.budgetLimit.categories[category]
  const pct = limit ? (spent / limit) * 100 : 0
  const color = pct >= 100 ? 'var(--accent-red)' : pct >= 80 ? 'var(--accent-orange)' : 'var(--accent-green)'
  return { color, background: color.replace(')', ', 0.12)').replace('var(', 'rgba(').replace('--accent-', '') }
}
</script>

<style scoped>
.analytics-page { padding: 32px 36px; max-width: 1200px; }

.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-label { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px; }
.page-title {
  font-family: var(--font-display); font-size: 2rem; font-weight: 800;
  background: linear-gradient(90deg, var(--blue-primary), var(--text-primary));
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.period-tabs { display: flex; gap: 4px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 4px; }
.period-tab {
  padding: 6px 14px; border-radius: 6px; border: none; background: transparent;
  color: var(--text-secondary); font-family: var(--font-body); font-size: 0.78rem;
  cursor: pointer; transition: all var(--transition);
}
.period-tab--active { background: var(--blue-glow); color: var(--blue-primary); font-weight: 600; }

/* Summary strip */
.summary-strip {
  display: flex; gap: 2px; background: var(--bg-card); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 20px 24px; margin-bottom: 24px; justify-content: space-between;
}
.summary-item { text-align: center; }
.summary-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-bottom: 6px; }
.summary-value { font-family: var(--font-display); font-size: 1.1rem; font-weight: 800; }

/* Grid */
.analytics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

.card {
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 22px; transition: border-color var(--transition);
}
.card:hover { border-color: var(--border-hover); }
.card--wide { grid-column: 1 / -1; }
.card--triple { grid-column: 1 / -1; }

.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.card-title { font-family: var(--font-display); font-size: 0.95rem; font-weight: 700; }
.card-badge {
  font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.08em; color: var(--blue-primary); background: var(--blue-glow);
  padding: 3px 8px; border-radius: 99px; border: 1px solid var(--border);
}

/* Main donut layout */
.donut-layout { display: grid; grid-template-columns: 260px 1fr; gap: 32px; align-items: start; }
.donut-container { position: relative; height: 260px; }
.donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; pointer-events: none;
}
.center-label { font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
.center-value { font-family: var(--font-display); font-size: 1.1rem; font-weight: 800; }
.empty-chart { position: absolute; inset: 0; display: grid; place-items: center; color: var(--text-muted); font-size: 0.85rem; }

/* Breakdown rows */
.category-breakdown { display: flex; flex-direction: column; gap: 12px; }
.breakdown-row { display: grid; grid-template-columns: 1fr auto auto; gap: 8px 16px; align-items: center; }
.breakdown-left { display: flex; align-items: center; gap: 8px; }
.breakdown-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.breakdown-cat { font-size: 0.82rem; font-weight: 600; }
.breakdown-count { font-size: 0.7rem; color: var(--text-muted); }
.breakdown-right { display: flex; gap: 12px; align-items: center; }
.breakdown-amount { font-family: var(--font-display); font-size: 0.85rem; font-weight: 700; }
.breakdown-pct { font-size: 0.78rem; font-weight: 700; min-width: 34px; text-align: right; }
.breakdown-bar { grid-column: 1 / -1; height: 3px; background: var(--bg-input); border-radius: 99px; overflow: hidden; }
.breakdown-bar-fill { height: 100%; border-radius: 99px; transition: width 0.8s ease; }
.breakdown-budget { grid-column: 1 / -1; }
.budget-tag { font-size: 0.68rem; font-weight: 600; padding: 2px 8px; border-radius: 99px; }

.chart-h { height: 220px; }

/* Triple donuts */
.triple-donuts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.mini-donut-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.mini-donut-chart { position: relative; width: 120px; height: 120px; }
.mini-donut-center {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
}
.mini-pct { font-family: var(--font-display); font-size: 1rem; font-weight: 800; }
.mini-cat-name { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
.mini-cat-amount { font-family: var(--font-display); font-size: 0.9rem; font-weight: 700; }
.mini-budget-bar { width: 100%; height: 4px; background: var(--bg-input); border-radius: 99px; overflow: hidden; }
.mini-budget-fill { height: 100%; border-radius: 99px; transition: width 0.6s ease; }

/* Gauge */
.gauge-layout { display: grid; grid-template-columns: 200px 1fr; gap: 24px; align-items: center; }
.gauge-donut { position: relative; height: 140px; }
.gauge-center {
  position: absolute; bottom: 10px; left: 0; right: 0;
  display: flex; flex-direction: column; align-items: center;
}
.gauge-pct { font-family: var(--font-display); font-size: 1.3rem; font-weight: 800; }
.gauge-label { font-size: 0.7rem; color: var(--text-muted); }
.gauge-info { display: flex; flex-direction: column; gap: 12px; }
.gauge-row { display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--text-secondary); }
.gauge-row strong { color: var(--text-primary); font-family: var(--font-display); }

@media (max-width: 1000px) {
  .analytics-grid { grid-template-columns: 1fr; }
  .card--wide, .card--triple { grid-column: 1; }
  .donut-layout { grid-template-columns: 1fr; }
  .triple-donuts { grid-template-columns: repeat(3, 1fr); }
}

@media (max-width: 767px) {
  .analytics { padding: 16px; }
  .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  .page-title { font-size: 1.8rem; }
  .analytics-grid { gap: 16px; }
  .card { padding: 16px; }
  .card-header { margin-bottom: 12px; }
  .donut-layout { gap: 12px; }
  .triple-donuts { grid-template-columns: 1fr; gap: 12px; }
  .gauge-wrap { height: 120px; }
  .gauge-info { gap: 8px; }
}
</style>