import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { createTestClock } from '../../clock/testClock';
import { OnCoursePanel } from './OnCoursePanel';
import { STALE_SINCE, STORY_NOW, liveRiders, runningPenaltyRiders, sixRiders } from './OnCoursePanel.fixtures';

describe('OnCoursePanel', () => {
  it('renders nothing without riders', () => {
    const { container } = render(<OnCoursePanel riders={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows every rider, none hidden', () => {
    const clock = createTestClock({ now: STORY_NOW });
    render(<OnCoursePanel riders={sixRiders()} clock={clock} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(screen.getByText('ČERMÁKOVÁ Eliška')).toBeInTheDocument();
  });

  it('shows the status of each state', () => {
    const clock = createTestClock({ now: STORY_NOW });
    render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    expect(screen.getByText('na startu')).toBeInTheDocument();
    expect(screen.getByText('v cíli · čeká na výsledek')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('46.5');
  });

  it('ticks the running time only through the clock', () => {
    const clock = createTestClock({ now: STORY_NOW });
    render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    act(() => {
      clock.advance(1000);
      clock.flushFrames();
    });
    expect(screen.getByRole('timer')).toHaveTextContent('47.5');
  });

  it('keeps all riders when stale, freezes the time and says since when', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const riders = liveRiders().map((r) =>
      r.status === 'running' ? { ...r, time: { elapsedSeconds: 43.5, receivedAt: STALE_SINCE } } : r
    );
    render(
      <OnCoursePanel riders={riders} stale receivedAt={STALE_SINCE} timeZone="Europe/Prague" clock={clock} />
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Zastaveno')).toBeInTheDocument();
    expect(screen.getByText('stav ze 14:32:10')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('46.5');
    expect(screen.getByRole('timer')).toHaveTextContent('před 42 s');
    act(() => clock.advance(5000));
    expect(screen.getByRole('timer')).toHaveTextContent('46.5');
  });

  it('does not move a running time when the panel goes stale (no jump back)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const { rerender } = render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    act(() => {
      clock.advance(5000);
      clock.flushFrames();
    });
    const frozen = screen.getByRole('timer').textContent;
    rerender(<OnCoursePanel riders={liveRiders()} stale receivedAt={STORY_NOW} clock={clock} />);
    expect(screen.getByRole('timer').textContent).toBe(frozen);
  });

  it('writes the penalty of a finished rider as +2 tr.', () => {
    const clock = createTestClock({ now: STORY_NOW });
    render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    expect(screen.getByText('+2 tr.')).toBeInTheDocument();
  });

  it('collapses through the header toggle', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const onChange = vi.fn();
    const { rerender } = render(
      <OnCoursePanel riders={liveRiders()} clock={clock} collapsed={false} onCollapsedChange={onChange} />
    );
    const toggle = screen.getByRole('button', { name: /sbalit/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
    rerender(<OnCoursePanel riders={liveRiders()} clock={clock} collapsed onCollapsedChange={onChange} />);
    expect(screen.getByRole('button', { name: /rozbalit/i })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('shows both time-to-beat modes with the holder', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [a, b] = liveRiders();
    render(
      <OnCoursePanel
        clock={clock}
        riders={[
          { ...a, timeToBeat: { mode: 'target', value: 89.81, holder: 'HNILICA' } },
          { ...b, timeToBeat: { mode: 'delta', value: 0.57, holder: 'KULTAN' } },
        ]}
      />
    );
    expect(screen.getByText(/k překonání/)).toHaveTextContent('89.81 · HNILICA');
    expect(screen.getByText(/k času/)).toHaveTextContent('+0.57 k času KULTAN');
  });

  it('shows the running penalty of riders on course; a value not known is „(·) tr.“, never 0 (T18 b)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const { container } = render(<OnCoursePanel riders={runningPenaltyRiders()} clock={clock} />);
    const subs = [...container.querySelectorAll('.csk-oncourse-rider')].map(
      (r) => r.querySelector('.csk-oncourse-rider__subs')?.firstElementChild?.textContent
    );
    expect(subs[0]).toBe('+2 tr.');
    expect(subs[1]).toBe('+52 tr.');
    expect(subs[2]).toBe('+0 tr.');
    expect(subs[3]).toMatch(/^\(·\)neposouzeno tr\.$/);
  });

  it('shows no running penalty when none is passed', () => {
    const clock = createTestClock({ now: STORY_NOW });
    render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    // only the finished rider (REZEK) carries a penalty in Live1
    expect(screen.getAllByText(/tr\.$/)).toHaveLength(1);
  });

  it('labels the gate chips of a rider with gate numbers (#84.11)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const { container } = render(<OnCoursePanel riders={liveRiders()} clock={clock} />);
    const chips = [...container.querySelectorAll('.csk-oncourse-rider .csk-penalty-chip')];
    expect(chips).toHaveLength(22);
    expect(chips.map((c) => c.textContent)).toEqual(Array.from({ length: 22 }, (_, i) => String(i + 1)));
    expect(chips[2]).toHaveAttribute('title', 'Branka 3: 2 s');
    expect(chips[2]).toHaveClass('csk-penalty-chip--touch');
    expect(chips[12]).toHaveClass('csk-penalty-chip--unjudged');
  });

  it('reads „time +pen = total“ with the total ticking, and does not repeat the penalty (#87)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [rider] = liveRiders();
    const { container } = render(
      <OnCoursePanel riders={[{ ...rider, penalty: 2, total: 48.1 }]} clock={clock} />
    );
    const formula = container.querySelector('.csk-oncourse-rider__formula');
    expect(formula).toHaveTextContent(/^46\.5 \+2 =$/);
    const total = container.querySelector('.csk-oncourse-rider__time');
    expect(total).toHaveTextContent('48.5');
    expect(screen.queryByText('+2 tr.')).toBeNull();
    act(() => {
      clock.advance(1000);
      clock.flushFrames();
    });
    expect(formula).toHaveTextContent(/^47\.5 \+2 =$/);
    expect(total).toHaveTextContent('49.5');
  });

  it('shows the total alone when there is no penalty', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [rider] = liveRiders();
    const { container } = render(
      <OnCoursePanel riders={[{ ...rider, penalty: 0, total: 46.1 }]} clock={clock} />
    );
    expect(container.querySelector('.csk-oncourse-rider__formula')).toBeNull();
    expect(container.querySelector('.csk-oncourse-rider__time')).toHaveTextContent('46.5');
    expect(screen.getByText('+0 tr.')).toBeInTheDocument();
  });

  it('shows the finish as „time +pen = total“ while waiting for the result', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [, rezek] = liveRiders();
    const { container } = render(<OnCoursePanel riders={[{ ...rezek, total: 92.38 }]} clock={clock} />);
    expect(container.querySelector('.csk-oncourse-rider__formula')).toHaveTextContent(/^90\.38 \+2 =$/);
    expect(container.querySelector('.csk-oncourse-rider__time')).toHaveTextContent('92.38');
  });

  it('shows the live rank, but not at the start (#87)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [hnilica, , fabian] = liveRiders();
    render(<OnCoursePanel riders={[{ ...hnilica, rank: 3 }, { ...fabian, rank: 9 }]} clock={clock} />);
    expect(screen.getByTitle('Průběžné pořadí')).toHaveTextContent(/^Průběžné pořadí #3$/);
    expect(screen.queryByText('#9')).toBeNull();
  });

  it('keys riders by riderKey, so equal bibs of two races both stay', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [hnilica] = liveRiders();
    render(
      <OnCoursePanel
        riders={[
          { ...hnilica, riderKey: 'K1M-41' },
          { ...hnilica, name: 'DRUHÝ Jan', riderKey: 'C1M-41' },
        ]}
        clock={clock}
      />
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('DRUHÝ Jan')).toBeInTheDocument();
    expect(document.querySelector('[riderkey]')).toBeNull();
  });

  it('says „zastaveno“ and the age once, at the total, when a formula freezes', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [rider] = liveRiders();
    const { container } = render(
      <OnCoursePanel riders={[{ ...rider, penalty: 2, total: 48.1 }]} clock={clock} />
    );
    act(() => {
      clock.advance(5000);
      clock.flushFrames();
    });
    const item = container.querySelector('.csk-oncourse-rider') as HTMLElement;
    expect(item.textContent?.match(/zastaveno/g)).toHaveLength(2); // sr text + „zastaveno před 5 s“, both at the total
    expect(container.querySelector('.csk-oncourse-rider__formula')?.textContent).not.toMatch(/zastaveno/);
  });

  it('shows the age of a stale running time by default', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [rider] = liveRiders();
    render(
      <OnCoursePanel
        riders={[{ ...rider, time: { elapsedSeconds: 43.5, receivedAt: STORY_NOW - 10_000 } }]}
        clock={clock}
      />
    );
    expect(screen.getByRole('timer')).toHaveTextContent('zastaveno');
    expect(screen.getByRole('timer')).toHaveTextContent('před 10 s');
  });

  it('shows a frozen running time without an age when showAge is false (a value from a read)', () => {
    const clock = createTestClock({ now: STORY_NOW });
    const [rider] = liveRiders();
    render(
      <OnCoursePanel
        riders={[
          { ...rider, time: { elapsedSeconds: 43.5, receivedAt: STORY_NOW, staleAfterSeconds: 0, showAge: false } },
        ]}
        clock={clock}
      />
    );
    act(() => {
      clock.advance(5000);
      clock.flushFrames();
    });
    const timer = screen.getByRole('timer');
    expect(timer).toHaveTextContent('43.5');
    expect(timer.textContent).not.toMatch(/před/); // no age text; only the screen-reader „zastaveno“ remains
    expect(timer.textContent?.match(/zastaveno/g)).toHaveLength(1);
  });
});


