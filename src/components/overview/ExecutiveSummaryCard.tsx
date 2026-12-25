import { ArrowRight, BookOpen, Briefcase, Landmark, Users } from 'lucide-react';
import { formatCurrency, formatDateDisplay, formatNumberIn } from '../../engine/formatters';
import type { CompanyStoryAnalysis, NarrativePhase, UnitDisplayMode } from '../../engine/types';

interface ExecutiveSummaryCardProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
}

const TONE_STYLES: Record<NarrativePhase['tone'], { badge: string; border: string }> = {
  neutral: {
    badge: 'bg-slate-100 text-slate-700',
    border: 'border-slate-200',
  },
  growth: {
    badge: 'bg-emerald-50 text-emerald-700',
    border: 'border-emerald-200/80',
  },
  caution: {
    badge: 'bg-amber-50 text-amber-800',
    border: 'border-amber-200/80',
  },
  alert: {
    badge: 'bg-rose-50 text-rose-700',
    border: 'border-rose-200/80',
  },
};

export function ExecutiveSummaryCard({ analysis, unitMode }: ExecutiveSummaryCardProps) {
  const firstShares = analysis.totalSharesAllotted;
  const founders = analysis.directorHistory
    .filter((d) => d.action === 'incorporated')
    .map((d) => d.name);
  const boardChanges = analysis.directorHistory.filter(
    (d) => d.action === 'joined' || d.action === 'left',
  );
  const allotmentFilings = analysis.allRecords.filter(
    (r) => r.status === 'canonical' && r.form.toLowerCase() === 'share allotment',
  );
  const arYears = analysis.financialYears.filter((f) => f.shareholders !== null);
  const firstAr = arYears[0];
  const lastAr = arYears[arYears.length - 1];

  return (
    <section id="story" className="scroll-mt-24 space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                The Company Story in 60 Seconds
              </h2>
              <p className="text-xs text-slate-500">
                Plain-English synthesis for business owners, CAs, and legal reviewers
              </p>
            </div>
          </div>
          <span className="self-start rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:self-auto">
            {analysis.kpis.reportedAccountsYears} reported FYs · {analysis.stats.missingAccountsYears} missing FY
          </span>
        </div>

        <div className="mt-5 grid gap-3.5 md:grid-cols-2">
          {analysis.narrativePhases.map((phase, idx) => {
            const tone = TONE_STYLES[phase.tone];
            return (
              <article
                key={phase.id}
                className={`rounded-xl border ${tone.border} bg-slate-50/40 p-4`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {idx + 1}. {phase.title}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone.badge}`}>
                    {phase.period}
                  </span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-700">{phase.summary}</p>
              </article>
            );
          })}
        </div>

        {/* Governance, Equity & Debt Quick Fact Strip */}
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div className="text-xs">
              <div className="font-semibold text-slate-900">Board Evolution</div>
              <div className="mt-0.5 text-slate-600">
                {analysis.directorHistory.length > 0 ? (
                  <>
                    {founders.length > 0 && <>Founded by {founders.join(' & ')}</>}
                    {boardChanges.length > 0 && (
                      <>
                        {founders.length > 0 ? '; ' : ''}
                        {boardChanges.map((ev, idx) => (
                          <span key={`${ev.filingId}-${ev.name}`}>
                            {idx > 0 ? ', ' : ''}
                            on <span className="font-medium text-slate-800">{formatDateDisplay(ev.date)}</span>,{' '}
                            {ev.name} {ev.action === 'left' ? 'exited' : 'joined'}
                          </span>
                        ))}
                      </>
                    )}
                    {analysis.inferredDirectors.length > 0 && (
                      <span className="block text-[11px] text-slate-500">
                        (inferred current: {analysis.inferredDirectors.join(', ')})
                      </span>
                    )}
                  </>
                ) : (
                  'No director filings recorded.'
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div className="text-xs">
              <div className="font-semibold text-slate-900">Equity &amp; Shareholders</div>
              <div className="mt-0.5 text-slate-600">
                {firstShares > 0 ? (
                  <>
                    Allotted <span className="font-semibold tabular-nums">{formatNumberIn(firstShares)}</span>{' '}
                    shares raising{' '}
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(analysis.kpis.totalRaisedInr, unitMode)}
                    </span>{' '}
                    ({allotmentFilings.length === 1
                      ? formatDateDisplay(allotmentFilings[0].filedDate)
                      : `${allotmentFilings.length} rounds`}).{' '}
                  </>
                ) : (
                  'No share allotment filings recorded. '
                )}
                {arYears.length >= 2 ? (
                  firstAr.shareholders !== lastAr.shareholders ? (
                    <>
                      Shareholders grew{' '}
                      <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                        {firstAr.shareholders} <ArrowRight className="h-3 w-3" /> {lastAr.shareholders}
                      </span>{' '}
                      by FY {lastAr.fy}.
                    </>
                  ) : (
                    <>Shareholders remained at {lastAr.shareholders} through FY {lastAr.fy}.</>
                  )
                ) : arYears.length === 1 ? (
                  <>Annual Return reported {arYears[0].shareholders} shareholder(s) in FY {arYears[0].fy}.</>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div className="text-xs">
              <div className="font-semibold text-slate-900">Debt &amp; Charge Register</div>
              <div className="mt-0.5 text-slate-600">
                {analysis.loans.length > 0 ? (
                  analysis.loans.map((loan) => (
                    <div key={`${loan.lender}-${loan.amountInr}`}>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(loan.amountInr, unitMode)}
                      </span>{' '}
                      ({loan.lender}) —{' '}
                      <span
                        className={
                          loan.status === 'chronology_conflict'
                            ? 'font-semibold text-rose-700'
                            : 'font-semibold text-emerald-700'
                        }
                      >
                        {loan.status === 'chronology_conflict'
                          ? `Repayment (${formatDateDisplay(loan.repaidFiling?.filedDate)}) precedes registration (${formatDateDisplay(loan.registeredFiling?.filedDate)})`
                          : loan.status}
                      </span>
                    </div>
                  ))
                ) : (
                  'No charge or loan filings recorded.'
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
