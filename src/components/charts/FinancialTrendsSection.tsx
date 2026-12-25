import { useState } from 'react';
import { AlertCircle, BarChart3, Eye } from 'lucide-react';
import { formatCurrency, formatPct } from '../../engine/formatters';
import type {
  CompanyStoryAnalysis,
  NormalizedFiling,
  UnitDisplayMode,
} from '../../engine/types';
import { FinancialTable } from './FinancialTable';
import { RevenueProfitChart } from './RevenueProfitChart';

interface FinancialTrendsSectionProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
  previewUnitFix: boolean;
  onTogglePreviewUnitFix: (val: boolean) => void;
  onInspectFiling: (filing: NormalizedFiling) => void;
}

export function FinancialTrendsSection({
  analysis,
  unitMode,
  previewUnitFix,
  onTogglePreviewUnitFix,
  onInspectFiling,
}: FinancialTrendsSectionProps) {
  const [chartMode, setChartMode] = useState<'revenue_profit' | 'margin'>('revenue_profit');

  const flaggedFy = analysis.financialYears.find((f) => f.suspectedUnitCorrected);

  return (
    <section
      id="financials"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Revenue, Profitability &amp; Margin Trajectory
            </h2>
            <p className="text-xs text-slate-500">
              Normalized across rupees, lakhs &amp; crores · Deduplicated &amp; using revised statements
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartMode('revenue_profit')}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                chartMode === 'revenue_profit'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Revenue &amp; Profit
            </button>
            <button
              type="button"
              onClick={() => setChartMode('margin')}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                chartMode === 'margin'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Net Margin %
            </button>
          </div>

          {flaggedFy && (
            <button
              type="button"
              aria-pressed={previewUnitFix}
              onClick={() => onTogglePreviewUnitFix(!previewUnitFix)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                previewUnitFix
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {previewUnitFix
                ? `Previewing FY ${flaggedFy.fy} as Crores (Click to Revert)`
                : `Preview FY ${flaggedFy.fy} if Crores`}
            </button>
          )}
        </div>
      </div>

      {/* Legend & Preview Disclaimer */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-700" />
          Revenue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
          Net Profit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
          Net Loss / Flagged Outlier
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-100" />
          Missing FY (Unreported)
        </span>
      </div>

      {previewUnitFix && flaggedFy?.suspectedUnitCorrected && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>Non-Destructive Hypothesis Preview Active:</strong> FY {flaggedFy.fy} (
            {flaggedFy.canonicalFiling?.id}) is plotted at{' '}
            {formatCurrency(flaggedFy.suspectedUnitCorrected.revenueInr, unitMode)} revenue /{' '}
            {formatCurrency(flaggedFy.suspectedUnitCorrected.profitInr, unitMode)} profit
            {flaggedFy.suspectedUnitCorrected.yoyRevenuePct !== null
              ? ` (${formatPct(flaggedFy.suspectedUnitCorrected.yoyRevenuePct)} YoY)`
              : ''}{' '}
            to test scale continuity. The official source filing declares{' '}
            <code>&quot;unit&quot;: &quot;{flaggedFy.canonicalFiling?.unit}&quot;</code> and
            remains unmodified.
          </div>
        </div>
      )}

      <div className="mt-4">
        <RevenueProfitChart
          financialYears={analysis.financialYears}
          unitMode={unitMode}
          chartMode={chartMode}
          previewUnitFix={previewUnitFix}
        />
      </div>

      <FinancialTable
        financialYears={analysis.financialYears}
        unitMode={unitMode}
        previewUnitFix={previewUnitFix}
        onInspectFiling={onInspectFiling}
      />
    </section>
  );
}
