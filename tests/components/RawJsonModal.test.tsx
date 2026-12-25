import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import filingsData from '../../public/data/filings.json';
import { RawJsonModal } from '../../src/components/filings/RawJsonModal';
import { analyzeCompanyFilings } from '../../src/engine/buildCompanyStory';

describe('RawJsonModal', () => {
  const analysis = analyzeCompanyFilings(filingsData);
  const s1081Dup = analysis.allRecords.find(
    (r) => r.id === 'S1081' && r.status === 'deduplicated',
  )!;

  it('renders nothing when filing is null', () => {
    const { container } = render(
      <RawJsonModal filing={null} unitMode="auto" onClose={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('displays raw JSON, normalized figures, resolution decision, and closes via button, backdrop, and Escape', () => {
    const onClose = vi.fn();
    render(<RawJsonModal filing={s1081Dup} unitMode="lakhs" onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: /Source filing S1081/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText(/Original Raw JSON Record/i)).toBeInTheDocument();
    expect(screen.getByText(/₹214\.70 L/)).toBeInTheDocument();
    expect(screen.getByText(/Resolution Decision/i)).toBeInTheDocument();
    expect(screen.getByText(/Normalization Log/i)).toBeInTheDocument();

    // Close button
    fireEvent.click(screen.getByRole('button', { name: /Close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    // Backdrop click
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);

    // Escape key
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
