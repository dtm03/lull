const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: '\u20ac',
  USD: '$',
  GBP: '\u00a3',
  JPY: '\u00a5',
  CHF: 'CHF ',
};

/**
 * Ticket times are stored as the wall-clock time printed on the ticket, normalised to UTC, so
 * they are always read back with the UTC getters. That way a 14:35 departure shows as 14:35
 * wherever the phone happens to be.
 */
function parts(iso: string) {
  const date = new Date(iso);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
    weekday: date.getUTCDay(),
    hours: date.getUTCHours(),
    minutes: date.getUTCMinutes(),
    valid: !Number.isNaN(date.getTime()),
  };
}

/** A plain `yyyy-MM-dd` from the API, with no time component to misread. */
function dateOnlyParts(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month: month - 1, day };
}

export function formatDay(iso: string): string {
  const { weekday, day, month, valid } = parts(iso);
  return valid ? `${WEEKDAYS[weekday]} ${day} ${MONTHS[month]}` : '';
}

export function formatTime(iso: string): string {
  const { hours, minutes, valid } = parts(iso);
  return valid ? `${pad(hours)}:${pad(minutes)}` : '';
}

export function dayKey(iso: string): string {
  const { year, month, day } = parts(iso);
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function formatDateOnly(value: string): string {
  const { day, month, year } = dateOnlyParts(value);
  return `${day} ${MONTHS[month]} ${year}`;
}

export function formatDateRange(start?: string, end?: string): string {
  if (!start && !end) {
    return 'No dates yet';
  }
  if (start && !end) {
    return `From ${formatDateOnly(start)}`;
  }
  if (!start && end) {
    return `Until ${formatDateOnly(end!)}`;
  }

  const from = dateOnlyParts(start!);
  const to = dateOnlyParts(end!);
  if (from.year === to.year && from.month === to.month) {
    return `${from.day}\u2013${to.day} ${MONTHS[to.month]} ${to.year}`;
  }
  if (from.year === to.year) {
    return `${from.day} ${MONTHS[from.month]} \u2013 ${to.day} ${MONTHS[to.month]} ${to.year}`;
  }
  return `${formatDateOnly(start!)} \u2013 ${formatDateOnly(end!)}`;
}

export function formatMoney(amount?: number, currency?: string): string | null {
  if (amount === undefined || amount === null) {
    return null;
  }
  const code = currency ?? 'EUR';
  const symbol = CURRENCY_SYMBOLS[code];
  const value = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return symbol ? `${symbol}${value}` : `${value} ${code}`;
}

export function nightsBetween(start?: string, end?: string): number | null {
  if (!start || !end) {
    return null;
  }
  const diff = new Date(end).getTime() - new Date(start).getTime();
  return diff <= 0 ? null : Math.round(diff / 86_400_000);
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Turns a two-letter country code into its flag, which renders on both platforms. */
export function countryFlag(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) {
    return '\u{1F3F3}';
  }
  const base = 0x1f1e6;
  const upper = countryCode.toUpperCase();
  return (
    String.fromCodePoint(base + upper.charCodeAt(0) - 65) +
    String.fromCodePoint(base + upper.charCodeAt(1) - 65)
  );
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}
