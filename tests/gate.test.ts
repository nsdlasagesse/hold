import { describe, expect, it } from 'vitest';
import { PETALS, QUESTIONS, firstOpen, isNight, isReady, isReason, limitsOn, moneyKept, numberOf, petals, reasonsAgainst, waitDays, waitReason, waitUntil, withLimits } from '../src/lib/gate';
import { emptyState } from '../src/lib/schema';
import { draft, purchase } from './helpers';

const at = (h: number, m = 0) => new Date(2027, 0, 7, h, m).getTime();

it('asks six of the eight questions, the phone answers the two others', () => {
  expect(QUESTIONS.filter((q) => !q.extra)).toHaveLength(PETALS - 2);
  expect(QUESTIONS.map(numberOf)).toEqual([1, 2, 3, null, 4, 5, 6]);
});

it('gives a petal per question, none for the added step', () => {
  expect(petals({ health: 'yes', lasting: 'no', have: 'no', instead: 'none' })).toBe(3);
  expect(firstOpen({ health: 'yes', lasting: 'no' })).toBe(2);
  expect(firstOpen(Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options[0].value])))).toBe(QUESTIONS.length);
});

describe('the wait', () => {
  const s = emptyState().settings;
  it('grows with the price', () => expect([1, 2000, 2001, 10000, 10001].map((p) => waitDays(p, s, at(14)))).toEqual([1, 1, 3, 3, 30]));
  it('says why it is that long', () => expect([2000, 2001, 10001].map((p) => waitReason(p, s, at(14)))).toEqual(
    ['1 day, for a price up to €20', '3 days, for a price up to €100', '30 days, for a price over €100']));
  it('ends at the same hour, even when the clocks change', () => {
    const end = new Date(waitUntil(new Date(2027, 2, 27, 18, 30).getTime(), 3));
    expect([end.getDate(), end.getHours(), end.getMinutes()]).toEqual([30, 18, 30]);
  });
  it('is ready only once it is over', () => {
    const p = purchase({ until: at(14) });
    expect([isReady(p, at(13)), isReady(p, at(14)), isReady({ ...p, status: 'bought' }, at(15))]).toEqual([false, true, false]);
  });
});

describe('the verdict', () => {
  const good = { health: 'yes', lasting: 'yes', have: 'no', instead: 'none', others: 'good', mood: 'need', happy: 'yes' };
  it('has nothing to say against a sound purchase', () => expect(reasonsAgainst(draft({ answers: good }), 2400, at(14))).toEqual([]));
  it('puts the money first, then what is already at home', () => {
    const out = reasonsAgainst(draft({ price: 8900, answers: { ...good, have: 'yes' }, home: ' White trainers ' }), 6400, at(14));
    expect(out).toEqual(['It costs more than your free money: €89 against €64.', 'You already have this: White trainers.']);
  });
  it('counts every weak answer', () => {
    const bad = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.against[0]]));
    expect(reasonsAgainst(draft({ answers: bad }), 0, at(1, 5))).toHaveLength(9);
  });
  it('knows the hours after midnight', () => expect([at(23, 59), at(0), at(5, 59), at(6)].map(isNight)).toEqual([false, true, true, false]));
});

it('counts only dropped purchases as money kept', () => {
  expect(moneyKept([purchase({ status: 'dropped' }), purchase({ status: 'dropped', price: 100 }), purchase({ status: 'bought' }), purchase()])).toBe(2500);
});

describe('what cannot be changed in the moment', () => {
  const s = emptyState().settings;
  it('makes higher limits wait thirty days', () => {
    const up = withLimits(s, 5000, 90000, at(23));
    expect([limitsOn(up, at(23)).large, up.next?.from, limitsOn(up, new Date(2027, 1, 6, 9).getTime()).large]).toEqual([10000, '2027-02-06', 90000]);
  });
  it('takes lower limits at once', () => expect(withLimits(s, 1000, 5000, at(14))).toEqual({ small: 1000, large: 5000, next: null }));
  it('never ends a wait at night, and asks nothing at night', () => {
    const end = new Date(waitUntil(at(2, 54), 1));
    expect([end.getDate(), end.getHours(), isReady(purchase({ until: at(1) }), at(3))]).toEqual([8, 8, false]);
  });
  it('wants a sentence as a reason', () => expect(['', '.', 'I want', 'My old one broke'].map(isReason)).toEqual([false, false, false, true]));
});
