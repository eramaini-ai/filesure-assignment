import { describe, expect, it } from 'vitest';
import {
  formatCompactAxis,
  formatCurrency,
  formatDateDisplay,
  formatNumberIn,
  formatPct,
} from '../../src/engine/formatters';
import {
  convertToInr,
  deriveIndianFy,
  normalizeFyString,
  normalizeUnit,
  parseFilingIdSequence,
  parseFlexibleDate,
} from '../../src/engine/normalizeFilings';

describe('Date, FY, and Monetary Normalizers', () => {
  it('parses ISO, single/double-digit DD/MM/YYYY, DD-MM-YYYY, ISO timestamps, and leap years', () => {
    expect(parseFlexibleDate('2019-10-29')).toEqual({ iso: '2019-10-29', format: 'ISO' });
    expect(parseFlexibleDate('29/10/2019')).toEqual({ iso: '2019-10-29', format: 'DD/MM/YYYY' });
    expect(parseFlexibleDate('1/4/2020')).toEqual({ iso: '2020-04-01', format: 'DD/MM/YYYY' });
    expect(parseFlexibleDate('02-12-2020')).toEqual({ iso: '2020-12-02', format: 'DD-MM-YYYY' });
    expect(parseFlexibleDate('2020-12-02T09:15:00Z')).toEqual({
      iso: '2020-12-02',
      format: 'ISO_TIMESTAMP',
    });
    expect(parseFlexibleDate('2020-02-29')).toEqual({ iso: '2020-02-29', format: 'ISO' });

    // Reject impossible dates and out-of-range years
    expect(parseFlexibleDate('2021-02-29')).toBeNull();
    expect(parseFlexibleDate('2021-02-30')).toBeNull();
    expect(parseFlexibleDate('31/02/2021')).toBeNull();
    expect(parseFlexibleDate('1899-12-31')).toBeNull();
    expect(parseFlexibleDate('2101-01-01')).toBeNull();
    expect(parseFlexibleDate('')).toBeNull();
    expect(parseFlexibleDate(null)).toBeNull();
  });

  it('maps Indian Financial Years (Apr-Mar) including century rollovers', () => {
    expect(deriveIndianFy('2016-07-11')).toBe('2016-17');
    expect(deriveIndianFy('2019-02-15')).toBe('2018-19');
    expect(deriveIndianFy('2019-04-01')).toBe('2019-20');
    expect(deriveIndianFy('2020-03-31')).toBe('2019-20');
    expect(deriveIndianFy('1999-06-01')).toBe('1999-00');
    expect(normalizeFyString('2021-2022')).toBe('2021-22');
    expect(normalizeFyString('2099-00')).toBe('2099-00');
    expect(normalizeFyString('2021-24')).toBeNull();
    expect(normalizeFyString(2021)).toBeNull();
  });

  it('converts INR, Lakhs, and Crores without IEEE 754 float drift', () => {
    expect(convertToInr(412.9, 'lakhs')).toBe(41_290_000);
    expect(convertToInr(6.38, 'crores')).toBe(63_800_000);
    expect(normalizeUnit('Lakhs ')).toBe('lakhs');
    expect(normalizeUnit('INR')).toBe('rupees');
    expect(normalizeUnit('rs')).toBe('rupees');
    expect(normalizeUnit('Crore')).toBe('crores');
    expect(normalizeUnit('billions')).toBeNull();
    expect(parseFilingIdSequence('S1190')).toBe(1190);
    expect(parseFilingIdSequence('ABC')).toBeNull();
  });

  it('formats currency, compact axes, percentages, and dates across all modes & null boundaries', () => {
    expect(formatCurrency(null, 'auto')).toBe('—');
    expect(formatCurrency(undefined, 'auto')).toBe('—');
    expect(formatCurrency(Number.NaN, 'auto')).toBe('—');
    expect(formatCurrency(99_999, 'auto')).toBe('₹99,999');
    expect(formatCurrency(100_000, 'auto')).toBe('₹1.00 L');
    expect(formatCurrency(10_000_000, 'auto')).toBe('₹1.00 Cr');
    expect(formatCurrency(112_460_000, 'auto')).toBe('₹11.25 Cr');
    expect(formatCurrency(112_460_000, 'crores')).toBe('₹11.25 Cr');
    expect(formatCurrency(41_290_000, 'lakhs')).toBe('₹412.90 L');
    expect(formatCurrency(-310_000, 'auto')).toBe('-₹3.10 L');
    expect(formatCurrency(-310_000, 'inr')).toBe('-₹3,10,000');

    expect(formatCompactAxis(0, 'auto')).toBe('₹0');
    expect(formatCompactAxis(63_800_000, 'auto')).toBe('₹6.4Cr');
    expect(formatCompactAxis(4_100_000, 'lakhs')).toBe('₹41L');
    expect(formatCompactAxis(50_000, 'inr')).toBe('₹50k');

    expect(formatPct(null)).toBe('—');
    expect(formatPct(12.34)).toBe('+12.3%');
    expect(formatPct(-9.81)).toBe('-9.8%');
    expect(formatPct(12.34, false)).toBe('12.3%');
    expect(formatNumberIn(150000)).toBe('1,50,000');
    expect(formatNumberIn(null)).toBe('—');
    expect(formatDateDisplay('2016-07-11')).toBe('11 Jul 2016');
    expect(formatDateDisplay('bad-date')).toBe('bad-date');
  });
});
