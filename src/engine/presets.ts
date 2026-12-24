export const EMPTY_DATASET_JSON = JSON.stringify(
  {
    company: 'Empty Test Company Private Limited',
    note: 'Edge-case preset with zero filing records.',
    filings: [],
  },
  null,
  2,
);

export const MALFORMED_JSON_TEXT = `{
  "company": "Broken Payload Manufacturing Pvt Ltd",
  "filings": [
    { "id": "S1001", "form": "Incorporation", "filed": "2020-01-10"
    THIS IS NOT VALID JSON SYNTAX
  ]
}`;

export const PARTIAL_CORRUPT_JSON = JSON.stringify(
  {
    company: 'Resilient Partial Data Industries Pvt Ltd',
    note: 'Contains 5 valid records mixed with 3 malformed/incomplete rows.',
    filings: [
      {
        id: 'R101',
        form: 'Incorporation',
        filed: '2020-05-12',
        financial_year: null,
        directors: ['Asha Verma', 'Rohan Mehta'],
        capital_inr: 500000,
      },
      {
        id: 'R102',
        form: 'Accounts',
        filed: '31/02/2021',
        financial_year: '2020-21',
        unit: 'lakhs',
        revenue: 42.5,
        profit: 3.2,
      },
      {
        id: 'R103',
        form: 'Accounts',
        filed: '2021-10-25',
        financial_year: '2020-21',
        unit: 'lakhs',
        revenue: 55.2,
        profit: 4.8,
      },
      'NOT_AN_OBJECT_ROW',
      {
        id: 'R104',
        form: 'Accounts',
        filed: '2022-10-28',
        financial_year: '2021-22',
        unit: 'gold_bars',
        revenue: 120,
        profit: 12,
      },
      {
        id: 'R105',
        form: 'Accounts',
        filed: '2022-10-29',
        financial_year: '2021-22',
        unit: 'lakhs',
        revenue: 118.4,
        profit: 14.1,
      },
      {
        id: 'R106',
        form: 'Accounts',
        filed: '2023-10-27',
        financial_year: '2022-23',
        unit: 'crores',
        revenue: 2.35,
        profit: 0.28,
      },
      {
        id: 'R107',
        form: 'Annual return',
        filed: '2023-11-26',
        financial_year: '2022-23',
        shareholders: 4,
      },
    ],
  },
  null,
  2,
);

/**
 * Generates an unusually large synthetic MCA filing dataset (default 10,000 records)
 * to validate O(N) ingestion, normalization, and UI pagination/rendering performance.
 */
export function generateLargeStressDataset(recordCount = 10000): {
  company: string;
  note: string;
  filings: Record<string, unknown>[];
} {
  const filings: Record<string, unknown>[] = [
    {
      id: 'STRESS-00001',
      form: 'Incorporation',
      filed: '2001-04-10',
      financial_year: null,
      directors: ['Vikram Sethi', 'Nandini Kulkarni'],
      capital_inr: 1000000,
    },
  ];

  // Generate 24 years of accounts + annual returns + bulk share/director/loan events
  let seq = 2;
  for (let year = 2001; year <= 2024 && filings.length < recordCount; year++) {
    const fy = `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
    const baseRev = 25 + (year - 2001) * 42;
    const baseProf = Number((baseRev * 0.085).toFixed(2));

    filings.push({
      id: `STRESS-${String(seq++).padStart(5, '0')}`,
      form: 'Accounts',
      filed: `${year + 1}-10-28`,
      financial_year: fy,
      unit: year % 5 === 0 ? 'crores' : 'lakhs',
      revenue: year % 5 === 0 ? Number((baseRev / 100).toFixed(2)) : baseRev,
      profit: year % 5 === 0 ? Number((baseProf / 100).toFixed(2)) : baseProf,
    });

    if (filings.length < recordCount) {
      filings.push({
        id: `STRESS-${String(seq++).padStart(5, '0')}`,
        form: 'Annual return',
        filed: `${year + 1}-11-26`,
        financial_year: fy,
        shareholders: 2 + Math.floor((year - 2001) / 4),
      });
    }
  }

  while (filings.length < recordCount) {
    const idx = filings.length;
    const y = 2002 + (idx % 22);
    const m = String(1 + (idx % 12)).padStart(2, '0');
    const d = String(1 + (idx % 28)).padStart(2, '0');
    filings.push({
      id: `STRESS-${String(seq++).padStart(5, '0')}`,
      form: 'Share allotment',
      filed: `${y}-${m}-${d}`,
      financial_year: null,
      shares: 100 + (idx % 50),
      raised_inr: 10000,
    });
  }

  return {
    company: `High-Volume Stress Test Corp (${recordCount.toLocaleString('en-IN')} Filings)`,
    note: 'Synthetic stress-test dataset validating O(N) processing and paginated ledger rendering.',
    filings,
  };
}
