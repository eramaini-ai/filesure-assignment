import { describe, expect, it } from 'vitest';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('Anomaly Detection Rules & Edge Boundaries', () => {
  it('flags conflicting payloads sharing the same filing ID without dropping either', () => {
    const analysis = analyzeCompanyFilings({
      company: 'Conflict Co',
      filings: [
        {
          id: 'X1',
          form: 'Accounts',
          filed: '2023-10-20',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'X1',
          form: 'Accounts',
          filed: '2023-10-20',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 250,
          profit: 25,
        },
      ],
    });

    expect(analysis.stats.flaggedCount).toBe(2);
    expect(analysis.stats.deduplicatedCount).toBe(0);
    expect(analysis.anomalies.some((a) => a.id === 'anom-conflicting-dupes')).toBe(true);
  });

  it('recognizes open, repaid, orphan repayment, and multi-loan states accurately', () => {
    const analysis = analyzeCompanyFilings({
      company: 'Multi Debt Co',
      filings: [
        {
          id: 'L1',
          form: 'Loan registered',
          filed: '2020-01-10',
          financial_year: null,
          lender: 'HDFC',
          amount_inr: 5000000,
        },
        {
          id: 'L2',
          form: 'Loan repaid',
          filed: '2023-03-15',
          financial_year: null,
          lender: 'HDFC',
          amount_inr: 5000000,
        },
        {
          id: 'L3',
          form: 'Loan registered',
          filed: '2023-06-01',
          financial_year: null,
          lender: 'SBI',
          amount_inr: 8000000,
        },
        {
          id: 'L4',
          form: 'Loan repaid',
          filed: '2024-02-10',
          financial_year: null,
          lender: 'ICICI',
          amount_inr: 2500000,
        },
      ],
    });

    expect(analysis.loans).toHaveLength(3);
    expect(analysis.loans.find((l) => l.lender === 'HDFC')?.status).toBe('repaid');
    expect(analysis.loans.find((l) => l.lender === 'SBI')?.status).toBe('open');
    expect(analysis.loans.find((l) => l.lender === 'ICICI')?.status).toBe('orphan_repayment');
    expect(analysis.kpis.debtHasConflict).toBe(false);
    expect(analysis.kpis.debtExposureInr).toBe(8_000_000);
  });

  it('does NOT falsely flag a genuine business collapse without unit mismatch as a unit error', () => {
    const analysis = analyzeCompanyFilings({
      company: 'True Distress Co',
      filings: [
        {
          id: 'T1',
          form: 'Accounts',
          filed: '2022-10-20',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 500,
          profit: 50,
        },
        {
          id: 'T2',
          form: 'Accounts',
          filed: '2023-10-20',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 80, // -84% drop
          profit: -35, // deep negative margin (-43.75% vs +10%)
        },
        {
          id: 'T3',
          form: 'Accounts',
          filed: '2024-10-20',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 90, // no 5x rebound
          profit: -10,
        },
      ],
    });

    const fy2223 = analysis.financialYears.find((f) => f.fy === '2022-23')!;
    expect(fy2223.status).toBe('reported');
    expect(fy2223.suspectedUnitCorrected).toBeUndefined();
    expect(analysis.anomalies.some((a) => a.id === 'anom-loss-swing-2022-23')).toBe(true);
  });

  it('handles zero-revenue prior year without Infinity YoY and caps >100-year spans safely', () => {
    const analysis = analyzeCompanyFilings({
      company: 'Wide Span Co',
      filings: [
        {
          id: 'W1',
          form: 'Accounts',
          filed: '1905-10-15',
          financial_year: '1904-05',
          unit: 'rupees',
          revenue: 0,
          profit: 0,
        },
        {
          id: 'W2',
          form: 'Accounts',
          filed: '1906-10-15',
          financial_year: '1905-06',
          unit: 'rupees',
          revenue: 100000,
          profit: 5000,
        },
        {
          id: 'W3',
          form: 'Accounts',
          filed: '2025-10-15',
          financial_year: '2024-25',
          unit: 'lakhs',
          revenue: 250,
          profit: 20,
        },
      ],
    });

    expect(analysis.financialYears).toHaveLength(3); // capped rather than expanding 121 years
    expect(analysis.financialYears[1].yoyRevenuePct).toBeNull(); // avoids division by 0
    expect(analysis.anomalies.some((a) => a.id === 'anom-huge-fy-span')).toBe(true);
  });
});
