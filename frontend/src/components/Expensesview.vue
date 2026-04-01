<template>
  <div class="expenses-page">
    <div class="page-header">
      <div>
        <p class="page-label">Manage</p>
        <h1 class="page-title">All Expenses</h1>
      </div>
      <RouterLink to="/add" class="btn-primary">+ Add Expense</RouterLink>
    </div>

    <!-- ── Search & Filters ── -->
    <div class="toolbar">
      <div class="search-wrap">
        <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2"/>
          <path d="M21 21l-4.35-4.35" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <input
          v-model="searchQuery"
          @input="onSearch"
          placeholder="Search expenses..."
          class="search-input"
        />
        <span v-if="isSearching" class="search-spinner"></span>
      </div>
      <div class="filter-chips">
        <button
          v-for="cat in ['ALL', ...CATEGORIES]" :key="cat"
          class="chip"
          :class="{ 'chip--active': activeFilter === cat }"
          @click="setFilter(cat)"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- ── Results count ── -->
    <p class="results-count">
      Showing <strong>{{ filtered.length }}</strong> expense{{ filtered.length !== 1 ? 's' : '' }}
    </p>

    <!-- ── Table ── -->
    <div class="table-card">
      <div class="table-wrap">
        <table class="expense-table">
          <thead>
            <tr>
              <th @click="sort('date')" class="sortable">Date <span class="sort-icon">{{ sortIcon('date') }}</span></th>
              <th>Title</th>
              <th>Category</th>
              <th @click="sort('amount')" class="sortable">Amount <span class="sort-icon">{{ sortIcon('amount') }}</span></th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="exp in paginated" :key="exp.id" class="table-row">
              <td class="td-date">{{ formatDate(exp.date) }}</td>
              <td>
                <div class="td-title">{{ exp.title }}</div>
                <div class="td-desc" v-if="exp.description">{{ exp.description }}</div>
              </td>
              <td>
                <span class="category-badge" :style="{ color: CATEGORY_COLORS[exp.category], background: CATEGORY_COLORS[exp.category] + '18', borderColor: CATEGORY_COLORS[exp.category] + '44' }">
                  {{ exp.category }}
                </span>
              </td>
              <td class="td-amount" :style="{ color: CATEGORY_COLORS[exp.category] }">
                ₹{{ Number(exp.amount).toLocaleString('en-IN') }}
              </td>
              <td>
                <div class="action-btns">
                  <RouterLink :to="`/add?edit=${exp.id}`" class="action-btn action-btn--edit" title="Edit">✏️</RouterLink>
                  <button class="action-btn action-btn--delete" title="Delete" @click="confirmDelete(exp)">🗑️</button>
                </div>
              </td>
            </tr>
            <tr v-if="!paginated.length">
              <td colspan="5" class="empty-row">
                <p>No expenses found. <RouterLink to="/add">Add one →</RouterLink></p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="pagination" v-if="totalPages > 1">
        <button class="page-btn" :disabled="page === 1" @click="page--">←</button>
        <button
          v-for="p in totalPages" :key="p"
          class="page-btn" :class="{ 'page-btn--active': p === page }"
          @click="page = p"
        >{{ p }}</button>
        <button class="page-btn" :disabled="page === totalPages" @click="page++">→</button>
      </div>
    </div>

    <!-- ── Delete Confirm Modal ── -->
    <Transition name="alert-pop">
      <div v-if="deleteTarget" class="overlay" @click.self="deleteTarget = null">
        <div class="confirm-modal">
          <div class="confirm-icon">🗑️</div>
          <h3>Delete Expense?</h3>
          <p>Are you sure you want to delete <strong>"{{ deleteTarget.title }}"</strong>?<br>This cannot be undone.</p>
          <div class="confirm-actions">
            <button class="btn-danger" @click="doDelete">Yes, Delete</button>
            <button class="btn-ghost" @click="deleteTarget = null">Cancel</button>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useExpenseStore } from '../Expence'
import { expenseApi } from '../Api'
import { CATEGORIES, CATEGORY_COLORS } from '../IndexDTO'
import type { Expense } from '../IndexDTO'

const store = useExpenseStore()

onMounted(() => { if (!store.expenses.length) store.fetchExpenses() })

// ── Search ──
const searchQuery  = ref('')
const searchResults = ref<Expense[] | null>(null)
const isSearching   = ref(false)
let searchTimeout: ReturnType<typeof setTimeout>

