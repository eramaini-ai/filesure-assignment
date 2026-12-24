import { FlaskConical, ShieldCheck } from 'lucide-react';
import type { UnitDisplayMode } from '../../engine/types';

interface TopNavBarProps {
  unitMode: UnitDisplayMode;
  onUnitModeChange: (mode: UnitDisplayMode) => void;
  onOpenPlayground: () => void;
  sourceLabel: string;
}

const UNIT_OPTIONS: { value: UnitDisplayMode; label: string; title: string }[] = [
  { value: 'auto', label: 'Auto', title: 'Automatically scale to Lakhs or Crores' },
  { value: 'crores', label: 'Cr', title: 'Display all values in Crores (₹ Cr)' },
  { value: 'lakhs', label: 'L', title: 'Display all values in Lakhs (₹ L)' },
  { value: 'inr', label: '₹', title: 'Display exact Rupees (₹)' },
];

const NAV_LINKS = [
  { href: '#story', label: '60s Story' },
  { href: '#financials', label: 'Financials' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#data-quality', label: 'Data Quality' },
  { href: '#source-filings', label: 'Source Filings' },
];

export function TopNavBar({
  unitMode,
  onUnitModeChange,
  onOpenPlayground,
  sourceLabel,
}: TopNavBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                FileSure
              </span>
              <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-block">
                MCA Intelligence
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500" title={sourceLabel}>
              {sourceLabel}
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary sections">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
            role="group"
            aria-label="Currency display unit"
          >
            {UNIT_OPTIONS.map((opt) => {
              const active = unitMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  onClick={() => onUnitModeChange(opt.value)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenPlayground}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
          >
            <FlaskConical className="h-3.5 w-3.5 text-blue-600" />
            <span className="hidden sm:inline">Load / Test JSON</span>
            <span className="sm:hidden">JSON</span>
          </button>
        </div>
      </div>

      {/* Mobile & tablet quick jump pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {link.label}
          </a>
        ))}
      </div>
    </header>
  );
}
