import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Landmark,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { formatCurrency, formatDateDisplay, formatNumberIn } from '../../engine/formatters';
import type { NormalizedFiling, TimelineYearGroup, UnitDisplayMode } from '../../engine/types';

interface YearGroupCardProps {
  group: TimelineYearGroup;
  unitMode: UnitDisplayMode;
  onInspectFiling: (filing: NormalizedFiling) => void;
}

function describeEvent(filing: NormalizedFiling, unitMode: UnitDisplayMode): string {
  const form = filing.form.toLowerCase();
  if (form === 'incorporation') {
    return `Incorporated with ${formatCurrency(filing.capitalInr, unitMode)} capital; directors: ${filing.directors?.join(', ')}`;
  }
  if (form === 'accounts') {
    return `Rev ${formatCurrency(filing.revenueInr, unitMode)} · Profit ${formatCurrency(filing.profitInr, unitMode)} (filed in ${filing.unit})`;
  }
  if (form === 'annual return') {
    return `${filing.shareholders} shareholder(s) reported`;
  }
  if (form === 'share allotment') {
    return `Allotted ${formatNumberIn(filing.shares)} shares raising ${formatCurrency(filing.raisedInr, unitMode)}`;
  }
  if (form === 'loan registered') {
    return `Charge/loan registered: ${formatCurrency(filing.amountInr, unitMode)} (${filing.lender})`;
  }
  if (form === 'loan repaid') {
    return `Loan repayment recorded: ${formatCurrency(filing.amountInr, unitMode)} (${filing.lender})`;
  }
  if (form === 'director left') {
    return `${filing.directorName} resigned as director`;
  }
  if (form === 'director joined') {
    return `${filing.directorName} appointed as director`;
  }
  return `Corporate filing (${filing.form})`;
}

function eventIcon(form: string) {
  const f = form.toLowerCase();
  if (f === 'accounts') return <TrendingUp className="h-3.5 w-3.5 text-blue-600" />;
  if (f.includes('loan')) return <Landmark className="h-3.5 w-3.5 text-indigo-600" />;
  if (f.includes('director') || f === 'incorporation')
    return <UserCheck className="h-3.5 w-3.5 text-emerald-600" />;
  return <FileText className="h-3.5 w-3.5 text-slate-500" />;
}

export function YearGroupCard({ group, unitMode, onInspectFiling }: YearGroupCardProps) {
  const [showAllEvents, setShowAllEvents] = useState(false);
  const maxInitial = 8;
  const visibleEvents = showAllEvents ? group.events : group.events.slice(0, maxInitial);
  const hasMore = group.events.length > maxInitial;

  const isFlagged = group.financialSummary?.status === 'flagged';
  const hasGap = group.isMissingAccounts;

  return (
    <article
      className={`relative rounded-2xl border p-4 transition sm:p-5 ${
        isFlagged
          ? 'border-rose-200 bg-rose-50/25'
          : hasGap
            ? 'border-amber-200 bg-amber-50/25'
            : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
              FY {group.fy}
            </span>
            <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base">
              {group.headline}
            </h3>
            {hasGap && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3" />
                Missing Accounts
              </span>
            )}
            {isFlagged && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                <AlertTriangle className="h-3 w-3" />
                Unit Mismatch Suspect
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
            {group.narrative}
          </p>
        </div>

        {group.activeDirectorsAfterYear.length > 0 && (
          <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Users className="h-3 w-3" />
              Board ({group.activeDirectorsAfterYear.length}):
            </span>{' '}
            {group.activeDirectorsAfterYear.join(', ')}
          </div>
        )}
      </div>

      {group.events.length > 0 && (
        <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3">
          {visibleEvents.map((ev) => (
            <div
              key={ev.uid}
              className="flex flex-col gap-1 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-wrap items-center gap-2">
                {eventIcon(ev.form)}
                <button
                  type="button"
                  onClick={() => onInspectFiling(ev)}
                  className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 ring-1 ring-slate-200 hover:bg-blue-50"
                >
                  {ev.id}
                </button>
                <span className="font-semibold text-slate-900">{ev.form}</span>
                {ev.status === 'superseded' && (
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    Superseded
                  </span>
                )}
                {ev.note && (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                    {ev.note}
                  </span>
                )}
                <span className="text-slate-600">{describeEvent(ev, unitMode)}</span>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-slate-500">
                {formatDateDisplay(ev.filedDate)}
              </span>
            </div>
          ))}

          {hasMore && (
            <button
              type="button"
              onClick={() => setShowAllEvents(!showAllEvents)}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              {showAllEvents ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" /> Show fewer events
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" /> Show all {group.events.length} events in FY {group.fy}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
