import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ProgramList, type ProgramDay } from './ProgramList';

const day: ProgramDay = {
  label: 'Sobota 3. 10.',
  items: [
    { id: 'a', time: '09:15', title: 'K1 muži', href: '#a', state: 'official' },
    { id: 'b', time: '10:30', title: 'C1 muži', href: '#b', current: true, state: 'provisional' },
    { id: 'c', time: '11:00', title: 'Vyhlášení', current: true },
  ],
};

describe('ProgramList', () => {
  it('marks the current item: aria-current="page" on its link, a badge', () => {
    render(<ProgramList days={[{ ...day, items: day.items.slice(0, 2) }]} />);
    expect(screen.getByRole('link', { name: 'C1 muži' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'K1 muži' })).not.toHaveAttribute('aria-current');
    expect(screen.getAllByText('Aktuální')).toHaveLength(1);
  });

  it('marks a current item without a link with aria-current="true" on the row', () => {
    const { container } = render(<ProgramList days={[{ ...day, items: [day.items[2]] }]} />);
    expect(container.querySelector('li')).toHaveAttribute('aria-current', 'true');
  });

  it('calls onItemSelect on a plain click and leaves a modified click to the browser', () => {
    const onItemSelect = vi.fn((_item, e: { preventDefault: () => void }) => e.preventDefault());
    render(<ProgramList days={[day]} onItemSelect={onItemSelect} />);
    const notPrevented = fireEvent.click(screen.getByRole('link', { name: 'K1 muži' }));
    expect(onItemSelect).toHaveBeenCalledWith(day.items[0], expect.anything());
    expect(notPrevented).toBe(false);
    fireEvent.click(screen.getByRole('link', { name: 'K1 muži' }), { metaKey: true });
    expect(onItemSelect).toHaveBeenCalledTimes(1);
  });

  it('renders a day without a heading', () => {
    render(<ProgramList days={[{ items: day.items.slice(0, 1) }]} />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('link', { name: 'K1 muži' })).toBeInTheDocument();
  });
});
