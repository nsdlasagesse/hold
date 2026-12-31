/** Small hooks: the current time, today, and the page address. */
import { useEffect, useState } from 'preact/hooks';
import { toDay } from './date';
import { arrive, currentPath } from './nav';

/** The time, refreshed twice a minute and at once when the app comes back. */
export function useNow(): number {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const tick = () => set(Date.now());
    document.addEventListener('visibilitychange', tick);
    const timer = setInterval(tick, 30_000);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}
export const useToday = (): string => toDay(useNow());

export function useRoute(): string[] {
  const [route, set] = useState(currentPath);
  useEffect(() => {
    const sync = () => set(arrive());
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  return route.split('/');
}
