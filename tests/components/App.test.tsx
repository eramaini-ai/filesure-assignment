import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { App } from '../../src/App';
import { ErrorBoundary } from '../../src/components/layout/ErrorBoundary';
import { EMPTY_DATASET_JSON, MALFORMED_JSON_TEXT } from '../../src/engine/presets';

function ThrowingWidget(): never {
  throw new Error('Simulated chart crash');
}

describe('App UI Integration & Recovery Flows', () => {
  it('renders Tarangini story, switches all unit modes, toggles chart & S1239 preview, and opens Raw JSON modal', () => {
    render(<App initialData={filingsData} />);

    expect(screen.getByText('Tarangini Packaging Private Limited')).toBeInTheDocument();
    expect(screen.getByText(/The Company Story in 60 Seconds/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹11\.25 Cr/).length).toBeGreaterThan(0);

    // Switch global display units: L -> ₹ -> Cr -> Auto
    fireEvent.click(screen.getByRole('button', { name: 'L' }));
    expect(screen.getAllByText(/₹1,124\.60 L/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: '₹' }));
    expect(screen.getAllByText(/₹11,24,60,000/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Cr' }));
    expect(screen.getAllByText(/₹11\.25 Cr/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Auto' }));

    // Toggle Net Margin % chart mode
    fireEvent.click(screen.getByRole('button', { name: /Net Margin %/i }));
    fireEvent.click(screen.getByRole('button', { name: /Revenue & Profit/i }));

    // Toggle S1239 unit preview and verify dynamic banner
    const previewBtn = screen.getByRole('button', { name: /Preview FY 2023-24 if Crores/i });
    fireEvent.click(previewBtn);
    expect(screen.getByText(/Non-Destructive Hypothesis Preview Active/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹891\.00 L/).length).toBeGreaterThan(0);

    // Open Raw JSON modal by clicking S1171 in financial table
    fireEvent.click(screen.getAllByRole('button', { name: 'S1171' })[0]);
    expect(screen.getByRole('dialog', { name: /Source filing S1171/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Source filing S1171/i })).not.toBeInTheDocument();
  });

  it('renders non-Tarangini companies dynamically without hardcoded names or dates', () => {
    render(
      <App
        initialData={{
          company: 'Orion Logistics Pvt Ltd',
          filings: [
            {
              id: 'O1',
              form: 'Incorporation',
              filed: '2021-06-01',
              financial_year: null,
              directors: ['Vikram Nair', 'Sonal Deshmukh'],
              capital_inr: 500000,
            },
            {
              id: 'O2',
              form: 'Director left',
              filed: '2023-03-10',
              financial_year: null,
              name: 'Vikram Nair',
            },
            {
              id: 'O3',
              form: 'Share allotment',
              filed: '2022-08-15',
              financial_year: null,
              shares: 2000,
              raised_inr: 2000000,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Orion Logistics Pvt Ltd')).toBeInTheDocument();
    expect(screen.getByText(/Founded by Vikram Nair & Sonal Deshmukh/i)).toBeInTheDocument();
    expect(screen.queryByText(/Meera Joshi/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Feb 2019/i)).not.toBeInTheDocument();
  });

  it('renders graceful empty and malformed states without crashing', () => {
    const { unmount } = render(<App initialData={EMPTY_DATASET_JSON} />);
    expect(screen.getByText(/No Filings Found/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Restore Tarangini Dataset/i })).toBeInTheDocument();
    unmount();

    render(<App initialData={MALFORMED_JSON_TEXT} />);
    expect(screen.getByText(/Unable to Parse Filing Input/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Restore Tarangini Dataset/i })).toBeInTheDocument();
  });

  it('catches rendering crashes in ErrorBoundary and recovers on Reset View', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    render(
      <ErrorBoundary onReset={onReset}>
        <ThrowingWidget />
      </ErrorBoundary>,
    );

    expect(screen.getByText(/Something went wrong rendering this view/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated chart crash/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset View/i }));
    expect(onReset).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
