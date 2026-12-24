import { Building2, Calendar, CheckCircle2, Info, Users, AlertCircle } from 'lucide-react';
import { formatCurrency, formatDateDisplay } from '../../engine/formatters';
import type { CompanyStoryAnalysis, UnitDisplayMode } from '../../engine/types';

interface CompanyHeaderProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
}

export function CompanyHeader({ analysis, unitMode }: CompanyHeaderProps) {
  const criticalCount = analysis.anomalies.filter((a) => a.severity === 'critical').length;
  const warningCount = analysis.anomalies.filter((a) => a.severity === 'warning').length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white uppercase">
              <Building2 className="h-3.5 w-3.5 text-blue-300" />
              Private Limited · India MCA Extract
            </span>
            {analysis.datasetNote && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                <Info className="h-3 w-3 text-slate-400" />
                {analysis.datasetNote}
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {analysis.companyName}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Audited corporate filing story & financial intelligence reconstructed from{' '}
              <span className="font-semibold text-slate-900">
                {analysis.stats.rawCount.toLocaleString('en-IN')}
              </span>{' '}
              raw MCA records ({analysis.stats.canonicalCount} canonical,{' '}
              {analysis.stats.deduplicatedCount} deduplicated, {analysis.stats.supersededCount}{' '}
              superseded).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Incorporated:{' '}
              <strong className="font-semibold text-slate-900">
                {formatDateDisplay(analysis.incorporationDate)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              Inferred Active Directors:{' '}
              <strong className="font-semibold text-slate-900">
                {analysis.inferredDirectors.length > 0
                  ? analysis.inferredDirectors.join(', ')
                  : 'Not recorded'}
              </strong>
            </span>
            {analysis.initialCapitalInr !== null && (
              <span>
                Initial Capital:{' '}
                <strong className="font-semibold tabular-nums text-slate-900">
                  {formatCurrency(analysis.initialCapitalInr, unitMode)}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Audit Trust & Verification Summary Box */}
        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50/80 p-4 lg:w-72">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Filing Audit Status
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {analysis.stats.parseTimeMs}ms
            </span>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Auto-Normalized Issues
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {analysis.stats.deduplicatedCount + analysis.stats.supersededCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertCircle className="h-3.5 w-3.5" />
                Warnings / Gaps
              </span>
              <span className="font-mono font-semibold text-slate-900">{warningCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium">
                <AlertCircle className="h-3.5 w-3.5" />
                Critical Verification Flags
              </span>
              <span className="font-mono font-semibold text-rose-700">{criticalCount}</span>
            </div>
          </div>
          <a
            href="#data-quality"
            className="mt-3 block w-full rounded-lg border border-slate-200 bg-white py-1.5 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Inspect Data Quality Report →
          </a>
        </div>
      </div>
    </section>
  );
}
