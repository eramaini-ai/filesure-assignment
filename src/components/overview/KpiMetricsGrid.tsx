import { AlertTriangle, FileCheck2, Landmark, TrendingUp, Wallet } from 'lucide-react';
import { formatCurrency } from '../../engine/formatters';
import type { CompanyStoryAnalysis, UnitDisplayMode } from '../../engine/types';

interface KpiMetricsGridProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
}

export function KpiMetricsGrid({ analysis, unitMode }: KpiMetricsGridProps) {
  const { kpis } = analysis;
  const revMultiple = kpis.revenueGrowthMultipleFromFirst;
  const conflictLoan = analysis.loans.find((l) => l.status === 'chronology_conflict');

  return (
    <section aria-label="Key financial and compliance metrics" className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
      {/* 1. Latest Revenue */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Latest Revenue</span>
          <TrendingUp className="h-4 w-4 text-blue-600" />
        </div>
        <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900">
          {formatCurrency(kpis.latestRevenueInr, unitMode)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>{kpis.latestFy ? `FY ${kpis.latestFy}` : 'No accounts'}</span>
          {revMultiple !== null && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
              {revMultiple.toFixed(1)}x since FY17
            </span>
          )}
        </div>
      </div>

      {/* 2. Latest Net Profit */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Latest Net Profit</span>
          <Wallet className="h-4 w-4 text-emerald-600" />
        </div>
        <div
          className={`mt-2 font-display text-2xl font-bold tabular-nums ${
            (kpis.latestProfitInr ?? 0) < 0 ? 'text-rose-700' : 'text-slate-900'
          }`}
        >
          {formatCurrency(kpis.latestProfitInr, unitMode)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>{kpis.latestFy ? `FY ${kpis.latestFy}` : '—'}</span>
          {kpis.latestMarginPct !== null && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold tabular-nums text-slate-700">
              {kpis.latestMarginPct.toFixed(2)}% margin
            </span>
          )}
        </div>
      </div>

      {/* 3. Equity Capital Raised */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Capital &amp; Equity Raised</span>
          <Wallet className="h-4 w-4 text-indigo-600" />
        </div>
        <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900">
          {formatCurrency(kpis.totalEquityCapitalInr, unitMode)}
        </div>
        <div className="mt-1 text-[11px] text-slate-500">
          {formatCurrency(analysis.initialCapitalInr, unitMode)} initial +{' '}
          {formatCurrency(kpis.totalRaisedInr, unitMode)} allotted
        </div>
      </div>

      {/* 4. Debt / Charge Status */}
      <div
        className={`rounded-2xl border p-4 shadow-xs ${
          kpis.debtHasConflict
            ? 'border-rose-200 bg-rose-50/40'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Debt / Charge Status</span>
          {kpis.debtHasConflict ? (
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          ) : (
            <Landmark className="h-4 w-4 text-slate-500" />
          )}
        </div>
        <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900">
          {kpis.debtExposureInr > 0
            ? formatCurrency(kpis.debtExposureInr, unitMode)
            : '₹0'}
        </div>
        <div
          className={`mt-1 text-[11px] font-medium ${
            kpis.debtHasConflict ? 'text-rose-700' : 'text-slate-500'
          }`}
        >
          {kpis.debtHasConflict && conflictLoan
            ? `Unverified: ${conflictLoan.repaidFiling?.id ?? 'Repayment'} predates ${conflictLoan.registeredFiling?.id ?? 'Registration'}`
            : kpis.debtStatusLabel}
        </div>
      </div>

      {/* 5. Filing Coverage */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Filing Coverage</span>
          <FileCheck2 className="h-4 w-4 text-amber-600" />
        </div>
        <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900">
          {kpis.reportedAccountsYears} / {kpis.totalSpanYears}{' '}
          <span className="text-sm font-semibold text-slate-500">FYs</span>
        </div>
        <div className="mt-1 text-[11px] text-slate-500">
          Accounts: {kpis.reportedAccountsYears}/{kpis.totalSpanYears} · Annual Returns:{' '}
          <span className="font-semibold text-amber-700">
            {kpis.reportedAnnualReturnYears}/{kpis.totalSpanYears}
          </span>
        </div>
      </div>
    </section>
  );
}
