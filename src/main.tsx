/** Entry point: styles, app, storage protection, offline cache. */
import { render } from 'preact';
import { App } from './app';
import { currentPath } from './lib/nav';
import { flush, getState } from './lib/store';
import './styles/base.css';
import './styles/parts.css';

// iPhone shows the pressed look only on pages that listen to touches.
document.addEventListener('touchstart', () => {}, { passive: true });
render(<App />, document.getElementById('app')!);

// Asks the phone not to clear our data when space runs low.
void navigator.storage?.persist?.();
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // The first install takes over the page too: only a later one is a new version.
  const had = !!navigator.serviceWorker.controller;
  let fresh = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = had; });
  // An iPhone resumes an installed app without reloading it. The reload waits for a screen with nothing half typed.
  const calm = () => getState().plans.length > 0 && ['today', 'waiting', 'budget', 'growth'].includes(currentPath());
  void navigator.serviceWorker.register('./sw.js').then((r) => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (fresh && calm()) { flush(); location.reload(); } else void r.update().catch(() => {});
    });
  }).catch(() => { /* the app still works online */ });
}
