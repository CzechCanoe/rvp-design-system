import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Avatar } from './Avatar';

describe('Avatar alt', () => {
  it('uses the name when no alt is given', () => {
    const { container } = render(<Avatar src="/logo.png" name="Jarní slalom" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', 'Jarní slalom');
  });

  it('keeps an empty alt, so a logo next to its name can be decorative', () => {
    const { container } = render(<Avatar src="/logo.png" name="Jarní slalom" alt="" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('labels the fallback icon', () => {
    const { container } = render(<Avatar />);
    expect(container.querySelector('.csk-avatar__icon')).toHaveAttribute('aria-label', 'Avatar');
  });
});
