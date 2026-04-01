<template>
  <div class="add-page">
    <div class="page-header">
      <div>
        <p class="page-label">{{ isEdit ? 'Modify Record' : 'New Record' }}</p>
        <h1 class="page-title">{{ isEdit ? 'Edit Expense' : 'Add Expense' }}</h1>
      </div>
      <RouterLink to="/expenses" class="btn-back">← Back</RouterLink>
    </div>

    <div class="form-layout">

      <!-- ── Form Card ── -->
      <div class="form-card">
        <form @submit.prevent="handleSubmit" novalidate>

          <!-- Title -->
          <div class="field" :class="{ 'field--error': errors.title }">
            <label class="field-label">Expense Title *</label>
            <input
              v-model="form.title"
              type="text"
              class="field-input"
              placeholder="e.g. Team lunch at Koramangala"
              @blur="validateTitle"
            />
            <p class="field-error" v-if="errors.title">{{ errors.title }}</p>
          </div>

          <!-- Amount -->
          <div class="field" :class="{ 'field--error': errors.amount }">
            <label class="field-label">Amount (₹) *</label>
            <div class="amount-wrap">
              <span class="currency-prefix">₹</span>
              <input
                v-model.number="form.amount"
                type="number"
                class="field-input field-input--amount"
                placeholder="0.00"
                step="0.01"
                min="0"
                @blur="validateAmount"
              />
            </div>
            <p class="field-error" v-if="errors.amount">{{ errors.amount }}</p>
          </div>

          <!-- Category -->
          <div class="field" :class="{ 'field--error': errors.category }">
            <label class="field-label">Category *</label>
            <div class="category-grid">
              <button
                v-for="cat in CATEGORIES" :key="cat"
                type="button"
                class="cat-btn"
                :class="{ 'cat-btn--active': form.category === cat }"
                :style="form.category === cat ? { borderColor: CATEGORY_COLORS[cat], background: CATEGORY_COLORS[cat] + '18', color: CATEGORY_COLORS[cat] } : {}"
                @click="form.category = cat; errors.category = ''"
              >
                {{ categoryEmoji(cat) }} {{ cat }}
              </button>
            </div>
            <p class="field-error" v-if="errors.category">{{ errors.category }}</p>
          </div>

          <!-- Date -->
          <div class="field" :class="{ 'field--error': errors.date }">
            <label class="field-label">Date *</label>
            <input
              v-model="form.date"
              type="date"
              class="field-input"
              :max="today"
              @blur="validateDate"
            />
            <p class="field-error" v-if="errors.date">{{ errors.date }}</p>
          </div>

          <!-- Description -->
          <div class="field">
            <label class="field-label">Description <span class="optional">(optional)</span></label>
            <textarea
              v-model="form.description"
              class="field-input field-textarea"
              placeholder="Any additional notes..."
              rows="3"
            ></textarea>
          </div>

          <!-- Submit -->
          <div class="form-footer">
            <button type="submit" class="btn-submit" :disabled="store.loading">
              <span v-if="store.loading" class="btn-spinner"></span>
              <span v-else>{{ isEdit ? '✓ Save Changes' : '+ Add Expense' }}</span>
            </button>
            <RouterLink to="/expenses" class="btn-ghost-link">Cancel</RouterLink>
          </div>

        </form>
      </div>

      <!-- ── Live Preview Card ── -->
      <div class="preview-card">
        <p class="preview-label">Live Preview</p>
        <div class="preview-expense">
          <div
            class="preview-icon"
            :style="{ background: CATEGORY_COLORS[form.category || 'OTHER'] + '22', color: CATEGORY_COLORS[form.category || 'OTHER'] }"
          >
            {{ categoryEmoji(form.category || 'OTHER') }}
          </div>
          <div class="preview-body">
            <p class="preview-title">{{ form.title || 'Expense Title' }}</p>
            <p class="preview-meta">
              <span
                class="preview-cat"
                :style="{ color: CATEGORY_COLORS[form.category || 'OTHER'] }"
              >{{ form.category || 'CATEGORY' }}</span>
              · {{ form.date || 'Date' }}
            </p>
            <p class="preview-desc" v-if="form.description">{{ form.description }}</p>
          </div>
          <p
            class="preview-amount"
            :style="{ color: CATEGORY_COLORS[form.category || 'OTHER'] }"
          >
            ₹{{ form.amount ? Number(form.amount).toLocaleString('en-IN') : '0' }}
          </p>
        </div>

        <!-- Budget bar for selected category -->
        <div class="preview-budget" v-if="form.category">
          <div class="budget-row">
            <span>{{ form.category }} budget</span>
            <span>₹{{ categorySpent.toLocaleString('en-IN') }} / ₹{{ (store.budgetLimit.categories[form.category] || 0).toLocaleString('en-IN') }}</span>
          </div>
          <div class="budget-track">
            <div class="budget-fill"
              :style="{
                width: budgetUsedPercent + '%',
                background: budgetUsedPercent >= 100 ? 'var(--accent-red)' : CATEGORY_COLORS[form.category]
              }"
            ></div>
          </div>
          <p class="budget-note" v-if="budgetUsedPercent >= 80" :style="{ color: budgetUsedPercent >= 100 ? 'var(--accent-red)' : 'var(--accent-orange)' }">
            {{ budgetUsedPercent >= 100 ? '⚠️ Limit exceeded!' : '⚠️ Approaching limit' }}
          </p>
        </div>

        <!-- Success flash -->
        <Transition name="slide-up">
          <div class="success-flash" v-if="showSuccess">
            ✅ Expense {{ isEdit ? 'updated' : 'added' }} successfully!
          </div>
        </Transition>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useExpenseStore } from '../Expence'
