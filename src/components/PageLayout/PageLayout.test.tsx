import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { PageLayout } from './PageLayout';

describe('PageLayout', () => {
  it('puts the footer above the bottom bar, so the bar is the last thing on the page', () => {
    const { container } = render(
      <PageLayout footer={<span>patička</span>} bottomBar={<nav data-testid="bar" />}>
        <p>obsah</p>
      </PageLayout>
    );
    const root = container.firstElementChild as HTMLElement;
    const last = root.lastElementChild as HTMLElement;
    expect(last.tagName).toBe('NAV');
    expect(last.previousElementSibling?.tagName).toBe('FOOTER');
  });

  it('renders neither in embed', () => {
    const { container } = render(
      <PageLayout variant="embed" footer={<span>patička</span>} bottomBar={<nav />}>
        <p>obsah</p>
      </PageLayout>
    );
    expect(container.querySelector('footer')).toBeNull();
    expect(container.querySelector('nav')).toBeNull();
  });
});
