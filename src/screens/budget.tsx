/** The month's money: the plan, what was spent, and each movement. */
import { Fragment, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { removeEntry, saveEntry } from '../lib/actions';
import { INCOMING, KIND_NAME, PLANNED, UNPLANNED, cameIn, carried, foodWeeks, freeMoney, inMonth, planFor, planTotal, planned, sumOf, usedOf, withPlan } from '../lib/budget';
import { addMonths, monthName, monthYear, shortDate, toDay, toMonth } from '../lib/date';
import { useToday } from '../lib/hooks';
import { euro } from '../lib/money';
import { goBack } from '../lib/nav';
import { getState, update, useStore } from '../lib/store';
import type { Kind, Month, Plan } from '../lib/types';
import { Icon } from '../ui/icons';
import { Bar, Choice, Confirm, LinkRow, MoneyField, Screen, Section, TextField, showError, toast } from '../ui/parts';

const isIn = (k: Kind): boolean => (INCOMING as readonly Kind[]).includes(k);

export function Budget() {
  const s = useStore(), current = toMonth(useToday()), [month, setMonth] = useState<Month>(current);
  const plan = planFor(s, month)!, list = inMonth(s, month), free = freeMoney(s, month), owed = carried(s, month);
  const entries = [...list].sort((a, b) => b.day.localeCompare(a.day));
  const plans = PLANNED.filter((k) => planned(plan, k, month) > 0 || usedOf(s, month, k) > 0);
  const other = UNPLANNED.filter((k) => sumOf(list, k) > 0);
  return (
    <Screen title="Budget">
      <div class="months">
        <button aria-label="Month before" onClick={() => setMonth(addMonths(month, -1))}><Icon name="back" /></button>
        <p aria-live="polite">{monthYear(month)}</p>
        <button aria-label="Month after" disabled={month >= current} onClick={() => setMonth(addMonths(month, 1))}><Icon name="chevron" /></button>
      </div>
      <p><b class={`mid ${free < 0 ? 'no' : ''}`}>{euro(free)}</b> <span class="soft">free out of {euro(plan.income + cameIn(s, month))}</span></p>
      {owed < 0 && <p class="no">{euro(-owed)} overspent before {monthName(month)} is taken off.</p>}
      <a class="btn" href="#/budget/add">Record money in or out</a>
      <Section title="The plan" aside={<a href="#/budget/plan">Change it</a>}>
        {plans.length === 0 ? <p class="soft">Nothing is planned yet.</p> : <ul class="list">{plans.map((k) => {
          const done = usedOf(s, month, k), goal = planned(plan, k, month), over = done > goal && (k === 'food' || k === 'subscriptions' || k === 'transport');
          return <li key={k} class="line"><p><span>{KIND_NAME[k]}</span><b class={over ? 'no' : ''}>{euro(done)} of {euro(goal)}</b></p>
            <Bar share={goal ? done / goal : 1} over={over} />
            {k === 'food' && <small>{foodWeeks(month)} weeks, each in the month of its Monday</small>}</li>;
        })}</ul>}
      </Section>
      {other.length > 0 && <Section title="Outside the plan"><dl class="list">{other.map((k) => <div key={k} class="row"><dt>{KIND_NAME[k]}</dt><dd>{euro(sumOf(list, k))}</dd></div>)}</dl></Section>}
      <Section title="Movements">
        {entries.length === 0 ? <p class="soft">Nothing recorded this month.</p>
          : <ul class="list">{entries.map((e) => <LinkRow key={e.id} to={`budget/e/${e.id}`} title={e.note || KIND_NAME[e.kind]} detail={`${KIND_NAME[e.kind]}, ${shortDate(e.day)}`} aside={`${isIn(e.kind) ? '+' : ''}${euro(e.amount)}`} />)}</ul>}
      </Section>
    </Screen>
  );
}

const named = (kinds: Kind[]) => kinds.map((value) => ({ value, text: KIND_NAME[value] }));
const OUT = named(['food', 'transport', 'health', 'subscriptions', 'savings', 'investments', 'debts', 'want', 'other']), IN = named([...INCOMING]);

export function EntryForm({ id }: { id?: string }) {
  const old = useStore().entries.find((e) => e.id === id);
  const [amount, setAmount] = useState<number | null>(old?.amount ?? 0), [kind, setKind] = useState<Kind>(old?.kind ?? 'food');
  const [note, setNote] = useState(old?.note ?? ''), [day, setDay] = useState(old?.day ?? toDay()), [tried, setTried] = useState(false), [asking, setAsking] = useState(false);
  const up = 'budget';
  if (id && !old) return <Screen title="This movement is gone" back={up}><a class="btn" href="#/budget">Back to the budget</a></Screen>;
  const submit = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (!amount || !day) { showError(e); return; }
    saveEntry({ ...old, id: old?.id, amount, kind, note: note.trim(), day });
    toast(`${euro(amount)} ${old ? 'changed' : 'recorded'}.`);
    history.length > 1 && !old ? history.back() : goBack(up);
  };
  return (
    <Screen title={old ? 'Change this movement' : 'Money in or out'} back={old ? up : ['today', up]} class="entry">
      <form onSubmit={submit} noValidate>
        <MoneyField label="Amount" value={amount} onChange={setAmount} error={tried && amount === 0 ? 'Write an amount.' : undefined} />
        <Choice label="Which way?" options={[{ value: 'out', text: 'Money out' }, { value: 'in', text: 'Money in' }]} value={isIn(kind) ? 'in' : 'out'} onChange={(v) => setKind(v === 'in' ? 'in' : 'food')} />
        <Choice label="What for?" options={isIn(kind) ? IN : OUT} value={kind} onChange={setKind} />
        {!old && kind === 'want' && <p class="soft">Only if it is already paid. If not, <a href="#/buy">go through the questions first</a>.</p>}
        <TextField label="Note, if useful" value={note} onChange={setNote} />
        <div class="field"><label for="day">Day</label><input id="day" type="date" value={day} max={toDay()} aria-invalid={tried && !day} aria-describedby="dayh" onInput={(e) => setDay(e.currentTarget.value)} /><p id="dayh" class="no">{tried && !day && 'Pick a day.'}</p></div>
        <button class="btn">Save</button>
        {old && <button type="button" class="btn line" onClick={() => setAsking(true)}>Delete</button>}
      </form>
      {asking && old && <Confirm title="Delete this movement?" text={`${euro(old.amount)}, ${KIND_NAME[old.kind]}. This cannot be undone.`} action="Delete"
        onYes={() => { removeEntry(old.id); toast('Deleted.'); goBack(up); }} onClose={() => setAsking(false)} />}
    </Screen>
  );
}

