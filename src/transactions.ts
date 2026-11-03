import type { Transaction } from './schema.js';

// Los movimientos se agregan al final y las ediciones mantienen su posición.
// Primero invertir el orden permite desempatar por registro más reciente.
export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].reverse().sort((a, b) => b.date.localeCompare(a.date));
}
export function isValidDay(day: unknown): day is string {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= '1900-01-01' && day <= '9999-12-31' && Number.isFinite(Date.parse(day)) && new Date(`${day}T12:00:00Z`).toISOString().slice(0, 10) === day;
}
