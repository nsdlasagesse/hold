/** First start, limits, amounts from before the app, and the backup. */
import { useState } from 'preact/hooks';
import { saveEntry } from '../lib/actions';
import { shortDate, toDay } from '../lib/date';
import { exportBackup, isInstalled, lastBackup } from '../lib/device';
import { limitsOn, withLimits } from '../lib/gate';
import { euro } from '../lib/money';
import { parseState } from '../lib/schema';
import { beforeRestore, restore, savingLocked, undoRestore, update, useStore } from '../lib/store';
import type { State } from '../lib/types';
import { Confirm, LinkRow, MoneyField, Screen, Section, showError, toast } from '../ui/parts';
import { PlanFields } from './budget';

function Restore({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState(''), [incoming, setIncoming] = useState<State | null>(null), has = useStore().plans.length > 0;
  const load = (s: State) => { if (has) restore(s); else update((d) => { Object.assign(d, s); }); toast('Backup restored.'); onDone(); };
  return (
    <>
      <label class="btn line file">Restore a backup<input type="file" accept="application/json,.json" onChange={async (e) => {
        const input = e.currentTarget, file = input.files?.[0];
        if (!file) return;
        const s = savingLocked() ? null : parseState(await file.text());
        input.value = '';
        setError(savingLocked() ? 'First save, then delete, the unreadable data shown at the top.' : s ? '' : 'This file is not a Hold backup. Pick one named hold-backup.');
        if (s && has) setIncoming(s); else if (s) load(s);
      }} /></label>
      {error && <p class="no" role="alert">{error}</p>}
      {incoming && <Confirm title="Replace everything here?" text={`The backup holds ${incoming.entries.length} movements and ${incoming.purchases.length} purchases. It replaces what is on this phone.`} action="Replace"
        onYes={() => load(incoming)} onClose={() => setIncoming(null)} />}
    </>
  );
}

export function Setup() {
  const [spent, setSpent] = useState<number | null>(0), today = toDay();
  return (
    <Screen title="Give every euro a job" class="setup">
      <p class="soft">A few amounts, and Hold knows what is really free before you buy anything. They stay on this phone.</p>
      {!isInstalled() && matchMedia('(pointer: coarse)').matches && <p class="note">On a phone, add Hold to your home screen first: Share, then Add to Home Screen. The two do not share their data.</p>}
      <PlanFields action="Start" onSave={(p) => {
        if (spent === null) { document.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(); return; }
        update((s) => { s.plans = [p]; });
        if (spent) saveEntry({ day: today, kind: 'other', amount: spent, note: 'Before Hold' });
      }}>
        {!today.endsWith('-01') && <MoneyField label="Already spent this month on anything else" hint="So the first figure is true from today." value={spent} onChange={setSpent} />}
      </PlanFields>
      <Restore onDone={() => {}} />
    </Screen>
  );
}

/** Higher limits only count thirty days later: they cannot be raised for the purchase of the moment. */
function Limits() {
  const { settings } = useStore(), now = Date.now(), cur = limitsOn(settings, now);
  const [small, setSmall] = useState<number | null>(cur.small), [large, setLarge] = useState<number | null>(cur.large);
  const wrong = small !== null && large !== null && large < small, next = settings.next && settings.next.from > toDay(now) ? settings.next : null;
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      if (small === null || large === null || wrong) { showError(e); return; }
      const to = withLimits(settings, small, large, now);
      update((d) => { d.settings = to; });
      toast(to.next ? `Higher limits start on ${shortDate(to.next.from)}.` : 'Waits saved.');
    }}>
      <MoneyField label="One day, up to" value={small} onChange={setSmall} />
      <MoneyField label="Three days, up to" hint="Thirty days above this price." value={large} onChange={setLarge} error={wrong ? 'This must be more than the one-day limit.' : undefined} />
      <p class="soft">{next ? `From ${shortDate(next.from)}: ${euro(next.small)} and ${euro(next.large)}.` : 'A lower limit counts now. A higher one counts in thirty days.'}</p>
      <button class="btn line">Save the waits</button>
    </form>
  );
}

export function Settings() {
  const s = useStore(), [saved, setSaved] = useState(lastBackup), [round, setRound] = useState(0), old = beforeRestore();
  // The fields read their amount once: draw them again after a restore.
  const again = () => setRound((n) => n + 1);
  const start = (key: keyof State['start']) => (v: number | null) => { if (v !== null) update((d) => { d.start[key] = v; }); };
  return (
    <Screen title="Settings" back="growth">
      <ul class="list"><LinkRow to="budget/plan" title="Your plan" detail="Income, food, savings and the rest" /></ul>
      <Section key={`w${round}`} title="How long to wait"><Limits /></Section>
      <Section key={`b${round}`} title="Before Hold">
        <MoneyField label="Already saved" value={s.start.savings} onChange={start('savings')} />
        <MoneyField label="Already invested" value={s.start.investments} onChange={start('investments')} />
        <MoneyField label="Debt left when you started" value={s.start.debt} onChange={start('debt')} />
        <MoneyField label="Contingency fund target" hint="Money for bad surprises. Your savings fill it." value={s.fundTarget} onChange={(v) => { if (v !== null) update((d) => { d.fundTarget = v; }); }} />
      </Section>
      <Section title="Backup">
        <p class="soft">Your data lives on this phone only. {saved ? `Last backup: ${shortDate(saved)}.` : 'No backup yet.'}</p>
        <button class="btn" onClick={async () => { if (await exportBackup()) { setSaved(lastBackup()); toast('Backup ready.'); } else toast('No backup was saved.'); }}>Save a backup</button>
        <Restore onDone={again} />
        {old && <button class="btn line" onClick={() => { undoRestore(); toast('Your earlier data is back.'); again(); }}>Undo the last restore</button>}
      </Section>
      <Section title="Credits">
        <p class="soft">Bricolage Grotesque by Mathieu Triay, SIL Open Font License 1.1. <a href="https://github.com/ateliertriay/bricolage">Source</a>.</p>
      </Section>
    </Screen>
  );
}