async function onSearch() {
  clearTimeout(searchTimeout)
  if (!searchQuery.value.trim()) { searchResults.value = null; return }
  isSearching.value = true
  searchTimeout = setTimeout(async () => {
    try {
      searchResults.value = await expenseApi.search(searchQuery.value)
    } catch { searchResults.value = [] }
    finally { isSearching.value = false }
  }, 400)
}

// ── Filter ──
const activeFilter = ref('ALL')
function setFilter(cat: string) { activeFilter.value = cat; page.value = 1 }

// ── Sort ──
const sortKey = ref<'date' | 'amount'>('date')
const sortDir = ref<'asc' | 'desc'>('desc')
function sort(key: 'date' | 'amount') {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  else { sortKey.value = key; sortDir.value = 'desc' }
}
function sortIcon(key: string) {
  if (sortKey.value !== key) return '↕'
  return sortDir.value === 'asc' ? '↑' : '↓'
}

// ── Filtered + sorted list ──
const filtered = computed(() => {
  let list = searchResults.value ?? store.expenses
  if (activeFilter.value !== 'ALL') list = list.filter(e => e.category === activeFilter.value)
  return [...list].sort((a, b) => {
    const dir = sortDir.value === 'asc' ? 1 : -1
    if (sortKey.value === 'date') return dir * (new Date(a.date).getTime() - new Date(b.date).getTime())
    return dir * (Number(a.amount) - Number(b.amount))
  })
})

