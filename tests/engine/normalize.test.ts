import { describe, expect, it } from 'vitest';
import { formatCompactAxis, formatCurrency, formatDateDisplay } from '../../src/engine/formatters';
import {
  convertToInr,
  deriveIndianFy,
  normalizeFyString,
  normalizeUnit,
  parseFlexibleDate,
} from '../../src/engine/normalizeFilings';

describe('Date, FY, and Monetary Normalizers', () => {
  it('parses ISO, DD/MM/YYYY, DD-MM-YYYY, and rejects impossible calendar dates', () => {
    expect(parseFlexibleDate('2019-10-29')).toEqual({ iso: '2019-10-29', format: 'ISO' });
    expect(parseFlexibleDate('29/10/2019')).toEqual({ iso: '2019-10-29', format: 'DD/MM/YYYY' });
    expect(parseFlexibleDate('02-12-2020')).toEqual({ iso: '2020-12-02', format: 'DD-MM-YYYY' });
    expect(parseFlexibleDate('2020-12-02T09:15:00Z')).toEqual({
      iso: '2020-12-02',
      format: 'ISO_TIMESTAMP',
    });
    expect(parseFlexibleDate('2021-02-30')).toBeNull();
    expect(parseFlexibleDate('31/02/2021')).toBeNull();
    expect(parseFlexibleDate('')).toBeNull();
  });

  it('maps Indian Financial Years (Apr-Mar) accurately', () => {
    expect(deriveIndianFy('2016-07-11')).toBe('2016-17');
    expect(deriveIndianFy('2019-02-15')).toBe('2018-19');
    expect(deriveIndianFy('2019-04-01')).toBe('2019-20');
    expect(deriveIndianFy('2020-03-31')).toBe('2019-20');
    expect(normalizeFyString('2021-2022')).toBe('2021-22');
    expect(normalizeFyString('2021-24')).toBeNull();
  });

  it('converts and formats INR, Lakhs, and Crores cleanly without float drift', () => {
    expect(convertToInr(412.9, 'lakhs')).toBe(41_290_000);
    expect(convertToInr(6.38, 'crores')).toBe(63_800_000);
    expect(normalizeUnit('Lakhs ')).toBe('lakhs');
    expect(normalizeUnit('billions')).toBeNull();

    expect(formatCurrency(112_460_000, 'auto')).toBe('₹11.25 Cr');
    expect(formatCurrency(41_290_000, 'lakhs')).toBe('₹412.90 L');
    expect(formatCurrency(-310_000, 'auto')).toBe('-₹3.10 L');
    expect(formatCurrency(-310_000, 'inr')).toBe('-₹3,10,000');
    expect(formatCompactAxis(63_800_000, 'auto')).toBe('₹6.4Cr');
    expect(formatDateDisplay('2016-07-11')).toBe('11 Jul 2016');
  });
});
