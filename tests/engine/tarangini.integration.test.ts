import { describe, expect, it } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('Tarangini Packaging Private Limited — Full Dataset Integration', () => {
  const analysis = analyzeCompanyFilings(filingsData);

  it('parses all 19 records and reconciles counts cleanly', () => {
    expect(analysis.datasetStatus).toBe('ok');
    expect(analysis.companyName).toBe('Tarangini Packaging Private Limited');
    expect(analysis.datasetNote).toBe('This company and every figure are made up.');
    expect(analysis.stats.rawCount).toBe(19);
    expect(analysis.stats.validCount).toBe(19);
    expect(analysis.stats.quarantinedCount).toBe(0);
    expect(analysis.stats.deduplicatedCount).toBe(1); // S1081 duplicate
    expect(analysis.stats.supersededCount).toBe(1); // S1166 superseded by S1171
    expect(analysis.stats.canonicalCount).toBe(17); // 19 - 1 dup - 1 superseded
    expect(analysis.stats.missingAccountsYears).toBe(1); // 2020-21
    expect(analysis.stats.missingAnnualReturnYears).toBe(6);
  });

  it('normalizes financial years accurately into canonical INR and margins', () => {
    const byFy = new Map(analysis.financialYears.map((f) => [f.fy, f]));
    expect(analysis.financialYears).toHaveLength(9); // 2016-17 through 2024-25

    expect(byFy.get('2016-17')?.revenueInr).toBe(1_840_000);
    expect(byFy.get('2016-17')?.profitInr).toBe(-310_000);
    expect(byFy.get('2016-17')?.marginPct).toBeCloseTo(-16.85, 2);

    expect(byFy.get('2017-18')?.revenueInr).toBe(9_640_000);
    expect(byFy.get('2017-18')?.profitInr).toBe(410_000);

    // S1081 deduplicated: never double-counted
    expect(byFy.get('2018-19')?.revenueInr).toBe(21_470_000);
    expect(byFy.get('2018-19')?.profitInr).toBe(1_820_000);

    expect(byFy.get('2019-20')?.revenueInr).toBe(19_830_000);
    expect(byFy.get('2019-20')?.profitInr).toBe(-2_260_000);

    // 2020-21 strictly missing (never interpolated)
    expect(byFy.get('2020-21')?.status).toBe('missing');
    expect(byFy.get('2020-21')?.revenueInr).toBeNull();
    expect(byFy.get('2020-21')?.profitInr).toBeNull();

    // 2021-22 revised S1171 selected over S1166
    const fy2122 = byFy.get('2021-22')!;
    expect(fy2122.canonicalFiling?.id).toBe('S1171');
    expect(fy2122.supersededFilings.map((s) => s.id)).toEqual(['S1166']);
    expect(fy2122.revenueInr).toBe(41_290_000);
    expect(fy2122.profitInr).toBe(2_980_000);
    expect(fy2122.yoyRevenuePct).toBeNull(); // Previous FY 2020-21 missing

    // 2022-23 crores -> INR
    expect(byFy.get('2022-23')?.revenueInr).toBe(63_800_000);
    expect(byFy.get('2022-23')?.profitInr).toBe(5_400_000);
    expect(byFy.get('2022-23')?.shareholders).toBe(5);

    // 2023-24 literal kept + flagged with suspected crores preview
    const fy2324 = byFy.get('2023-24')!;
    expect(fy2324.status).toBe('flagged');
    expect(fy2324.revenueInr).toBe(891_000);
    expect(fy2324.profitInr).toBe(77_000);
    expect(fy2324.suspectedUnitCorrected?.revenueInr).toBe(89_100_000);
    expect(fy2324.suspectedUnitCorrected?.profitInr).toBe(7_700_000);
    expect(fy2324.suspectedUnitCorrected?.yoyRevenuePct).toBeCloseTo(39.66, 1);

    // 2024-25
    expect(byFy.get('2024-25')?.revenueInr).toBe(112_460_000);
    expect(byFy.get('2024-25')?.profitInr).toBe(10_230_000);
    expect(byFy.get('2024-25')?.marginPct).toBeCloseTo(9.1, 1);
  });

  it('reconstructs board composition, capital, timeline, narrative phases, and loan conflict', () => {
    expect(analysis.incorporationDate).toBe('2016-07-11');
    expect(analysis.initialCapitalInr).toBe(100_000);
    expect(analysis.totalSharesAllotted).toBe(15_000);
    expect(analysis.kpis.totalRaisedInr).toBe(4_500_000);
    expect(analysis.kpis.totalEquityCapitalInr).toBe(4_600_000);
    expect(analysis.inferredDirectors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(analysis.directorHistory).toHaveLength(4);

    expect(analysis.loans).toHaveLength(1);
    expect(analysis.loans[0].status).toBe('chronology_conflict');
    expect(analysis.loans[0].lender).toBe('Sample Bank');
    expect(analysis.loans[0].amountInr).toBe(12_000_000);

    expect(analysis.timeline).toHaveLength(9);
    expect(analysis.narrativePhases).toHaveLength(4);
    expect(analysis.timeline.find((t) => t.fy === '2020-21')?.isMissingAccounts).toBe(true);
  });

  it('classifies anomalies across all four verification tiers', () => {
    const categories = new Set(analysis.anomalies.map((a) => a.category));
    expect(categories.has('data_error')).toBe(true);
    expect(categories.has('legitimate_revision')).toBe(true);
    expect(categories.has('unusual_valid')).toBe(true);
    expect(categories.has('human_verification')).toBe(true);
  });
});
