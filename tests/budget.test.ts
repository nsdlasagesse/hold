import { describe, expect, it } from 'vitest';
import { carried, debtLeft, foodThisWeek, foodWeeks, freeMoney, planFor, planTotal, reviewMonth, savedTotal, spentOutside, withPlan } from '../src/lib/budget';
import { lastMonths } from '../src/lib/date';
import { entry, plan, state } from './helpers';

describe('free money', () => {
  it('sets the whole plan aside before anything is spent', () => {
    expect(planTotal(plan(), '2027-01')).toBe(60000);
    expect(freeMoney(state(), '2027-01')).toBe(40000);
  });
  it('does not move while a plan is respected', () => {
    expect(freeMoney(state({ entries: [entry('food', 40000), entry('savings', 10000)] }), '2027-01')).toBe(40000);
  });
  it('drops when a plan is passed, or on spending outside the plan', () => {
    expect(freeMoney(state({ entries: [entry('food', 41500)] }), '2027-01')).toBe(38500);
    expect(freeMoney(state({ entries: [entry('want', 50000)] }), '2027-01')).toBe(-10000);
  });
  it('grows with extra money in, and ignores other months', () => {
    expect(freeMoney(state({ entries: [entry('in', 2500), entry('want', 900, '2027-02-01')] }), '2027-01')).toBe(42500);
  });
  it('is zero without a plan', () => expect(freeMoney(state({ plans: [] }), '2027-01')).toBe(0));
});

describe('plans over time', () => {
  it('keeps past months on their own plan', () => {
    const s = state({ plans: withPlan([plan()], plan({ from: '2027-03', income: 1 })) });
    expect([planFor(s, '2026-12')!.income, planFor(s, '2027-02')!.income, planFor(s, '2027-03')!.income]).toEqual([100000, 100000, 1]);
  });
  it('replaces the plan of the same month', () => expect(withPlan([plan()], plan({ income: 5 }))).toEqual([plan({ income: 5 })]));
});

it('counts food from Monday to Sunday, across a year', () => {
  const s = state({ entries: [entry('food', 100, '2026-12-27'), entry('food', 200, '2026-12-28'), entry('food', 400, '2027-01-03'), entry('food', 800, '2027-01-04')] });
  expect(foodThisWeek(s, '2026-12-31')).toBe(600);
});

it('adds what existed before the app', () => {
  const s = state({ start: { savings: 500, investments: 0, debt: 4000 }, entries: [entry('savings', 100), entry('debts', 5000)] });
  expect([savedTotal(s), debtLeft(s)]).toEqual([600, 0]);
});

it('sets every food week of the year aside, each in one month', () => {
  const weeks = lastMonths('2027-12').map(foodWeeks);
  expect(weeks).toEqual([4, 4, 5, 4, 5, 4, 4, 5, 4, 4, 5, 4]);
  expect(weeks.reduce((a, b) => a + b)).toBe(52);
});
it('counts the food of a week in the month of its Monday', () => {
  const plans = [plan({ from: '2027-01' })], s = state({ plans, entries: [entry('food', 40000, '2027-03-30'), entry('food', 15000, '2027-04-02')] });
  expect([freeMoney(s, '2027-03'), freeMoney(s, '2027-04')]).toEqual([25000, 40000]);
});

describe('an overspent month', () => {
  const s = state({ entries: [entry('food', 40000), entry('savings', 20000), entry('want', 53500)] });
  it('is taken off the next month', () => expect([carried(s, '2027-02'), freeMoney(s, '2027-02')]).toEqual([-13500, 26500]));
  it('is paid back by a month that spends less', () => expect(carried(s, '2027-03')).toBe(0));
  it('never adds money when a month went well', () => expect(carried(state(), '2027-05')).toBe(0));
});

it('takes money back from savings, and adds what was borrowed', () => {
  const s = state({ start: { savings: 30000, investments: 0, debt: 1000 }, entries: [entry('unsave', 25000), entry('health', 25000), entry('borrow', 5000)] });
  expect([savedTotal(s), debtLeft(s), freeMoney(s, '2027-01')]).toEqual([5000, 6000, 45000]);
});

it('explains the free money: what comes in, minus the plan, minus the rest', () => {
  const s = state({ entries: [entry('want', 3500), entry('subscriptions', 2600), entry('food', 5000)] });
  expect(spentOutside(s, '2027-01')).toBe(3500 + 600);
  expect(100000 - planTotal(plan(), '2027-01') - spentOutside(s, '2027-01')).toBe(freeMoney(s, '2027-01'));
});
it('looks back on the month just over during its first week, until the review is written', () => {
  const s = state(), done = state({ reviews: { '2027-01': { good: 'Cooked more', better: '' } } });
  expect([reviewMonth(s, '2027-02-07'), reviewMonth(s, '2027-02-08'), reviewMonth(done, '2027-02-02'), reviewMonth(s, '2027-01-02')]).toEqual([
    { month: '2027-01', due: true }, { month: '2027-02', due: false }, { month: '2027-02', due: false }, { month: '2027-01', due: false }]);
});
it('keeps twelve months in the chart across a new year', () => {
  const m = lastMonths('2027-01');
  expect([m.length, m[0], m[11]]).toEqual([12, '2026-02', '2027-01']);
});
