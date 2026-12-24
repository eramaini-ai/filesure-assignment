import type { DateFormatDetected, RawUnit } from './types';

export interface ParsedDateResult {
  iso: string;
  format: DateFormatDetected;
}

const UNIT_MULTIPLIER: Record<RawUnit, number> = {
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Parses ISO (YYYY-MM-DD), DD/MM/YYYY, DD-MM-YYYY, or ISO timestamps into canonical YYYY-MM-DD.
 * Rejects impossible calendar dates (e.g. 2021-02-30).
 */
export function parseFlexibleDate(raw: unknown): ParsedDateResult | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. YYYY-MM-DD
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return { iso: `${y}-${pad2(m)}-${pad2(d)}`, format: 'ISO' };
  }

  // 2. DD/MM/YYYY
  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (match) {
    const d = Number(match[1]);
    const m = Number(match[2]);
    const y = Number(match[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return { iso: `${y}-${pad2(m)}-${pad2(d)}`, format: 'DD/MM/YYYY' };
  }

  // 3. DD-MM-YYYY
  match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(trimmed);
  if (match) {
    const d = Number(match[1]);
    const m = Number(match[2]);
    const y = Number(match[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return { iso: `${y}-${pad2(m)}-${pad2(d)}`, format: 'DD-MM-YYYY' };
  }

  // 4. ISO timestamp e.g. 2020-12-02T10:30:00Z
  match = /^(\d{4})-(\d{2})-(\d{2})T.+$/.exec(trimmed);
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (!isValidCalendarDate(y, m, d)) return null;
    return { iso: `${y}-${pad2(m)}-${pad2(d)}`, format: 'ISO_TIMESTAMP' };
  }

  return null;
}

/**
 * Derives the Indian Financial Year (Apr 1 - Mar 31) from an ISO YYYY-MM-DD date.
 */
export function deriveIndianFy(isoDate: string): string {
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  const startYear = month >= 4 ? year : year - 1;
  return formatFyFromStartYear(startYear);
}

export function formatFyFromStartYear(startYear: number): string {
  const endTwo = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endTwo}`;
}

export function parseFyStartYear(fy: string): number | null {
  const match = /^(\d{4})-(\d{2}|\d{4})$/.exec(fy.trim());
  if (!match) return null;
  const startYear = Number(match[1]);
  const endRaw = match[2];
  const expectedTwo = (startYear + 1) % 100;
  if (endRaw.length === 2) {
    if (Number(endRaw) !== expectedTwo) return null;
  } else {
    if (Number(endRaw) !== startYear + 1) return null;
  }
  return startYear;
}

/**
 * Normalizes FY strings such as "2016-17" or "2016-2017" to canonical "2016-17".
 */
export function normalizeFyString(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const startYear = parseFyStartYear(raw);
  if (startYear === null) return null;
  return formatFyFromStartYear(startYear);
}

export function normalizeUnit(raw: unknown): RawUnit | null {
  if (typeof raw !== 'string') return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'rupees' || lower === 'inr' || lower === 'rs') return 'rupees';
  if (lower === 'lakhs' || lower === 'lakh') return 'lakhs';
  if (lower === 'crores' || lower === 'crore') return 'crores';
  return null;
}

export function convertToInr(value: number, unit: RawUnit): number {
  // Round to nearest rupee to avoid IEEE 754 floating noise like 412.9 * 100000 = 41290000.00000001
  return Math.round(value * UNIT_MULTIPLIER[unit]);
}

/**
 * Extracts trailing integer from filing IDs like "S1190" -> 1190 for sequence auditing.
 */
export function parseFilingIdSequence(id: string): number | null {
  const match = /(\d+)$/.exec(id.trim());
  return match ? Number(match[1]) : null;
}
