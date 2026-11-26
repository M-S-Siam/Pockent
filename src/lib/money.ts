/**
 * Integer-only monetary helpers.
 * All values are stored in integer paisa (1 BDT = 100 paisa) to avoid floating-point drift.
 */

const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function getCurrencySymbol(currency = 'BDT'): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

/**
 * Parses a decimal string or number (e.g. "480.50" or "5000") into integer paisa
 * using string splitting so floating-point arithmetic is never used.
 */
export function parseAmountToPaisa(input: string): number {
  const cleaned = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error('Please enter a valid positive amount (up to 2 decimal places).');
  }
  const [wholePart, fracPart = ''] = cleaned.split('.');
  const whole = Number.parseInt(wholePart, 10);
  const frac = Number.parseInt(fracPart.padEnd(2, '0'), 10);
  return whole * 100 + frac;
}

export function formatMoney(paisa: number, currency = 'BDT'): string {
  const symbol = getCurrencySymbol(currency);
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paisa));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;

  const formattedWhole = whole.toLocaleString('en-US');
  if (frac === 0) {
    return `${sign}${symbol}${formattedWhole}`;
  }
  return `${sign}${symbol}${formattedWhole}.${String(frac).padStart(2, '0')}`;
}
