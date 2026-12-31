/** Shared building blocks: screen frame, sections, fields, choices, dialog, toast, bar. */
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { goBack, parentOf, takeLanding } from '../lib/nav';
import { euro, toCents, toField } from '../lib/money';
import { Icon } from './icons';

/** Names shown on the way back, as iPhone apps do. */
const NAMES: Record<string, string> = { today: 'Today', waiting: 'Waiting', budget: 'Budget', growth: 'Growth', settings: 'Settings' };

/** Sends the owner to the first field with an error: it may be off the screen. */
export const showError = (e: Event): void => {
  const form = e.currentTarget as HTMLFormElement;
  setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(), 50);
};

/** The figure of the screen. It shrinks to stay on one line, so a minus never leaves its number. */
export function Big({ cents }: { cents: number }) {
  const text = euro(cents);
  return <p class={`big ${cents < 0 ? 'no' : ''}`} style={{ '--n': Math.max(4, text.length) }}>{text}</p>;
}

/** `back` lists the pages that can lead here, the default first. `action` sits opposite the way back. */
export function Screen({ title, back, action, class: cls = '', before, children }: {
  title: string; back?: string | string[]; action?: ComponentChildren; class?: string; before?: ComponentChildren; children: ComponentChildren;
}) {
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { document.title = `${title} | Hold`; }, [title]);
  const [up] = useState(() => (back ? parentOf([back].flat(), Object.keys(NAMES)) : null));
  // A new screen starts at its title. A step back returns to the same place, on the link that was used.
  useLayoutEffect(() => {
    const { y, from } = takeLanding();
    scrollTo(0, y);
    const link = from ? document.querySelector<HTMLElement>(`main a[href=${JSON.stringify(`#/${from}`)}]`) : null;
    (link ?? h1.current)?.focus({ preventScroll: true });
  }, []);
  return (
    <main id="main" class={`screen ${cls}`}>
      {up && <div class="top"><a class="back" href={`#/${up}`} onClick={(e) => { e.preventDefault(); goBack(up); }}><Icon name="back" />{NAMES[up] ?? 'Back'}</a>{action}</div>}
      {before && <div id="before">{before}</div>}
      <h1 ref={h1} tabIndex={-1} aria-describedby={before ? 'before' : undefined}>{title}</h1>
      {children}
    </main>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ComponentChildren; children: ComponentChildren }) {
  return <section><div class="sec"><h2>{title}</h2>{aside && <p class="soft">{aside}</p>}</div>{children}</section>;
}

/** An amount in euros. `onChange` gives cents, or null while the text is not an amount. An empty field is zero. */
export function MoneyField({ label, hint, value, onChange, error }: {
  label: string; hint?: string; value: number | null; onChange: (cents: number | null) => void; error?: string;
}) {
  const id = useId(), [text, setText] = useState(() => toField(value ?? 0));
  const wrong = error ?? (text.trim() && toCents(text) === null ? 'Write an amount like 12 or 12.50.' : '');
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <div class="money"><span aria-hidden="true">€</span>
        <input id={id} inputMode="decimal" autocomplete="off" value={text} placeholder="0" aria-invalid={!!wrong} aria-describedby={`${id}h`}
          onInput={(e) => { const t = e.currentTarget.value; setText(t); onChange(t.trim() ? toCents(t) : 0); }} /></div>
      <p id={`${id}h`} class={wrong ? 'no' : 'soft'}>{wrong || hint}</p>
    </div>
  );
}

/** `alone`: outside a form, Enter closes the keyboard. `next`: Enter goes to the next field. `focus`: takes the focus when it appears. */
export function TextField({ label, value, onChange, error, long, alone, next, focus }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; long?: boolean; alone?: boolean; next?: boolean; focus?: boolean;
}) {
  const id = useId();
  useEffect(() => { if (focus) document.getElementById(id)?.focus(); }, []);
  const shared = {
    id, value, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}h` : undefined,
    onInput: (e: { currentTarget: { value: string } }) => onChange(e.currentTarget.value),
  };
  return (
    <div class="field">
      <label for={id}>{label}</label>
      {long ? <textarea rows={3} {...shared} /> : <input type="text" autocomplete="off" enterKeyHint={alone ? 'done' : next ? 'next' : undefined}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.isComposing) return;
          if (alone) e.currentTarget.blur();
          if (next) { e.preventDefault(); e.currentTarget.closest('.field')?.nextElementSibling?.querySelector('input')?.focus(); }
        }} {...shared} />}
      {error && <p id={`${id}h`} class="no">{error}</p>}
    </div>
  );
}

/** One choice among a few, as real radio buttons. */
export function Choice<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; text: string }[]; value: T; onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset class="pick">
      <legend>{label}</legend>
      {options.map((o) => (
        <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} /><span>{o.text}</span></label>
      ))}
    </fieldset>
  );
}

export function Confirm({ title, text, action, onYes, onClose }: {
  title: string; text: string; action: string; onYes: () => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby="dlg-t" aria-describedby="dlg-d" onClose={onClose}>
      <h2 id="dlg-t">{title}</h2>
      <p id="dlg-d" class="soft">{text}</p>
      <div class="two">
        <button class="btn line" onClick={() => ref.current?.close()}>Cancel</button>
        <button class="btn" onClick={() => { ref.current?.close(); onYes(); }}>{action}</button>
      </div>
    </dialog>
  );
}

// A message sent before the host is ready waits for it.
let early = '';
let show: (text: string) => void = (text) => { early = text; };
export const toast = (text: string): void => show(text);
export function ToastHost() {
  const [msg, set] = useState({ text: '', id: 0 });
  useEffect(() => {
    show = (text) => set((m) => ({ text, id: m.id + 1 }));
    if (early) show(early);
    early = '';
  }, []);
  useEffect(() => {
    if (!msg.text) return;
    const t = setTimeout(() => show(''), 5000);
    return () => clearTimeout(t);
  }, [msg.id]);
  return <div class="toasts" role="status">{msg.text && <p key={msg.id}>{msg.text}</p>}</div>;
}

/** Always next to the figures it draws, so it is hidden from screen readers. */
export function Bar({ share, over }: { share: number; over?: boolean }) {
  return <span class={`bar ${over ? 'over' : ''}`} aria-hidden="true"><i style={{ width: `${Math.min(1, Math.max(0, share)) * 100}%` }} /></span>;
}

/** An amount sits on the right edge, in line with the rest of the screen. Only rows without one carry an arrow. */
export function LinkRow({ to, title, detail, aside }: { to: string; title: string; detail?: ComponentChildren; aside?: string }) {
  return (
    <li><a class="row" href={`#/${to}`}>
      <span><b>{title}</b>{detail && <small>{detail}</small>}</span>
      {aside ? <b class="end">{aside}</b> : <Icon name="chevron" size={18} />}
    </a></li>
  );
}