import { CATEGORIES, CATEGORY_COLORS } from '../IndexDTO'
import type { ExpenseRequest } from '../IndexDTO'

const store  = useExpenseStore()
const route  = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.query.edit)
const editId = computed(() => Number(route.query.edit))

const today = new Date().toISOString().split('T')[0]

const form = reactive<ExpenseRequest>({
  title: '', amount: 0, category: '', date: today, description: ''
})

const errors = reactive({ title: '', amount: '', category: '', date: '' })
const showSuccess = ref(false)

// Pre-fill form when editing
onMounted(async () => {
  if (!store.expenses.length) await store.fetchExpenses()
  if (isEdit.value) {
    const exp = store.expenses.find(e => e.id === editId.value)
    if (exp) {
      form.title = exp.title
      form.amount = Number(exp.amount)
      form.category = exp.category
      form.date = exp.date
      form.description = exp.description || ''
    }
  }
})

// ── Validation ──
function validateTitle()    { errors.title    = form.title.trim() ? '' : 'Title is required' }
function validateAmount()   { errors.amount   = form.amount > 0 ? '' : 'Amount must be greater than zero' }
function validateCategory() { errors.category = form.category ? '' : 'Please select a category' }
function validateDate()     { errors.date     = form.date ? '' : 'Date is required' }

function validateAll(): boolean {
  validateTitle(); validateAmount(); validateCategory(); validateDate()
  return !errors.title && !errors.amount && !errors.category && !errors.date
}

async function handleSubmit() {
  if (!validateAll()) return
  try {
    if (isEdit.value) {
      await store.updateExpense(editId.value, { ...form })
    } else {
      await store.createExpense({ ...form })
    }
    showSuccess.value = true
    setTimeout(() => {
      showSuccess.value = false
      router.push('/expenses')
    }, 1200)
  } catch (e: any) {
    errors.title = e.response?.data?.message || 'Failed to save expense'
  }
}

