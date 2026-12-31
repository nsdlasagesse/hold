/** The first screen: what is free, and the way into the gate. */
import { cameIn, carried, foodThisWeek, freeMoney, inMonth, planFor, planTotal, reviewMonth, spentOutside, sumOf } from '../lib/budget';
import { addDays, monthName, toDay, toMonth } from '../lib/date';
import { exportBackup, inPhoneTab, lastBackup } from '../lib/device';
import { isReady } from '../lib/gate';
import { useNow } from '../lib/hooks';
import { euro } from '../lib/money';
import { useStore } from '../lib/store';
import type { Day, State } from '../lib/types';
import { Icon } from '../ui/icons';
import { Big, LinkRow, Screen, Section, toast } from '../ui/parts';
import { readyLine, waitLine } from './waiting';

/** The phone is the only place that holds the data: a month without a copy is worth a line. */
function backupLine(s: State, today: Day): string | null {
  const last = lastBackup(), first = [...s.entries.map((e) => e.day), ...s.purchases.map((p) => toDay(p.askedAt))].sort()[0];
  if (last) return last < addDays(today, -30) ? 'Your last backup is over a month old' : null;
  return first && first <= addDays(today, -7) ? 'You have no backup yet' : null;
}

export function Today() {
  const s = useStore(), now = useNow(), today = toDay(now), month = toMonth(today);
  const plan = planFor(s, month)!, list = inMonth(s, month), free = freeMoney(s, month), owed = carried(s, month), tab = inPhoneTab(), copy = tab ? null : backupLine(s, today);
  const waiting = s.purchases.filter((p) => p.status === 'waiting').sort((a, b) => a.until - b.until);
  const eaten = foodThisWeek(s, today), food = plan.foodWeek - eaten, outside = spentOutside(s, month), review = reviewMonth(s, today);
  const rows = [
    plan.foodWeek > 0 ? { name: 'Food this week', text: food < 0 ? `${euro(-food)} over ${euro(plan.foodWeek)}` : `${euro(food)} left of ${euro(plan.foodWeek)}`, over: food < 0 }
      : { name: 'Food this week', text: eaten ? euro(eaten) : '' },
    ...([['Saved this month', 'savings'], ['Invested this month', 'investments'], ['Debt paid back', 'debts']] as const)
      .map(([name, kind]) => ({ name, text: plan[kind] > 0 ? `${euro(sumOf(list, kind))} of ${euro(plan[kind])}` : '' })),
  ].filter((r) => r.text);
  const save = async () => toast(await exportBackup() ? 'Backup ready.' : 'No backup was saved.');
  return (
    <Screen title={`Free money, ${monthName(month)}`} class="today">
      <Big cents={free} />
      <p class="soft">{free < 0 ? 'You have spent more than you have. ' : ''}{euro(plan.income + cameIn(s, month))} in{planTotal(plan, month) > 0 && `, ${euro(planTotal(plan, month))} already has a job`}{outside > 0 && `, ${euro(outside)} spent elsewhere`}</p>
      {owed < 0 && <p class="no">{euro(-owed)} overspent before {monthName(month)} is taken off.</p>}
      <a class="btn tall" href="#/buy">I want to buy something</a>
      <a class="btn line" href="#/budget/add">Record money in or out</a>
      {s.draft && <ul class="list"><LinkRow to="buy" title={s.draft.name} detail="You stopped halfway through the questions" aside={euro(s.draft.price)} /></ul>}
      {tab && <ul class="list"><LinkRow to="settings" title="Hold is in a browser tab" detail="The browser can erase it after a week away. See how to keep it" /></ul>}
      {copy && <ul class="list"><li><button class="row" onClick={() => void save()}><span><b>{copy}</b><small>Save one now, this phone holds the only copy</small></span><Icon name="chevron" size={18} /></button></li></ul>}
      {review.due && <ul class="list"><LinkRow to={`growth/review/${review.month}`} title={`Look back on ${monthName(review.month)}`} detail="What went well, what to do better" /></ul>}
      {waiting.length > 0 && (
        <Section title="Waiting">
          <ul class="list">{waiting.slice(0, 3).map((p) => <LinkRow key={p.id} to={`waiting/${p.id}`} title={p.name} detail={isReady(p, now) ? <span class="go">{readyLine(p, now)}</span> : waitLine(p, now)} aside={euro(p.price)} />)}</ul>
          {waiting.length > 3 && <a class="more" href="#/waiting">See all {waiting.length}</a>}
        </Section>
      )}
      {rows.length > 0 && <Section title="Where you stand">
        <dl class="list">{rows.map((r) => <div key={r.name} class="row"><dt>{r.name}</dt><dd class={r.over ? 'no' : ''}>{r.text}</dd></div>)}</dl>
      </Section>}
    </Screen>
  );
}
