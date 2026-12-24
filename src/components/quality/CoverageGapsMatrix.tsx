import type { FinancialYearSummary } from '../../engine/types';

interface CoverageGapsMatrixProps {
  financialYears: FinancialYearSummary[];
}

export function CoverageGapsMatrix({ financialYears }: CoverageGapsMatrixProps) {
  if (financialYears.length === 0) return null;
  const displayYears =
    financialYears.length > 30 ? financialYears.slice(-30) : financialYears;

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-xs font-bold tracking-wide text-slate-900 uppercase">
            Statutory Filing Coverage Matrix (Accounts &amp; Annual Returns)
          </h3>
          <p className="text-[11px] text-slate-500">
            Visual audit of missing financial years and shareholder-reporting blind spots
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {displayYears.map((fy) => {
          const hasAcct = Boolean(fy.canonicalFiling);
          const hasAr = Boolean(fy.annualReturnFiling);
          const isFlagged = fy.status === 'flagged';
          const isRevised = fy.supersededFilings.length > 0;

          return (
            <div
              key={fy.fy}
              className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]"
            >
              <div className="font-mono font-bold text-slate-900">{fy.fy}</div>
              <div className="mt-1.5 space-y-1">
                <div
                  className={`rounded px-1.5 py-0.5 font-medium ${
                    isFlagged
                      ? 'bg-rose-100 text-rose-800'
                      : hasAcct
                        ? isRevised
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {isFlagged
                    ? 'Acct: Flagged'
                    : hasAcct
                      ? isRevised
                        ? 'Acct: Revised'
                        : 'Acct: Filed'
                      : 'Acct: Missing'}
                </div>
                <div
                  className={`rounded px-1.5 py-0.5 font-medium ${
                    hasAr ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {hasAr ? `AR: ${fy.shareholders} sh` : 'AR: Absent'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