// Which riders React rendered: the bib badge renders once per render of its rider.
const renderedBibs: Array<number | string> = [];
vi.mock('../BibBadge', async (importOriginal) => {
  const original = await importOriginal<typeof import('../BibBadge')>();
  return {
    ...original,
    BibBadge: (props: { bib: number | string }) => {
      renderedBibs.push(props.bib);
      return createElement(original.BibBadge, props);
    },
  };
});

describe('OnCoursePanel renders a rider only when that rider changes', () => {
  const clock = createTestClock({ now: STORY_NOW });

  /** A consumer that rebuilds every rider object on every render, as a view selector does. */
  function Consumer({ split = 2, stale = false }: { split?: number; stale?: boolean }) {
    const riders = liveRiders().map((r) => (r.bib === 41 ? { ...r, split } : r));
    return <OnCoursePanel riders={riders} clock={clock} stale={stale} />;
  }

  it('does not render a rider again when fresh objects carry the same values', () => {
    const { rerender } = render(<Consumer />);
    renderedBibs.length = 0;
    rerender(<Consumer />);
    rerender(<Consumer />);
    expect(renderedBibs).toEqual([]);
  });

  it('renders only the rider whose data changed', () => {
    const { rerender } = render(<Consumer split={2} />);
    renderedBibs.length = 0;
    rerender(<Consumer split={3} />);
    expect(renderedBibs).toEqual([41]);
    expect(screen.getByText(/split 3/)).toBeInTheDocument();
  });

  it('renders every rider when the panel goes stale, since each freezes', () => {
    const { rerender } = render(<Consumer />);
    renderedBibs.length = 0;
    rerender(<Consumer stale />);
    expect([...renderedBibs].sort()).toEqual([35, 38, 41]);
  });

  it('renders nothing for a tick of a running time', () => {
    render(<Consumer />);
    renderedBibs.length = 0;
    for (let i = 0; i < 10; i++) act(() => clock.advance(100));
    expect(renderedBibs).toEqual([]);
    expect(screen.getByRole('timer')).toHaveTextContent('47.5');
  });

  it('compares a delivered time by its values, not by its object', () => {
    function Delivery({ elapsed }: { elapsed: number }) {
      const [first] = liveRiders();
      return <OnCoursePanel riders={[{ ...first, time: { elapsedSeconds: elapsed, receivedAt: STORY_NOW - 400 } }]} clock={clock} />;
    }
    const { rerender } = render(<Delivery elapsed={46.1} />);
    renderedBibs.length = 0;
    rerender(<Delivery elapsed={46.1} />);
    expect(renderedBibs).toEqual([]);
    rerender(<Delivery elapsed={47.0} />);
    expect(renderedBibs).toEqual([41]);
  });
});
