import { useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { AnomalyCategory, CompanyStoryAnalysis } from '../../engine/types';
import { AnomalyCard } from './AnomalyCard';
import { CoverageGapsMatrix } from './CoverageGapsMatrix';

interface DataQualityDashboardProps {
  analysis: CompanyStoryAnalysis;
}

type FilterKey = 'all' | AnomalyCategory;

export function DataQualityDashboard({ analysis }: DataQualityDashboardProps) {
  const [filter, setFilter] = useState<FilterKey>('all');

  const counts = useMemo(() => {
    const c: Record<AnomalyCategory, number> = {
      data_error: 0,
      legitimate_revision: 0,
      unusual_valid: 0,
      human_verification: 0,
    };
    for (const a of analysis.anomalies) {
      c[a.category]++;
    }
    return c;
  }, [analysis.anomalies]);

  const filtered = useMemo(() => {
    if (filter === 'all') return analysis.anomalies;
    return analysis.anomalies.filter((a) => a.category === filter);
  }, [analysis.anomalies, filter]);

  const tabs: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All Findings', count: analysis.anomalies.length },
    { key: 'human_verification', label: 'Needs Verification', count: counts.human_verification },
    { key: 'data_error', label: 'Data Errors', count: counts.data_error },
    { key: 'legitimate_revision', label: 'Revisions', count: counts.legitimate_revision },
    { key: 'unusual_valid', label: 'Unusual Valid', count: counts.unusual_valid },
  ];

  return (
    <section
      id="data-quality"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Data Quality, Anomaly Taxonomy &amp; Normalization Log
            </h2>
            <p className="text-xs text-slate-500">
              Separating ingestion errors from valid revisions, legitimate business volatility, and items requiring CA/legal verification
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              filter === tab.key
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                filter === tab.key ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
            No findings in this category for the current dataset.
          </div>
        ) : (
          filtered.map((anom) => <AnomalyCard key={anom.id} anomaly={anom} />)
        )}
      </div>

      <CoverageGapsMatrix financialYears={analysis.financialYears} />
    </section>
  );
}
