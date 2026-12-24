import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type { CompanyStoryAnalysis } from '../../engine/types';

interface DatasetWarningBannerProps {
  analysis: CompanyStoryAnalysis;
}

export function DatasetWarningBanner({ analysis }: DatasetWarningBannerProps) {
  const criticalItems = analysis.anomalies.filter((a) => a.severity === 'critical');
  const quarantined = analysis.stats.quarantinedCount;

  if (criticalItems.length === 0 && quarantined === 0) return null;

  return (
    <div
      role="region"
      aria-label="Critical data verification alerts"
      className="rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-950"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {quarantined > 0 ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          )}
          <div className="text-xs leading-relaxed sm:text-[13px]">
            <strong className="font-semibold">
              {criticalItems.length} item{criticalItems.length !== 1 ? 's' : ''} require human
              verification
            </strong>
            {quarantined > 0 && (
              <span>
                {' '}
                and <strong>{quarantined} corrupt record(s)</strong> were safely quarantined
              </span>
            )}
            :{' '}
            {criticalItems.map((c, idx) => (
              <span key={c.id}>
                {idx > 0 ? ' · ' : ''}
                {c.title}
              </span>
            ))}
            . Raw records remain unaltered.
          </div>
        </div>
        <a
          href="#data-quality"
          className="shrink-0 self-start rounded-lg bg-amber-900/10 px-3 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-900/20 sm:self-center"
        >
          View Details
        </a>
      </div>
    </div>
  );
}
