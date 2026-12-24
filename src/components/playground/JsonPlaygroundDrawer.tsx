import { useState, type ChangeEvent } from 'react';
import { FileUp, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  EMPTY_DATASET_JSON,
  generateLargeStressDataset,
  MALFORMED_JSON_TEXT,
  PARTIAL_CORRUPT_JSON,
} from '../../engine/presets';

interface JsonPlaygroundDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadInput: (input: unknown, label: string) => void;
  onResetDefault: () => void;
}

export function JsonPlaygroundDrawer({
  isOpen,
  onClose,
  onLoadInput,
  onResetDefault,
}: JsonPlaygroundDrawerProps) {
  const [pasteText, setPasteText] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onLoadInput(content, `Uploaded: ${file.name}`);
      onClose();
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Load or test custom JSON dataset"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Load or Stress-Test JSON Input
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Verify graceful handling of empty, malformed, partial, and 10,000-record datasets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5 text-xs">
          <div>
            <button
              type="button"
              onClick={() => {
                onResetDefault();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset to Tarangini Packaging Default
            </button>
          </div>

          <div>
            <div className="font-bold tracking-wider text-slate-500 uppercase text-[11px]">
              1-Click Resilience Presets
            </div>
            <div className="mt-2 grid gap-2">
              <button
                type="button"
                onClick={() => {
                  onLoadInput(EMPTY_DATASET_JSON, 'Preset: Empty Filings Array');
                  onClose();
                }}
                className="rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
              >
                <div className="font-semibold text-slate-900">Empty Dataset</div>
                <div className="text-[11px] text-slate-500">
                  Valid JSON shell with 0 filing records
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLoadInput(MALFORMED_JSON_TEXT, 'Preset: Malformed JSON Syntax');
                  onClose();
                }}
                className="rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
              >
                <div className="font-semibold text-slate-900">Malformed JSON Payload</div>
                <div className="text-[11px] text-slate-500">
                  Broken syntax demonstrating non-crashing recovery state
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLoadInput(PARTIAL_CORRUPT_JSON, 'Preset: Partial Corrupt (5 Valid + 3 Broken)');
                  onClose();
                }}
                className="rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"
              >
                <div className="font-semibold text-slate-900">Incomplete / Partial Corrupt Rows</div>
                <div className="text-[11px] text-slate-500">
                  Quarantines 3 broken records while rendering 5 valid filings
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const big = generateLargeStressDataset(10_000);
                  onLoadInput(big, 'Preset: 10,000-Record Stress Test');
                  onClose();
                }}
                className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-left hover:bg-blue-50"
              >
                <div>
                  <div className="font-semibold text-blue-900">
                    Unusually Large Input (10,000 Filings)
                  </div>
                  <div className="text-[11px] text-blue-700">
                    Benchmarks O(N) ingestion &amp; paginated ledger rendering
                  </div>
                </div>
                <Sparkles className="h-4 w-4 shrink-0 text-blue-600" />
              </button>
            </div>
          </div>

          <div>
            <div className="font-bold tracking-wider text-slate-500 uppercase text-[11px]">
              Upload Local .json File
            </div>
            <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-slate-600 hover:border-blue-400 hover:bg-blue-50/30">
              <FileUp className="h-4 w-4 text-blue-600" />
              <span className="font-medium">Choose a JSON file from disk</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <div className="font-bold tracking-wider text-slate-500 uppercase text-[11px]">
              Or Paste Raw JSON
            </div>
            <textarea
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"company": "...", "filings": [...]}'
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={() => {
                onLoadInput(pasteText, 'Pasted Custom JSON');
                onClose();
              }}
              className="mt-2 w-full rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
            >
              Analyze Pasted JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