// ── Pagination ──
const PAGE_SIZE = 10
const page = ref(1)
const totalPages = computed(() => Math.ceil(filtered.value.length / PAGE_SIZE))
const paginated = computed(() => filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

// ── Delete ──
const deleteTarget = ref<Expense | null>(null)
function confirmDelete(exp: Expense) { deleteTarget.value = exp }
async function doDelete() {
  if (!deleteTarget.value) return
  await store.deleteExpense(deleteTarget.value.id)
  deleteTarget.value = null
}

// ── Helpers ──
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.expenses-page { padding: 32px 36px; max-width: 1200px; }

.page-header {
  display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px;
}
.page-label { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px; }
.page-title {
  font-family: var(--font-display); font-size: 2rem; font-weight: 800;
  background: linear-gradient(90deg, var(--blue-primary), var(--text-primary));
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.btn-primary {
  padding: 10px 22px;
  background: linear-gradient(135deg, var(--blue-primary), var(--blue-secondary));
  color: #fff; text-decoration: none; border-radius: var(--radius-sm);
  font-family: var(--font-display); font-weight: 700; font-size: 0.88rem;
  transition: all var(--transition); box-shadow: 0 0 20px var(--blue-glow);
}
.btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 20px var(--blue-glow-strong); }

/* Toolbar */
.toolbar { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
.search-wrap {
  position: relative; display: flex; align-items: center;
  background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: 0 12px; gap: 8px; transition: border-color var(--transition);
}
.search-wrap:focus-within { border-color: var(--blue-primary); box-shadow: 0 0 0 3px var(--blue-glow); }
.search-icon { color: var(--text-muted); flex-shrink: 0; }
.search-input {
  background: transparent; border: none; outline: none; padding: 10px 0;
  color: var(--text-primary); font-family: var(--font-body); font-size: 0.88rem; width: 240px;
}
.search-input::placeholder { color: var(--text-muted); }
.search-spinner {
  width: 14px; height: 14px; border: 2px solid var(--border);
  border-top-color: var(--blue-primary); border-radius: 50%; animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.filter-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.chip {
  padding: 6px 14px; border-radius: 99px; font-size: 0.75rem; font-weight: 600;
  border: 1px solid var(--border); background: transparent; color: var(--text-secondary);
  cursor: pointer; transition: all var(--transition); font-family: var(--font-body);
}
.chip:hover { border-color: var(--blue-primary); color: var(--blue-primary); }
.chip--active { background: var(--blue-glow); border-color: var(--blue-primary); color: var(--blue-primary); }

.results-count { font-size: 0.78rem; color: var(--text-muted); margin-bottom: 16px; }
.results-count strong { color: var(--text-primary); }

/* Table */
.table-card {
  background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md);
  overflow: hidden;
}
.table-wrap { overflow-x: auto; }
.expense-table { width: 100%; border-collapse: collapse; }
.expense-table th {
  padding: 12px 16px; text-align: left;
  font-family: var(--font-display); font-size: 0.72rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted);
  border-bottom: 1px solid var(--border); background: var(--bg-surface);
}
.sortable { cursor: pointer; user-select: none; }
.sortable:hover { color: var(--blue-primary); }
.sort-icon { color: var(--blue-primary); }
.table-row { border-bottom: 1px solid var(--border); transition: background var(--transition); }
.table-row:last-child { border-bottom: none; }
.table-row:hover { background: var(--bg-card-hover); }
.expense-table td { padding: 14px 16px; font-size: 0.85rem; vertical-align: middle; }

.td-date { color: var(--text-muted); font-size: 0.8rem; white-space: nowrap; }
.td-title { font-weight: 500; }
.td-desc  { font-size: 0.73rem; color: var(--text-muted); margin-top: 3px; }
.td-amount { font-family: var(--font-display); font-weight: 700; font-size: 0.92rem; white-space: nowrap; }

.category-badge {
  padding: 3px 10px; border-radius: 99px; font-size: 0.7rem;
  font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid;
}

.action-btns { display: flex; gap: 6px; }
.action-btn {
  width: 30px; height: 30px; border-radius: var(--radius-sm); border: 1px solid var(--border);
  background: transparent; cursor: pointer; display: grid; place-items: center;
  font-size: 0.8rem; text-decoration: none; transition: all var(--transition);
}
.action-btn--edit:hover  { border-color: var(--blue-primary); background: var(--blue-glow); }
.action-btn--delete:hover { border-color: var(--accent-red); background: rgba(255,61,113,0.1); }

.empty-row { text-align: center; padding: 48px; color: var(--text-muted); }
.empty-row a { color: var(--blue-primary); }

/* Pagination */
.pagination { display: flex; justify-content: center; gap: 6px; padding: 16px; border-top: 1px solid var(--border); }
.page-btn {
  min-width: 32px; height: 32px; border-radius: 6px; border: 1px solid var(--border);
  background: transparent; color: var(--text-secondary); cursor: pointer;
  font-family: var(--font-body); font-size: 0.8rem; transition: all var(--transition);
}
.page-btn:hover:not(:disabled) { border-color: var(--blue-primary); color: var(--blue-primary); }
.page-btn--active { background: var(--blue-glow); border-color: var(--blue-primary); color: var(--blue-primary); font-weight: 700; }
.page-btn:disabled { opacity: 0.3; cursor: not-allowed; }

@media (max-width: 767px) {
  .expenses-page { padding: 16px; }
  .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  .page-title { font-size: 1.8rem; }
  .toolbar { flex-direction: column; align-items: stretch; gap: 12px; }
  .search-wrap { width: 100%; }
  .search-input { width: 100%; }
  .filter-chips { justify-content: center; }
  .table-wrap { -webkit-overflow-scrolling: touch; }
  .expense-table { min-width: 600px; }
  .expense-table th, .expense-table td { padding: 8px 12px; font-size: 0.8rem; }
  .pagination { padding: 12px; }
  .confirm-modal { padding: 20px; max-width: 90%; }
}

/* Confirm modal */
.overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.7);
  backdrop-filter: blur(8px); display: grid; place-items: center; z-index: 1000;
}
.confirm-modal {
  background: var(--bg-card); border: 1px solid var(--accent-red);
  border-radius: var(--radius-lg); padding: 36px; max-width: 380px;
  width: 90%; text-align: center; box-shadow: 0 0 40px rgba(255,61,113,0.15);
}
.confirm-icon { font-size: 2rem; margin-bottom: 12px; }
.confirm-modal h3 { font-family: var(--font-display); font-size: 1.2rem; margin-bottom: 10px; }
.confirm-modal p { color: var(--text-secondary); font-size: 0.88rem; line-height: 1.6; margin-bottom: 24px; }
.confirm-modal strong { color: var(--text-primary); }
.confirm-actions { display: flex; gap: 12px; justify-content: center; }
.btn-danger {
  padding: 10px 22px; background: var(--accent-red); color: #fff;
  border: none; border-radius: var(--radius-sm); font-weight: 600;
  font-family: var(--font-body); cursor: pointer; transition: all var(--transition);
}
.btn-danger:hover { opacity: 0.85; }
.btn-ghost {
  padding: 10px 22px; background: transparent; color: var(--text-secondary);
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  font-family: var(--font-body); cursor: pointer; transition: all var(--transition);
}
.btn-ghost:hover { border-color: var(--border-hover); color: var(--text-primary); }

.alert-pop-enter-active { transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1); }
.alert-pop-leave-active  { transition: all 0.2s ease; }
.alert-pop-enter-from, .alert-pop-leave-to { opacity: 0; transform: scale(0.9); }
</style>