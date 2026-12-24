import {
  convertToInr,
  deriveIndianFy,
  normalizeFyString,
  normalizeUnit,
  parseFlexibleDate,
} from './normalizeFilings';
import type { NormalizedFiling, QuarantinedRecord } from './types';

export interface IngestResult {
  status: 'ok' | 'empty' | 'fatal_error';
  fatalError?: string;
  companyName: string;
  datasetNote?: string;
  rawCount: number;
  filings: NormalizedFiling[];
  quarantined: QuarantinedRecord[];
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

/**
 * Safely ingests raw JSON text or a pre-parsed object, quarantining malformed records
 * without crashing valid sibling records.
 */
export function ingestDataset(input: unknown): IngestResult {
  let parsed: unknown = input;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        status: 'empty',
        companyName: 'Unknown Company',
        rawCount: 0,
        filings: [],
        quarantined: [],
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
      return {
        status: 'fatal_error',
        fatalError: `Malformed JSON input: ${msg}`,
        companyName: 'Unknown Company',
        rawCount: 0,
        filings: [],
        quarantined: [],
      };
    }
  }

  if (parsed === null || parsed === undefined) {
    return {
      status: 'empty',
      companyName: 'Unknown Company',
      rawCount: 0,
      filings: [],
      quarantined: [],
    };
  }

  let companyName = 'Unnamed Company';
  let datasetNote: string | undefined;
  let rawFilings: unknown;

  if (Array.isArray(parsed)) {
    rawFilings = parsed;
  } else if (isPlainObject(parsed)) {
    if (typeof parsed.company === 'string' && parsed.company.trim()) {
      companyName = parsed.company.trim();
    }
    if (typeof parsed.note === 'string' && parsed.note.trim()) {
      datasetNote = parsed.note.trim();
    }
    if (!('filings' in parsed)) {
      if (Object.keys(parsed).length === 0) {
        return {
          status: 'empty',
          companyName,
          datasetNote,
          rawCount: 0,
          filings: [],
          quarantined: [],
        };
      }
      return {
        status: 'fatal_error',
        fatalError: 'JSON object does not contain a "filings" array.',
        companyName,
        datasetNote,
        rawCount: 0,
        filings: [],
        quarantined: [],
      };
    }
    rawFilings = parsed.filings;
  } else {
    return {
      status: 'fatal_error',
      fatalError: 'Root JSON value must be an object containing "filings" or an array of filings.',
      companyName,
      datasetNote,
      rawCount: 0,
      filings: [],
      quarantined: [],
    };
  }

  if (!Array.isArray(rawFilings)) {
    return {
      status: 'fatal_error',
      fatalError: 'Expected "filings" to be an array.',
      companyName,
      datasetNote,
      rawCount: 0,
      filings: [],
      quarantined: [],
    };
  }

  if (rawFilings.length === 0) {
    return {
      status: 'empty',
      companyName,
      datasetNote,
      rawCount: 0,
      filings: [],
      quarantined: [],
    };
  }

  const filings: NormalizedFiling[] = [];
  const quarantined: QuarantinedRecord[] = [];

  for (let idx = 0; idx < rawFilings.length; idx++) {
    const item = rawFilings[idx];
    if (!isPlainObject(item)) {
      quarantined.push({
        index: idx,
        raw: item,
        reason: 'Record is not a JSON object.',
      });
      continue;
    }

    const rawId = typeof item.id === 'string' ? item.id.trim() : '';
    const rawForm = typeof item.form === 'string' ? item.form.trim() : '';
    const idLabel = rawId || undefined;
    const formLabel = rawForm || undefined;

    if (!rawId) {
      quarantined.push({
        index: idx,
        raw: item,
        form: formLabel,
        reason: 'Missing or non-string filing "id".',
      });
      continue;
    }

    if (!rawForm) {
      quarantined.push({
        index: idx,
        raw: item,
        id: idLabel,
        reason: 'Missing or non-string filing "form".',
      });
      continue;
    }

    const parsedDate = parseFlexibleDate(item.filed);
    if (!parsedDate) {
      quarantined.push({
        index: idx,
        raw: item,
        id: idLabel,
        form: formLabel,
        reason: `Unparseable or invalid "filed" date: ${JSON.stringify(item.filed)}`,
      });
      continue;
    }

    const derivedFy = deriveIndianFy(parsedDate.iso);
    let explicitFy: string | null = null;
    if (item.financial_year !== null && item.financial_year !== undefined) {
      explicitFy = normalizeFyString(item.financial_year);
      if (!explicitFy) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: `Invalid "financial_year" format: ${JSON.stringify(item.financial_year)}`,
        });
        continue;
      }
    }

    const normalizationNotes: string[] = [];
    if (parsedDate.format !== 'ISO') {
      normalizationNotes.push(
        `Date normalized from ${parsedDate.format} ("${String(item.filed)}") to ISO ${parsedDate.iso}.`,
      );
    }

    const base: NormalizedFiling = {
      uid: `row-${idx}-${rawId}`,
      sourceIndex: idx,
      id: rawId,
      form: rawForm,
      rawFiled: String(item.filed),
      filedDate: parsedDate.iso,
      dateFormatDetected: parsedDate.format,
      explicitFy,
      derivedFy,
      effectiveFy: explicitFy ?? derivedFy,
      raw: Object.freeze({ ...item }),
      status: 'canonical',
      normalizationNotes,
    };

    const formLower = rawForm.toLowerCase();

    if (formLower === 'incorporation') {
      if (!Array.isArray(item.directors) || item.directors.some((d) => typeof d !== 'string' || !d.trim())) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Incorporation record missing valid "directors" string array.',
        });
        continue;
      }
      if (!isFiniteNumber(item.capital_inr) || item.capital_inr < 0) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Incorporation record has invalid or missing "capital_inr".',
        });
        continue;
      }
      base.directors = item.directors.map((d) => d.trim());
      base.capitalInr = Math.round(item.capital_inr);
    } else if (formLower === 'accounts') {
      if (!explicitFy) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Accounts record is missing required "financial_year".',
        });
        continue;
      }
      const unit = normalizeUnit(item.unit);
      if (!unit) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: `Unsupported or missing monetary "unit": ${JSON.stringify(item.unit)}`,
        });
        continue;
      }
      if (!isFiniteNumber(item.revenue) || !isFiniteNumber(item.profit)) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Accounts record has non-numeric or missing "revenue"/"profit".',
        });
        continue;
      }
      base.unit = unit;
      base.rawRevenue = item.revenue;
      base.rawProfit = item.profit;
      base.revenueInr = convertToInr(item.revenue, unit);
      base.profitInr = convertToInr(item.profit, unit);
      if (typeof item.note === 'string' && item.note.trim()) {
        base.note = item.note.trim();
      }
      if (unit !== 'rupees') {
        normalizationNotes.push(`Scaled monetary figures from "${unit}" to canonical INR.`);
      }
    } else if (formLower === 'annual return') {
      if (!explicitFy) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Annual return record is missing required "financial_year".',
        });
        continue;
      }
      if (!isFiniteNumber(item.shareholders) || item.shareholders < 0 || !Number.isInteger(item.shareholders)) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Annual return record has invalid "shareholders" count.',
        });
        continue;
      }
      base.shareholders = item.shareholders;
    } else if (formLower === 'share allotment') {
      if (!isFiniteNumber(item.shares) || item.shares <= 0 || !isFiniteNumber(item.raised_inr) || item.raised_inr < 0) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: 'Share allotment record has invalid "shares" or "raised_inr".',
        });
        continue;
      }
      base.shares = item.shares;
      base.raisedInr = Math.round(item.raised_inr);
    } else if (formLower === 'loan registered' || formLower === 'loan repaid') {
      if (typeof item.lender !== 'string' || !item.lender.trim()) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: `${rawForm} record missing "lender".`,
        });
        continue;
      }
      if (!isFiniteNumber(item.amount_inr) || item.amount_inr <= 0) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: `${rawForm} record has invalid "amount_inr".`,
        });
        continue;
      }
      base.lender = item.lender.trim();
      base.amountInr = Math.round(item.amount_inr);
    } else if (formLower === 'director left' || formLower === 'director joined') {
      if (typeof item.name !== 'string' || !item.name.trim()) {
        quarantined.push({
          index: idx,
          raw: item,
          id: idLabel,
          form: formLabel,
          reason: `${rawForm} record missing director "name".`,
        });
        continue;
      }
      base.directorName = item.name.trim();
    } else {
      normalizationNotes.push(`Unrecognized form type "${rawForm}"; preserved as generic corporate event.`);
    }

    filings.push(base);
  }

  return {
    status: 'ok',
    companyName,
    datasetNote,
    rawCount: rawFilings.length,
    filings,
    quarantined,
  };
}
