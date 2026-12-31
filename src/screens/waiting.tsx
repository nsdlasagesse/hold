/** Purchases on hold, the decision at the end of the wait, and past choices. */
import { useState } from 'preact/hooks';
import { boughtAfterAll, decide } from '../lib/actions';
import { freeMoney } from '../lib/budget';
import { clock, sayDay, shortDate, toDay, toMonth } from '../lib/date';
import { PETALS, QUESTIONS, isReady, isReason, moneyKept, reasonsAgainst } from '../lib/gate';
import { useNow } from '../lib/hooks';
import { euro } from '../lib/money';
import { goTab } from '../lib/nav';
import { useStore } from '../lib/store';
import type { Purchase } from '../lib/types';
import { LinkRow, Screen, Section, TextField, showError, toast } from '../ui/parts';
import { Rosette } from '../ui/rosette';

export function waitLine(p: Purchase, now: number): string {
  // Over, but it is night: nothing is decided before the morning.
  if (p.until <= now) return 'Ask me again this morning, after 06:00';
  const when = sayDay(p.until, now);
  return `Ask me again ${when}${when === 'today' || when === 'tomorrow' ? ` at ${clock(p.until)}` : ''}`;
}

/** An item forgotten for days says so: that is part of the answer. */
export const readyLine = (p: Purchase, now: number): string =>
  now - p.until > 86_400_000 ? `Ready since ${shortDate(toDay(p.until))}` : 'Ready to decide';

function pastLine(p: Purchase): string {
  const how = p.status === 'dropped' ? 'Dropped' : p.droppedAt ? 'Dropped, then bought' : p.decidedAt! < p.until ? 'Bought without waiting' : 'Bought after the wait';
  return `${how}, ${shortDate(toDay(p.decidedAt!))}`;
}

export function Waiting() {
  const { purchases } = useStore(), now = useNow();
  const open = purchases.filter((p) => p.status === 'waiting').sort((a, b) => a.until - b.until);
  const past = purchases.filter((p) => p.status !== 'waiting').sort((a, b) => b.decidedAt! - a.decidedAt!);
  return (
    <Screen title="Waiting">
      {open.length === 0 && <p class="soft">Nothing is waiting. Next time you want something, start here before you pay.</p>}
      {open.length > 0 && <ul class="list">{open.map((p) => <LinkRow key={p.id} to={`waiting/${p.id}`} title={p.name} detail={isReady(p, now) ? <span class="go">{readyLine(p, now)}</span> : waitLine(p, now)} aside={euro(p.price)} />)}</ul>}
      <a class="btn" href="#/buy">I want to buy something</a>
      {past.length > 0 && (
        <Section title="Past choices" aside={`${euro(moneyKept(purchases))} kept`}>
          <ul class="list">{past.map((p) => <LinkRow key={p.id} to={`waiting/${p.id}`} title={p.name} detail={pastLine(p)} aside={euro(p.price)} />)}</ul>
        </Section>
      )}
    </Screen>
  );
}

function Recap({ p }: { p: Purchase }) {
  return (
    <Section title="What you answered">
      <dl class="qa">{QUESTIONS.map((q) => {
        const text = q.options.find((o) => o.value === p.answers[q.id])?.text;
        const note = q.write ? p[q.write.field].trim() : '';
        return text && <div key={q.id}><dt class="soft">{q.text}</dt><dd>{text}{note && `: ${note}`}</dd></div>;
      })}</dl>
    </Section>
  );
}

export function PurchaseScreen({ id }: { id: string }) {
  const s = useStore(), now = useNow(), p = s.purchases.find((x) => x.id === id);
  const [early, setEarly] = useState(false), [reason, setReason] = useState(''), [tried, setTried] = useState(false);
  if (!p) return <Screen title="This purchase is gone" back="waiting"><a class="btn" href="#/waiting">See what is waiting</a></Screen>;
  const free = freeMoney(s, toMonth(toDay(now))), ready = isReady(p, now), open = p.status === 'waiting';
  // Too early, or more than there is: a written reason first.
  const explain = !ready || p.price > free;
  const buy = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (explain && !isReason(reason)) { showError(e); return; }
    decide(p.id, 'bought', reason.trim());
    toast(`${euro(p.price)} recorded in Wants.`);
    goTab('today', false);
  };
  const drop = () => { decide(p.id, 'dropped'); toast(`Dropped. You kept ${euro(p.price)}.`); goTab('growth', false); };
  const title = !open ? p.name : ready ? 'Do you still want it?' : `${waitLine(p, now)}.`;
  return (
    <Screen title={title} back={['waiting', 'today']} class="gate" before={
      <div class="seal">{open && <p class="soft item">{p.name}, {euro(p.price)}</p>}
        <Rosette filled={(open ? ready : p.decidedAt! >= p.until || p.status === 'dropped') ? PETALS : PETALS - 1} draw={ready} seed={p.status === 'dropped' ? p.id : undefined} size={180} /></div>}>
      {!open && <p>{p.status === 'dropped' ? `You dropped it on ${shortDate(toDay(p.decidedAt!))} and kept ${euro(p.price)}.` : `You bought it on ${shortDate(toDay(p.decidedAt!))} for ${euro(p.price)}.`}</p>}
      {p.reason && <p class="soft">Your reason: {p.reason}</p>}
      {open && reasonsAgainst(p, free, p.askedAt).length > 0 && <ul class="against">{reasonsAgainst(p, free, p.askedAt).map((t) => <li key={t}>{t}</li>)}</ul>}
      {open && (
        <div class="answers">
          <button class={ready ? 'btn' : 'btn line'} onClick={drop}>{ready ? 'No, drop it' : 'Drop it now'}</button>
          {!explain && <button class="btn line" onClick={buy}>Yes, buy it for {euro(p.price)}</button>}
          {explain && !early && <button class="btn line" onClick={() => setEarly(true)}>{ready ? 'Buy it over my free money' : `Buy before ${sayDay(p.until, now).replace(/^on /, '')}`}</button>}
          {explain && early && <form noValidate onSubmit={buy}>
            <TextField long focus label={ready ? 'Why is it worth going over?' : 'Why can’t it wait?'} value={reason} onChange={setReason} error={tried && !isReason(reason) ? 'Write a full sentence.' : undefined} />
            <button class="btn line">Buy it for {euro(p.price)}</button>
          </form>}
        </div>
      )}
      <Recap p={p} />
      {p.status === 'dropped' && <button class="btn line" onClick={() => { boughtAfterAll(p.id); toast(`${euro(p.price)} recorded in Wants.`); goTab('today', false); }}>I bought it in the end</button>}
    </Screen>
  );
}
