import { detectAnomalies } from './detectAnomalies';
import { formatCurrency, formatDateDisplay, formatNumberIn } from './formatters';
import { ingestDataset } from './ingestDataset';
import { resolveRecords } from './resolveRecords';
import type {
  CompanyKpis,
  CompanyStoryAnalysis,
  DirectorEvent,
  FinancialYearSummary,
  NarrativePhase,
  NormalizedFiling,
  TimelineYearGroup,
} from './types';

function emptyAnalysis(
  status: 'empty' | 'fatal_error',
  companyName: string,
  parseTimeMs: number,
  datasetNote?: string,
  fatalError?: string,
): CompanyStoryAnalysis {
  return {
    datasetStatus: status,
    fatalError,
    companyName,
    datasetNote,
    initialCapitalInr: null,
    totalSharesAllotted: 0,
    inferredDirectors: [],
    directorHistory: [],
    loans: [],
    financialYears: [],
    timeline: [],
    anomalies: [],
    allRecords: [],
    quarantinedRecords: [],
    narrativePhases: [],
    kpis: {
      latestFy: null,
      latestRevenueInr: null,
      latestProfitInr: null,
      latestMarginPct: null,
      revenueGrowthMultipleFromFirst: null,
      totalEquityCapitalInr: 0,
      totalRaisedInr: 0,
      debtExposureInr: 0,
      debtStatusLabel: 'No filings loaded',
      debtHasConflict: false,
      reportedAccountsYears: 0,
      totalSpanYears: 0,
      reportedAnnualReturnYears: 0,
    },
    stats: {
      rawCount: 0,
      validCount: 0,
      canonicalCount: 0,
      deduplicatedCount: 0,
      supersededCount: 0,
      flaggedCount: 0,
      quarantinedCount: 0,
      missingAccountsYears: 0,
      missingAnnualReturnYears: 0,
      parseTimeMs,
    },
  };
}

function buildYearHeadline(
  fySummary: FinancialYearSummary | undefined,
  events: NormalizedFiling[],
): { headline: string; narrative: string } {
  const forms = events.map((e) => e.form.toLowerCase());
  const parts: string[] = [];

  if (forms.includes('incorporation')) {
    const inc = events.find((e) => e.form.toLowerCase() === 'incorporation')!;
    parts.push(
      `Company incorporated on ${formatDateDisplay(inc.filedDate)} with initial capital of ${formatCurrency(inc.capitalInr, 'auto')} and founding directors ${inc.directors?.join(' & ') ?? '—'}.`,
    );
  }

  if (forms.includes('share allotment')) {
    for (const sa of events.filter((e) => e.form.toLowerCase() === 'share allotment')) {
      parts.push(
        `Raised ${formatCurrency(sa.raisedInr, 'auto')} via allotment of ${formatNumberIn(sa.shares)} shares (${formatDateDisplay(sa.filedDate)}).`,
      );
    }
  }

  for (const lr of events.filter((e) => e.form.toLowerCase() === 'loan registered')) {
    parts.push(
      `Registered a ${formatCurrency(lr.amountInr, 'auto')} loan facility with ${lr.lender} (${formatDateDisplay(lr.filedDate)}).`,
    );
  }

  for (const lrep of events.filter((e) => e.form.toLowerCase() === 'loan repaid')) {
    parts.push(
      `Recorded a ${formatCurrency(lrep.amountInr, 'auto')} loan repayment to ${lrep.lender} dated ${formatDateDisplay(lrep.filedDate)}.`,
    );
  }

  for (const d of events.filter(
    (e) => e.form.toLowerCase() === 'director left' || e.form.toLowerCase() === 'director joined',
  )) {
    parts.push(
      `${d.directorName} ${d.form.toLowerCase() === 'director left' ? 'stepped down from' : 'joined'} the board on ${formatDateDisplay(d.filedDate)}.`,
    );
  }

  if (fySummary?.canonicalFiling) {
    const revStr = formatCurrency(fySummary.revenueInr, 'auto');
    const profStr = formatCurrency(fySummary.profitInr, 'auto');
    const marginStr =
      fySummary.marginPct !== null ? `${fySummary.marginPct.toFixed(1)}% margin` : '';
    const revNote = fySummary.supersededFilings.length > 0 ? ' (revised statement)' : '';
    if (fySummary.status === 'flagged' && fySummary.suspectedUnitCorrected) {
      parts.push(
        `As-filed Accounts report ${revStr} revenue and ${profStr} profit — flagged for suspected unit mislabelling (would be ${formatCurrency(fySummary.suspectedUnitCorrected.revenueInr, 'auto')} rev / ${formatCurrency(fySummary.suspectedUnitCorrected.profitInr, 'auto')} profit if unit was crores).`,
      );
    } else {
      parts.push(
        `Reported ${revStr} revenue and ${profStr} net ${fySummary.profitInr !== null && fySummary.profitInr < 0 ? 'loss' : 'profit'}${marginStr ? ` (${marginStr})` : ''}${revNote}.`,
      );
    }
  } else {
    parts.push('No Accounts filing exists for this financial year — financial performance is unverified.');
  }

  if (fySummary?.annualReturnFiling) {
    parts.push(`Annual Return confirmed ${fySummary.annualReturnFiling.shareholders} shareholders.`);
  }

  // Headline selection
  let headline = `FY ${fySummary?.fy ?? events[0]?.effectiveFy ?? '—'} Activity`;
  if (forms.includes('incorporation')) {
    headline = 'Incorporation & Initial Operations';
  } else if (!fySummary?.canonicalFiling) {
    headline = events.some((e) => e.form.toLowerCase().includes('director'))
      ? 'Board Transition & Missing Financial Statements'
      : 'Missing Annual Financial Statements';
  } else if (fySummary.status === 'flagged') {
    headline = 'Reported Revenue Dip — Suspected Unit Error';
  } else if (fySummary.supersededFilings.length > 0) {
    headline = 'Post-Gap Scale-Up & Revised Accounts';
  } else if (fySummary.profitInr !== null && fySummary.profitInr < 0) {
    headline =
      fySummary.yoyRevenuePct !== null && fySummary.yoyRevenuePct < 0
        ? 'Pandemic / Operational Downturn & Loss Swing'
        : 'Early-Stage Operating Loss';
  } else if (forms.includes('share allotment')) {
    headline = 'Growth Acceleration & Equity Fundraising';
  } else if (fySummary.yoyRevenuePct !== null && fySummary.yoyRevenuePct > 100) {
    headline = 'Breakout Commercial Scale-Up & First Profit';
  } else if (fySummary.revenueInr !== null && fySummary.revenueInr >= 1e8) {
    headline = '₹10 Cr+ Milestone & Expanding Margins';
  } else if (fySummary.revenueInr !== null && fySummary.revenueInr >= 5e7) {
    headline = 'Strong Compounding & Shareholder Expansion';
  }

  return { headline, narrative: parts.join(' ') };
}

