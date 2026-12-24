import type { UnitDisplayMode } from './types';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MONTHS_SHORT = [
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

/**
 * Formats an INR amount according to the selected Indian unit display mode.
 */
export function formatCurrency(
  amountInr: number | null | undefined,
  mode: UnitDisplayMode = 'auto',
): string {
  if (amountInr === null || amountInr === undefined || !Number.isFinite(amountInr)) {
    return '—';
  }

  const sign = amountInr < 0 ? '-' : '';
  const abs = Math.abs(amountInr);

  if (mode === 'inr') {
    const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
    const formatted = hasFraction
      ? inrDecimalFormatter.format(abs)
      : inrFormatter.format(Math.round(abs));
    return `${sign}₹${formatted}`;
  }

  if (mode === 'crores' || (mode === 'auto' && abs >= 1e7)) {
    return `${sign}₹${inrDecimalFormatter.format(abs / 1e7)} Cr`;
  }

  if (mode === 'lakhs' || (mode === 'auto' && abs >= 1e5)) {
    return `${sign}₹${inrDecimalFormatter.format(abs / 1e5)} L`;
  }

  return `${sign}₹${inrFormatter.format(Math.round(abs))}`;
}

/**
 * Compact tick formatter for chart axes so labels never overlap on mobile.
 */
export function formatCompactAxis(
  amountInr: number,
  mode: UnitDisplayMode = 'auto',
): string {
  if (!Number.isFinite(amountInr)) return '';
  const sign = amountInr < 0 ? '-' : '';
  const abs = Math.abs(amountInr);

  if (abs === 0) return '₹0';

  if (mode === 'inr') {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(1)}Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(0)}L`;
    return `${sign}₹${Math.round(abs / 1e3)}k`;
  }

  if (mode === 'crores') {
    return `${sign}₹${(abs / 1e7).toFixed(1)}Cr`;
  }

  if (mode === 'lakhs') {
    return `${sign}₹${(abs / 1e5).toFixed(0)}L`;
  }

  // auto
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(0)}L`;
  return `${sign}₹${Math.round(abs / 1e3)}k`;
}

export function formatNumberIn(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return inrFormatter.format(value);
}

export function formatPct(
  value: number | null | undefined,
  showPlus = true,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const prefix = value > 0 && showPlus ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatDateDisplay(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTHS_SHORT[monthIdx];
  if (!monthName) return isoDate;
  return `${day} ${monthName} ${year}`;
}
