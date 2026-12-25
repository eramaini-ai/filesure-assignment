import { describe, expect, it } from 'vitest';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('analyzeCompanyFilings — Story, Board State & Narrative Builder', () => {
  it('handles a newly incorporated company with zero Accounts filings', () => {
    const res = analyzeCompanyFilings({
      company: 'Day One Ventures Pvt Ltd',
      filings: [
        {
          id: 'D1',
          form: 'Incorporation',
          filed: '2024-06-15',
          financial_year: null,
          directors: ['Ananya Sharma', 'Dev Kapoor', 'Ritu Sen'],
          capital_inr: 1000000,
        },
      ],
    });

    expect(res.datasetStatus).toBe('ok');
    expect(res.inferredDirectors).toEqual(['Ananya Sharma', 'Dev Kapoor', 'Ritu Sen']);
    expect(res.kpis.latestRevenueInr).toBeNull();
    expect(res.kpis.reportedAccountsYears).toBe(0);
    expect(res.timeline).toHaveLength(1);
    expect(res.timeline[0].headline).toBe('Incorporation & Initial Operations');
  });

  it('tracks multi-year director joins/exits and propagates board snapshots across eventless years', () => {
    const res = analyzeCompanyFilings({
      company: 'Board Tracker Pvt Ltd',
      filings: [
        {
          id: 'B1',
          form: 'Incorporation',
          filed: '2018-05-01',
          financial_year: null,
          directors: ['Asha Verma', 'Rohan Mehta'],
          capital_inr: 200000,
        },
        {
          id: 'B2',
          form: 'Director joined',
          filed: '2019-07-10',
          financial_year: null,
          name: 'Kabir Gill',
        },
        {
          id: 'B3',
          form: 'Accounts',
          filed: '2021-10-25',
          financial_year: '2020-21',
          unit: 'lakhs',
          revenue: 150,
          profit: -12,
        },
        {
          id: 'B4',
          form: 'Director left',
          filed: '2022-01-14',
          financial_year: null,
          name: 'Rohan Mehta',
        },
        {
          id: 'B5',
          form: 'Share allotment',
          filed: '2021-08-01',
          financial_year: null,
          shares: 1000,
          raised_inr: 1000000,
        },
        {
          id: 'B6',
          form: 'Share allotment',
          filed: '2022-02-01',
          financial_year: null,
          shares: 2000,
          raised_inr: 2500000,
        },
      ],
    });

    expect(res.inferredDirectors).toEqual(['Asha Verma', 'Kabir Gill']);
    expect(res.totalSharesAllotted).toBe(3000);
    expect(res.kpis.totalRaisedInr).toBe(3_500_000);
    expect(res.kpis.totalEquityCapitalInr).toBe(3_700_000);

    // 2020-21 still has all 3 directors; Rohan Mehta left on 2022-01-14 (FY 2021-22)
    const fy2020 = res.timeline.find((t) => t.fy === '2020-21')!;
    expect(fy2020.activeDirectorsAfterYear).toEqual(['Asha Verma', 'Rohan Mehta', 'Kabir Gill']);
    const fy2021 = res.timeline.find((t) => t.fy === '2021-22')!;
    expect(fy2021.activeDirectorsAfterYear).toEqual(['Asha Verma', 'Kabir Gill']);
  });
});
