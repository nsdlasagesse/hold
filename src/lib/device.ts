/** The backup file, and what the phone says about itself. */
import { toDay } from './date';
import { flush, getState } from './store';

const KEY = 'hold-backup-day';

/** Opened from its icon, not in a browser tab. The two do not share their data. */
export const isInstalled = (): boolean =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** How to install, in the words of the phone in hand. The browsers inside social apps cannot do it. */
export function installSteps(ua = navigator.userAgent): string {
  const android = /Android/.test(ua);
  if (/Instagram|FBAN|FBAV|TikTok|musical_ly|LinkedInApp|Snapchat/.test(ua)) return `Open this page in ${android ? 'Chrome' : 'Safari'} first, then add Hold to your home screen.`;
  return android ? 'Open the browser menu, then Add to Home screen.' : 'Tap Share, then Add to Home Screen.';
}

export function lastBackup(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/** In a phone's browser tab: the browser may erase everything after a week without a visit. */
export const inPhoneTab = (): boolean => !isInstalled() && matchMedia('(pointer: coarse)').matches;

let sharing = false;
/** True once the file has really left the app. `raw` exports unreadable data as it is. */
export async function exportBackup(raw?: string): Promise<boolean> {
  if (sharing) return false;
  flush();
  const name = `hold-${raw === undefined ? 'backup' : 'damaged'}-${toDay()}.json`;
  const file = new File([raw ?? JSON.stringify(getState())], name, { type: 'application/json' });
  const done = () => { if (raw === undefined) try { localStorage.setItem(KEY, toDay()); } catch { /* the file matters, not its date */ } return true; };
  // An installed iPhone app cannot download: its share sheet offers "Save to Files".
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    sharing = true;
    try { await navigator.share({ files: [file] }); return done(); } catch { return false; } finally { sharing = false; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return done();
}