// ── Category budget preview ──
const categorySpent = computed(() => {
  if (!form.category) return 0
  const now = new Date()
  return store.expenses
    .filter(e => {
      const d = new Date(e.date)
      return e.category === form.category &&
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((s, e) => s + Number(e.amount), 0)
})

const budgetUsedPercent = computed(() => {
  const limit = store.budgetLimit.categories[form.category]
  if (!limit) return 0
  return Math.min(Math.round((categorySpent.value / limit) * 100), 100)
})

function categoryEmoji(cat: string): string {
  const map: Record<string, string> = {
    FOOD: '🍜', TRAVEL: '✈️', UTILITIES: '⚡', ENTERTAINMENT: '🎬',
    HEALTH: '💊', SHOPPING: '🛍️', OTHER: '📦'
  }
  return map[cat] || '💰'
}
</script>

<style scoped>
.add-page { padding: 32px 36px; max-width: 1100px; }

.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
.page-label { font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px; }
.page-title {
  font-family: var(--font-display); font-size: 2rem; font-weight: 800;
  background: linear-gradient(90deg, var(--blue-primary), var(--text-primary));
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.btn-back {
  padding: 9px 18px; background: transparent; border: 1px solid var(--border);
  color: var(--text-secondary); border-radius: var(--radius-sm); text-decoration: none;
  font-size: 0.85rem; transition: all var(--transition);
}
.btn-back:hover { border-color: var(--blue-primary); color: var(--blue-primary); }

.form-layout { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; }

/* Form card */
.form-card {
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 28px;
}

.field { margin-bottom: 20px; }
.field-label {
  display: block; font-size: 0.78rem; font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.06em; color: var(--text-secondary); margin-bottom: 8px;
}
.optional { font-weight: 400; color: var(--text-muted); text-transform: none; letter-spacing: 0; }

.field-input {
  width: 100%; padding: 11px 14px; background: var(--bg-input);
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  color: var(--text-primary); font-family: var(--font-body); font-size: 0.9rem;
  transition: border-color var(--transition); outline: none;
}
.field-input:focus { border-color: var(--blue-primary); box-shadow: 0 0 0 3px var(--blue-glow); }
.field-input::placeholder { color: var(--text-muted); }
.field-textarea { resize: vertical; min-height: 80px; }
.field--error .field-input { border-color: var(--accent-red); }
.field-error { font-size: 0.75rem; color: var(--accent-red); margin-top: 5px; }

.amount-wrap { position: relative; }
.currency-prefix {
  position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
  color: var(--blue-primary); font-family: var(--font-display); font-weight: 700;
}
.field-input--amount { padding-left: 28px; }

/* Category grid */
.category-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cat-btn {
  padding: 8px 10px; border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: transparent; color: var(--text-secondary); cursor: pointer;
  font-family: var(--font-body); font-size: 0.75rem; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.04em; transition: all var(--transition);
}
.cat-btn:hover { border-color: var(--border-hover); color: var(--text-primary); }
.cat-btn--active { font-weight: 700; }

/* Submit */
.form-footer { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
.btn-submit {
  flex: 1; padding: 13px; background: linear-gradient(135deg, var(--blue-primary), var(--blue-secondary));
  color: #fff; border: none; border-radius: var(--radius-sm);
  font-family: var(--font-display); font-weight: 700; font-size: 0.95rem;
  cursor: pointer; transition: all var(--transition); display: flex; align-items: center; justify-content: center; gap: 8px;
}
.btn-submit:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px var(--blue-glow-strong); }
.btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-spinner {
  width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.btn-ghost-link {
  padding: 13px 20px; border: 1px solid var(--border); border-radius: var(--radius-sm);
  color: var(--text-secondary); text-decoration: none; font-size: 0.88rem;
  transition: all var(--transition);
}
.btn-ghost-link:hover { border-color: var(--border-hover); color: var(--text-primary); }

/* Preview card */
.preview-card {
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 24px;
  display: flex; flex-direction: column; gap: 20px; position: relative;
}
.preview-label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--blue-primary); font-weight: 700; }

.preview-expense {
  display: flex; align-items: flex-start; gap: 14px;
  padding: 16px; background: var(--bg-surface); border-radius: var(--radius-sm);
  border: 1px solid var(--border);
}
.preview-icon {
  width: 44px; height: 44px; border-radius: 12px;
  display: grid; place-items: center; font-size: 1.2rem; flex-shrink: 0;
}
.preview-body { flex: 1; min-width: 0; }
.preview-title { font-weight: 600; font-size: 0.92rem; margin-bottom: 4px; }
.preview-meta  { font-size: 0.75rem; color: var(--text-muted); }
.preview-cat   { font-weight: 700; }
.preview-desc  { font-size: 0.75rem; color: var(--text-muted); margin-top: 4px; }
.preview-amount { font-family: var(--font-display); font-weight: 800; font-size: 1rem; white-space: nowrap; }

.budget-row { display: flex; justify-content: space-between; font-size: 0.76rem; color: var(--text-secondary); margin-bottom: 6px; }
.budget-track { height: 6px; background: var(--bg-input); border-radius: 99px; overflow: hidden; margin-bottom: 6px; }
.budget-fill  { height: 100%; border-radius: 99px; transition: width 0.5s ease; }
.budget-note  { font-size: 0.75rem; font-weight: 600; }

/* Success flash */
.success-flash {
  position: absolute; bottom: 20px; left: 20px; right: 20px;
  background: rgba(0,255,148,0.15); border: 1px solid var(--accent-green);
  color: var(--accent-green); padding: 12px 16px; border-radius: var(--radius-sm);
  font-size: 0.85rem; font-weight: 600; text-align: center;
}
.slide-up-enter-active { transition: all 0.3s ease; }
.slide-up-leave-active  { transition: all 0.2s ease; }
.slide-up-enter-from { opacity: 0; transform: translateY(10px); }
.slide-up-leave-to   { opacity: 0; transform: translateY(-10px); }

@media (max-width: 900px) { .form-layout { grid-template-columns: 1fr; } }

@media (max-width: 767px) {
  .add-page { padding: 16px; }
  .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  .page-title { font-size: 1.8rem; }
  .form-card { padding: 20px; }
  .category-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }
  .cat-btn { padding: 6px 8px; font-size: 0.7rem; }
  .preview-card { padding: 16px; }
  .preview-expense { flex-direction: column; align-items: flex-start; gap: 12px; }
  .preview-body { width: 100%; }
  .preview-amount { align-self: flex-end; }
}
</style>