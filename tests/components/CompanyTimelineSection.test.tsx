import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { CompanyTimelineSection } from '../../src/components/timeline/CompanyTimelineSection';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('CompanyTimelineSection', () => {
  it('filters timeline by Reported Accounts, Key Events, and Gaps & Caveats', () => {
    const analysis = analyzeCompanyFilings(filingsData);
    const onInspect = vi.fn();

    render(
      <CompanyTimelineSection
        analysis={analysis}
        unitMode="auto"
        onInspectFiling={onInspect}
      />,
    );

    expect(screen.getByText('FY 2016-17')).toBeInTheDocument();
    expect(screen.getByText('FY 2020-21')).toBeInTheDocument();

    // Reported Accounts hides missing FY 2020-21
    fireEvent.click(screen.getByRole('button', { name: 'Reported Accounts' }));
    expect(screen.queryByText('FY 2020-21')).not.toBeInTheDocument();
    expect(screen.getByText('FY 2024-25')).toBeInTheDocument();

    // Key Events filters to years with corporate events (Inc, Share allotment, Loans, Director changes)
    fireEvent.click(screen.getByRole('button', { name: 'Key Events' }));
    expect(screen.getByText('FY 2016-17')).toBeInTheDocument();
    expect(screen.queryByText('FY 2024-25')).not.toBeInTheDocument();

    // Gaps & Caveats shows 2019-20 (loan), 2020-21 (missing), 2021-22 (revised), 2023-24 (flagged)
    fireEvent.click(screen.getByRole('button', { name: 'Gaps & Caveats' }));
    expect(screen.getByText('FY 2020-21')).toBeInTheDocument();
    expect(screen.getByText('FY 2023-24')).toBeInTheDocument();

    // Clicking a filing ID triggers inspection callback
    fireEvent.click(screen.getByRole('button', { name: 'S1239' }));
    expect(onInspect).toHaveBeenCalledTimes(1);
  });

  it('collapses >8 events per year and paginates >20 financial years', () => {
    const filings: Record<string, unknown>[] = [];
    // 25 financial years -> triggers pagination (pageSize = 20)
    for (let y = 2000; y < 2025; y++) {
      filings.push({
        id: `Y-${y}`,
        form: 'Accounts',
        filed: `${y + 1}-10-15`,
        financial_year: `${y}-${String((y + 1) % 100).padStart(2, '0')}`,
        unit: 'lakhs',
        revenue: 100,
        profit: 10,
      });
    }
    // 10 extra events in FY 2000-01 -> triggers Show all events button (>8)
    for (let k = 1; k <= 10; k++) {
      filings.push({
        id: `EV-${k}`,
        form: 'Share allotment',
        filed: '2000-06-10',
        financial_year: null,
        shares: 10,
        raised_inr: 1000,
      });
    }

    const analysis = analyzeCompanyFilings({ company: 'Many Years Co', filings });
    render(
      <CompanyTimelineSection
        analysis={analysis}
        unitMode="auto"
        onInspectFiling={vi.fn()}
      />,
    );

    expect(screen.getByText(/Showing page 1 of 2/i)).toBeInTheDocument();
    const expandBtn = screen.getByRole('button', { name: /Show all 11 events in FY 2000-01/i });
    fireEvent.click(expandBtn);
    expect(screen.getByRole('button', { name: /Show fewer events/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText(/Showing page 2 of 2/i)).toBeInTheDocument();
    expect(screen.getByText('FY 2024-25')).toBeInTheDocument();
  });
});
