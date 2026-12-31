/** Entry point: styles, app, storage protection, offline cache. */
import { render } from 'preact';
import { App } from './app';
import './styles/base.css';
import './styles/parts.css';

// iPhone shows the pressed look only on pages that listen to touches.
document.addEventListener('touchstart', () => {}, { passive: true });
render(<App />, document.getElementById('app')!);

// Asks the phone not to clear our data when space runs low.
void navigator.storage?.persist?.();
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register('./sw.js').then((r) => {
    // Back in the app: look for a new version, shown at the next opening.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void r.update().catch(() => {}); });
  }).catch(() => { /* the app still works online */ });
}
