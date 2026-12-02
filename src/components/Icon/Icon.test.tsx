import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Icon } from './Icon';

describe('Icon fill', () => {
  it('keeps an outline glyph unfilled', () => {
    const { container } = render(<Icon name="calendar" />);
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'none');
  });

  it('fills with currentColor when filled', () => {
    const { container } = render(<Icon name="star" filled />);
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'currentColor');
  });

  it('lets an explicit fill win', () => {
    const { container } = render(<Icon name="star" fill="red" />);
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'red');
  });
});
