/** The first screen: what is free, and the way into the gate. */
import { cameIn, carried, foodThisWeek, freeMoney, inMonth, planFor, planTotal, sumOf } from '../lib/budget';
import { addDays, monthName, toDay, toMonth } from '../lib/date';
import { lastBackup } from '../lib/device';
import { isReady } from '../lib/gate';
import { useNow } from '../lib/hooks';
import { euro } from '../lib/money';
import { useStore } from '../lib/store';
import type { Day, State } from '../lib/types';
import { Big, LinkRow, Screen, Section } from '../ui/parts';
import { waitLine } from './waiting';

/** The phone is the only place that holds the data: a month without a copy is worth a line. */
function backupLine(s: State, today: Day): string | null {
  const last = lastBackup(), first = [...s.entries.map((e) => e.day), ...s.purchases.map((p) => toDay(p.askedAt))].sort()[0];
  if (last) return last < addDays(today, -30) ? 'Your last backup is over a month old' : null;
  return first && first <= addDays(today, -7) ? 'You have no backup yet' : null;
}

export function Today() {
  const s = useStore(), now = useNow(), today = toDay(now), month = toMonth(today);
  const plan = planFor(s, month)!, list = inMonth(s, month), free = freeMoney(s, month), owed = carried(s, month), copy = backupLine(s, today);
  const waiting = s.purchases.filter((p) => p.status === 'waiting').sort((a, b) => a.until - b.until);
  const food = plan.foodWeek - foodThisWeek(s, today);
  return (
    <Screen title={`Free money, ${monthName(month)}`} class="today">
      <Big cents={free} />
      <p class="soft">{free < 0 ? 'You have spent more than you have. ' : ''}{euro(plan.income + cameIn(s, month))} in, {euro(planTotal(plan, month))} already has a job</p>
      {owed < 0 && <p class="no">{euro(-owed)} overspent before {monthName(month)} is taken off.</p>}
      <a class="btn tall" href="#/buy">I want to buy something</a>
      <a class="btn line" href="#/budget/add">Record money in or out</a>
      {s.draft && <ul class="list"><LinkRow to="buy" title={s.draft.name} detail="You stopped halfway through the questions" aside={euro(s.draft.price)} /></ul>}
      {copy && <ul class="list"><LinkRow to="settings" title={copy} detail="Save one, this phone holds the only copy" /></ul>}
      {waiting.length > 0 && (
        <Section title="Waiting">
          <ul class="list">{waiting.slice(0, 3).map((p) => <LinkRow key={p.id} to={`waiting/${p.id}`} title={p.name} detail={isReady(p, now) ? <span class="go">Ready to decide</span> : waitLine(p, now)} aside={euro(p.price)} />)}</ul>
          {waiting.length > 3 && <a class="more" href="#/waiting">See all {waiting.length}</a>}
        </Section>
      )}
      <Section title="Where you stand">
        <dl class="list">
          <div class="row"><dt>Food this week</dt><dd class={food < 0 ? 'no' : ''}>{food < 0 ? `${euro(-food)} over ${euro(plan.foodWeek)}` : `${euro(food)} left of ${euro(plan.foodWeek)}`}</dd></div>
          <div class="row"><dt>Saved this month</dt><dd>{euro(sumOf(list, 'savings'))} of {euro(plan.savings)}</dd></div>
          {plan.investments > 0 && <div class="row"><dt>Invested this month</dt><dd>{euro(sumOf(list, 'investments'))} of {euro(plan.investments)}</dd></div>}
          {plan.debts > 0 && <div class="row"><dt>Debt paid back</dt><dd>{euro(sumOf(list, 'debts'))} of {euro(plan.debts)}</dd></div>}
        </dl>
      </Section>
    </Screen>
  );
}
