import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JsonPlaygroundDrawer } from '../../src/components/playground/JsonPlaygroundDrawer';

describe('JsonPlaygroundDrawer', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <JsonPlaygroundDrawer
        isOpen={false}
        onClose={vi.fn()}
        onLoadInput={vi.fn()}
        onResetDefault={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('triggers presets, reset, pasted JSON submission, and file upload', async () => {
    const onClose = vi.fn();
    const onLoadInput = vi.fn();
    const onResetDefault = vi.fn();

    render(
      <JsonPlaygroundDrawer
        isOpen={true}
        onClose={onClose}
        onLoadInput={onLoadInput}
        onResetDefault={onResetDefault}
      />,
    );

    // Blank textarea disables analyze button
    const analyzeBtn = screen.getByRole('button', { name: /Analyze Pasted JSON/i });
    expect(analyzeBtn).toBeDisabled();

    // Paste valid JSON
    const textarea = screen.getByPlaceholderText(/\{"company":/i);
    fireEvent.change(textarea, { target: { value: '{"company":"Pasted Co","filings":[]}' } });
    expect(analyzeBtn).not.toBeDisabled();
    fireEvent.click(analyzeBtn);
    expect(onLoadInput).toHaveBeenCalledWith(
      '{"company":"Pasted Co","filings":[]}',
      'Pasted Custom JSON',
    );

    // 10k preset
    fireEvent.click(screen.getByText(/Unusually Large Input \(10,000 Filings\)/i));
    expect(onLoadInput).toHaveBeenCalledWith(
      expect.objectContaining({ filings: expect.any(Array) }),
      'Preset: 10,000-Record Stress Test',
    );

    // File upload via FileReader
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['{"company":"Uploaded Co","filings":[]}'], 'custom.json', {
      type: 'application/json',
    });
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() =>
      expect(onLoadInput).toHaveBeenCalledWith(
        '{"company":"Uploaded Co","filings":[]}',
        'Uploaded: custom.json',
      ),
    );

    // Reset button
    fireEvent.click(screen.getByRole('button', { name: /Reset to Tarangini Packaging Default/i }));
    expect(onResetDefault).toHaveBeenCalledTimes(1);
  });
});
