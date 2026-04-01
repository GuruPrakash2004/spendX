<template>
  <div class="app" :data-theme="store.theme">

    <!-- ── Sidebar Navigation ── -->
    <aside class="sidebar" :class="{ 'sidebar--open': sidebarOpen }">
      <div class="sidebar-brand">
        <div class="brand-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        <span class="brand-name">SpendX</span>
      </div>

      <nav class="sidebar-nav">
        <RouterLink to="/dashboard" class="nav-item" active-class="nav-item--active" @click="closeSidebarOnMobile">
          <span class="nav-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/></svg>
          </span>
          <span>Dashboard</span>
        </RouterLink>

        <RouterLink to="/expenses" class="nav-item" active-class="nav-item--active" @click="closeSidebarOnMobile">
          <span class="nav-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </span>
          <span>Expenses</span>
        </RouterLink>

        <RouterLink to="/add" class="nav-item" active-class="nav-item--active" @click="closeSidebarOnMobile">
          <span class="nav-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </span>
          <span>Add Expense</span>
        </RouterLink>

        <RouterLink to="/analytics" class="nav-item" active-class="nav-item--active" @click="closeSidebarOnMobile">
          <span class="nav-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M18 20V10M12 20V4M6 20v-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </span>
          <span>Analytics</span>
        </RouterLink>
      </nav>

      <div class="sidebar-footer">
        <!-- Budget Limit Button -->
        <button class="sidebar-btn" @click="store.showLimitModal = true; closeSidebarOnMobile()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <span>Budget Limits</span>
        </button>

        <!-- Theme Toggle -->
        <button class="theme-toggle" @click="store.toggleTheme(); closeSidebarOnMobile()">
          <span v-if="store.theme === 'dark'">☀️ Light Mode</span>
          <span v-else>🌙 Dark Mode</span>
        </button>
      </div>
    </aside>

    <!-- ── Main Content ── -->
    <main class="main-content">
      <button v-if="isMobile" @click="sidebarOpen = !sidebarOpen" class="mobile-menu-btn">☰</button>
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <!-- ── Budget Exceeded Alert Popup ── -->
    <Transition name="alert-pop">
      <div v-if="store.budgetAlert.show" class="budget-alert-overlay" @click.self="store.dismissAlert()">
        <div class="budget-alert-modal">
          <div class="alert-icon">⚠️</div>
          <h2 class="alert-title">Budget Limit Exceeded!</h2>
          <p class="alert-desc" v-if="store.budgetAlert.type === 'monthly'">
            Your monthly spending of
            <strong>₹{{ store.budgetAlert.amount.toLocaleString('en-IN') }}</strong>
            has exceeded your monthly limit of
            <strong>₹{{ store.budgetAlert.limit.toLocaleString('en-IN') }}</strong>.
          </p>
          <p class="alert-desc" v-else>
            Your <strong>{{ store.budgetAlert.category }}</strong> spending of
            <strong>₹{{ store.budgetAlert.amount.toLocaleString('en-IN') }}</strong>
            has exceeded the category limit of
            <strong>₹{{ store.budgetAlert.limit.toLocaleString('en-IN') }}</strong>.
          </p>
          <div class="alert-progress">
            <div class="alert-progress-bar" :style="{ width: Math.min((store.budgetAlert.amount / store.budgetAlert.limit) * 100, 100) + '%' }"></div>
          </div>
          <div class="alert-actions">
            <button class="btn-alert-primary" @click="store.showLimitModal = true; store.dismissAlert()">Adjust Limits</button>
            <button class="btn-alert-secondary" @click="store.dismissAlert()">Dismiss</button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ── Budget Limit Settings Modal ── -->
    <Transition name="alert-pop">
      <div v-if="store.showLimitModal" class="budget-alert-overlay" @click.self="store.showLimitModal = false">
        <div class="limit-modal">
          <div class="limit-modal-header">
            <h2>💰 Budget Limits</h2>
            <button class="close-btn" @click="store.showLimitModal = false">✕</button>
          </div>

          <div class="limit-form">
            <div class="limit-field">
              <label>Monthly Total Budget (₹)</label>
              <input type="number" v-model.number="localLimits.monthly" class="limit-input" min="0"/>
            </div>
            <div class="limit-section-title">Per-Category Limits (₹)</div>
            <div class="limit-grid">
              <div v-for="cat in Object.keys(localLimits.categories)" :key="cat" class="limit-field">
                <label>
                  <span class="cat-dot" :style="{ background: CATEGORY_COLORS[cat] }"></span>
                  {{ cat }}
                </label>
                <input type="number" v-model.number="localLimits.categories[cat]" class="limit-input" min="0"/>
              </div>
            </div>
          </div>

          <div class="limit-modal-footer">
            <button class="btn-save" @click="saveLimits">Save Limits</button>
            <button class="btn-cancel" @click="store.showLimitModal = false">Cancel</button>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useExpenseStore } from './Expence'
