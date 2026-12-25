import { useMemo, useState } from 'react';
import { Code2, Database, Search } from 'lucide-react';
import { formatCurrency, formatDateDisplay } from '../../engine/formatters';
import type {
  CompanyStoryAnalysis,
  FilingStatus,
  NormalizedFiling,
  UnitDisplayMode,
} from '../../engine/types';

interface SourceFilingsLedgerProps {
  analysis: CompanyStoryAnalysis;
  unitMode: UnitDisplayMode;
  onInspectFiling: (filing: NormalizedFiling) => void;
}

const STATUS_BADGES: Record<FilingStatus, string> = {
  canonical: 'bg-emerald-50 text-emerald-700',
  deduplicated: 'bg-slate-200 text-slate-700',
  superseded: 'bg-blue-50 text-blue-700',
  flagged: 'bg-rose-100 text-rose-800',
  quarantined: 'bg-rose-100 text-rose-800',
};

export function SourceFilingsLedger({
  analysis,
  unitMode,
  onInspectFiling,
}: SourceFilingsLedgerProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FilingStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return analysis.allRecords.filter((r) => {
      if (statusFilter !== 'all' && statusFilter !== 'quarantined' && r.status !== statusFilter) {
        return false;
      }
      if (statusFilter === 'quarantined') return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.form.toLowerCase().includes(q) ||
        r.effectiveFy.toLowerCase().includes(q) ||
        (r.lender ?? '').toLowerCase().includes(q) ||
        (r.directorName ?? '').toLowerCase().includes(q)
      );
    });
  }, [analysis.allRecords, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function keyValueSummary(r: NormalizedFiling): string {
    if (r.revenueInr !== undefined) {
      return `Rev ${formatCurrency(r.revenueInr, unitMode)} · Prof ${formatCurrency(r.profitInr, unitMode)}`;
    }
    if (r.shareholders !== undefined) return `${r.shareholders} shareholders`;
    if (r.capitalInr !== undefined) return `Cap ${formatCurrency(r.capitalInr, unitMode)}`;
    if (r.raisedInr !== undefined) return `${r.shares} shares · ${formatCurrency(r.raisedInr, unitMode)}`;
    if (r.amountInr !== undefined) return `${r.lender}: ${formatCurrency(r.amountInr, unitMode)}`;
    if (r.directorName) return r.directorName;
    return '—';
  }

  return (
    <section
      id="source-filings"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Source Filings &amp; Audit Provenance Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Every raw MCA filing preserved verbatim with normalization &amp; deduplication status
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by ID, form, FY, lender, name..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['all', `All (${analysis.allRecords.length})`],
              ['canonical', `Canonical (${analysis.stats.canonicalCount})`],
              ['deduplicated', `Deduplicated (${analysis.stats.deduplicatedCount})`],
              ['superseded', `Superseded (${analysis.stats.supersededCount})`],
              ['flagged', `Flagged (${analysis.stats.flaggedCount})`],
            ] as ['all' | FilingStatus, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setStatusFilter(val);
                setPage(1);
              }}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                statusFilter === val
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-3.5 py-2.5">#</th>
                <th className="px-3.5 py-2.5">ID</th>
                <th className="px-3.5 py-2.5">Form</th>
                <th className="px-3.5 py-2.5">Raw Filed → ISO</th>
                <th className="px-3.5 py-2.5">FY</th>
                <th className="px-3.5 py-2.5">Normalized Summary</th>
                <th className="px-3.5 py-2.5">Audit Status</th>
                <th className="px-3.5 py-2.5 text-right">Raw JSON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {pageItems.map((r) => (
                <tr key={r.uid} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2 font-mono text-[11px] text-slate-400">
                    {r.sourceIndex}
                  </td>
                  <td className="px-3.5 py-2 font-mono font-semibold text-slate-900">{r.id}</td>
                  <td className="px-3.5 py-2 font-medium text-slate-800">{r.form}</td>
                  <td className="px-3.5 py-2 font-mono text-[11px] text-slate-600">
                    {r.rawFiled !== r.filedDate ? (
                      <span>
                        <span className="text-amber-700">{r.rawFiled}</span> →{' '}
                        <span className="text-slate-900">{r.filedDate}</span>
                      </span>
                    ) : (
                      formatDateDisplay(r.filedDate)
                    )}
                  </td>
                  <td className="px-3.5 py-2 font-mono text-slate-700">
                    {r.explicitFy ?? `${r.derivedFy}*`}
                  </td>
                  <td className="px-3.5 py-2 tabular-nums text-slate-700">
                    {keyValueSummary(r)}
                  </td>
                  <td className="px-3.5 py-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGES[r.status]}`}
                      title={r.statusReason}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-3.5 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onInspectFiling(r)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Code2 className="h-3 w-3" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {safePage} of {totalPages} ({filtered.length.toLocaleString('en-IN')} matching
            records)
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

      {analysis.quarantinedRecords.length > 0 && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <h3 className="font-display text-xs font-bold tracking-wide text-rose-900 uppercase">
            Quarantined / Malformed Rows ({analysis.quarantinedRecords.length})
          </h3>
          <div className="mt-2 space-y-2">
            {analysis.quarantinedRecords.slice(0, 20).map((q) => (
              <div
                key={q.index}
                className="rounded-lg border border-rose-200 bg-white p-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-rose-800">
                    Row #{q.index} {q.id ? `(${q.id})` : ''}
                  </span>
                  <span className="text-rose-700">{q.reason}</span>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded bg-slate-900 p-2 font-mono text-[10px] text-slate-200">
                  {JSON.stringify(q.raw)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
