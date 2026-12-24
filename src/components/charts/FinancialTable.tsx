import { AlertTriangle, FileText } from 'lucide-react';
import { formatCurrency, formatDateDisplay, formatPct } from '../../engine/formatters';
import type { FinancialYearSummary, NormalizedFiling, UnitDisplayMode } from '../../engine/types';

interface FinancialTableProps {
  financialYears: FinancialYearSummary[];
  unitMode: UnitDisplayMode;
  previewUnitFix: boolean;
  onInspectFiling: (filing: NormalizedFiling) => void;
}

export function FinancialTable({
  financialYears,
  unitMode,
  previewUnitFix,
  onInspectFiling,
}: FinancialTableProps) {
  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-3.5 py-2.5">FY</th>
              <th className="px-3.5 py-2.5">Source ID</th>
              <th className="px-3.5 py-2.5">Filed Date</th>
              <th className="px-3.5 py-2.5">Raw Unit</th>
              <th className="px-3.5 py-2.5 text-right">Revenue</th>
              <th className="px-3.5 py-2.5 text-right">Net Profit</th>
              <th className="px-3.5 py-2.5 text-right">Margin</th>
              <th className="px-3.5 py-2.5 text-right">YoY Rev</th>
              <th className="px-3.5 py-2.5">Audit Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {financialYears.map((fy) => {
              const useCorrected = previewUnitFix && fy.suspectedUnitCorrected !== undefined;
              const rev = useCorrected ? fy.suspectedUnitCorrected!.revenueInr : fy.revenueInr;
              const prof = useCorrected ? fy.suspectedUnitCorrected!.profitInr : fy.profitInr;
              const yoy = useCorrected ? fy.suspectedUnitCorrected!.yoyRevenuePct : fy.yoyRevenuePct;

              if (fy.status === 'missing') {
                return (
                  <tr key={fy.fy} className="bg-amber-50/40">
                    <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">
                      {fy.fy}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-400">—</td>
                    <td className="px-3.5 py-2.5 text-slate-400">—</td>
                    <td className="px-3.5 py-2.5 text-slate-400">—</td>
                    <td className="px-3.5 py-2.5 text-right text-amber-700 font-medium" colSpan={4}>
                      Missing Accounts Filing (Not Interpolated)
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Data Gap
                      </span>
                    </td>
                  </tr>
                );
              }

              const filing = fy.canonicalFiling!;
              const isRevised = fy.supersededFilings.length > 0;
              const isFlagged = fy.status === 'flagged';

              return (
                <tr
                  key={fy.fy}
                  className={isFlagged ? 'bg-rose-50/35' : 'hover:bg-slate-50/70'}
                >
                  <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">
                    {fy.fy}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => onInspectFiling(filing)}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                      title="Inspect raw JSON record"
                    >
                      <FileText className="h-3 w-3" />
                      {filing.id}
                    </button>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-600">
                    {formatDateDisplay(filing.filedDate)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                      {filing.unit}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(rev, unitMode)}
                    {useCorrected && (
                      <span className="ml-1 text-[10px] font-semibold text-amber-700">*</span>
                    )}
                  </td>
                  <td
                    className={`px-3.5 py-2.5 text-right font-semibold tabular-nums ${
                      (prof ?? 0) < 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(prof, unitMode)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums text-slate-700">
                    {fy.marginPct !== null ? `${fy.marginPct.toFixed(2)}%` : '—'}
                  </td>
                  <td
                    className={`px-3.5 py-2.5 text-right tabular-nums ${
                      yoy !== null && yoy < 0
                        ? 'text-rose-700'
                        : yoy !== null && yoy > 0
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {formatPct(yoy)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    {isFlagged ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                        <AlertTriangle className="h-3 w-3" />
                        {useCorrected ? 'Preview: Crores' : 'Unit Suspect'}
                      </span>
                    ) : isRevised ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                        Revised (vs {fy.supersededFilings.map((s) => s.id).join(', ')})
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        Canonical
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
