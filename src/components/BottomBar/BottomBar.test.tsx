import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BottomBar, type BottomBarItem } from './BottomBar';

const links: BottomBarItem[] = [
  { icon: null, label: 'Výsledky', href: '#/vysledky', active: true },
  { icon: null, label: 'Program', href: '#/program' },
];

const views: BottomBarItem[] = [
  { icon: null, label: 'Výsledky', id: 'results', active: true },
  { icon: null, label: 'Startovka', id: 'startlist' },
];

describe('BottomBar', () => {
  it('renders links with aria-current="page" on the active section', () => {
    render(<BottomBar items={links} />);
    expect(screen.getByRole('link', { name: 'Výsledky' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Program' })).not.toHaveAttribute('aria-current');
  });

  it('renders an item without href as a button marked aria-current="true"', () => {
    render(<BottomBar items={views} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('button', { name: 'Výsledky' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Startovka' })).toHaveAttribute('type', 'button');
  });

  it('calls onSelect with the chosen button item', () => {
    const onSelect = vi.fn();
    render(<BottomBar items={views} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'Startovka' }));
    expect(onSelect).toHaveBeenCalledWith(views[1], expect.anything());
  });

  it('lets the application take over a plain link click', () => {
    const onSelect = vi.fn((_item: BottomBarItem, e: { preventDefault: () => void }) => e.preventDefault());
    render(<BottomBar items={links} onSelect={onSelect} />);
    const notPrevented = fireEvent.click(screen.getByRole('link', { name: 'Program' }));
    expect(onSelect).toHaveBeenCalledWith(links[1], expect.anything());
    expect(notPrevented).toBe(false);
  });

  it('leaves a modified link click to the browser (new tab)', () => {
    const onSelect = vi.fn();
    render(<BottomBar items={links} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('link', { name: 'Program' }), { ctrlKey: true });
    expect(onSelect).not.toHaveBeenCalled();
  });
});
