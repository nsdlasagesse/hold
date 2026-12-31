/** Picks the screen from the address, and holds what stays on every screen. */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { exportBackup } from './lib/device';
import { useRoute } from './lib/hooks';
import { goTab } from './lib/nav';
import { damagedCopy, dropDamaged, savingLocked, useSaveFailed, useStore } from './lib/store';
import { Budget, EntryForm, PlanScreen } from './screens/budget';
import { Buy } from './screens/buy';
import { Growth, ReviewScreen, Rules } from './screens/growth';
import { Settings, Setup } from './screens/settings';
import { Today } from './screens/today';
import { PurchaseScreen, Waiting } from './screens/waiting';
import { Icon } from './ui/icons';
import { Confirm, ToastHost } from './ui/parts';

const TABS = [['today', 'Today'], ['waiting', 'Waiting'], ['budget', 'Budget'], ['growth', 'Growth']] as const;

function pick([a, b, c]: string[]) {
  switch (a) {
    case 'buy': return <Buy at={b} />;
    case 'waiting': return b ? <PurchaseScreen id={b} /> : <Waiting />;
    case 'budget': return b === 'add' ? <EntryForm /> : b === 'e' ? <EntryForm id={c} /> : b === 'plan' ? <PlanScreen /> : <Budget />;
    case 'growth': return b === 'review' && /^\d{4}-(0[1-9]|1[0-2])$/.test(c) ? <ReviewScreen month={c} /> : b === 'rules' ? <Rules /> : <Growth />;
    case 'settings': return <Settings />;
    default: return <Today />;
  }
}

/** Says that saved data could not be read, and hands over the raw copy. */
function Damaged() {
  const [raw, setRaw] = useState(damagedCopy), [asking, setAsking] = useState(false);
  if (raw === null) return null;
  return (
    <div class="alert" role="alert">
      <p>Your earlier data could not be read. {savingLocked() ? 'It is still on this phone, so nothing new is saved for now. Save the copy, then delete it here.' : 'A copy is kept on this phone.'}</p>
      <div class="two">
        <button class="btn" onClick={() => void exportBackup(raw)}>Save the copy</button>
        <button class="btn line" onClick={() => setAsking(true)}>Delete the copy</button>
      </div>
      {asking && <Confirm title="Delete the unreadable data?" text="This cannot be undone. Save the copy first if you may want it back." action="Delete it"
        onYes={() => { dropDamaged(); setRaw(damagedCopy()); }} onClose={() => setAsking(false)} />}
    </div>
  );
}

export function App() {
  const route = useRoute(), failed = useSaveFailed(), started = useStore().plans.length > 0;
  const tab = route[0] === 'settings' ? 'growth' : route[0], bar = started && tab !== 'buy';
  // The second tap of a double tap would answer the next question unread.
  const page = started ? route.join('/') : 'setup', shown = useRef(0);
  useLayoutEffect(() => { shown.current = performance.now(); }, [page]);
  const calm = (e: MouseEvent) => { if (e.timeStamp - shown.current < 350) { e.preventDefault(); e.stopPropagation(); } };
  return (
    <>
      <a class="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('h1')?.focus(); }}>Skip to content</a>
      {failed && <p class="alert" role="alert">This phone refused to save. Save a backup from Growth, Settings now, then free some space.</p>}
      <Damaged />
      <div key={page} onClickCapture={calm}>{started ? pick(route) : <Setup />}</div>
      <ToastHost />
      {bar && (
        <nav class="tabs" aria-label="Main">
          {TABS.map(([id, name]) => <a key={id} href={`#/${id}`} aria-current={tab === id ? 'page' : undefined}
            onClick={(e) => { e.preventDefault(); goTab(id, tab === id); }}><Icon name={id} size={24} />{name}</a>)}
        </nav>
      )}
    </>
  );
}
