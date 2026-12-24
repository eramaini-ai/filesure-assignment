import { describe, expect, it } from 'vitest';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('Anomaly Detection Rules', () => {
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

  it('recognizes a properly ordered loan registration and repayment as repaid', () => {
    const analysis = analyzeCompanyFilings({
      company: 'Clean Debt Co',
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
      ],
    });

    expect(analysis.loans).toHaveLength(1);
    expect(analysis.loans[0].status).toBe('repaid');
    expect(analysis.kpis.debtHasConflict).toBe(false);
    expect(analysis.kpis.debtExposureInr).toBe(0);
  });
});
