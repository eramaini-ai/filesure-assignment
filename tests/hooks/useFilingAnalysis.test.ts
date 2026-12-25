import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { useFilingAnalysis } from '../../src/hooks/useFilingAnalysis';

describe('useFilingAnalysis Hook', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads /data/filings.json on mount when initialData is omitted', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => filingsData,
    } as Response);

    const { result } = renderHook(() => useFilingAnalysis());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.analysis?.companyName).toBe('Tarangini Packaging Private Limited');
    expect(result.current.sourceLabel).toMatch(/Tarangini Default Dataset/i);
  });

  it('transitions to fatal_error when fetch returns non-OK HTTP status or network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
    } as Response);

    const { result } = renderHook(() => useFilingAnalysis());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.analysis?.datasetStatus).toBe('fatal_error');
    expect(result.current.analysis?.fatalError).toMatch(/HTTP 500/);

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network offline'));
    act(() => {
      result.current.resetToDefault();
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.analysis?.fatalError).toMatch(/Network offline/);
  });

  it('loadInput updates sourceLabel and resets previewUnitFix to false', async () => {
    const { result } = renderHook(() => useFilingAnalysis(filingsData));

    act(() => {
      result.current.setPreviewUnitFix(true);
    });
    expect(result.current.previewUnitFix).toBe(true);

    act(() => {
      result.current.loadInput(
        {
          company: 'Custom Test Ltd',
          filings: [
            {
              id: 'C1',
              form: 'Incorporation',
              filed: '2022-05-01',
              financial_year: null,
              directors: ['Neha Rao'],
              capital_inr: 100000,
            },
          ],
        },
        'Custom Upload',
      );
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.previewUnitFix).toBe(false);
    expect(result.current.sourceLabel).toBe('Custom Upload');
    expect(result.current.analysis?.companyName).toBe('Custom Test Ltd');
  });
});
