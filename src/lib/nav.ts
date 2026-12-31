/** Moves between screens the way an iPhone does: a real way back, kept scroll, the right slide. */

const path = () => location.hash.replace(/^#\/?/, '') || 'today';
type Swap = 'push' | 'pop' | 'tab';

/** Each history entry carries its position, so a step back is told from a step forward. */
let at = 0;
let paths: (string | null)[] = [], scrolls: number[] = [];
const tabScroll = new Map<string, number>();
const PATHS = 'hold-paths';
let swap: Swap | null = null;
/** A tab waiting for the history to return to its first entry. */
let pending: { id: string; as: Swap } | null = null;
let base: number | null = null;
let gesture = false, landing = 0, left = '';

if (typeof window !== 'undefined') {
  history.scrollRestoration = 'manual';
  if (typeof history.state?.at === 'number') {
    at = history.state.at;
    // After a reload, the pages behind this one are still known.
    try { paths = JSON.parse(sessionStorage.getItem(PATHS) ?? '[]'); } catch { /* start again */ }
  }
  history.replaceState({ at }, '');
  paths[at] = path();
  addEventListener('popstate', (e) => {
    // The phone already drew the edge swipe: a second slide would look broken.
    gesture = e.hasUAVisualTransition === true;
    if (pending) land(typeof e.state?.at === 'number' ? e.state.at : 0);
  });
}

/** Back at the first entry: the tab takes its place. */
function land(entry: number): void {
  const { id, as } = pending!;
  pending = null;
  base = entry;
  swap = as;
  if (path() !== id) location.replace(`#/${id}`);
}

/** Call it once per address change, before drawing the new screen. */
export function arrive(): string {
  const from = paths[at], to = path(), known = history.state?.at;
  // Two events can tell the same move.
  if (known === at && from === to) return to;
  scrolls[at] = scrollY;
  if (from && !from.includes('/')) tabScroll.set(from, scrollY);
  let move: Swap;
  landing = 0;
  left = '';
  if (typeof known === 'number') {
    move = swap ?? (known < at ? 'pop' : 'push');
    landing = scrolls[known] ?? 0;
    if (move === 'pop') left = from ?? '';
    at = known;
  } else {
    move = swap ?? 'push';
    if (swap) at = base ?? at;
    else { at++; paths = paths.slice(0, at); scrolls = scrolls.slice(0, at); }
    history.replaceState({ at }, '');
  }
  if (swap && swap !== 'push') landing = tabScroll.get(to) ?? landing;
  swap = null;
  base = null;
  paths[at] = to;
  try { sessionStorage.setItem(PATHS, JSON.stringify(paths)); } catch { /* only a reload would miss it */ }
  document.documentElement.dataset.nav = gesture ? 'none' : move;
  gesture = false;
  return to;
}
export const currentPath = path;

/** Where the new screen starts, used once: its scroll, and the link that led to the page just left. */
export function takeLanding(): { y: number; from: string } {
  const out = { y: landing, from: left };
  landing = 0;
  left = '';
  return out;
}

/** `replace` swaps the page in the history, so Back never returns to a finished step. */
export function go(to: string, replace = false): void {
  if (to === path()) return;
  if (replace) swapTo(to, 'push'); else location.hash = `/${to}`;
}

function swapTo(to: string, as: Swap): void {
  if (to === path()) return;
  swap = as;
  location.replace(`#/${to}`);
}

/** Returns to a page. Steps back to it when it was visited, so the history stays clean. */
export function goBack(to: string): void {
  const seen = at > 0 ? paths.lastIndexOf(to, at - 1) : -1;
  if (seen >= 0) history.go(seen - at); else swapTo(to, 'pop');
}

/** The page the user came from, when it can be named or is one of `options`. The first option otherwise. */
export function parentOf(options: string[], named: string[] = []): string {
  const before = at > 0 ? paths[at - 1] : null;
  return before && before !== path() && (options.includes(before) || named.includes(before)) ? before : options[0];
}

/**
 * Another tab opens where it was left. The open tab goes to its first screen, then to the top.
 * A tab is always the first entry, as on iPhone: swiping back never jumps to another tab.
 */
export function goTab(id: string, open: boolean): void {
  if (path() === id) {
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  const as = open ? 'pop' : 'tab';
  if (at === 0) { swapTo(id, as); return; }
  const mine = pending = { id, as };
  history.go(-at);
  // The first entry could not be reached: change the page here instead.
  setTimeout(() => { if (pending === mine) { pending = null; swapTo(id, as); } }, 300);
}
