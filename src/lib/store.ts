/** The single source of truth: loaded from the phone, saved after each change. */
import { useEffect, useState } from 'preact/hooks';
import { emptyState, parseState } from './schema';
import type { State } from './types';

const KEY = 'hold';
const DAMAGED = 'hold-damaged';

/** Unreadable data with no safe copy. Nothing is saved over it until the owner lets it go. */
let locked: string | null = null;
let state: State = load();
let saveFailed = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): State {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return emptyState(); }
  if (!raw) return emptyState();
  const parsed = parseState(raw);
  if (parsed) return parsed;
  // Never overwrite data we could not read: keep a copy aside.
  try {
    const old = localStorage.getItem(DAMAGED);
    if (old === null) localStorage.setItem(DAMAGED, raw);
    else if (old !== raw) locked = raw;
  } catch { locked = raw; }
  return emptyState();
}

/** Data we could not read, kept until the owner lets it go. */
export function damagedCopy(): string | null {
  if (locked !== null) return locked;
  try { return localStorage.getItem(DAMAGED); } catch { return null; }
}
export const savingLocked = (): boolean => locked !== null;
export function dropDamaged(): void {
  if (locked === null) { localStorage.removeItem(DAMAGED); return; }
  locked = null;
  replace(state);
}

export function flush(): void {
  if (timer === undefined) return;
  clearTimeout(timer);
  timer = undefined;
  if (locked !== null) return;
  let failed = false;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { failed = true; }
  if (failed !== saveFailed) { saveFailed = failed; emit(); }
}

export const getState = (): State => state;

/** Change a copy, then publish it: `update((s) => { s.fundTarget = 0; })`. */
export function update(change: (draft: State) => void): void {
  const draft = structuredClone(state);
  change(draft);
  replace(draft);
}

export function replace(next: State): void {
  state = next;
  if (timer === undefined) timer = setTimeout(flush, 150);
  emit();
}

/** What a restore replaced, so it can be undone. */
const BEFORE = 'hold-before-restore';
export function restore(next: State): void {
  try { localStorage.setItem(BEFORE, JSON.stringify(state)); } catch { /* the owner confirmed the restore */ }
  replace(next);
}
export function beforeRestore(): State | null {
  try { return parseState(localStorage.getItem(BEFORE) ?? ''); } catch { return null; }
}
export function undoRestore(): void {
  const old = beforeRestore();
  if (!old) return;
  replace(old);
  localStorage.removeItem(BEFORE);
}

function useSnapshot<T>(read: () => T): T {
  const [value, set] = useState(read);
  useEffect(() => {
    const sync = () => set(() => read());
    listeners.add(sync);
    sync();
    return () => { listeners.delete(sync); };
  }, []);
  return value;
}
export const useStore = (): State => useSnapshot(getState);
export const useSaveFailed = (): boolean => useSnapshot(() => saveFailed);

export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  // Another tab saved: follow it instead of overwriting it.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    const parsed = parseState(e.newValue);
    if (parsed) { clearTimeout(timer); timer = undefined; state = parsed; emit(); }
  });
}
