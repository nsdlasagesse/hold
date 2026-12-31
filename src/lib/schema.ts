/** Empty state, and a strict reader for saved data and backup files. */
import type { State } from './types';

export const emptyState = (): State => ({
  version: 1, plans: [], entries: [], purchases: [], draft: null, reviews: {},
  start: { savings: 0, investments: 0, debt: 0 }, fundTarget: 0, settings: { small: 2000, large: 10000, next: null },
});

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const cents: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0;
const bool: Check = (v) => typeof v === 'boolean';
const day: Check = (v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(v);
const month: Check = (v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const oneOf = (...all: unknown[]): Check => (v) => all.includes(v);
const nil = (c: Check): Check => (v) => v === null || c(v);
const opt = (c: Check): Check => (v) => v === undefined || c(v);
const list = (c: Check): Check => (v) => Array.isArray(v) && v.every(c);
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (shape: Record<string, Check>): Check => (v) => record(v) && Object.entries(shape).every(([k, c]) => c(v[k]));
const map = (key: Check, c: Check): Check => (v) => record(v) && Object.entries(v).every(([k, x]) => key(k) && c(x));

const draft = { name: str, price: cents, answers: map(oneOf('health', 'lasting', 'have', 'others', 'mood', 'happy', 'instead'), str), home: str, instead: str };
const state = obj({
  version: oneOf(1),
  plans: list(obj({ from: month, income: cents, foodWeek: cents, transport: cents, subscriptions: cents, savings: cents, investments: cents, debts: cents })),
  entries: list(obj({
    id: str, day, amount: cents, note: str, purchase: opt(str),
    kind: oneOf('food', 'subscriptions', 'savings', 'investments', 'debts', 'want', 'transport', 'health', 'other', 'in', 'unsave', 'borrow'),
  })),
  purchases: list(obj({
    ...draft, id: str, askedAt: num, until: num, night: bool, status: oneOf('waiting', 'bought', 'dropped'), decidedAt: nil(num), droppedAt: opt(num), reason: str,
  })),
  draft: nil(obj(draft)),
  reviews: map(month, obj({ good: str, better: str })),
  start: obj({ savings: cents, investments: cents, debt: cents }),
  fundTarget: cents,
  settings: obj({ small: cents, large: cents, next: nil(obj({ small: cents, large: cents, from: day })) }),
});

/** In every file since the first version: without one of them, the file is cut or edited. */
const ALWAYS = ['plans', 'entries', 'purchases', 'start', 'fundTarget', 'settings'];

/** Null when the text is not Hold data. */
export function parseState(raw: string): State | null {
  try {
    const v: unknown = JSON.parse(raw);
    if (!record(v) || !ALWAYS.every((k) => k in v)) return null;
    // A field added later takes its default in older data.
    const full = { ...emptyState(), ...v };
    return v.version === 1 && state(full) ? full : null;
  } catch { return null; }
}
