/** What the owner can do: record money, and take a purchase through the gate. */
import { toDay } from './date';
import { isNight, waitDays, waitUntil } from './gate';
import { getState, newId, update } from './store';
import type { Entry, Purchase } from './types';

export function saveEntry(e: Omit<Entry, 'id'> & { id?: string }): void {
  update((s) => {
    const entry: Entry = { ...e, id: e.id ?? newId() };
    s.entries = e.id ? s.entries.map((x) => (x.id === e.id ? entry : x)) : [...s.entries, entry];
  });
}
export const removeEntry = (id: string): void => update((s) => { s.entries = s.entries.filter((e) => e.id !== id); });

const book = (p: Purchase, at: number): Entry => ({ id: newId(), day: toDay(at), kind: 'want', amount: p.price, note: p.name, purchase: p.id });

/** Ends the questions. Buying now needs a written reason. Returns the purchase's id. */
export function closeDraft(to: Purchase['status'], reason = '', now = Date.now()): string | null {
  const d = getState().draft;
  if (!d) return null;
  const id = newId();
  update((s) => {
    const p: Purchase = {
      ...d, id, askedAt: now, until: waitUntil(now, waitDays(d.price, s.settings, now)), night: isNight(now),
      status: to, decidedAt: to === 'waiting' ? null : now, reason,
    };
    s.purchases.push(p);
    if (to === 'bought') s.entries.push(book(p, now));
    s.draft = null;
  });
  return id;
}

/** Leaves the questions before the end. Nothing was decided, so nothing counts as money kept. */
export const leaveDraft = (): void => update((s) => { s.draft = null; });

/** Dropped, then bought all the same: it is spent money, so it leaves the money kept. */
export function boughtAfterAll(id: string, now = Date.now()): void {
  update((s) => {
    const p = s.purchases.find((x) => x.id === id);
    if (p?.status !== 'dropped') return;
    p.droppedAt = p.decidedAt!;
    p.status = 'bought';
    p.decidedAt = now;
    s.entries.push(book(p, now));
  });
}

export function decide(id: string, to: 'bought' | 'dropped', reason = '', now = Date.now()): void {
  update((s) => {
    const p = s.purchases.find((x) => x.id === id);
    if (!p || p.status !== 'waiting') return;
    p.status = to;
    p.decidedAt = now;
    p.reason = reason;
    if (to === 'bought') s.entries.push(book(p, now));
  });
}