function buildNarrativePhases(
  companyName: string,
  incorporationDate: string | undefined,
  initialCapitalInr: number | null,
  inferredDirectors: string[],
  totalRaisedInr: number,
  financialYears: FinancialYearSummary[],
  anomaliesCount: number,
  loansSummaryLabel: string,
  missingFys: string[],
): NarrativePhase[] {
  const reportedFys = financialYears.filter((f) => f.canonicalFiling);
  const firstFy = reportedFys[0];
  const latestFy = reportedFys[reportedFys.length - 1];
  const lossYear = reportedFys.find(
    (f, idx) => idx > 0 && f.profitInr !== null && f.profitInr < 0,
  );
  const flaggedFy = reportedFys.find((f) => f.status === 'flagged');
  const revisedFy = reportedFys.find((f) => f.supersededFilings.length > 0);

  const phases: NarrativePhase[] = [];

  phases.push({
    id: 'phase-founding',
    title: 'Founding & Early Traction',
    period: incorporationDate ? `${formatDateDisplay(incorporationDate)} – ${reportedFys[2]?.fy ?? firstFy?.fy ?? ''}` : 'Early Years',
    tone: 'growth',
    summary: `${companyName} was incorporated${incorporationDate ? ` on ${formatDateDisplay(incorporationDate)}` : ''}${initialCapitalInr !== null ? ` with ${formatCurrency(initialCapitalInr, 'auto')} initial capital` : ''}. Starting from ${firstFy ? `${formatCurrency(firstFy.revenueInr, 'auto')} revenue in FY ${firstFy.fy}` : 'early operations'}, it quickly scaled and turned profitable.`,
  });

  if (totalRaisedInr > 0 || loansSummaryLabel !== 'No loans recorded') {
    phases.push({
      id: 'phase-capital',
      title: 'Capital Infusion & Debt Caveat',
      period: '2019 – 2020',
      tone: 'caution',
      summary: `${totalRaisedInr > 0 ? `Raised ${formatCurrency(totalRaisedInr, 'auto')} in fresh equity via share allotment. ` : ''}Debt records show ${loansSummaryLabel}, requiring charge-certificate verification.`,
    });
  }

  if (lossYear || missingFys.length > 0) {
    phases.push({
      id: 'phase-disruption',
      title: 'Downturn, Leadership Shift & Data Gap',
      period: `${lossYear?.fy ?? ''} – ${missingFys[0] ?? '2020-21'}`,
      tone: 'caution',
      summary: `${lossYear ? `FY ${lossYear.fy} saw revenue slip to ${formatCurrency(lossYear.revenueInr, 'auto')} with a ${formatCurrency(lossYear.profitInr, 'auto')} net loss. ` : ''}${missingFys.length > 0 ? `Accounts are completely missing for FY ${missingFys.join(', ')}, even though board filings confirm active operations (current inferred directors: ${inferredDirectors.join(' & ') || '—'}).` : ''}`,
    });
  }

  if (latestFy) {
    phases.push({
      id: 'phase-scale',
      title: 'Scale-Up & Forensic Audit Notes',
      period: `${revisedFy?.fy ?? latestFy.fy} – ${latestFy.fy}`,
      tone: flaggedFy || anomaliesCount > 0 ? 'alert' : 'growth',
      summary: `By FY ${latestFy.fy}, reported revenue reached ${formatCurrency(latestFy.revenueInr, 'auto')} with ${formatCurrency(latestFy.profitInr, 'auto')} profit (${latestFy.marginPct?.toFixed(1) ?? '—'}% margin).${revisedFy ? ` FY ${revisedFy.fy} figures reflect a formal revision.` : ''}${flaggedFy ? ` Note: FY ${flaggedFy.fy} (${formatCurrency(flaggedFy.revenueInr, 'auto')}) is flagged as a likely unit-mislabelling error ("lakhs" vs "crores").` : ''}`,
    });
  }

  return phases;
}

