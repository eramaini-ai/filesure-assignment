import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { DataQualityDashboard } from '../../src/components/quality/DataQualityDashboard';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('DataQualityDashboard & CoverageGapsMatrix', () => {
  it('filters across all 4 anomaly categories and renders the statutory coverage matrix', () => {
    const analysis = analyzeCompanyFilings(filingsData);
    render(<DataQualityDashboard analysis={analysis} />);

    // Coverage matrix cells
    expect(screen.getByText('Acct: Missing')).toBeInTheDocument();
    expect(screen.getByText('Acct: Revised')).toBeInTheDocument();
    expect(screen.getByText('Acct: Flagged')).toBeInTheDocument();
    expect(screen.getByText('AR: 5 sh')).toBeInTheDocument();

    // Filter tabs
    fireEvent.click(screen.getByRole('button', { name: /Needs Verification/i }));
    expect(screen.getByText(/Suspected unit mislabelling in FY 2023-24/i)).toBeInTheDocument();
    expect(screen.queryByText(/Revised financial statement applied/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Revisions/i }));
    expect(screen.getByText(/Revised financial statement applied for FY 2021-22/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Data Errors/i }));
    expect(screen.getByText(/Duplicate filing ID deduplicated/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Unusual Valid/i }));
    expect(screen.getByText(/Profit-to-loss reversal/i)).toBeInTheDocument();
  });

  it('shows empty state when a category has zero anomalies', () => {
    const cleanAnalysis = analyzeCompanyFilings({
      company: 'Spotless Co',
      filings: [
        {
          id: 'S1',
          form: 'Accounts',
          filed: '2024-10-20',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'S2',
          form: 'Annual return',
          filed: '2024-11-20',
          financial_year: '2023-24',
          shareholders: 2,
        },
      ],
    });

    render(<DataQualityDashboard analysis={cleanAnalysis} />);
    fireEvent.click(screen.getByRole('button', { name: /Revisions/i }));
    expect(screen.getByText(/No findings in this category/i)).toBeInTheDocument();
  });
});
