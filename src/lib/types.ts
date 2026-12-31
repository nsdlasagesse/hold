/** The saved data. Every amount is in cents, so sums never drift. */
export type Day = string;
/** YYYY-MM */
export type Month = string;

export type Kind = 'food' | 'subscriptions' | 'savings' | 'investments' | 'debts' | 'want' | 'transport' | 'health' | 'other' | 'in' | 'unsave' | 'borrow';

/** One movement of money. `purchase` links it to the gate it went through. */
export interface Entry { id: string; day: Day; kind: Kind; amount: number; note: string; purchase?: string }

/** What each month's money is for. A plan holds from its month until the next one. */
export interface Plan { from: Month; income: number; foodWeek: number; transport: number; subscriptions: number; savings: number; investments: number; debts: number }

export type AnswerId = 'health' | 'lasting' | 'have' | 'others' | 'mood' | 'happy' | 'instead';
export type Answers = Partial<Record<AnswerId, string>>;

/** A purchase still going through the questions. */
export interface Draft { name: string; price: number; answers: Answers; home: string; instead: string }

export interface Purchase extends Draft {
  id: string;
  askedAt: number;
  /** When the wait ends. */
  until: number;
  /** True when the questions were answered between midnight and 6:00. */
  night: boolean;
  status: 'waiting' | 'bought' | 'dropped';
  decidedAt: number | null;
  /** Set when it was dropped first, then bought all the same. */
  droppedAt?: number;
  /** Why it was bought before the end of the wait, or over the free money. */
  reason: string;
}

export interface Review { good: string; better: string }

export interface Settings {
  /** Up to `small`: one day. Up to `large`: three days. Above: thirty. */
  small: number;
  large: number;
  /** Higher limits wait too, so they cannot be raised for the purchase of the moment. */
  next: { small: number; large: number; from: Day } | null;
}

export interface State {
  version: 1;
  plans: Plan[];
  entries: Entry[];
  purchases: Purchase[];
  draft: Draft | null;
  reviews: Record<Month, Review>;
  /** Amounts that existed before the app. */
  start: { savings: number; investments: number; debt: number };
  fundTarget: number;
  settings: Settings;
}