/**
 * End-to-end deterministic analysis pipeline turning raw MCA JSON into an audited story.
 */
export function analyzeCompanyFilings(input: unknown): CompanyStoryAnalysis {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const ingested = ingestDataset(input);
  if (ingested.status !== 'ok') {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return emptyAnalysis(
      ingested.status,
      ingested.companyName,
      Math.max(0, t1 - t0),
      ingested.datasetNote,
      ingested.fatalError,
    );
  }

  const resolved = resolveRecords(ingested.filings);
  const detected = detectAnomalies(
    resolved.allRecords,
    resolved.canonicalRecords,
    resolved.duplicateGroups,
    resolved.revisionGroups,
    ingested.quarantined,
  );

  // Chronological event sort for director state & timeline
  const chronological = [...resolved.canonicalRecords].sort((a, b) => {
    if (a.filedDate !== b.filedDate) return a.filedDate.localeCompare(b.filedDate);
    return a.id.localeCompare(b.id);
  });

  let incorporationDate: string | undefined;
  let initialCapitalInr: number | null = null;
  let totalSharesAllotted = 0;
  let totalRaisedInr = 0;

  const activeDirectors = new Set<string>();
  const directorHistory: DirectorEvent[] = [];
  const directorsByFyEnd = new Map<string, string[]>();

  for (const r of chronological) {
    const formLower = r.form.toLowerCase();
    if (formLower === 'incorporation') {
      if (!incorporationDate) incorporationDate = r.filedDate;
      if (initialCapitalInr === null && r.capitalInr !== undefined) {
        initialCapitalInr = r.capitalInr;
      }
      for (const name of r.directors ?? []) {
        activeDirectors.add(name);
        directorHistory.push({
          date: r.filedDate,
          fy: r.effectiveFy,
          action: 'incorporated',
          name,
          filingId: r.id,
        });
      }
    } else if (formLower === 'director joined' && r.directorName) {
      activeDirectors.add(r.directorName);
      directorHistory.push({
        date: r.filedDate,
        fy: r.effectiveFy,
        action: 'joined',
        name: r.directorName,
        filingId: r.id,
      });
    } else if (formLower === 'director left' && r.directorName) {
      activeDirectors.delete(r.directorName);
      directorHistory.push({
        date: r.filedDate,
        fy: r.effectiveFy,
        action: 'left',
        name: r.directorName,
        filingId: r.id,
      });
    } else if (formLower === 'share allotment') {
      totalSharesAllotted += r.shares ?? 0;
      totalRaisedInr += r.raisedInr ?? 0;
    }

    directorsByFyEnd.set(r.effectiveFy, Array.from(activeDirectors));
  }

  // Group all records (including superseded/deduped for full context or canonical+superseded for timeline)
  const eventsByFy = new Map<string, NormalizedFiling[]>();
  for (const r of resolved.allRecords) {
    // Keep canonical, flagged, and superseded on timeline; skip pure duplicate noise from timeline cards (visible in Audit Ledger)
    if (r.status === 'deduplicated') continue;
    const arr = eventsByFy.get(r.effectiveFy);
    if (arr) arr.push(r);
    else eventsByFy.set(r.effectiveFy, [r]);
  }

  const anomaliesByFy = new Map<string, string[]>();
  for (const anom of detected.anomalies) {
    for (const fy of anom.affectedFys) {
      const list = anomaliesByFy.get(fy);
      if (list) list.push(anom.id);
      else anomaliesByFy.set(fy, [anom.id]);
    }
  }

  // Propagate director snapshots across missing event years
  let lastDirectors: string[] = [];
  const timeline: TimelineYearGroup[] = detected.financialYears.map((fySummary) => {
    const fyEvents = (eventsByFy.get(fySummary.fy) ?? []).sort((a, b) => {
      if (a.filedDate !== b.filedDate) return a.filedDate.localeCompare(b.filedDate);
      return a.id.localeCompare(b.id);
    });
    const dirSnap = directorsByFyEnd.get(fySummary.fy);
    if (dirSnap) lastDirectors = dirSnap;

    const { headline, narrative } = buildYearHeadline(fySummary, fyEvents);

    return {
      fy: fySummary.fy,
      startYear: fySummary.startYear,
      headline,
      narrative,
      isMissingAccounts: !fySummary.canonicalFiling,
      isMissingAnnualReturn: !fySummary.annualReturnFiling,
      events: fyEvents,
      financialSummary: fySummary,
      activeDirectorsAfterYear: [...lastDirectors],
      anomalyIds: anomaliesByFy.get(fySummary.fy) ?? [],
    };
  });

  // Compute KPIs
  const reportedFys = detected.financialYears.filter((f) => f.canonicalFiling);
  const firstReported = reportedFys[0];
  const latestReported = reportedFys[reportedFys.length - 1];

  const growthMultiple =
    firstReported?.revenueInr &&
    firstReported.revenueInr > 0 &&
    latestReported?.revenueInr !== null &&
    latestReported?.revenueInr !== undefined
      ? latestReported.revenueInr / firstReported.revenueInr
      : null;

  const conflictLoans = detected.loans.filter((l) => l.status === 'chronology_conflict');
  const openLoans = detected.loans.filter((l) => l.status === 'open');
  const totalLoanExposure = [...conflictLoans, ...openLoans].reduce(
    (sum, l) => sum + l.amountInr,
    0,
  );

  let debtStatusLabel = 'No loans recorded';
  if (conflictLoans.length > 0) {
    debtStatusLabel = `${formatCurrency(totalLoanExposure, 'auto')} (${conflictLoans[0].lender}) — Date Conflict`;
  } else if (openLoans.length > 0) {
    debtStatusLabel = `${formatCurrency(totalLoanExposure, 'auto')} Active`;
  } else if (detected.loans.length > 0) {
    debtStatusLabel = 'All recorded loans repaid';
  }

  const kpis: CompanyKpis = {
    latestFy: latestReported?.fy ?? null,
    latestRevenueInr: latestReported?.revenueInr ?? null,
    latestProfitInr: latestReported?.profitInr ?? null,
    latestMarginPct: latestReported?.marginPct ?? null,
    revenueGrowthMultipleFromFirst: growthMultiple,
    totalEquityCapitalInr: (initialCapitalInr ?? 0) + totalRaisedInr,
    totalRaisedInr,
    debtExposureInr: totalLoanExposure,
    debtStatusLabel,
    debtHasConflict: conflictLoans.length > 0,
    reportedAccountsYears: reportedFys.length,
    totalSpanYears: detected.financialYears.length,
    reportedAnnualReturnYears: detected.financialYears.filter((f) => f.annualReturnFiling).length,
  };

  const inferredDirectors = Array.from(activeDirectors);
  const narrativePhases = buildNarrativePhases(
    ingested.companyName,
    incorporationDate,
    initialCapitalInr,
    inferredDirectors,
    totalRaisedInr,
    detected.financialYears,
    detected.anomalies.length,
    debtStatusLabel,
    detected.missingAccountsFys,
  );

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    datasetStatus: 'ok',
    companyName: ingested.companyName,
    datasetNote: ingested.datasetNote,
    incorporationDate,
    initialCapitalInr,
    totalSharesAllotted,
    inferredDirectors,
    directorHistory,
    loans: detected.loans,
    financialYears: detected.financialYears,
    timeline,
    anomalies: detected.anomalies,
    allRecords: resolved.allRecords,
    quarantinedRecords: ingested.quarantined,
    narrativePhases,
    kpis,
    stats: {
      rawCount: ingested.rawCount,
      validCount: ingested.filings.length,
      canonicalCount: resolved.allRecords.filter((r) => r.status === 'canonical').length,
      deduplicatedCount: resolved.allRecords.filter((r) => r.status === 'deduplicated').length,
      supersededCount: resolved.allRecords.filter((r) => r.status === 'superseded').length,
      flaggedCount: resolved.allRecords.filter((r) => r.status === 'flagged').length,
      quarantinedCount: ingested.quarantined.length,
      missingAccountsYears: detected.missingAccountsFys.length,
      missingAnnualReturnYears: detected.missingAnnualReturnFys.length,
      parseTimeMs: Math.max(0, Number((t1 - t0).toFixed(2))),
    },
  };
}