import { CATEGORY_COLORS } from './IndexDTO'

const store = useExpenseStore()

// Mobile sidebar toggle
const sidebarOpen = ref(false)
const windowWidth = ref(window.innerWidth)
const isMobile = computed(() => windowWidth.value < 768)

function updateWidth() {
  windowWidth.value = window.innerWidth
}

function closeSidebarOnMobile() {
  if (isMobile.value) sidebarOpen.value = false
}

onMounted(() => {
  window.addEventListener('resize', updateWidth)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateWidth)
})

// Local copy of limits for the modal form — only saved on explicit "Save"
const localLimits = reactive({
  monthly: store.budgetLimit.monthly,
  categories: { ...store.budgetLimit.categories }
})

// Keep local copy in sync when store updates
watch(() => store.budgetLimit, val => {
  localLimits.monthly = val.monthly
  Object.assign(localLimits.categories, val.categories)
}, { deep: true })

function saveLimits() {
  store.saveBudgetLimit({
    monthly: localLimits.monthly,
    categories: { ...localLimits.categories }
  })
}
</script>

<style>
/* ─────────────────────────────────────────────────────────
   Global Design Tokens — Electric Blue Analytics Theme
───────────────────────────────────────────────────────── */
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

:root {
  --blue-primary:   #00D4FF;
  --blue-secondary: #0088CC;
  --blue-glow:      rgba(0, 212, 255, 0.15);
  --blue-glow-strong: rgba(0, 212, 255, 0.3);
  --accent-green:   #00FF94;
  --accent-orange:  #FF6B35;
  --accent-red:     #FF3D71;
  --accent-purple:  #7B61FF;

  --sidebar-w: 220px;
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;

  --font-display: 'Syne', sans-serif;
  --font-body:    'DM Sans', sans-serif;

  --transition: 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Dark theme (default) */
[data-theme="dark"] {
  --bg-base:      #060B14;
  --bg-surface:   #0D1626;
  --bg-card:      #111C2E;
  --bg-card-hover:#152235;
  --bg-input:     #0A1520;
  --border:       rgba(0, 212, 255, 0.12);
  --border-hover: rgba(0, 212, 255, 0.3);
  --text-primary: #F0F6FF;
  --text-secondary:#8BA3C0;
  --text-muted:   #4A6580;
  --shadow:       0 4px 24px rgba(0, 0, 0, 0.4);
  --shadow-glow:  0 0 30px rgba(0, 212, 255, 0.1);
}

/* Light theme */
[data-theme="light"] {
  --bg-base:      #F0F5FF;
  --bg-surface:   #FFFFFF;
  --bg-card:      #FFFFFF;
  --bg-card-hover:#F5F9FF;
  --bg-input:     #EEF4FF;
  --border:       rgba(0, 136, 204, 0.15);
  --border-hover: rgba(0, 212, 255, 0.5);
  --text-primary: #0A1628;
  --text-secondary:#3A5A7A;
  --text-muted:   #7A9ABB;
  --shadow:       0 4px 24px rgba(0, 100, 200, 0.08);
  --shadow-glow:  0 0 30px rgba(0, 212, 255, 0.06);
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html { scroll-behavior: smooth; }

body {
  font-family: var(--font-body);
  background: var(--bg-base);
  color: var(--text-primary);
  min-height: 100vh;
  transition: background var(--transition), color var(--transition);
}

/* ── Layout ── */
.app {
  display: flex;
  min-height: 100vh;
}

/* ── Sidebar ── */
.sidebar {
  width: var(--sidebar-w);
  min-height: 100vh;
  background: var(--bg-surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0; left: 0;
  z-index: 100;
  padding: 24px 16px;
  transition: background var(--transition);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 36px;
  padding: 0 6px;
}

.brand-icon {
  width: 38px; height: 38px;
  background: linear-gradient(135deg, var(--blue-primary), var(--blue-secondary));
  border-radius: 10px;
  display: grid; place-items: center;
  color: #fff;
  box-shadow: 0 0 16px var(--blue-glow-strong);
}

.brand-name {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 800;
  background: linear-gradient(90deg, var(--blue-primary), #fff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 500;
  transition: all var(--transition);
  border: 1px solid transparent;
}

.nav-item:hover {
  background: var(--blue-glow);
  color: var(--blue-primary);
  border-color: var(--border);
}

.nav-item--active {
  background: var(--blue-glow);
  color: var(--blue-primary);
  border-color: var(--border-hover);
  box-shadow: var(--shadow-glow);
}

.nav-icon { display: grid; place-items: center; }

.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 20px;
}

.sidebar-btn, .theme-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-family: var(--font-body);
  cursor: pointer;
  transition: all var(--transition);
}

.sidebar-btn:hover, .theme-toggle:hover {
  background: var(--blue-glow);
  color: var(--blue-primary);
  border-color: var(--border-hover);
}

/* ── Main content ── */
.main-content {
  margin-left: var(--sidebar-w);
  flex: 1;
  min-height: 100vh;
  background: var(--bg-base);
}

/* ── Page transition ── */
.page-enter-active, .page-leave-active {
  transition: all 0.25s ease;
}
.page-enter-from { opacity: 0; transform: translateY(10px); }
.page-leave-to   { opacity: 0; transform: translateY(-6px); }

/* ── Budget Alert Popup ── */
.budget-alert-overlay {
  position: fixed; inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  display: grid; place-items: center;
  z-index: 1000;
}

.budget-alert-modal {
  background: var(--bg-card);
  border: 1px solid var(--accent-red);
  border-radius: var(--radius-lg);
  padding: 36px;
  max-width: 420px;
  width: 90%;
  text-align: center;
  box-shadow: 0 0 60px rgba(255, 61, 113, 0.2);
  animation: shake 0.4s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%       { transform: translateX(-6px); }
  40%       { transform: translateX(6px); }
  60%       { transform: translateX(-4px); }
  80%       { transform: translateX(4px); }
}

.alert-icon { font-size: 2.5rem; margin-bottom: 12px; }
.alert-title {
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--accent-red);
  margin-bottom: 12px;
}
.alert-desc {
  color: var(--text-secondary);
  font-size: 0.92rem;
  line-height: 1.6;
  margin-bottom: 20px;
}
.alert-desc strong { color: var(--text-primary); }

.alert-progress {
  height: 6px;
  background: var(--bg-input);
  border-radius: 99px;
  overflow: hidden;
  margin-bottom: 24px;
}
.alert-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, var(--accent-red), #FF6B35);
  border-radius: 99px;
  transition: width 0.6s ease;
}

