import { useCallback, useEffect, useState } from 'react';
import { analyzeCompanyFilings } from '../engine/buildCompanyStory';
import type { CompanyStoryAnalysis } from '../engine/types';

export interface UseFilingAnalysisState {
  analysis: CompanyStoryAnalysis | null;
  isLoading: boolean;
  sourceLabel: string;
  previewUnitFix: boolean;
  setPreviewUnitFix: (val: boolean) => void;
  loadInput: (input: unknown, label: string) => void;
  resetToDefault: () => void;
}

export function useFilingAnalysis(initialData?: unknown): UseFilingAnalysisState {
  const [analysis, setAnalysis] = useState<CompanyStoryAnalysis | null>(() =>
    initialData !== undefined ? analyzeCompanyFilings(initialData) : null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(initialData === undefined);
  const [sourceLabel, setSourceLabel] = useState<string>('Tarangini Default Dataset');
  const [previewUnitFix, setPreviewUnitFix] = useState<boolean>(false);

  const loadDefault = useCallback(async () => {
    setIsLoading(true);
    setPreviewUnitFix(false);
    try {
      const resp = await fetch('/data/filings.json');
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} while loading filings.json`);
      }
      const json = await resp.json();
      setAnalysis(analyzeCompanyFilings(json));
      setSourceLabel('Tarangini Default Dataset (filings.json)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load default dataset';
      setAnalysis({
        ...analyzeCompanyFilings(''),
        datasetStatus: 'fatal_error',
        fatalError: msg,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData === undefined) {
      void loadDefault();
    }
  }, [initialData, loadDefault]);

  const loadInput = useCallback((input: unknown, label: string) => {
    setPreviewUnitFix(false);
    // Defer slightly so loading state renders smoothly for 10k+ datasets
    setIsLoading(true);
    setTimeout(() => {
      const result = analyzeCompanyFilings(input);
      setAnalysis(result);
      setSourceLabel(label);
      setIsLoading(false);
    }, 10);
  }, []);

  const resetToDefault = useCallback(() => {
    void loadDefault();
  }, [loadDefault]);

  return {
    analysis,
    isLoading,
    sourceLabel,
    previewUnitFix,
    setPreviewUnitFix,
    loadInput,
    resetToDefault,
  };
}
