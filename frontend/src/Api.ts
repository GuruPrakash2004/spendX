import axios from 'axios'
import type { Expense, ExpenseRequest } from './IndexDTO'

// ─────────────────────────────────────────────────────────
// Axios instance — base URL points to Spring Boot backend.
// All components use this instance, never raw axios,
// so changing the base URL here applies everywhere.
// ─────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000
})

// ─────────────────────────────────────────────────────────
// Response interceptor — centralised error logging.
// Individual components receive the rejected promise and
// can show their own error UI without duplicating logging.
// ─────────────────────────────────────────────────────────
api.interceptors.response.use(
  response => response,
  error => {
    console.error('[API Error]', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

// ─────────────────────────────────────────────────────────
// Expense API methods
// ─────────────────────────────────────────────────────────

export const expenseApi = {

  /** Fetch all expenses, optionally filtered by category */
  getAll: (category?: string): Promise<Expense[]> => {
    const params = category ? { category } : {}
    return api.get('/api/expenses', { params }).then(r => r.data)
  },

  /** Fetch a single expense by ID */
  getById: (id: number): Promise<Expense> =>
    api.get(`/api/expenses/${id}`).then(r => r.data),

  /** Create a new expense — returns the saved entity with generated ID */
  create: (data: ExpenseRequest): Promise<Expense> =>
    api.post('/api/expenses', data).then(r => r.data),

  /** Fully update an existing expense */
  update: (id: number, data: ExpenseRequest): Promise<Expense> =>
    api.put(`/api/expenses/${id}`, data).then(r => r.data),

  /** Hard-delete an expense by ID */
  delete: (id: number): Promise<void> =>
    api.delete(`/api/expenses/${id}`).then(() => undefined),

  /** Full-text search via Elasticsearch */
  search: (keyword: string): Promise<Expense[]> =>
    api.get('/api/search/expenses', { params: { q: keyword } }).then(r => r.data)
}