import { beforeEach, describe, expect, it } from 'vitest';
import { installSteps } from '../src/lib/device';
import { boughtAfterAll, closeDraft, decide, leaveDraft, removeEntry, saveEntry } from '../src/lib/actions';
import { addDays, addMonths, sayDay } from '../src/lib/date';
import { euro, toCents, toField } from '../src/lib/money';
import { emptyState, parseState } from '../src/lib/schema';
import { moneyKept } from '../src/lib/gate';
import { getState, replace } from '../src/lib/store';
import { draft, entry, purchase, state } from './helpers';

describe('money', () => {
  it('reads what a phone keyboard gives', () => {
    expect(['12', '12,5', '12.50', '€1 200', '0'].map(toCents)).toEqual([1200, 1250, 1250, 120000, 0]);
    expect(['', 'abc', '-3', '1.234', '1,2,3'].map(toCents)).toEqual([null, null, null, null, null]);
  });
  it('writes it back', () => {
    expect([6400, 1250, -800, 0, 123400].map(euro)).toEqual(['€64', '€12.50', '−€8', '€0', '€1,234']);
    expect([0, 1200, 1250].map(toField)).toEqual(['', '12', '12.50']);
  });
});

it('says days as people do', () => {
  const now = new Date(2026, 11, 31, 14).getTime(), later = (n: number) => new Date(2026, 11, 31 + n, 14).getTime();
  expect([0, 1, 3, 30].map((n) => sayDay(later(n), now))).toEqual(['today', 'tomorrow', 'on Sunday', 'on 30 January']);
  expect([addDays('2026-12-31', 1), addMonths('2027-01', -1), addMonths('2026-12', 1)]).toEqual(['2027-01-01', '2026-12', '2027-01']);
});

describe('saved data', () => {
  it('survives a round trip', () => {
    const s = state({ entries: [entry('food', 100)], purchases: [purchase()], draft: draft(), reviews: { '2027-01': { good: 'a', better: 'b' } } });
    expect(parseState(JSON.stringify(s))).toEqual(s);
  });
  it('fills a field added later, never one that was always there', () => {
    const { reviews, ...older } = emptyState(), { plans, ...cut } = emptyState();
    expect(parseState(JSON.stringify(older))).toEqual({ ...older, reviews });
    expect([plans, parseState(JSON.stringify(cut)), parseState('{"version":1}')]).toEqual([[], null, null]);
  });
  it('refuses anything else', () => {
    for (const raw of ['', 'null', '[]', '{"version":2}', JSON.stringify({ ...emptyState(), entries: [{}] }), JSON.stringify({ ...emptyState(), fundTarget: -1 })]) expect(parseState(raw)).toBeNull();
  });
});

describe('actions', () => {
  beforeEach(() => replace(state({ draft: draft({ price: 5000 }) })));
  it('puts a purchase on hold without spending', () => {
    const now = new Date(2027, 0, 7, 14).getTime();
    closeDraft('waiting', '', now);
    const s = getState();
    expect([s.draft, s.entries.length, s.purchases[0].status, s.purchases[0].until]).toEqual([null, 0, 'waiting', new Date(2027, 0, 10, 14).getTime()]);
  });
  it('records the spending once, when it is bought', () => {
    const id = closeDraft('waiting')!;
    decide(id, 'bought');
    decide(id, 'dropped');
    expect(getState().entries.map((e) => [e.kind, e.amount, e.purchase])).toEqual([['want', 5000, id]]);
    expect(getState().purchases[0].status).toBe('bought');
  });
  it('keeps the reason of a purchase made at once', () => {
    closeDraft('bought', 'Mine broke');
    expect([getState().purchases[0].reason, getState().entries.length]).toEqual(['Mine broke', 1]);
  });
  it('edits and removes an entry', () => {
    replace(state());
    saveEntry({ day: '2027-01-02', kind: 'food', amount: 500, note: '' });
    const { id } = getState().entries[0];
    saveEntry({ id, day: '2027-01-02', kind: 'food', amount: 700, note: '' });
    expect(getState().entries.map((e) => e.amount)).toEqual([700]);
    removeEntry(id);
    expect(getState().entries).toEqual([]);
  });
});

it('gives the install steps of the phone in hand', () => {
  expect(installSteps('iPhone Safari')).toContain('Share');
  expect(installSteps('Linux; Android 15 Chrome')).toContain('browser menu');
  expect(installSteps('iPhone Instagram 300')).toContain('Safari first');
  expect(installSteps('Android LinkedInApp')).toContain('Chrome first');
});

it('takes a purchase bought after all out of the money kept, and records it once', () => {
  replace(state({ purchases: [purchase({ status: 'dropped', decidedAt: 5 })] }));
  boughtAfterAll('p', 9);
  boughtAfterAll('p', 10);
  const s = getState();
  expect([moneyKept(s.purchases), s.purchases[0].droppedAt, s.purchases[0].decidedAt]).toEqual([0, 5, 9]);
  expect(s.entries.map((e) => [e.kind, e.amount, e.purchase])).toEqual([['want', 2400, 'p']]);
  expect(parseState(JSON.stringify(s))).toEqual(s);
});
it('counts nothing when the questions are left before the end', () => {
  replace(state({ draft: draft({ answers: { health: 'no' } }) }));
  leaveDraft();
  expect([getState().draft, getState().purchases, getState().entries]).toEqual([null, [], []]);
});
