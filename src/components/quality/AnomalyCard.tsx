import { AlertCircle, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { AnomalyCategory, AnomalyItem } from '../../engine/types';

interface AnomalyCardProps {
  anomaly: AnomalyItem;
}

const CATEGORY_META: Record<
  AnomalyCategory,
  { label: string; badge: string; border: string }
> = {
  data_error: {
    label: 'Data Error (Auto-Handled)',
    badge: 'bg-slate-100 text-slate-800',
    border: 'border-slate-200',
  },
  legitimate_revision: {
    label: 'Potentially Legitimate Revision',
    badge: 'bg-blue-100 text-blue-800',
    border: 'border-blue-200',
  },
  unusual_valid: {
    label: 'Unusual but Valid Financial Change',
    badge: 'bg-emerald-100 text-emerald-800',
    border: 'border-emerald-200',
  },
  human_verification: {
    label: 'Requires Human Verification',
    badge: 'bg-rose-100 text-rose-800',
    border: 'border-rose-200',
  },
};

function severityIcon(severity: AnomalyItem['severity']) {
  if (severity === 'critical') return <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />;
  if (severity === 'warning') return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />;
  return <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />;
}

export function AnomalyCard({ anomaly }: AnomalyCardProps) {
  const cat = CATEGORY_META[anomaly.category];

  return (
    <article className={`rounded-xl border ${cat.border} bg-white p-4 shadow-2xs`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          {severityIcon(anomaly.severity)}
          <h3 className="font-display text-sm font-bold text-slate-900">{anomaly.title}</h3>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}>
          {cat.label}
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-700">{anomaly.summary}</p>

      <div className="mt-3 grid gap-2.5 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            How FileSure Handled This
          </div>
          <p className="mt-0.5 text-slate-700">{anomaly.handlingRule}</p>
        </div>
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            Audit &amp; Decision Impact
          </div>
          <p className="mt-0.5 text-slate-700">{anomaly.impact}</p>
        </div>
      </div>

      {(anomaly.affectedFilingIds.length > 0 || anomaly.affectedFys.length > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
          <HelpCircle className="h-3 w-3 text-slate-400" />
          {anomaly.affectedFilingIds.slice(0, 8).map((id, idx) => (
            <span
              key={`${id}-${idx}`}
              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700"
            >
              {id}
            </span>
          ))}
          {anomaly.affectedFys.map((fy, idx) => (
            <span
              key={`${fy}-${idx}`}
              className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-blue-700"
            >
              FY {fy}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