const FIELDS: { key: Exclude<keyof Plan, 'from'>; label: string; hint?: string }[] = [
  { key: 'income', label: 'Money in, each month' }, { key: 'foodWeek', label: 'Food, each week', hint: 'Counted for each Monday of the month.' },
  { key: 'transport', label: 'Transport and bills, each month', hint: 'Travel pass, phone, rent. Leave empty if none.' },
  { key: 'subscriptions', label: 'Subscriptions, each month' }, { key: 'investments', label: 'Investments, each month' },
  { key: 'savings', label: 'Savings, each month' }, { key: 'debts', label: 'Debt to pay back, each month' },
];

/** The plan's amounts, with the free money worked out as they are typed. */
export function PlanFields({ action, first, onSave, children }: { action: string; first?: boolean; onSave: (p: Plan) => void; children?: ComponentChildren }) {
  const month = toMonth(toDay());
  const [p, set] = useState<Record<string, number | null>>(() => ({ ...(planFor(getState(), month) ?? { income: 0, foodWeek: 0, transport: 0, subscriptions: 0, savings: 0, investments: 0, debts: 0 }) }) as never);
  const ok = FIELDS.every((f) => p[f.key] !== null), full = { ...p, from: month } as unknown as Plan, left = ok ? full.income - planTotal(full, month) : 0;
  const [tried, setTried] = useState(false);
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (ok && full.income > 0) onSave(full); else showError(e); }}>
      {FIELDS.map((f) => <Fragment key={f.key}><MoneyField label={f.label} hint={f.hint} value={p[f.key]} onChange={(v) => set((x) => ({ ...x, [f.key]: v }))}
        error={tried && f.key === 'income' && p.income === 0 ? 'Write what comes in each month.' : undefined} />
        {first && f.key === 'income' && <p class="soft">The rest is optional. You can add it later in Settings.</p>}</Fragment>)}
      {children}
      <p class="sum" role="status">{!ok ? 'One amount cannot be read.' : left < 0 ? <span class="no">This plan spends {euro(-left)} more than comes in.</span> : <><b>{euro(planTotal(full, month))}</b> has a job, <b>{euro(left)}</b> stays free.</>}</p>
      <button class="btn">{action}</button>
    </form>
  );
}

export function PlanScreen() {
  return (
    <Screen title="Your plan" back={['budget', 'settings']}>
      <p class="soft">A change starts this month. Past months keep their plan.</p>
      <PlanFields action="Save the plan" onSave={(p) => { update((s) => { s.plans = withPlan(s.plans, p); }); toast('Plan saved.'); goBack('budget'); }} />
    </Screen>
  );
}
