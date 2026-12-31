/** Where the month's money goes, and what is left free. */
import { addDays, addMonths, mondayOf, toMonth } from './date';
import type { Day, Entry, Kind, Month, Plan, State } from './types';

export const KIND_NAME: Record<Kind, string> = {
  food: 'Food', subscriptions: 'Subscriptions', savings: 'Savings', investments: 'Investments', debts: 'Debt paid back',
  want: 'Wants', transport: 'Transport and bills', health: 'Health', other: 'Other', in: 'Extra money in',
  unsave: 'Taken from savings', borrow: 'Borrowed',
};
export const PLANNED = ['food', 'transport', 'subscriptions', 'savings', 'investments', 'debts'] as const;
export const UNPLANNED = ['want', 'health', 'other'] as const;
/** Money that comes in on top of the plan's income. */
export const INCOMING = ['in', 'unsave', 'borrow'] as const;
export type Planned = (typeof PLANNED)[number];

/** A food week belongs to the month of its Monday: four in most months, five in some, and none is forgotten in the year. */
export function foodWeeks(month: Month): number {
  let n = 0;
  for (let d = mondayOf(addDays(`${month}-01`, 6)); toMonth(d) === month; d = addDays(d, 7)) n++;
  return n;
}

/** The plan in force that month: the latest one already started, or the first one. */
export function planFor(s: State, month: Month): Plan | null {
  return s.plans.reduce<Plan | null>((best, p) => (p.from <= month && (!best || p.from > best.from) ? p : best), null) ?? s.plans[0] ?? null;
}

export const planned = (p: Plan, kind: Planned, month: Month): number => (kind === 'food' ? p.foodWeek * foodWeeks(month) : p[kind]);
export const planTotal = (p: Plan, month: Month): number => PLANNED.reduce((sum, k) => sum + planned(p, k, month), 0);

export const inMonth = (s: State, month: Month): Entry[] => s.entries.filter((e) => toMonth(e.day) === month);
export const sumOf = (entries: Entry[], kind: Kind): number => entries.reduce((sum, e) => (e.kind === kind ? sum + e.amount : sum), 0);

/** What was spent on a planned kind. Food follows its week, except before the first plan. */
export function usedOf(s: State, month: Month, kind: Planned): number {
  if (kind !== 'food') return sumOf(inMonth(s, month), kind);
  const first = s.plans[0]?.from ?? month;
  const monthOf = (e: Entry) => { const own = toMonth(mondayOf(e.day)); return own < first ? toMonth(e.day) : own; };
  return sumOf(s.entries.filter((e) => monthOf(e) === month), 'food');
}
export const cameIn = (s: State, month: Month): number => INCOMING.reduce((sum, k) => sum + sumOf(inMonth(s, month), k), 0);
const unplannedOf = (s: State, month: Month): number => UNPLANNED.reduce((sum, k) => sum + sumOf(inMonth(s, month), k), 0);

/** What earlier months spent and did not have: zero or less. It is owed for real, so a new month starts with it. */
export function carried(s: State, month: Month): number {
  let owed = 0;
  for (let m = s.plans[0]?.from ?? month; m < month; m = addMonths(m, 1)) {
    const used = PLANNED.reduce((sum, k) => sum + usedOf(s, m, k), 0) + unplannedOf(s, m);
    owed = Math.min(0, owed + planFor(s, m)!.income + cameIn(s, m) - used);
  }
  return owed;
}

/**
 * Money with no job yet. Planned money stays set aside even before it is spent,
 * and going over a plan eats into the free money.
 */
export function freeMoney(s: State, month: Month): number {
  const p = planFor(s, month);
  if (!p) return 0;
  const set = PLANNED.reduce((sum, k) => sum + Math.max(planned(p, k, month), usedOf(s, month, k)), 0);
  return p.income + cameIn(s, month) + carried(s, month) - set - unplannedOf(s, month);
}

/** What the plan did not foresee: wants, health, and anything over a planned amount. */
export function spentOutside(s: State, month: Month): number {
  const p = planFor(s, month);
  return p ? p.income + cameIn(s, month) + carried(s, month) - planTotal(p, month) - freeMoney(s, month) : 0;
}

/** The month to look back on: the one just over during the first week, until its review is written. */
export function reviewMonth(s: State, today: Day): { month: Month; due: boolean } {
  const month = toMonth(today), before = addMonths(month, -1), r = s.reviews[before];
  const due = today.slice(8) <= '07' && !!s.plans[0] && s.plans[0].from <= before && !(r?.good.trim() || r?.better.trim());
  return { month: due ? before : month, due };
}

/** Food spent since Monday. */
export function foodThisWeek(s: State, today: Day): number {
  const from = mondayOf(today), to = addDays(from, 6);
  return sumOf(s.entries.filter((e) => e.day >= from && e.day <= to), 'food');
}

/** Put aside, minus what was taken back. */
export const netSaved = (list: Entry[]): number => sumOf(list, 'savings') - sumOf(list, 'unsave');
export const savedTotal = (s: State): number => Math.max(0, s.start.savings + netSaved(s.entries));
export const investedTotal = (s: State): number => s.start.investments + sumOf(s.entries, 'investments');
export const debtLeft = (s: State): number => Math.max(0, s.start.debt + sumOf(s.entries, 'borrow') - sumOf(s.entries, 'debts'));

/** A changed plan starts this month: past months keep theirs. */
export function withPlan(plans: Plan[], next: Plan): Plan[] {
  return [...plans.filter((p) => p.from !== next.from), next].sort((a, b) => a.from.localeCompare(b.from));
}
