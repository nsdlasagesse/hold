/** Line icons. */
const PATHS = {
  today: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  waiting: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9',
  budget: 'M4 6h16v13H4zM4 10h16M15 15h2',
  growth: 'M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.500-5-6-5 0 3 2.500 5 6 5z',
  chevron: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
} as const;

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg class="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={PATHS[name]} /></svg>;
}
