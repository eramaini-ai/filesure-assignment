import { describe, expect, it } from 'vitest';
import { ingestDataset } from '../../src/engine/ingestDataset';
import { resolveRecords } from '../../src/engine/resolveRecords';

describe('resolveRecords — Deduplication & Revision Precedence', () => {
  it('deduplicates identical triple records and prefers ISO date format as canonical', () => {
    const ingested = ingestDataset({
      company: 'Dedupe Co',
      filings: [
        {
          id: 'D101',
          form: 'Accounts',
          filed: '29/10/2021',
          financial_year: '2020-21',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'D101',
          form: 'Accounts',
          filed: '2021-10-29',
          financial_year: '2020-21',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'D101',
          form: 'Accounts',
          filed: '29-10-2021',
          financial_year: '2020-21',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
      ],
    });

    const resolved = resolveRecords(ingested.filings);
    expect(resolved.duplicateGroups).toHaveLength(1);
    expect(resolved.duplicateGroups[0].isConflicting).toBe(false);
    expect(resolved.duplicateGroups[0].kept.dateFormatDetected).toBe('ISO');
    expect(resolved.duplicateGroups[0].duplicates).toHaveLength(2);
    expect(resolved.canonicalRecords).toHaveLength(1);
    expect(resolved.allRecords.filter((r) => r.status === 'deduplicated')).toHaveLength(2);
  });

  it('flags conflicting payloads sharing the same ID without dropping either', () => {
    const ingested = ingestDataset({
      company: 'Conflict Co',
      filings: [
        {
          id: 'C100',
          form: 'Accounts',
          filed: '2022-10-20',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 150,
          profit: 12,
        },
        {
          id: 'C100',
          form: 'Accounts',
          filed: '2022-10-20',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 190,
          profit: 15,
        },
      ],
    });

    const resolved = resolveRecords(ingested.filings);
    expect(resolved.duplicateGroups[0].isConflicting).toBe(true);
    expect(resolved.canonicalRecords).toHaveLength(2);
    expect(resolved.canonicalRecords.every((r) => r.status === 'flagged')).toBe(true);
  });

  it('selects Revised Accounts regardless of array order and handles multi-revision chains', () => {
    const ingested = ingestDataset({
      company: 'Revision Chain Co',
      filings: [
        {
          id: 'R3',
          form: 'Accounts',
          filed: '2023-01-15',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 420,
          profit: 28,
          note: 'Revised',
        },
        {
          id: 'R1',
          form: 'Accounts',
          filed: '2022-10-20',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 400,
          profit: 30,
        },
        {
          id: 'R2',
          form: 'Accounts',
          filed: '2022-11-20',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 410,
          profit: 29,
        },
      ],
    });

    const resolved = resolveRecords(ingested.filings);
    expect(resolved.revisionGroups).toHaveLength(1);
    const rev = resolved.revisionGroups[0];
    expect(rev.canonical.id).toBe('R3');
    expect(rev.superseded.map((s) => s.id)).toEqual(['R1', 'R2']);
    expect(rev.revenueDeltaInr).toBe(1_000_000); // 420L - 410L
    expect(rev.profitDeltaInr).toBe(-100_000); // 28L - 29L
  });

  it('selects the latest filedDate when multiple unmarked Accounts exist for one FY', () => {
    const ingested = ingestDataset({
      company: 'Unmarked Restate Co',
      filings: [
        {
          id: 'U1',
          form: 'Accounts',
          filed: '2022-10-15',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 200,
          profit: 20,
        },
        {
          id: 'U2',
          form: 'Accounts',
          filed: '2022-12-01',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: 215,
          profit: 19,
        },
      ],
    });

    const resolved = resolveRecords(ingested.filings);
    expect(resolved.revisionGroups[0].canonical.id).toBe('U2');
    expect(resolved.revisionGroups[0].superseded[0].id).toBe('U1');
  });
});
