import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { App } from '../../src/App';
import { EMPTY_DATASET_JSON, MALFORMED_JSON_TEXT } from '../../src/engine/presets';

describe('App UI Integration', () => {
  it('renders Tarangini company story, unit switcher, and S1239 preview toggle', () => {
    render(<App initialData={filingsData} />);

    expect(screen.getByText('Tarangini Packaging Private Limited')).toBeInTheDocument();
    expect(screen.getByText(/The Company Story in 60 Seconds/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹11\.25 Cr/).length).toBeGreaterThan(0);

    // Switch global display unit to Lakhs
    fireEvent.click(screen.getByRole('button', { name: 'L' }));
    expect(screen.getAllByText(/₹1,124\.60 L/).length).toBeGreaterThan(0);

    // Toggle S1239 unit preview
    const previewBtn = screen.getByRole('button', { name: /Preview FY 2023-24 if Crores/i });
    fireEvent.click(previewBtn);
    expect(screen.getByText(/Non-Destructive Hypothesis Preview Active/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹891\.00 L/).length).toBeGreaterThan(0);
  });

  it('renders graceful empty and malformed states without crashing', () => {
    const { unmount } = render(<App initialData={EMPTY_DATASET_JSON} />);
    expect(screen.getByText(/No Filings Found/i)).toBeInTheDocument();
    unmount();

    render(<App initialData={MALFORMED_JSON_TEXT} />);
    expect(screen.getByText(/Unable to Parse Filing Input/i)).toBeInTheDocument();
  });
});
