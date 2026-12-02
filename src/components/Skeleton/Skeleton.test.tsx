import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SkeletonCard } from './Skeleton';

describe('SkeletonCard', () => {
  it('is announced as a busy status', () => {
    render(<SkeletonCard />);
    const status = screen.getByRole('status', { name: 'Načítání' });
    expect(status).toHaveAttribute('aria-busy', 'true');
  });

  it('takes its own label', () => {
    render(<SkeletonCard aria-label="Načítání závodů" />);
    expect(screen.getByRole('status', { name: 'Načítání závodů' })).toBeInTheDocument();
  });
});
