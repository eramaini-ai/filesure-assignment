import { useState } from 'react';
import { AlertOctagon, FileX2, RotateCcw } from 'lucide-react';
import type { NormalizedFiling, UnitDisplayMode } from './engine/types';
import { useFilingAnalysis } from './hooks/useFilingAnalysis';
import { CompanyHeader } from './components/layout/CompanyHeader';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { TopNavBar } from './components/layout/TopNavBar';
import { DatasetWarningBanner } from './components/overview/DatasetWarningBanner';
import { ExecutiveSummaryCard } from './components/overview/ExecutiveSummaryCard';
import { KpiMetricsGrid } from './components/overview/KpiMetricsGrid';
import { FinancialTrendsSection } from './components/charts/FinancialTrendsSection';
import { CompanyTimelineSection } from './components/timeline/CompanyTimelineSection';
import { DataQualityDashboard } from './components/quality/DataQualityDashboard';
import { SourceFilingsLedger } from './components/filings/SourceFilingsLedger';
import { RawJsonModal } from './components/filings/RawJsonModal';
import { JsonPlaygroundDrawer } from './components/playground/JsonPlaygroundDrawer';

interface AppProps {
  initialData?: unknown;
}

export function App({ initialData }: AppProps) {
  const {
    analysis,
    isLoading,
    sourceLabel,
    previewUnitFix,
    setPreviewUnitFix,
    loadInput,
    resetToDefault,
  } = useFilingAnalysis(initialData);

  const [unitMode, setUnitMode] = useState<UnitDisplayMode>('auto');
  const [inspectedFiling, setInspectedFiling] = useState<NormalizedFiling | null>(null);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);

  return (
    <ErrorBoundary onReset={resetToDefault}>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <TopNavBar
          unitMode={unitMode}
          onUnitModeChange={setUnitMode}
          onOpenPlayground={() => setPlaygroundOpen(true)}
          sourceLabel={sourceLabel}
        />

        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
          {isLoading || !analysis ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-700" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                Normalizing MCA filings and running audit checks...
              </p>
            </div>
          ) : analysis.datasetStatus === 'fatal_error' ? (
            <div className="mx-auto my-8 max-w-xl rounded-2xl border border-rose-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                  <AlertOctagon className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-display text-lg font-bold text-slate-900">
                    Unable to Parse Filing Input
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600">{analysis.fatalError}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={resetToDefault}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore Tarangini Dataset
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaygroundOpen(true)}
                      className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Open JSON Playground
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : analysis.datasetStatus === 'empty' ? (
            <div className="mx-auto my-8 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <FileX2 className="h-6 w-6" />
              </div>
              <h1 className="mt-3 font-display text-lg font-bold text-slate-900">
                No Filings Found for {analysis.companyName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                The provided dataset contains zero MCA filing records. Load a valid JSON file or
                restore the default Tarangini Packaging dataset.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={resetToDefault}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore Tarangini Dataset
                </button>
              </div>
            </div>
          ) : (
            <>
              <DatasetWarningBanner analysis={analysis} />
              <CompanyHeader analysis={analysis} unitMode={unitMode} />
              <KpiMetricsGrid analysis={analysis} unitMode={unitMode} />
              <ExecutiveSummaryCard analysis={analysis} unitMode={unitMode} />
              <FinancialTrendsSection
                analysis={analysis}
                unitMode={unitMode}
                previewUnitFix={previewUnitFix}
                onTogglePreviewUnitFix={setPreviewUnitFix}
                onInspectFiling={setInspectedFiling}
              />
              <CompanyTimelineSection
                analysis={analysis}
                unitMode={unitMode}
                onInspectFiling={setInspectedFiling}
              />
              <DataQualityDashboard analysis={analysis} />
              <SourceFilingsLedger
                analysis={analysis}
                unitMode={unitMode}
                onInspectFiling={setInspectedFiling}
              />
            </>
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            FileSure MCA Filing Story Engine · All original records preserved verbatim · Synthetic
            assignment data for Tarangini Packaging Private Limited
          </div>
        </footer>

        <RawJsonModal
          filing={inspectedFiling}
          unitMode={unitMode}
          onClose={() => setInspectedFiling(null)}
        />

        <JsonPlaygroundDrawer
          isOpen={playgroundOpen}
          onClose={() => setPlaygroundOpen(false)}
          onLoadInput={loadInput}
          onResetDefault={resetToDefault}
        />
      </div>
    </ErrorBoundary>
  );
}

export default App;
