import { useEffect } from 'react';
import { X } from 'lucide-react';
import { formatCurrency, formatDateDisplay } from '../../engine/formatters';
import type { NormalizedFiling, UnitDisplayMode } from '../../engine/types';

interface RawJsonModalProps {
  filing: NormalizedFiling | null;
  unitMode: UnitDisplayMode;
  onClose: () => void;
}

export function RawJsonModal({ filing, unitMode, onClose }: RawJsonModalProps) {
  useEffect(() => {
    if (!filing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filing, onClose]);

  if (!filing) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Source filing ${filing.id}`}
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                {filing.id}
              </span>
              <h3 className="font-display text-base font-bold text-slate-900">
                {filing.form} — Source Provenance
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Source array index #{filing.sourceIndex} · Status:{' '}
              <strong className="uppercase text-slate-800">{filing.status}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Original Raw JSON Record
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
              {JSON.stringify(filing.raw, null, 2)}
            </pre>
          </div>

          <div className="space-y-3 text-xs">
            <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Normalized Interpretation
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Canonical Filed Date:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatDateDisplay(filing.filedDate)} ({filing.filedDate})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Effective FY:</span>
                <span className="font-mono font-semibold text-slate-900">
                  FY {filing.effectiveFy}
                </span>
              </div>
              {filing.revenueInr !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Normalized Revenue:</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatCurrency(filing.revenueInr, unitMode)}
                  </span>
                </div>
              )}
              {filing.profitInr !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Normalized Profit:</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatCurrency(filing.profitInr, unitMode)}
                  </span>
                </div>
              )}
              {filing.amountInr !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Normalized Amount:</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatCurrency(filing.amountInr, unitMode)}
                  </span>
                </div>
              )}
            </div>

            {filing.statusReason && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
                <div className="text-[10px] font-bold uppercase text-amber-800">
                  Resolution Decision
                </div>
                <p className="mt-1">{filing.statusReason}</p>
              </div>
            )}

            {filing.normalizationNotes.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Normalization Log
                </div>
                <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-700">
                  {filing.normalizationNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
