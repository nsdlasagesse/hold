/** Local calendar days as YYYY-MM-DD strings, months as YYYY-MM, and their labels. */
import type { Day, Month } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(at: number | Date = Date.now()): Day {
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** Noon avoids any slip when the clocks change. */
export function fromDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function addDays(day: Day, n: number): Day {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}
/** The Monday of the week. */
export const mondayOf = (day: Day): Day => addDays(day, -((fromDay(day).getDay() + 6) % 7));

export const toMonth = (day: Day): Month => day.slice(0, 7);
export function addMonths(month: Month, n: number): Month {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1, 12);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
/** The twelve months that end with this one: a new year never empties the chart. */
export const lastMonths = (month: Month): Month[] => Array.from({ length: 12 }, (_, i) => addMonths(month, i - 11));

const say = (day: Day, o: Intl.DateTimeFormatOptions) => fromDay(day).toLocaleDateString('en-GB', o);
export const monthName = (month: Month): string => say(`${month}-01`, { month: 'long' });
export const monthYear = (month: Month): string => say(`${month}-01`, { month: 'long', year: 'numeric' });
export const shortDate = (day: Day): string => say(day, { weekday: 'short', day: 'numeric', month: 'short' });
/** Local time as 14:05. */
export const clock = (at: number): string => { const d = new Date(at); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** "tomorrow", "on Sunday", "on 30 January": a day as it is said out loud. */
export function sayDay(at: number, now: number): string {
  const day = toDay(at), today = toDay(now);
  if (day <= today) return 'today';
  if (day === addDays(today, 1)) return 'tomorrow';
  return `on ${say(day, day < addDays(today, 7) ? { weekday: 'long' } : { day: 'numeric', month: 'long' })}`;
}
