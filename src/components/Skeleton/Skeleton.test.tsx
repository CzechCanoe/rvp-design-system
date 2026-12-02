import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SkeletonCard } from './Skeleton';

describe('SkeletonCard', () => {
  it('is a loading status', () => {
    render(<SkeletonCard />);
    expect(screen.getByRole('status', { name: 'Načítání' })).not.toHaveAttribute('aria-busy');
  });

  it('takes its own label', () => {
    render(<SkeletonCard aria-label="Načítání závodů" />);
    expect(screen.getByRole('status', { name: 'Načítání závodů' })).toBeInTheDocument();
  });
});
