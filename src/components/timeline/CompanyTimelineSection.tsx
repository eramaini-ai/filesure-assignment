import { useMemo, useState } from 'react';
import { CalendarRange } from 'lucide-react';
import type { CompanyStoryAnalysis, NormalizedFiling, UnitDisplayMode } from '../../engine/types';
import { YearGroupCard } from './YearGroupCard';

interface CompanyTimelineSectionProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
  onInspectFiling: (filing: NormalizedFiling) => void;
}

type TimelineFilter = 'all' | 'financials' | 'corporate' | 'anomalies';

export function CompanyTimelineSection({
  analysis,
  unitMode,
  onInspectFiling,
}: CompanyTimelineSectionProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filtered = useMemo(() => {
    return analysis.timeline.filter((g) => {
      if (filter === 'all') return true;
      if (filter === 'financials') return !g.isMissingAccounts;
      if (filter === 'corporate') {
        return g.events.some(
          (e) =>
            e.form.toLowerCase() !== 'accounts' && e.form.toLowerCase() !== 'annual return',
        );
      }
      if (filter === 'anomalies') {
        return (
          g.isMissingAccounts ||
          g.financialSummary?.status === 'flagged' ||
          g.financialSummary?.supersededFilings.length ||
          g.events.some((e) => e.form.toLowerCase().includes('loan'))
        );
      }
      return true;
    });
  }, [analysis.timeline, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section
      id="timeline"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
            <CalendarRange className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Year-by-Year Company Timeline
            </h2>
            <p className="text-xs text-slate-500">
              Chronological reconstruction across Indian Financial Years (Apr–Mar)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['all', 'All Years'],
              ['financials', 'Reported Accounts'],
              ['corporate', 'Key Events'],
              ['anomalies', 'Gaps & Caveats'],
            ] as [TimelineFilter, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setFilter(val);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                filter === val
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-3.5">
        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
            No timeline years match the current filter.
          </div>
        ) : (
          visible.map((group) => (
            <YearGroupCard
              key={group.fy}
              group={group}
              unitMode={unitMode}
              onInspectFiling={onInspectFiling}
            />
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
          <span>
            Showing page {safePage} of {totalPages} ({filtered.length} financial years)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
