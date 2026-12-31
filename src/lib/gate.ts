/** The purchase gate: the owner's eight questions, the wait and the verdict. */
import { addDays, clock, toDay } from './date';
import { euro } from './money';
import type { AnswerId, Answers, Draft, Purchase, Settings } from './types';

interface Option { value: string; text: string }
export interface Question {
  id: AnswerId;
  text: string;
  options: Option[];
  /** The answers that speak against buying. */
  against: string[];
  /** A line to write, kept with the purchase. */
  write?: { field: 'home' | 'instead'; label: string };
  /** An added step, not one of the eight questions. */
  extra?: true;
}

const YES_NO: Option[] = [{ value: 'yes', text: 'Yes' }, { value: 'no', text: 'No' }];

/** The owner's words, in the owner's order. The phone answers the two left out: midnight and three days. */
export const QUESTIONS: Question[] = [
  { id: 'health', text: 'Is this item beneficial for my mental/physical health?', options: YES_NO, against: ['no'] },
  { id: 'lasting', text: 'Will the value of this purchase stand the test of time?', options: YES_NO, against: ['no'] },
  { id: 'have', text: 'Do I already have something that lets me do the same thing?', against: ['yes'],
    options: [{ value: 'yes', text: 'Yes, I do' }, { value: 'no', text: 'No, nothing' }], write: { field: 'home', label: 'What I have at home' } },
  { id: 'instead', text: 'What could I do instead?', extra: true, against: ['borrow', 'repair', 'used', 'without'],
    options: [{ value: 'borrow', text: 'Borrow one' }, { value: 'repair', text: 'Repair mine' }, { value: 'used', text: 'Find it used' }, { value: 'without', text: 'Do without' }, { value: 'none', text: 'Nothing else works' }],
    write: { field: 'instead', label: 'My other idea' } },
  { id: 'others', text: 'What do other people who have bought this product think?', against: ['bad', 'unknown'],
    options: [{ value: 'good', text: 'They are happy with it' }, { value: 'bad', text: 'They are disappointed' }, { value: 'unknown', text: 'I have not checked' }] },
  { id: 'mood', text: 'Do you shop to treat yourself or to make up for something?', against: ['makeup'],
    options: [{ value: 'treat', text: 'To treat myself' }, { value: 'makeup', text: 'To make up for something' }, { value: 'need', text: 'Neither' }] },
  { id: 'happy', text: 'Does having this item make me happy?', options: YES_NO, against: ['no'] },
];
export const PETALS = 8;
const ASKED = QUESTIONS.filter((q) => !q.extra);

/** Petals drawn so far: one per answered question. */
export const petals = (a: Answers): number => ASKED.filter((q) => a[q.id] !== undefined).length;
/** 3 for the third of the eight questions, null for the added step. */
export const numberOf = (q: Question): number | null => (q.extra ? null : ASKED.indexOf(q) + 1);
export const firstOpen = (a: Answers): number => { const i = QUESTIONS.findIndex((q) => a[q.id] === undefined); return i < 0 ? QUESTIONS.length : i; };

/** Midnight has passed and the morning has not come. */
export const isNight = (at: number): boolean => new Date(at).getHours() < 6;

/** The limits in force: higher ones only count from their day. */
export const limitsOn = (s: Settings, now: number): { small: number; large: number } => (s.next && s.next.from <= toDay(now) ? s.next : s);
/** Lower limits count at once. Higher ones wait thirty days. */
export function withLimits(s: Settings, small: number, large: number, now: number): Settings {
  const cur = limitsOn(s, now), low = { small: Math.min(small, cur.small), large: Math.min(large, cur.large) };
  const higher = small > cur.small || large > cur.large;
  return { ...low, next: higher ? { small, large, from: addDays(toDay(now), 30) } : null };
}
export function waitDays(price: number, s: Settings, now: number): number {
  const { small, large } = limitsOn(s, now);
  return price <= small ? 1 : price <= large ? 3 : 30;
}
/** Why the wait is that long: a wait with no reason is the one people skip. */
export function waitReason(price: number, s: Settings, now: number): string {
  const { small, large } = limitsOn(s, now), days = waitDays(price, s, now);
  return days === 1 ? `1 day, for a price up to ${euro(small)}` : days === 3 ? `3 days, for a price up to ${euro(large)}` : `30 days, for a price over ${euro(large)}`;
}
/** The same hour, `n` days later, whatever the clocks do. A wait never ends at night. */
export function waitUntil(now: number, days: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  if (isNight(d.getTime())) d.setHours(8, 0, 0, 0);
  return d.getTime();
}
/** At night the question waits for the morning. */
export const isReady = (p: Purchase, now: number): boolean => p.status === 'waiting' && p.until <= now && !isNight(now);
/** A full sentence, however short: one letter is not a reason. */
export const isReason = (text: string): boolean => text.trim().split(/\s+/).length >= 3;

const INSTEAD: Record<string, string> = { borrow: 'You could borrow one', repair: 'You could repair yours', used: 'You could find it used', without: 'You could do without' };

/** What speaks against the purchase, the strongest first. */
export function reasonsAgainst(d: Draft, free: number, askedAt: number): string[] {
  const a = d.answers, out: string[] = [];
  const line = (yes: boolean, text: string) => { if (yes) out.push(text); };
  line(d.price > free, `It costs more than your free money: ${euro(d.price)} against ${euro(free)}.`);
  line(a.have === 'yes', d.home.trim() ? `You already have this: ${d.home.trim()}.` : 'You already have something that does the same thing.');
  line(!!a.instead && a.instead in INSTEAD, `${INSTEAD[a.instead ?? '']}${d.instead.trim() ? `: ${d.instead.trim()}` : ''}.`);
  line(a.mood === 'makeup', 'You are making up for something.');
  line(isNight(askedAt), `You asked at ${clock(askedAt)}, past midnight.`);
  line(a.happy === 'no', 'Having it does not make you happy.');
  line(a.lasting === 'no', 'Its value will not last.');
  line(a.health === 'no', 'It does nothing for your health.');
  line(a.others === 'bad', 'People who bought it are disappointed.');
  line(a.others === 'unknown', 'You have not checked what buyers say.');
  return out;
}

/** Money the owner did not spend. A dropped purchase that was bought all the same leaves it. */
export const moneyKept = (all: Purchase[]): number => all.reduce((sum, p) => (p.status === 'dropped' ? sum + p.price : sum), 0);
