/** Amounts in cents: read from a field, written on screen. */

/** "€64", "€12.50", "−€8". Cents show only when there are some. */
export function euro(cents: number): string {
  const n = Math.abs(cents) / 100;
  const digits = cents % 100 === 0 ? 0 : 2;
  return `${cents < 0 ? '−' : ''}€${n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Reads "12", "12.5", "12,50", "€1 200". Null when it is not an amount. */
export function toCents(text: string): number | null {
  const clean = text.replace(/[€\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** The same amount, ready to be edited in a field. */
export const toField = (cents: number): string => (cents === 0 ? '' : cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));
