/** Shared builders for the tests. The figures are made up. */
import { emptyState } from '../src/lib/schema';
import type { Draft, Entry, Kind, Plan, Purchase, State } from '../src/lib/types';

export const plan = (more: Partial<Plan> = {}): Plan => ({
  from: '2027-01', income: 100000, foodWeek: 10000, transport: 0, subscriptions: 2000, savings: 10000, investments: 5000, debts: 3000, ...more,
});
export const entry = (kind: Kind, amount: number, day = '2027-01-10'): Entry => ({ id: `${kind}${amount}${day}`, day, kind, amount, note: '' });
export const draft = (more: Partial<Draft> = {}): Draft => ({ name: 'Lamp', price: 2400, answers: {}, home: '', instead: '', ...more });
export const purchase = (more: Partial<Purchase> = {}): Purchase => ({
  ...draft(), id: 'p', askedAt: 0, until: 0, night: false, status: 'waiting', decidedAt: null, reason: '', ...more,
});
export const state = (more: Partial<State> = {}): State => ({ ...emptyState(), plans: [plan()], ...more });