.alert-actions { display: flex; gap: 12px; justify-content: center; }

.btn-alert-primary {
  padding: 10px 24px;
  background: var(--accent-red);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition);
}
.btn-alert-primary:hover { opacity: 0.85; transform: translateY(-1px); }

.btn-alert-secondary {
  padding: 10px 24px;
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  cursor: pointer;
  transition: all var(--transition);
}
.btn-alert-secondary:hover { border-color: var(--border-hover); color: var(--text-primary); }

/* ── Budget Limit Modal ── */
.limit-modal {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 32px;
  max-width: 520px;
  width: 90%;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: var(--shadow), var(--shadow-glow);
}

.limit-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}
.limit-modal-header h2 {
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 700;
}
.close-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 1rem;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all var(--transition);
}
.close-btn:hover { color: var(--text-primary); background: var(--bg-input); }

.limit-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}
.limit-field label {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.cat-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.limit-input {
  padding: 10px 14px;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 0.95rem;
  transition: border-color var(--transition);
  outline: none;
}
.limit-input:focus { border-color: var(--blue-primary); box-shadow: 0 0 0 3px var(--blue-glow); }

.limit-section-title {
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--blue-primary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 8px 0 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}
.limit-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 20px;
}

.limit-modal-footer {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.btn-save {
  flex: 1;
  padding: 12px;
  background: linear-gradient(135deg, var(--blue-primary), var(--blue-secondary));
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all var(--transition);
}
.btn-save:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 4px 16px var(--blue-glow-strong); }

.btn-cancel {
  padding: 12px 20px;
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  cursor: pointer;
  transition: all var(--transition);
}
.btn-cancel:hover { border-color: var(--border-hover); color: var(--text-primary); }

/* ── Alert transition ── */
.alert-pop-enter-active { transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.alert-pop-leave-active  { transition: all 0.2s ease; }
.alert-pop-enter-from, .alert-pop-leave-to { opacity: 0; transform: scale(0.9); }

/* ── Scrollbar ── */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--bg-base); }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

/* ── Responsive Design ── */
@media (max-width: 767px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform 0.3s ease;
  }
  .sidebar--open {
    transform: translateX(0);
  }
  .main-content {
    margin-left: 0;
    padding-top: 60px;
  }
  .mobile-menu-btn {
    position: fixed;
    top: 10px;
    left: 10px;
    z-index: 1001;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 8px 12px;
    color: var(--text-primary);
    cursor: pointer;
    font-size: 1.2rem;
    transition: all var(--transition);
  }
  .mobile-menu-btn:hover {
    background: var(--bg-card-hover);
    border-color: var(--border-hover);
  }
  .budget-alert-modal {
    padding: 24px;
    max-width: 90%;
  }
  .limit-modal {
    padding: 20px;
    max-width: 95%;
  }
  .limit-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}

@media (min-width: 768px) {
  .sidebar {
    transform: none;
  }
  .main-content {
    margin-left: var(--sidebar-w);
  }
}
::-webkit-scrollbar-thumb:hover { background: var(--border-hover); }
</style>