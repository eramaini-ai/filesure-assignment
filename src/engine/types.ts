export type UnitDisplayMode = 'auto' | 'crores' | 'lakhs' | 'inr';

export type RawUnit = 'rupees' | 'lakhs' | 'crores';

export type AnomalyCategory =
  | 'data_error'
  | 'legitimate_revision'
  | 'unusual_valid'
  | 'human_verification';

export type AnomalySeverity = 'info' | 'warning' | 'critical';

export type FilingStatus =
  | 'canonical'
  | 'deduplicated'
  | 'superseded'
  | 'flagged'
  | 'quarantined';

export type DateFormatDetected =
  | 'ISO'
  | 'DD/MM/YYYY'
  | 'DD-MM-YYYY'
  | 'ISO_TIMESTAMP';

export interface QuarantinedRecord {
  index: number;
  raw: unknown;
  id?: string;
  form?: string;
  reason: string;
}

export interface NormalizedFiling {
  uid: string;
  sourceIndex: number;
  id: string;
  form: string;
  rawFiled: string;
  filedDate: string; // Canonical YYYY-MM-DD
  dateFormatDetected: DateFormatDetected;
  explicitFy: string | null;
  derivedFy: string;
  effectiveFy: string;
  raw: Readonly<Record<string, unknown>>;
  status: FilingStatus;
  statusReason?: string;
  normalizationNotes: string[];

  // Incorporation fields
  directors?: string[];
  capitalInr?: number;

  // Accounts fields
  unit?: RawUnit;
  rawRevenue?: number;
  rawProfit?: number;
  revenueInr?: number;
  profitInr?: number;
  note?: string;

  // Annual return fields
  shareholders?: number;

  // Share allotment fields
  shares?: number;
  raisedInr?: number;

  // Loan fields
  lender?: string;
  amountInr?: number;

  // Director change fields
  directorName?: string;
}

export interface FinancialYearSummary {
  fy: string;
  startYear: number;
  status: 'reported' | 'missing' | 'flagged';
  canonicalFiling?: NormalizedFiling;
  supersededFilings: NormalizedFiling[];
  annualReturnFiling?: NormalizedFiling;
  revenueInr: number | null;
  profitInr: number | null;
  marginPct: number | null;
  yoyRevenuePct: number | null;
  yoyProfitPct: number | null;
  suspectedUnitCorrected?: {
    assumedUnit: RawUnit;
    revenueInr: number;
    profitInr: number;
    yoyRevenuePct: number | null;
    reason: string;
  };
  shareholders: number | null;
  notes: string[];
  hasAnomaly: boolean;
}

export interface AnomalyItem {
  id: string;
  category: AnomalyCategory;
  severity: AnomalySeverity;
  title: string;
  summary: string;
  handlingRule: string;
  impact: string;
  affectedFilingIds: string[];
  affectedFys: string[];
}

export interface LoanSummary {
  lender: string;
  amountInr: number;
  registeredFiling?: NormalizedFiling;
  repaidFiling?: NormalizedFiling;
  status: 'open' | 'repaid' | 'chronology_conflict' | 'orphan_repayment';
  note: string;
}

export interface DirectorEvent {
  date: string;
  fy: string;
  action: 'incorporated' | 'joined' | 'left';
  name: string;
  filingId: string;
}

export interface TimelineYearGroup {
  fy: string;
  startYear: number;
  headline: string;
  narrative: string;
  isMissingAccounts: boolean;
  isMissingAnnualReturn: boolean;
  events: NormalizedFiling[];
  financialSummary?: FinancialYearSummary;
  activeDirectorsAfterYear: string[];
  anomalyIds: string[];
}

export interface NarrativePhase {
  id: string;
  title: string;
  period: string;
  summary: string;
  tone: 'neutral' | 'growth' | 'caution' | 'alert';
}

export interface CompanyKpis {
  latestFy: string | null;
  latestRevenueInr: number | null;
  latestProfitInr: number | null;
  latestMarginPct: number | null;
  revenueGrowthMultipleFromFirst: number | null;
  totalEquityCapitalInr: number; // Initial capital + share allotments
  totalRaisedInr: number;
  debtExposureInr: number;
  debtStatusLabel: string;
  debtHasConflict: boolean;
  reportedAccountsYears: number;
  totalSpanYears: number;
  reportedAnnualReturnYears: number;
}

export interface DatasetStats {
  rawCount: number;
  validCount: number;
  canonicalCount: number;
  deduplicatedCount: number;
  supersededCount: number;
  flaggedCount: number;
  quarantinedCount: number;
  missingAccountsYears: number;
  missingAnnualReturnYears: number;
  parseTimeMs: number;
}

export interface CompanyStoryAnalysis {
  datasetStatus: 'ok' | 'empty' | 'fatal_error';
  fatalError?: string;
  companyName: string;
  datasetNote?: string;
  incorporationDate?: string;
  initialCapitalInr: number | null;
  totalSharesAllotted: number;
  inferredDirectors: string[];
  directorHistory: DirectorEvent[];
  loans: LoanSummary[];
  financialYears: FinancialYearSummary[];
  timeline: TimelineYearGroup[];
  anomalies: AnomalyItem[];
  allRecords: NormalizedFiling[];
  quarantinedRecords: QuarantinedRecord[];
  narrativePhases: NarrativePhase[];
  kpis: CompanyKpis;
  stats: DatasetStats;
}
