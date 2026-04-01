// ─────────────────────────────────────────────────────────
// Core domain types — mirrors the Spring Boot backend DTOs
// ─────────────────────────────────────────────────────────

export interface Expense {
  id: number
  title: string
  amount: number
  category: string
  date: string
  description?: string
  createdAt?: string
  updatedAt?: string
}

export interface ExpenseRequest {
  title: string
  amount: number
  category: string
  date: string
  description?: string
}

// ─────────────────────────────────────────────────────────
// Budget / limit types
// ─────────────────────────────────────────────────────────

export interface BudgetLimit {
  monthly: number                      // Overall monthly cap
  categories: Record<string, number>  // Per-category caps e.g. { FOOD: 5000 }
}

// ─────────────────────────────────────────────────────────
// Analytics computed types (derived on frontend)
// ─────────────────────────────────────────────────────────

export interface CategorySummary {
  category: string
  total: number
  percentage: number
  count: number
}

export interface MonthlyTrend {
  month: string   // e.g. "Jan 2024"
  total: number
}

export type Theme = 'dark' | 'light'

export const CATEGORIES = [
  'FOOD',
  'TRAVEL',
  'UTILITIES',
  'ENTERTAINMENT',
  'HEALTH',
  'SHOPPING',
  'OTHER'
] as const

export type Category = typeof CATEGORIES[number]

// Color map for each category — used in charts and badges
export const CATEGORY_COLORS: Record<string, string> = {
  FOOD:          '#00D4FF',
  TRAVEL:        '#7B61FF',
  UTILITIES:     '#FF6B35',
  ENTERTAINMENT: '#00FF94',
  HEALTH:        '#FF3D71',
  SHOPPING:      '#FFD700',
  OTHER:         '#94A3B8'
}