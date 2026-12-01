import { z } from 'zod';
import { categorySchema } from './categories.js';

export const categoryIds = ['comida', 'fijos', 'credito', 'transporte', 'bencina', 'salidas', 'cuotas', 'repuestos'] as const;
const installmentSchema = z.object({
  purchaseId: z.string().min(1).max(96).regex(/^[a-zA-Z0-9_-]+$/),
  number: z.number().int().min(1).max(120),
  count: z.number().int().min(2).max(120),
}).strict().refine(info => info.number <= info.count, 'El número de cuota supera la cantidad de cuotas.');
export const transactionSchema = z.object({
  id: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  type: z.enum(['income', 'expense']),
  description: z.string().trim().min(1).max(120),
  amount: z.number().int().positive().max(999999999999),
  category: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => value >= '1900-01-01' && value <= '9999-12-31' && Number.isFinite(Date.parse(value)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value, 'La fecha no es válida'),
  installment: installmentSchema.optional(),
}).strict().refine(t => t.type === 'income' ? t.category === 'ingreso' : t.category !== 'ingreso', 'La categoría no corresponde al tipo de movimiento').refine(t => !t.installment || t.type === 'expense', 'Solo los gastos pueden ser compras en cuotas.');

export const dataSchema = z.object({
  version: z.literal(1),
  demo: z.boolean(),
  transactions: z.array(transactionSchema).max(40000),
  categories: z.array(categorySchema).max(1000).optional(),
}).strict().superRefine((data, ctx) => {
  const ids = new Set(data.transactions.map(t => t.id));
  if (data.categories && new Set(data.categories.map(c => c.id)).size !== data.categories.length) ctx.addIssue({ code: "custom", path: ["categories"], message: "Hay categorías duplicadas." });
  if (ids.size !== data.transactions.length) ctx.addIssue({ code: 'custom', path: ['transactions'], message: 'Hay identificadores de movimientos duplicados.' });
  const numbers = new Set<string>();
  const counts = new Map<string, number>();
  data.transactions.forEach((transaction, index) => {
    if (!transaction.installment) return;
    const { purchaseId, number, count } = transaction.installment;
    const key = `${purchaseId}:${number}`;
    if (numbers.has(key) || (counts.has(purchaseId) && counts.get(purchaseId) !== count)) ctx.addIssue({ code: 'custom', path: ['transactions', index, 'installment'], message: 'La compra contiene cuotas duplicadas o inconsistentes.' });
    numbers.add(key); counts.set(purchaseId, count);
  });
});

export type Transaction = z.infer<typeof transactionSchema>;
export type FinanceData = z.infer<typeof dataSchema>;
export type FinanceState = FinanceData & { revision: number };
export const emptyData = (): FinanceData => ({ version: 1, demo: false, transactions: [] });
