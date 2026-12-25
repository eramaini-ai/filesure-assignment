import { describe, expect, it } from 'vitest';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';
import {
  EMPTY_DATASET_JSON,
  generateLargeStressDataset,
  MALFORMED_JSON_TEXT,
  PARTIAL_CORRUPT_JSON,
} from '../../src/engine/presets';

describe('Resilience, Error Handling & Large Dataset Scale', () => {
  it('handles empty inputs gracefully', () => {
    expect(analyzeCompanyFilings('').datasetStatus).toBe('empty');
    expect(analyzeCompanyFilings({}).datasetStatus).toBe('empty');
    expect(analyzeCompanyFilings(EMPTY_DATASET_JSON).datasetStatus).toBe('empty');
    expect(analyzeCompanyFilings(null).datasetStatus).toBe('empty');
  });

  it('handles malformed JSON cleanly without throwing', () => {
    const res = analyzeCompanyFilings(MALFORMED_JSON_TEXT);
    expect(res.datasetStatus).toBe('fatal_error');
    expect(res.fatalError).toMatch(/Malformed JSON/i);

    const badRoot = analyzeCompanyFilings({ company: 'No array', filings: 'invalid' });
    expect(badRoot.datasetStatus).toBe('fatal_error');
  });

  it('quarantines corrupt rows while retaining valid sibling filings', () => {
    const res = analyzeCompanyFilings(PARTIAL_CORRUPT_JSON);
    expect(res.datasetStatus).toBe('ok');
    expect(res.stats.rawCount).toBe(8);
    expect(res.stats.validCount).toBe(5);
    expect(res.stats.quarantinedCount).toBe(3);
    expect(res.quarantinedRecords.map((q) => q.id)).toEqual(['R102', undefined, 'R104']);
    expect(res.anomalies.some((a) => a.id === 'anom-quarantined')).toBe(true);
  });

  it('handles a dataset where 100% of records in filings[] are corrupt without crashing', () => {
    const res = analyzeCompanyFilings({
      company: 'All Broken Co',
      filings: [null, 123, { id: 'X' }, { id: 'Y', form: 'Accounts', filed: 'bad-date' }],
    });
    expect(res.datasetStatus).toBe('ok');
    expect(res.stats.rawCount).toBe(4);
    expect(res.stats.validCount).toBe(0);
    expect(res.stats.quarantinedCount).toBe(4);
    expect(res.kpis.latestRevenueInr).toBeNull();
  });

  it('processes 10,000 filings in < 500ms and 25,000 filings in < 1500ms', () => {
    const stress10k = generateLargeStressDataset(10_000);
    const res10k = analyzeCompanyFilings(stress10k);
    expect(res10k.datasetStatus).toBe('ok');
    expect(res10k.stats.rawCount).toBe(10_000);
    expect(res10k.stats.validCount).toBe(10_000);
    expect(res10k.stats.parseTimeMs).toBeLessThan(500);

    const stress25k = generateLargeStressDataset(25_000);
    const res25k = analyzeCompanyFilings(stress25k);
    expect(res25k.stats.validCount).toBe(25_000);
    expect(res25k.stats.parseTimeMs).toBeLessThan(1500);
  });
});
