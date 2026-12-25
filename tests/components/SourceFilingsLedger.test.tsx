import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { SourceFilingsLedger } from '../../src/components/filings/SourceFilingsLedger';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';
import { generateLargeStressDataset, PARTIAL_CORRUPT_JSON } from '../../src/engine/presets';

describe('SourceFilingsLedger', () => {
  it('filters by search query, status tabs (including Flagged), and opens Raw JSON callback', () => {
    const analysis = analyzeCompanyFilings(filingsData);
    const onInspect = vi.fn();

    render(
      <SourceFilingsLedger
        analysis={analysis}
        unitMode="auto"
        onInspectFiling={onInspect}
      />,
    );

    // Search by lender
    const search = screen.getByPlaceholderText(/Filter by ID, form, FY, lender, name/i);
    fireEvent.change(search, { target: { value: 'Sample Bank' } });
    expect(screen.getByText('S1102')).toBeInTheDocument();
    expect(screen.getByText('S1190')).toBeInTheDocument();
    expect(screen.queryByText('S1001')).not.toBeInTheDocument();

    // Clear search & filter by Deduplicated
    fireEvent.change(search, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Deduplicated \(1\)/i }));
    expect(screen.getByText('S1081')).toBeInTheDocument();

    // Filter by Superseded
    fireEvent.click(screen.getByRole('button', { name: /Superseded \(1\)/i }));
    expect(screen.getByText('S1166')).toBeInTheDocument();

    // Inspect button triggers callback
    fireEvent.click(screen.getByRole('button', { name: /Inspect/i }));
    expect(onInspect).toHaveBeenCalledTimes(1);
  });

  it('filters Flagged records and displays Quarantined Rows panel', () => {
    const conflictAnalysis = analyzeCompanyFilings({
      company: 'Conflict Co',
      filings: [
        {
          id: 'F1',
          form: 'Accounts',
          filed: '2023-10-10',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 50,
          profit: 5,
        },
        {
          id: 'F1',
          form: 'Accounts',
          filed: '2023-10-10',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 90,
          profit: 9,
        },
      ],
    });

    const { unmount } = render(
      <SourceFilingsLedger
        analysis={conflictAnalysis}
        unitMode="auto"
        onInspectFiling={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Flagged \(2\)/i }));
    expect(screen.getAllByText('F1')).toHaveLength(2);
    unmount();

    const partialAnalysis = analyzeCompanyFilings(PARTIAL_CORRUPT_JSON);
    render(
      <SourceFilingsLedger
        analysis={partialAnalysis}
        unitMode="auto"
        onInspectFiling={vi.fn()}
      />,
    );
    expect(screen.getByText(/Quarantined \/ Malformed Rows \(3\)/i)).toBeInTheDocument();
  });

  it('paginates large datasets cleanly at 25 rows per page', () => {
    const big = analyzeCompanyFilings(generateLargeStressDataset(60));
    render(
      <SourceFilingsLedger analysis={big} unitMode="auto" onInspectFiling={vi.fn()} />,
    );

    expect(screen.getByText(/Page 1 of 3 \(60 matching records\)/i)).toBeInTheDocument();
    const prevBtn = screen.getByRole('button', { name: 'Prev' });
    const nextBtn = screen.getByRole('button', { name: 'Next' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();

    fireEvent.click(nextBtn);
    expect(screen.getByText(/Page 2 of 3/i)).toBeInTheDocument();
    expect(prevBtn).not.toBeDisabled();
  });
});
