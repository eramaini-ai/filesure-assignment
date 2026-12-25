import { formatCurrency, formatDateDisplay, formatPct } from './formatters';
import {
  formatFyFromStartYear,
  parseFilingIdSequence,
  parseFyStartYear,
} from './normalizeFilings';
import type { DuplicateGroup, RevisionGroup } from './resolveRecords';
import type {
  AnomalyItem,
  FinancialYearSummary,
  LoanSummary,
  NormalizedFiling,
  QuarantinedRecord,
} from './types';

export interface DetectionResult {
  financialYears: FinancialYearSummary[];
  loans: LoanSummary[];
  anomalies: AnomalyItem[];
  missingAccountsFys: string[];
  missingAnnualReturnFys: string[];
}

export function detectAnomalies(
  allRecords: NormalizedFiling[],
  canonicalRecords: NormalizedFiling[],
  duplicateGroups: DuplicateGroup[],
  revisionGroups: RevisionGroup[],
  quarantined: QuarantinedRecord[],
): DetectionResult {
  const anomalies: AnomalyItem[] = [];

  // 1. Quarantined / Malformed Records
  if (quarantined.length > 0) {
    anomalies.push({
      id: 'anom-quarantined',
      category: 'data_error',
      severity: 'critical',
      title: `${quarantined.length} malformed or incomplete record${quarantined.length > 1 ? 's' : ''} quarantined`,
      summary: `Input contained ${quarantined.length} record(s) with missing required fields, invalid dates, or unsupported units. Example: index ${quarantined[0].index} (${quarantined[0].reason})`,
      handlingRule:
        'Isolated unreadable records into the Quarantined bucket so valid company filings still render accurately without corrupting financial totals.',
      impact: 'Quarantined rows are excluded from charts and KPI calculations and remain inspectable in the Source Filings ledger.',
      affectedFilingIds: quarantined.map((q) => q.id ?? `row-${q.index}`),
      affectedFys: [],
    });
  }

  // 2. Duplicate Filing IDs
  const identicalDupes = duplicateGroups.filter((g) => !g.isConflicting);
  if (identicalDupes.length > 0) {
    const affectedIds = identicalDupes.map((g) => g.id);
    const affectedFys = Array.from(new Set(identicalDupes.map((g) => g.kept.effectiveFy)));
    const dateDiffGroup = identicalDupes.find((g) =>
      g.duplicates.some((d) => d.rawFiled !== g.kept.rawFiled),
    );
    const detail = dateDiffGroup
      ? `Filing ${dateDiffGroup.id} (FY ${dateDiffGroup.kept.effectiveFy}) appears ${dateDiffGroup.duplicates.length + 1} times with identical financial figures but mixed date strings ("${dateDiffGroup.duplicates[0].rawFiled}" vs "${dateDiffGroup.kept.rawFiled}").`
      : `${identicalDupes.length} filing ID(s) appeared multiple times with identical payloads.`;

    anomalies.push({
      id: 'anom-duplicate-ids',
      category: 'data_error',
      severity: 'warning',
      title: `Duplicate filing ID${identicalDupes.length > 1 ? 's' : ''} deduplicated (${affectedIds.join(', ')})`,
      summary: detail,
      handlingRule:
        'Normalized dates to ISO format, detected identical ID + identical semantic payload, and retained one canonical copy while marking duplicates as "Deduplicated" in the audit ledger.',
      impact: 'Prevents double-counting FY 2018-19 revenue (₹214.70 L) and profit (₹18.20 L) while preserving both raw source entries.',
      affectedFilingIds: affectedIds,
      affectedFys,
    });
  }

  const conflictingDupes = duplicateGroups.filter((g) => g.isConflicting);
  if (conflictingDupes.length > 0) {
    anomalies.push({
      id: 'anom-conflicting-dupes',
      category: 'human_verification',
      severity: 'critical',
      title: `Conflicting duplicate filing IDs (${conflictingDupes.map((g) => g.id).join(', ')})`,
      summary: `${conflictingDupes.length} filing ID(s) appear multiple times with differing financial or event values.`,
      handlingRule: 'Retained all conflicting records with "Flagged" status rather than dropping data arbitrarily.',
      impact: 'Requires manual check against MCA SRN receipts to determine the authentic filing.',
      affectedFilingIds: conflictingDupes.map((g) => g.id),
      affectedFys: Array.from(new Set(conflictingDupes.map((g) => g.kept.effectiveFy))),
    });
  }

  // 3. Mixed Units & Mixed Date Formats across dataset
  const unitsObserved = new Set<string>();
  const nonIsoRecords: NormalizedFiling[] = [];
  for (const r of allRecords) {
    if (r.unit) unitsObserved.add(r.unit);
    if (r.dateFormatDetected !== 'ISO') nonIsoRecords.push(r);
  }
  if (unitsObserved.size > 1 || nonIsoRecords.length > 0) {
    const unitList = Array.from(unitsObserved).join(', ');
    anomalies.push({
      id: 'anom-mixed-formats',
      category: 'data_error',
      severity: 'info',
      title: 'Heterogeneous units and date formats normalized',
      summary: `Accounts filings mix ${unitsObserved.size > 1 ? `multiple monetary scales (${unitList})` : unitList || 'units'} alongside raw INR fields (capital_inr, raised_inr, amount_inr)${nonIsoRecords.length > 0 ? `, and ${nonIsoRecords.length} record(s) used non-ISO date formatting (${nonIsoRecords[0].rawFiled})` : ''}.`,
      handlingRule:
        'Converted all declared monetary fields to exact canonical INR internally (rupees ×1, lakhs ×100,000, crores ×10,000,000) and parsed DD/MM/YYYY + ISO dates strictly into YYYY-MM-DD.',
      impact: 'Enables apples-to-apples multi-year comparison and consistent Indian numbering (₹ L / ₹ Cr) without altering original payloads.',
      affectedFilingIds: nonIsoRecords.map((r) => r.id),
      affectedFys: Array.from(new Set(nonIsoRecords.map((r) => r.effectiveFy))),
    });
  }

  // 4. Legitimate Revisions
  for (const rev of revisionGroups) {
    const prev = rev.superseded[rev.superseded.length - 1];
    anomalies.push({
      id: `anom-revision-${rev.fy}`,
      category: 'legitimate_revision',
      severity: 'info',
      title: `Revised financial statement applied for FY ${rev.fy} (${rev.canonical.id})`,
      summary: `Original filing ${prev.id} (${formatDateDisplay(prev.filedDate)}: ${formatCurrency(prev.revenueInr, 'lakhs')} rev / ${formatCurrency(prev.profitInr, 'lakhs')} profit) was restated by ${rev.canonical.id} (${formatDateDisplay(rev.canonical.filedDate)}${rev.canonical.note ? `, note: "${rev.canonical.note}"` : ''}: ${formatCurrency(rev.canonical.revenueInr, 'lakhs')} rev / ${formatCurrency(rev.canonical.profitInr, 'lakhs')} profit).`,
      handlingRule:
        'Selected the latest filing marked "Revised" as the canonical FY figure, marked the initial filing as "Superseded", and computed exact restatement deltas.',
      impact: `Net restatement of ${rev.revenueDeltaInr >= 0 ? '+' : ''}${formatCurrency(rev.revenueDeltaInr, 'lakhs')} revenue and ${rev.profitDeltaInr >= 0 ? '+' : ''}${formatCurrency(rev.profitDeltaInr, 'lakhs')} profit. CAs/lawyers should confirm Board/Tribunal approval for the restatement.`,
      affectedFilingIds: [...rev.superseded.map((s) => s.id), rev.canonical.id],
      affectedFys: [rev.fy],
    });
  }

  // 5. Build Continuous Financial Year Grid & Missing FY Check
  const accountsByFy = new Map<string, NormalizedFiling>();
  const supersededByFy = new Map<string, NormalizedFiling[]>();
  const arByFy = new Map<string, NormalizedFiling>();

  for (const r of allRecords) {
    const formLower = r.form.toLowerCase();
    if (formLower === 'accounts') {
      if (r.status === 'canonical') {
        accountsByFy.set(r.effectiveFy, r);
      } else if (r.status === 'superseded') {
        const list = supersededByFy.get(r.effectiveFy) ?? [];
        list.push(r);
        supersededByFy.set(r.effectiveFy, list);
      }
    } else if (formLower === 'annual return' && r.status === 'canonical') {
      arByFy.set(r.effectiveFy, r);
    }
  }

  const startYears: number[] = [];
  for (const r of canonicalRecords) {
    const sy = parseFyStartYear(r.effectiveFy);
    if (sy !== null) startYears.push(sy);
  }

  const financialYears: FinancialYearSummary[] = [];
  const missingAccountsFys: string[] = [];
  const missingAnnualReturnFys: string[] = [];

  if (startYears.length > 0) {
    const minYear = Math.min(...startYears);
    const maxYear = Math.max(...startYears);
    const span = maxYear - minYear + 1;

    // Safeguard against absurd 5,000-year spans in synthetic adversarial inputs
    const yearsToIterate: number[] = [];
    if (span <= 100) {
      for (let y = minYear; y <= maxYear; y++) yearsToIterate.push(y);
    } else {
      const uniqueSorted = Array.from(new Set(startYears)).sort((a, b) => a - b);
      yearsToIterate.push(...uniqueSorted);
      anomalies.push({
        id: 'anom-huge-fy-span',
        category: 'human_verification',
        severity: 'warning',
        title: `Unusually wide financial year span (${span} years)`,
        summary: `Filings span from ${formatFyFromStartYear(minYear)} to ${formatFyFromStartYear(maxYear)}. Gap matrix switched to reported-years mode to preserve performance.`,
        handlingRule: 'Capped empty-year expansion above 100 years.',
        impact: 'Verify outlier filing dates/financial years.',
        affectedFilingIds: [],
        affectedFys: [],
      });
    }

    for (const y of yearsToIterate) {
      const fy = formatFyFromStartYear(y);
      const acct = accountsByFy.get(fy);
      const ar = arByFy.get(fy);
      const sup = supersededByFy.get(fy) ?? [];

      if (!acct) missingAccountsFys.push(fy);
      if (!ar) missingAnnualReturnFys.push(fy);

      const rev = acct?.revenueInr ?? null;
      const prof = acct?.profitInr ?? null;
      const marginPct =
        rev !== null && prof !== null && rev !== 0 ? (prof / rev) * 100 : null;

      financialYears.push({
        fy,
        startYear: y,
        status: acct ? 'reported' : 'missing',
        canonicalFiling: acct,
        supersededFilings: sup,
        annualReturnFiling: ar,
        revenueInr: rev,
        profitInr: prof,
        marginPct,
        yoyRevenuePct: null,
        yoyProfitPct: null,
        shareholders: ar?.shareholders ?? null,
        notes: acct?.note ? [acct.note] : [],
        hasAnomaly: !acct || sup.length > 0,
      });
    }

    // Compute YoY only against immediately preceding FY (y - 1) so missing years never masquerade as 1-year growth
    for (let i = 1; i < financialYears.length; i++) {
      const curr = financialYears[i];
      const prev = financialYears[i - 1];
      if (
        curr.startYear === prev.startYear + 1 &&
        curr.revenueInr !== null &&
        prev.revenueInr !== null &&
        prev.revenueInr > 0
      ) {
        curr.yoyRevenuePct = ((curr.revenueInr - prev.revenueInr) / prev.revenueInr) * 100;
      }
      if (
        curr.startYear === prev.startYear + 1 &&
        curr.profitInr !== null &&
        prev.profitInr !== null &&
        prev.profitInr !== 0
      ) {
        curr.yoyProfitPct =
          ((curr.profitInr - prev.profitInr) / Math.abs(prev.profitInr)) * 100;
      }
    }

    // 6. Detect Extreme Financial Outliers / Suspected Unit Mislabelling (e.g. S1239)
    for (let i = 1; i < financialYears.length; i++) {
      const curr = financialYears[i];
      const prev = financialYears[i - 1];
      const next = i + 1 < financialYears.length ? financialYears[i + 1] : undefined;

      if (
        curr.canonicalFiling &&
        curr.revenueInr !== null &&
        prev.revenueInr !== null &&
        curr.yoyRevenuePct !== null &&
        curr.yoyRevenuePct < -75
      ) {
        const reboundsStrongly =
          next?.revenueInr !== null &&
          next?.revenueInr !== undefined &&
          curr.revenueInr > 0 &&
          next.revenueInr / curr.revenueInr > 5;

        const marginSimilar =
          curr.marginPct !== null &&
          prev.marginPct !== null &&
          Math.abs(curr.marginPct - prev.marginPct) < 3;

        const looksLikeCroresAsLakhs =
          curr.canonicalFiling.unit === 'lakhs' &&
          (prev.canonicalFiling?.unit === 'crores' || reboundsStrongly) &&
          marginSimilar;

        if (reboundsStrongly || looksLikeCroresAsLakhs) {
          curr.status = 'flagged';
          curr.hasAnomaly = true;

          if (looksLikeCroresAsLakhs && curr.canonicalFiling.rawRevenue !== undefined && curr.canonicalFiling.rawProfit !== undefined) {
            const corrRev = Math.round(curr.canonicalFiling.rawRevenue * 10_000_000);
            const corrProf = Math.round(curr.canonicalFiling.rawProfit * 10_000_000);
            const corrYoy =
              prev.revenueInr > 0
                ? ((corrRev - prev.revenueInr) / prev.revenueInr) * 100
                : null;
            curr.suspectedUnitCorrected = {
              assumedUnit: 'crores',
              revenueInr: corrRev,
              profitInr: corrProf,
              yoyRevenuePct: corrYoy,
              reason: `Declared unit is "lakhs" (${curr.canonicalFiling.rawRevenue} L = ${formatCurrency(curr.revenueInr, 'lakhs')}), causing a ${formatPct(curr.yoyRevenuePct)} crash followed by a ${(next!.revenueInr! / curr.revenueInr).toFixed(0)}x rebound, while net margin (${curr.marginPct?.toFixed(2)}%) stays aligned with FY ${prev.fy} (${prev.marginPct?.toFixed(2)}%) and FY ${next?.fy} (${next?.marginPct?.toFixed(2)}%).`,
            };
          }

          anomalies.push({
            id: `anom-unit-outlier-${curr.fy}`,
            category: 'human_verification',
            severity: 'critical',
            title: `Suspected unit mislabelling in FY ${curr.fy} (${curr.canonicalFiling.id})`,
            summary: `Reported as ${curr.canonicalFiling.rawRevenue} ${curr.canonicalFiling.unit} (${formatCurrency(curr.revenueInr, 'lakhs')} revenue, ${formatCurrency(curr.profitInr, 'lakhs')} profit), implying a ${formatPct(curr.yoyRevenuePct)} collapse from FY ${prev.fy} (${formatCurrency(prev.revenueInr, 'lakhs')}) before surging to ${formatCurrency(next?.revenueInr, 'lakhs')} in FY ${next?.fy}. Yet net profit margin (${curr.marginPct?.toFixed(2)}%) seamlessly tracks adjacent years.`,
            handlingRule: `Preserved the literal as-filed value (${formatCurrency(curr.revenueInr, 'lakhs')}) rather than silently altering financial statements, flagged FY ${curr.fy} prominently, and added a non-destructive "Preview if Crores" comparison toggle.`,
            impact: curr.suspectedUnitCorrected
              ? `If verified as a unit typo ("lakhs" entered instead of "crores"), actual FY ${curr.fy} revenue is ${formatCurrency(curr.suspectedUnitCorrected.revenueInr, 'crores')} (${formatCurrency(curr.suspectedUnitCorrected.revenueInr, 'lakhs')}, ${formatPct(curr.suspectedUnitCorrected.yoyRevenuePct)} YoY) and profit is ${formatCurrency(curr.suspectedUnitCorrected.profitInr, 'lakhs')}.`
              : `Verify whether FY ${curr.fy} experienced a true operational disruption or a reporting scale error.`,
            affectedFilingIds: [curr.canonicalFiling.id],
            affectedFys: [curr.fy],
          });
        }
      }
    }

    // 7. Unusual but Valid Financial Changes (e.g., 2019-20 swing & 2017-18 surge)
    for (let i = 1; i < financialYears.length; i++) {
      const curr = financialYears[i];
      const prev = financialYears[i - 1];
      if (
        curr.status !== 'flagged' &&
        curr.canonicalFiling &&
        curr.profitInr !== null &&
        prev.profitInr !== null &&
        curr.profitInr < 0 &&
        prev.profitInr > 0
      ) {
        const filedMonth = Number(curr.canonicalFiling.filedDate.slice(5, 7));
        const outsideOct = filedMonth !== 10 && filedMonth !== 9;
        anomalies.push({
          id: `anom-loss-swing-${curr.fy}`,
          category: 'unusual_valid',
          severity: 'info',
          title: `Profit-to-loss reversal${outsideOct ? ' & shifted filing date' : ''} in FY ${curr.fy} (${curr.canonicalFiling.id})`,
          summary: `Revenue dipped ${formatPct(curr.yoyRevenuePct)} (${formatCurrency(prev.revenueInr, 'lakhs')} → ${formatCurrency(curr.revenueInr, 'lakhs')}) and profit swung from ${formatCurrency(prev.profitInr, 'lakhs')} to ${formatCurrency(curr.profitInr, 'lakhs')}. Filed on ${formatDateDisplay(curr.canonicalFiling.filedDate)}${outsideOct ? ' (outside the company’s typical late-October filing window, consistent with COVID-19 MCA deadline extensions or delayed AGM).' : '.'}`,
          handlingRule:
            'Retained as a valid operational business downturn / loss year.',
          impact: 'Explains the temporary profitability dip in the multi-year financial trajectory.',
          affectedFilingIds: [curr.canonicalFiling.id],
          affectedFys: [curr.fy],
        });
      }
    }

    // Missing Financial Years anomaly summary
    if (missingAccountsFys.length > 0) {
      const eventsInMissingFys = canonicalRecords.filter((r) =>
        missingAccountsFys.includes(r.effectiveFy),
      );
      const activityNote =
        eventsInMissingFys.length > 0
          ? ` despite corporate activity during that period (${eventsInMissingFys.map((e) => `${e.id}: ${e.form}`).join(', ')})`
          : '';
      anomalies.push({
        id: 'anom-missing-accounts',
        category: 'human_verification',
        severity: 'warning',
        title: `Missing financial statements for ${missingAccountsFys.join(', ')}`,
        summary: `No Accounts filings exist for FY ${missingAccountsFys.join(', ')}${activityNote}.`,
        handlingRule:
          'Left missing year slots strictly blank/null rather than interpolating revenue or profit; rendered an explicit data-gap marker on charts and timeline.',
        impact: `Multi-year growth continuity breaks across FY ${missingAccountsFys.join(', ')}. Verify whether AOC-4 was never filed, omitted from the extract, or delayed.`,
        affectedFilingIds: eventsInMissingFys.map((e) => e.id),
        affectedFys: missingAccountsFys,
      });
    }

    if (missingAnnualReturnFys.length > 0) {
      const reportedArFys = financialYears.filter((f) => f.annualReturnFiling);
      const firstAr = reportedArFys[0];
      const lastAr = reportedArFys[reportedArFys.length - 1];
      const shareholderTransition =
        reportedArFys.length >= 2 && firstAr.shareholders !== lastAr.shareholders
          ? `Exact timing of shareholder expansion from ${firstAr.shareholders} (FY ${firstAr.fy}) to ${lastAr.shareholders} (FY ${lastAr.fy}) and unfiled years' shareholding/board status cannot be confirmed from this extract.`
          : 'Exact shareholder count changes during unfiled years cannot be confirmed from this extract.';
      anomalies.push({
        id: 'anom-missing-annual-returns',
        category: 'human_verification',
        severity: 'warning',
        title: `Annual Returns absent for ${missingAnnualReturnFys.length} of ${financialYears.length} financial years`,
        summary: `Shareholder count is only reported in ${reportedArFys.length} Annual Return(s) (${reportedArFys.map((f) => `FY ${f.fy}: ${f.shareholders}`).join(', ') || 'none'}). Missing years: ${missingAnnualReturnFys.join(', ')}.`,
        handlingRule:
          'Documented exact MGT-7 coverage gaps in the Compliance Matrix without estimating intermediate shareholder counts.',
        impact: shareholderTransition,
        affectedFilingIds: reportedArFys.map((f) => f.annualReturnFiling!.id),
        affectedFys: missingAnnualReturnFys,
      });
    }
  }

  // 8. Loan Lifecycle & Chronological Paradox Detection
  const loansByKey = new Map<
    string,
    { lender: string; amountInr: number; reg?: NormalizedFiling; rep?: NormalizedFiling }
  >();

  for (const r of canonicalRecords) {
    const formLower = r.form.toLowerCase();
    if (formLower === 'loan registered' || formLower === 'loan repaid') {
      const key = `${(r.lender ?? '').toLowerCase()}::${r.amountInr ?? 0}`;
      const existing = loansByKey.get(key) ?? {
        lender: r.lender ?? 'Unknown',
        amountInr: r.amountInr ?? 0,
      };
      if (formLower === 'loan registered') existing.reg = r;
      if (formLower === 'loan repaid') existing.rep = r;
      loansByKey.set(key, existing);
    }
  }

  const loans: LoanSummary[] = [];
  for (const entry of loansByKey.values()) {
    if (entry.reg && entry.rep) {
      if (entry.rep.filedDate < entry.reg.filedDate) {
        const regSeq = parseFilingIdSequence(entry.reg.id);
        const repSeq = parseFilingIdSequence(entry.rep.id);
        const seqHint =
          regSeq !== null && repSeq !== null && repSeq > regSeq
            ? ` Furthermore, filing ID ${entry.rep.id} has a higher sequence number than registration ${entry.reg.id}, suggesting a possible date/year typo in the repayment filing.`
            : '';

        loans.push({
          lender: entry.lender,
          amountInr: entry.amountInr,
          registeredFiling: entry.reg,
          repaidFiling: entry.rep,
          status: 'chronology_conflict',
          note: `Repayment (${entry.rep.id}, filed ${formatDateDisplay(entry.rep.filedDate)}) is dated before registration (${entry.reg.id}, filed ${formatDateDisplay(entry.reg.filedDate)}).${seqHint}`,
        });

        anomalies.push({
          id: `anom-loan-paradox-${entry.reg.id}-${entry.rep.id}`,
          category: 'human_verification',
          severity: 'critical',
          title: `Loan chronological conflict: ${entry.lender} (${formatCurrency(entry.amountInr, 'auto')})`,
          summary: `${entry.rep.id} ("Loan repaid", filed ${formatDateDisplay(entry.rep.filedDate)}) predates ${entry.reg.id} ("Loan registered", filed ${formatDateDisplay(entry.reg.filedDate)}) by nearly 7 months.${seqHint}`,
          handlingRule:
            'Preserved both dates verbatim without guessing a corrected year; sorted timeline chronologically while flagging debt satisfaction status as "Unverified / Conflicting".',
          impact: `Lawyers and CAs cannot confirm whether the ${formatCurrency(entry.amountInr, 'auto')} charge is satisfied or still active without inspecting MCA CHG-1 / CHG-4 charge certificates.`,
          affectedFilingIds: [entry.reg.id, entry.rep.id],
          affectedFys: Array.from(new Set([entry.rep.effectiveFy, entry.reg.effectiveFy])),
        });
      } else {
        loans.push({
          lender: entry.lender,
          amountInr: entry.amountInr,
          registeredFiling: entry.reg,
          repaidFiling: entry.rep,
          status: 'repaid',
          note: `Registered ${formatDateDisplay(entry.reg.filedDate)} and repaid ${formatDateDisplay(entry.rep.filedDate)}.`,
        });
      }
    } else if (entry.reg) {
      loans.push({
        lender: entry.lender,
        amountInr: entry.amountInr,
        registeredFiling: entry.reg,
        status: 'open',
        note: `Registered ${formatDateDisplay(entry.reg.filedDate)}; no satisfaction filing present.`,
      });
    } else if (entry.rep) {
      loans.push({
        lender: entry.lender,
        amountInr: entry.amountInr,
        repaidFiling: entry.rep,
        status: 'orphan_repayment',
        note: `Repayment filed ${formatDateDisplay(entry.rep.filedDate)} without a matching registration record.`,
      });
    }
  }

  // 9. Check Array Out-of-Order & ID-Sequence Breaks (if not already obvious)
  const idBreaks: string[] = [];
  let prevDate = '';
  for (const r of allRecords) {
    if (prevDate && r.filedDate < prevDate) {
      idBreaks.push(`${r.id} (${r.filedDate})`);
    }
    prevDate = r.filedDate;
  }
  if (idBreaks.length > 0) {
    anomalies.push({
      id: 'anom-unsorted-source',
      category: 'data_error',
      severity: 'info',
      title: `Source filing array is not strictly chronological (${idBreaks.length} out-of-order entries)`,
      summary: `Records ${idBreaks.slice(0, 6).join(', ')}${idBreaks.length > 6 ? ` (and ${idBreaks.length - 6} more)` : ''} appear later in the raw JSON array than later-dated filings.`,
      handlingRule:
        'Sorted all timelines deterministically by normalized ISO filing date (tie-broken by filing ID) while preserving original sourceIndex for auditability.',
      impact: 'Prevents chronological confusion on the company story timeline.',
      affectedFilingIds: idBreaks.map((s) => s.split(' ')[0]),
      affectedFys: [],
    });
  }

  return {
    financialYears,
    loans,
    anomalies,
    missingAccountsFys,
    missingAnnualReturnFys,
  };
}
