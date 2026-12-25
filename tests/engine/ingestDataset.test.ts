import { describe, expect, it } from 'vitest';
import { ingestDataset } from '../../src/engine/ingestDataset';

describe('ingestDataset — Root Validation, Schema Polymorphism & Quarantine', () => {
  it('handles empty, whitespace, null, undefined, and empty object inputs', () => {
    expect(ingestDataset('').status).toBe('empty');
    expect(ingestDataset('   \n\t ').status).toBe('empty');
    expect(ingestDataset(null).status).toBe('empty');
    expect(ingestDataset(undefined).status).toBe('empty');
    expect(ingestDataset({}).status).toBe('empty');
    expect(ingestDataset({ company: 'Shell Co', filings: [] }).status).toBe('empty');
  });

  it('returns fatal_error for malformed JSON strings and invalid top-level structures', () => {
    const badSyntax = ingestDataset('{"company": "Broken", "filings": [');
    expect(badSyntax.status).toBe('fatal_error');
    expect(badSyntax.fatalError).toMatch(/Malformed JSON/i);

    const primitiveRoot = ingestDataset('42');
    expect(primitiveRoot.status).toBe('fatal_error');

    const missingFilingsKey = ingestDataset({ company: 'No Filings Key' });
    expect(missingFilingsKey.status).toBe('fatal_error');
    expect(missingFilingsKey.fatalError).toMatch(/"filings" array/i);

    const nonArrayFilings = ingestDataset({ company: 'Bad Filings', filings: 'oops' });
    expect(nonArrayFilings.status).toBe('fatal_error');
  });

  it('accepts a direct array of filings without wrapper object', () => {
    const res = ingestDataset([
      {
        id: 'A1',
        form: 'Director joined',
        filed: '2022-05-01',
        financial_year: null,
        name: 'Kiran Bedi',
      },
    ]);
    expect(res.status).toBe('ok');
    expect(res.companyName).toBe('Unnamed Company');
    expect(res.filings).toHaveLength(1);
    expect(res.filings[0].directorName).toBe('Kiran Bedi');
  });

  it('quarantines every invalid record variant while preserving valid sibling records', () => {
    const res = ingestDataset({
      company: 'Quarantine Edge Case Co',
      filings: [
        null,
        'string-row',
        { form: 'Accounts', filed: '2022-10-01' }, // missing id
        { id: 'Q1', filed: '2022-10-01' }, // missing form
        { id: 'Q2', form: 'Accounts', filed: '2021-02-30' }, // impossible calendar date
        { id: 'Q3', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-24' }, // bad FY
        {
          id: 'Q4',
          form: 'Incorporation',
          filed: '2020-01-01',
          directors: [''],
          capital_inr: 100000,
        },
        {
          id: 'Q5',
          form: 'Incorporation',
          filed: '2020-01-01',
          directors: ['Alice'],
          capital_inr: -50,
        },
        {
          id: 'Q6',
          form: 'Accounts',
          filed: '2022-10-15',
          financial_year: null,
          unit: 'lakhs',
          revenue: 10,
          profit: 1,
        },
        {
          id: 'Q7',
          form: 'Accounts',
          filed: '2022-10-15',
          financial_year: '2021-22',
          unit: 'USD',
          revenue: 10,
          profit: 1,
        },
        {
          id: 'Q8',
          form: 'Accounts',
          filed: '2022-10-15',
          financial_year: '2021-22',
          unit: 'lakhs',
          revenue: '100',
          profit: 1,
        },
        {
          id: 'Q9',
          form: 'Annual return',
          filed: '2022-11-15',
          financial_year: '2021-22',
          shareholders: 2.5,
        },
        {
          id: 'Q10',
          form: 'Share allotment',
          filed: '2022-05-01',
          shares: 0,
          raised_inr: 1000,
        },
        {
          id: 'Q11',
          form: 'Loan registered',
          filed: '2022-05-01',
          lender: '',
          amount_inr: 1000,
        },
        {
          id: 'Q12',
          form: 'Loan repaid',
          filed: '2022-05-01',
          lender: 'SBI',
          amount_inr: -10,
        },
        {
          id: 'Q13',
          form: 'Director left',
          filed: '2022-05-01',
          name: '   ',
        },
        // Valid edge cases that MUST survive:
        {
          id: 'V1',
          form: 'Incorporation',
          filed: '2020-04-01',
          directors: ['Alice'],
          capital_inr: 0,
        },
        {
          id: 'V2',
          form: 'Annual return',
          filed: '2021-11-20',
          financial_year: '2020-21',
          shareholders: 0,
        },
        {
          id: 'V3',
          form: 'Share allotment',
          filed: '2021-06-15',
          shares: 500,
          raised_inr: 0, // bonus shares
        },
        {
          id: 'V4',
          form: 'Charge Modification', // unknown form type preserved cleanly
          filed: '2022-08-01',
          financial_year: null,
        },
      ],
    });

    expect(res.status).toBe('ok');
    expect(res.quarantined).toHaveLength(16);
    expect(res.filings).toHaveLength(4);
    expect(res.filings.map((f) => f.id)).toEqual(['V1', 'V2', 'V3', 'V4']);
    expect(res.filings[3].normalizationNotes[0]).toMatch(/Unrecognized form type/);
    expect(Object.isFrozen(res.filings[0].raw)).toBe(true);
  });
});
