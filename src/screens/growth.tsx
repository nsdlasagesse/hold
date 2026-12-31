/** What grows: money kept, savings, investments, and the monthly review. */
import { debtLeft, inMonth, investedTotal, netSaved, planFor, reviewMonth, savedTotal, sumOf } from '../lib/budget';
import { addMonths, lastMonths, monthName, monthYear, toMonth } from '../lib/date';
import { moneyKept } from '../lib/gate';
import { useToday } from '../lib/hooks';
import { euro } from '../lib/money';
import { RULES } from '../lib/rules';
import { update, useStore } from '../lib/store';
import type { Review } from '../lib/types';
import { Icon } from '../ui/icons';
import { Bar, Big, LinkRow, Screen, Section, TextField } from '../ui/parts';
import { Rosette } from '../ui/rosette';

const SHOWN = 12;

export function Growth() {
  const s = useStore(), today = useToday(), month = toMonth(today), review = reviewMonth(s, today).month;
  const dropped = s.purchases.filter((p) => p.status === 'dropped').sort((a, b) => b.decidedAt! - a.decidedAt!);
  const months = lastMonths(month).map((m) => ({ m, saved: Math.max(0, netSaved(inMonth(s, m))) }));
  const goal = planFor(s, month)!.savings, top = Math.max(goal, ...months.map((x) => x.saved), 1);
  const inAll = months.reduce((sum, x) => sum + x.saved, 0), saved = savedTotal(s), debt = debtLeft(s), invested = investedTotal(s);
  const invests = invested > 0 || planFor(s, month)!.investments > 0, owes = debt > 0 || s.start.debt > 0;
  return (
    <Screen title="Growth">
      <Section title="Money you kept">
        <Big cents={moneyKept(s.purchases)} />
        {dropped.length > 0 && <p class="soft">What you did not spend. It is not extra money to use.</p>}
        {dropped.length === 0 ? <p class="soft">Each purchase you drop leaves its engraving here, and its price in this total.</p> : (
          <>
            <ul class="seals">{dropped.slice(0, SHOWN).map((p) => <li key={p.id}><a href={`#/waiting/${p.id}`}><Rosette seed={p.id} size={84} /><span>{p.name}</span><b>{euro(p.price)}</b></a></li>)}</ul>
            {dropped.length > SHOWN && <a class="more" href="#/waiting">See all {dropped.length}</a>}
          </>
        )}
      </Section>
      <Section title="Savings, last 12 months" aside={euro(inAll)}>
        <div class="chart" role="img" aria-label={`Savings by month, goal ${euro(goal)}. ${months.filter((x) => x.saved).map((x) => `${monthName(x.m)} ${euro(x.saved)}`).join(', ') || 'Nothing saved yet'}.`}>
          {goal > 0 && <i class="goal" style={{ bottom: `calc(1.5rem + ${goal / top} * 7rem)` }}><span>{euro(goal)}</span></i>}
          {months.map((x) => <span key={x.m} class={x.m === month ? 'now' : ''}><i style={{ height: `${(x.saved / top) * 7}rem` }} />{monthName(x.m)[0]}</span>)}
        </div>
      </Section>
      <Section title="Contingency fund">
        {s.fundTarget > 0
          ? <div class="line"><p><span>{Math.floor((saved * 100) / s.fundTarget)}%</span><b>{euro(saved)} of {euro(s.fundTarget)}</b></p><Bar share={saved / s.fundTarget} /></div>
          : <p class="soft">{euro(saved)} saved so far. <a href="#/settings">Set a target</a> to follow it here.</p>}
      </Section>
      {(invests || owes) && <Section title={invests && owes ? 'Investments and debt' : invests ? 'Investments' : 'Debt'}>
        <dl class="list">
          {invests && <div class="row"><dt>Invested in all</dt><dd>{euro(invested)}</dd></div>}
          {owes && <div class="row"><dt>Debt left</dt><dd>{debt ? euro(debt) : 'Paid back'}</dd></div>}
        </dl>
      </Section>}
      <ul class="list">
        <LinkRow to={`growth/review/${review}`} title="Review of the month" detail={monthYear(review)} />
        <LinkRow to="growth/rules" title="My money rules" detail={`${RULES.length} rules`} />
        <LinkRow to="settings" title="Settings" detail="Plan, waits, backup" />
      </ul>
    </Screen>
  );
}

export function ReviewScreen({ month }: { month: string }) {
  const s = useStore(), list = inMonth(s, month), r = s.reviews[month] ?? { good: '', better: '' }, now = toMonth(useToday());
  const kept = s.purchases.filter((p) => p.status === 'dropped' && toMonth(new Date(p.decidedAt!).toLocaleDateString('sv')) === month);
  const set = (part: Partial<Review>) => update((d) => { d.reviews[month] = { ...r, ...part }; });
  return (
    <Screen title={monthYear(month)} back="growth">
      <dl class="list">
        <div class="row"><dt>Saved</dt><dd>{euro(netSaved(list))}</dd></div>
        <div class="row"><dt>Invested</dt><dd>{euro(sumOf(list, 'investments'))}</dd></div>
        <div class="row"><dt>Spent on wants</dt><dd>{euro(sumOf(list, 'want'))}</dd></div>
        <div class="row"><dt>Kept by dropping</dt><dd>{euro(moneyKept(kept))}</dd></div>
      </dl>
      <TextField long label="What I liked this month" value={r.good} onChange={(good) => set({ good })} />
      <TextField long label="What I must do better next month" value={r.better} onChange={(better) => set({ better })} />
      <nav class="two" aria-label="Other months">
        <a class="btn line" href={`#/growth/review/${addMonths(month, -1)}`}><Icon name="back" />{monthName(addMonths(month, -1))}</a>
        {month < now && <a class="btn line" href={`#/growth/review/${addMonths(month, 1)}`}>{monthName(addMonths(month, 1))}<Icon name="chevron" /></a>}
      </nav>
    </Screen>
  );
}

export function Rules() {
  return (
    <Screen title="My money rules" back="growth">
      <ol class="rules">{RULES.map((r) => <li key={r.rule}><h2>{r.rule}</h2><p class="soft">{r.why}</p></li>)}</ol>
    </Screen>
  );
}
