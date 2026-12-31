/** The purchase gate, one question per screen. */
import { useState } from 'preact/hooks';
import { closeDraft, leaveDraft } from '../lib/actions';
import { freeMoney } from '../lib/budget';
import { fromDay, sayDay, toDay, toMonth } from '../lib/date';
import { PETALS, QUESTIONS, firstOpen, isNight, isReason, numberOf, petals, reasonsAgainst, waitDays, waitReason, waitUntil } from '../lib/gate';
import { useNow } from '../lib/hooks';
import { euro } from '../lib/money';
import { go, goTab } from '../lib/nav';
import { RULES } from '../lib/rules';
import { update, useStore } from '../lib/store';
import type { Draft } from '../lib/types';
import { MoneyField, Screen, TextField, showError, toast } from '../ui/parts';
import { Rosette } from '../ui/rosette';

const step = (n: number) => `buy/${n < QUESTIONS.length ? n + 1 : 'verdict'}`;

/** Giving up must be the easiest thing to do here. */
function Leave({ name }: { name: string }) {
  return <button onClick={() => { leaveDraft(); toast(`${name} dropped.`); goTab('today', false); }}>Drop it</button>;
}

function Start() {
  const { draft } = useStore();
  const [name, setName] = useState(draft?.name ?? ''), [price, setPrice] = useState<number | null>(draft?.price ?? 0);
  const [tried, setTried] = useState(false);
  const { rule, why } = RULES[Math.floor(fromDay(toDay()).getTime() / 86_400_000) % RULES.length];
  const submit = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || !price) { showError(e); return; }
    // Another item, or a lower price, starts from a clean page.
    const same = draft && draft.name === name.trim() && price >= draft.price;
    const next: Draft = same ? { ...draft, price } : { name: name.trim(), price, answers: {}, home: '', instead: '' };
    update((s) => { s.draft = next; });
    go(step(firstOpen(next.answers)));
  };
  return (
    <Screen title="What do you want to buy?" back="today" action={draft && <Leave name={draft.name} />} class="gate">
      <form onSubmit={submit} noValidate>
        <TextField label="The item" value={name} onChange={setName} next error={tried && !name.trim() ? 'Name the item.' : undefined} />
        <MoneyField label="Its full price" hint="Delivery and every payment included." value={price} onChange={setPrice} error={tried && price === 0 ? 'Write its price.' : undefined} />
        <p class="soft">Eight questions, then a wait.</p>
        <blockquote><p>{rule}</p><p class="soft">{why}</p></blockquote>
        <button class="btn">Start the questions</button>
      </form>
    </Screen>
  );
}

function Ask({ index, draft }: { index: number; draft: Draft }) {
  const q = QUESTIONS[index], n = numberOf(q), given = draft.answers[q.id];
  const answer = (value: string) => {
    update((s) => { if (s.draft) s.draft.answers[q.id] = value; });
    go(step(index + 1));
  };
  const field = q.write?.field;
  return (
    <Screen title={q.text} back={index ? step(index - 1) : 'buy'} action={<Leave name={draft.name} />} class="gate" before={
      <div class="seal"><p class="soft item">{draft.name}, {euro(draft.price)}</p><Rosette filled={petals(draft.answers)} draw />
        <p class="soft">{n ? `Question ${n} of ${PETALS}` : 'One more look'}</p></div>}>
      {field && q.write && <TextField alone label={q.write.label} value={draft[field]} onChange={(v) => update((s) => { if (s.draft) s.draft[field] = v; })} />}
      <div class={q.options.length === 3 ? 'answers' : 'answers two'}>
        {q.options.map((o) => <button key={o.value} class="btn line" aria-pressed={given === o.value} onClick={() => answer(o.value)}>{o.text}</button>)}
      </div>
    </Screen>
  );
}

function Verdict({ draft }: { draft: Draft }) {
  const s = useStore(), now = useNow(), free = freeMoney(s, toMonth(toDay(now)));
  const until = waitUntil(now, waitDays(draft.price, s.settings, now)), when = sayDay(until, now);
  const against = reasonsAgainst(draft, free, now);
  // Seven petals: the last one opens when the wait is over.
  const end = (to: 'waiting' | 'dropped') => {
    closeDraft(to);
    toast(to === 'waiting' ? `${draft.name} is waiting. Come back ${when}.` : `Dropped. You kept ${euro(draft.price)}.`);
    goTab(to === 'waiting' ? 'waiting' : 'today', false);
  };
  return (
    <Screen title={against.length ? `Not today. Ask me again ${when}.` : `It holds up. Let it rest until ${when.replace(/^on /, '')}.`} back={step(QUESTIONS.length - 1)} class="gate" before={
      <div class="seal"><p class="soft item">{draft.name}, {euro(draft.price)}</p><Rosette filled={PETALS - 1} draw />
        <p class="soft">Question 7, answered by Hold: it is {isNight(now) ? 'past' : 'before'} midnight. Question 8 is the wait: {waitReason(draft.price, s.settings, now)}.</p></div>}>
      {against.length > 0 && <ul class="against">{against.map((t) => <li key={t}>{t}</li>)}</ul>}
      <div class="answers">
        <button class="btn" onClick={() => end('waiting')}>Wait until {when.replace(/^on /, '')}</button>
        <div class="two">
          <button class="btn line" onClick={() => end('dropped')}>Drop it</button>
          <a class="btn line" href="#/buy/now">Buy anyway</a>
        </div>
      </div>
    </Screen>
  );
}

function Now({ draft }: { draft: Draft }) {
  const [reason, setReason] = useState(''), [tried, setTried] = useState(false);
  const submit = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (!isReason(reason)) { showError(e); return; }
    closeDraft('bought', reason.trim());
    toast(`${euro(draft.price)} recorded in Wants.`);
    goTab('today', false);
  };
  return (
    <Screen title="Why can’t it wait?" back="buy/verdict" class="gate">
      <form onSubmit={submit} noValidate>
        <p class="soft">You will read this again in your list of past choices.</p>
        <TextField long label="My reason" value={reason} onChange={setReason} error={tried && !isReason(reason) ? 'Write a full sentence.' : undefined} />
        <button class="btn">Buy it for {euro(draft.price)}</button>
      </form>
    </Screen>
  );
}

export function Buy({ at }: { at?: string }) {
  const { draft } = useStore();
  if (!at || !draft) return <Start />;
  const open = firstOpen(draft.answers);
  if ((at === 'verdict' || at === 'now') && open === QUESTIONS.length) return at === 'now' ? <Now draft={draft} /> : <Verdict draft={draft} />;
  // An address too far ahead stops at the first open question.
  const n = Number(at) - 1;
  return <Ask index={Math.min(Number.isInteger(n) && n >= 0 ? n : open, open, QUESTIONS.length - 1)} draft={draft} />;
}
