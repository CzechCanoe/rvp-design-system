import { Profiler, useEffect, useLayoutEffect, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { TimeValue } from '../TimeValue';
import { RunningTime, type RunningTimeProps } from './RunningTime';
import { RUNNING_STALE_AFTER_SECONDS, runningDisplay } from './runningDisplay';
import { ClockProvider } from '../../clock/ClockProvider';
import { tickInstant } from '../../clock/sharedTick';
import { createTestClock, type TestClock } from '../../clock/testClock';
import { spyOnRealTime } from '../../test/realTimeSpy';

/** 2026-10-04 14:32:10 Europe/Prague, a stated non-zero clock offset. */
const T0 = Date.UTC(2026, 9, 4, 12, 32, 10);

function setup(props: Partial<RunningTimeProps> = {}) {
  const clock = createTestClock({ now: T0 });
  const base: RunningTimeProps = { elapsedSeconds: 46.1, receivedAt: T0, clock, ...props };
  const utils = render(<RunningTime {...base} />);
  const root = () => utils.container.querySelector<HTMLElement>('.csk-running-time')!;
  const value = () => utils.container.querySelector('.csk-time-value')!.textContent;
  const age = () => utils.container.querySelector('.csk-data-age')?.textContent ?? null;
  /** Advances the clock by `ms`; the timers that fall due run on the way, as in a browser. */
  const tick = (ms: number) =>
    act(() => {
      clock.advance(ms);
    });
  const deliver = (next: Partial<RunningTimeProps>) =>
    utils.rerender(<RunningTime {...base} receivedAt={clock.now()} {...next} />);
  return { clock, root, value, age, tick, deliver, ...utils };
}

describe('RunningTime', () => {
  it('shows the delivered value as running at receipt', () => {
    const { root, value, clock } = setup();
    expect(value()).toBe('46.1');
    expect(root()).toHaveAttribute('role', 'timer');
    expect(root().querySelector('.csk-time-value')).toHaveClass('csk-time-value--running');
    expect(clock.pendingTimers()).toBe(1);
    expect(clock.pendingFrames()).toBe(0);
  });

  it('ticks locally through clock.setTimeout', () => {
    const { value, tick } = setup();
    tick(400);
    expect(value()).toBe('46.5');
    tick(600);
    expect(value()).toBe('47.1');
    tick(1_000);
    expect(value()).toBe('48.1');
  });

  it('changes the digits only when its timer runs, not when the clock merely reads later', () => {
    const { value, clock } = setup();
    expect(clock.now()).toBe(T0);
    expect(value()).toBe('46.1');
    act(() => clock.advance(99));
    expect(value()).toBe('46.1');
    act(() => clock.advance(1));
    expect(value()).toBe('46.2');
  });

  it(`freezes ${RUNNING_STALE_AFTER_SECONDS} s after receipt and shows stale with its age`, () => {
    const { root, value, age, tick, clock } = setup();
    tick(2_999);
    expect(value()).toBe('49.0');
    expect(root()).not.toHaveClass('csk-running-time--stale');
    expect(age()).toBeNull();

    tick(1);
    expect(value()).toBe('49.1');
    expect(root()).toHaveClass('csk-running-time--stale');
    expect(root().querySelector('.csk-time-value')).toHaveClass('csk-time-value--stale');
    expect(age()).toBe('před 3 s');
    // Only the age text keeps a timer (its own, once a second); the digits arm nothing.
    expect(clock.pendingTimers()).toBe(1);

    tick(5_000);
    expect(value()).toBe('49.1');
    expect(age()).toBe('před 8 s');
    expect(clock.pendingTimers()).toBe(1);
  });

  it('unfreezes and snaps on a new value', () => {
    const { root, value, tick, deliver, clock } = setup();
    tick(10_000);
    expect(root()).toHaveClass('csk-running-time--stale');

    deliver({ elapsedSeconds: 57.3 });
    expect(value()).toBe('57.3');
    expect(root()).not.toHaveClass('csk-running-time--stale');
    expect(clock.pendingTimers()).toBe(1);
    tick(500);
    expect(value()).toBe('57.8');
  });

  it('snaps to every new value while running, also backwards', () => {
    const { value, tick, deliver } = setup();
    tick(900);
    expect(value()).toBe('47.0');
    deliver({ elapsedSeconds: 46.85 });
    expect(value()).toBe('46.8');
  });

  it('treats a re-delivered equal value (split hold) as fresh', () => {
    const { root, value, tick, deliver } = setup({ elapsedSeconds: 30 });
    tick(4_000);
    expect(root()).toHaveClass('csk-running-time--stale');
    deliver({ elapsedSeconds: 30 });
    expect(value()).toBe('30.0');
    expect(root()).not.toHaveClass('csk-running-time--stale');
  });

  it('measures staleness from receipt on the clock', () => {
    const { root, value, age, clock } = setup({ receivedAt: T0 - 5_000 });
    expect(root()).toHaveClass('csk-running-time--stale');
    expect(value()).toBe('49.1');
    expect(age()).toBe('před 5 s');
    expect(clock.pendingTimers()).toBe(1);
  });

  it('respects staleAfterSeconds, precision and showAge', () => {
    const { root, value, age, tick } = setup({ staleAfterSeconds: 1, precision: 2, showAge: false });
    tick(250);
    expect(value()).toBe('46.35');
    tick(750);
    expect(root()).toHaveClass('csk-running-time--stale');
    expect(value()).toBe('47.10');
    expect(age()).toBeNull();
  });

  it('cancels its timer on unmount', () => {
    const { clock, unmount } = setup();
    expect(clock.pendingTimers()).toBe(1);
    unmount();
    expect(clock.pendingTimers()).toBe(0);
  });

  it('takes the clock from ClockProvider when no prop is given', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(
      <ClockProvider clock={clock}>
        <RunningTime elapsedSeconds={10} receivedAt={T0} />
      </ClockProvider>
    );
    act(() => {
      clock.advance(1_500);
    });
    expect(container.querySelector('.csk-time-value')?.textContent).toBe('11.5');
  });
});

/** What a viewer sees at clock time `now`: the display rule applied to the props, floored to the precision. */
const shownAt = (
  elapsedSeconds: number,
  receivedAt: number,
  now: number,
  staleAfterSeconds: number,
  precision: 1 | 2
) => runningDisplay(elapsedSeconds, receivedAt, now, staleAfterSeconds, precision).seconds.toFixed(precision);

describe('RunningTime shows the same digits at the same moments as a per-frame check would', () => {
  const cases: Array<{ name: string; elapsedSeconds: number; precision: 1 | 2; staleAfterSeconds: number; lateBy: number }> = [
    { name: 'one decimal', elapsedSeconds: 46.1, precision: 1, staleAfterSeconds: 3, lateBy: 0 },
    { name: 'a value on binary noise (46.3)', elapsedSeconds: 46.3, precision: 1, staleAfterSeconds: 3, lateBy: 0 },
    { name: 'two decimals', elapsedSeconds: 46.1, precision: 2, staleAfterSeconds: 1, lateBy: 0 },
    { name: 'a fraction between two digits', elapsedSeconds: 12.347, precision: 1, staleAfterSeconds: 3, lateBy: 0 },
    { name: 'timers that run 7 ms late', elapsedSeconds: 46.1, precision: 1, staleAfterSeconds: 3, lateBy: 7 },
  ];

  it.each(cases)('$name: every millisecond of the run', ({ elapsedSeconds, precision, staleAfterSeconds, lateBy }) => {
    const inner = createTestClock({ now: T0 });
    const clock: TestClock = { ...inner, setTimeout: (fn, ms) => inner.setTimeout(fn, ms + lateBy) };
    const { container } = render(
      <RunningTime
        elapsedSeconds={elapsedSeconds}
        receivedAt={T0}
        clock={clock}
        precision={precision}
        staleAfterSeconds={staleAfterSeconds}
      />
    );
    const shown = () => container.querySelector('.csk-time-value')!.textContent;
    const total = (staleAfterSeconds + 1) * 1000;
    for (let ms = 1; ms <= total; ms++) {
      act(() => inner.advance(1));
      // A timer that runs late may leave the previous digit up for at most that long.
      const expectedNow = shownAt(elapsedSeconds, T0, T0 + ms, staleAfterSeconds, precision);
      const expectedBefore = shownAt(elapsedSeconds, T0, T0 + ms - lateBy, staleAfterSeconds, precision);
      expect([expectedNow, expectedBefore]).toContain(shown());
      if (ms % 100 === 50) expect(shown()).toBe(expectedNow);
    }
    expect(shown()).toBe(shownAt(elapsedSeconds, T0, T0 + total, staleAfterSeconds, precision));
  });

  it('shows the digit change at its own instant when the clock runs on time', () => {
    const inner = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={inner} />);
    const shown = () => container.querySelector('.csk-time-value')!.textContent;
    const changes: Array<[number, string | null]> = [];
    let last = shown();
    for (let ms = 1; ms <= 1_000; ms++) {
      act(() => inner.advance(1));
      if (shown() !== last) {
        last = shown();
        changes.push([ms, last]);
      }
    }
    expect(changes.map(([ms]) => ms)).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900, 1_000]);
    expect(changes[changes.length - 1][1]).toBe('47.1');
  });

  it('starts counting at receipt when the clock reads earlier than receipt', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={5} receivedAt={T0 + 250} clock={clock} />);
    const shown = () => container.querySelector('.csk-time-value')!.textContent;
    act(() => clock.advance(250 + 99));
    expect(shown()).toBe('5.0');
    act(() => clock.advance(1));
    expect(shown()).toBe('5.1');
  });
});

describe('RunningTime does not keep the page busy', () => {
  /** A clock that counts every callback a component asks it for. */
  function countingClock() {
    const inner = createTestClock({ now: T0 });
    const counts = { timeouts: 0, frames: 0 };
    const clock: TestClock = {
      ...inner,
      setTimeout: (fn, ms) => {
        counts.timeouts++;
        return inner.setTimeout(fn, ms);
      },
      requestFrame: (fn) => {
        counts.frames++;
        return inner.requestFrame(fn);
      },
    };
    return { clock, inner, counts };
  }

  /** Runs the clock in `stepMs` steps, each its own React batch, as separate browser timer tasks are. */
  const run = (inner: TestClock, ms: number, stepMs = 5) => {
    for (let done = 0; done < ms; done += stepMs) act(() => inner.advance(stepMs));
  };

  it.each([
    [1, 10],
    [2, 100],
  ] as const)('schedules at most %i-decimal changes per second: %i timers, no frames', (precision, perSecond) => {
    const { clock, inner, counts } = countingClock();
    render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} precision={precision} staleAfterSeconds={60} />);
    run(inner, 1_000);
    expect(counts.frames).toBe(0);
    // One timer per shown change, plus the one armed at mount.
    expect(counts.timeouts).toBeLessThanOrEqual(perSecond + 1);
    expect(counts.timeouts).toBeGreaterThanOrEqual(perSecond);
  });

  it('schedules nothing once frozen, however long the page stays open', () => {
    const { clock, inner, counts } = countingClock();
    render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} showAge={false} />);
    run(inner, 3_000);
    const armed = counts.timeouts;
    expect(inner.pendingTimers()).toBe(0);
    run(inner, 60_000, 1_000);
    expect(counts.timeouts).toBe(armed);
    expect(counts.frames).toBe(0);
  });

  it('arms nothing at all for a value that is stale on arrival', () => {
    const { clock, counts } = countingClock();
    render(<RunningTime elapsedSeconds={10} receivedAt={T0 - 10_000} clock={clock} showAge={false} />);
    expect(counts.timeouts).toBe(0);
    expect(counts.frames).toBe(0);
  });

  it.each([NaN, Infinity, -Infinity])(
    'arms nothing for a delivered value of %s and shows what TimeValue shows for it, instead of looping on 0 ms timers',
    (bad) => {
      const { clock, inner, counts } = countingClock();
      const { container } = render(<RunningTime elapsedSeconds={bad} receivedAt={T0} clock={clock} />);
      const reference = render(<TimeValue value={bad} precision={1} variant="running" />);
      const shown = container.querySelector('.csk-time-value')!.textContent;
      expect(shown).toBe(reference.container.querySelector('.csk-time-value')!.textContent);
      run(inner, 1_000);
      expect(counts.timeouts).toBe(0);
      expect(counts.frames).toBe(0);
      expect(inner.pendingTimers()).toBe(0);
    }
  );

  it('keeps one timer after a change of props, not one per delivery', () => {
    const { clock, inner } = countingClock();
    const { rerender } = render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} />);
    for (let i = 1; i <= 5; i++) {
      act(() => inner.advance(130));
      rerender(<RunningTime elapsedSeconds={10 + i} receivedAt={inner.now()} clock={clock} />);
      expect(inner.pendingTimers()).toBe(1);
    }
    rerender(<RunningTime elapsedSeconds={20} receivedAt={inner.now()} clock={clock} precision={2} />);
    expect(inner.pendingTimers()).toBe(1);
    act(() => inner.advance(10));
    expect(document.querySelector('.csk-time-value')!.textContent).toBe('20.01');
  });

  it('stops while the page is hidden and catches up when it is visible again', () => {
    const { clock, inner } = countingClock();
    let visibility: DocumentVisibilityState = 'visible';
    const spy = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    try {
      const { container } = render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} staleAfterSeconds={60} />);
      const shown = () => container.querySelector('.csk-time-value')!.textContent;
      act(() => inner.advance(300));
      expect(shown()).toBe('10.3');

      visibility = 'hidden';
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(inner.pendingTimers()).toBe(0);
      act(() => inner.advance(5_000));
      expect(inner.pendingTimers()).toBe(0);

      visibility = 'visible';
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(shown()).toBe('15.3');
      expect(inner.pendingTimers()).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('RunningTime writes a changed digit itself, without a React commit', () => {
  it('commits nothing above or inside it while the digits tick', () => {
    const clock = createTestClock({ now: T0 });
    let commits = 0;
    const { container } = render(
      <Profiler id="parent" onRender={() => commits++}>
        <RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
      </Profiler>
    );
    const shown = () => container.querySelector('.csk-time-value')!.textContent;
    const mounted = commits;
    const seen = new Set<string | null>();
    for (let i = 0; i < 30; i++) {
      act(() => clock.advance(100));
      seen.add(shown());
    }
    expect(seen.size).toBe(30);
    expect(shown()).toBe('13.0');
    expect(commits).toBe(mounted);
  });

  it('keeps the same elements while the digits tick, also with the decimal alignment', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(
      <RunningTime elapsedSeconds={9.9} receivedAt={T0} clock={clock} align="decimal" staleAfterSeconds={60} />
    );
    const root = container.querySelector('.csk-time-value')!;
    const int = root.querySelector('.csk-time-value__int')!;
    const frac = root.querySelector('.csk-time-value__frac')!;
    act(() => clock.advance(100));
    expect(int.textContent).toBe('10');
    expect(frac.textContent).toBe('.0');
    expect(container.querySelector('.csk-time-value')).toBe(root);
    expect(root.querySelector('.csk-time-value__int')).toBe(int);
    expect(root.querySelector('.csk-time-value__frac')).toBe(frac);
  });

  it('writes the digits the same way as a rendered value: classes, state and text', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} />);
    const reference = render(<TimeValue value={46.1} precision={1} variant="running" />);
    const ours = container.querySelector('.csk-time-value')!;
    const theirs = reference.container.querySelector('.csk-time-value')!;
    expect(ours.className).toBe(theirs.className);
    expect(ours.getAttribute('data-state')).toBe(theirs.getAttribute('data-state'));
    expect(ours.textContent).toBe(theirs.textContent);
    act(() => clock.advance(500));
    expect(ours.textContent).toBe('46.6');
  });

  it('keeps an invisible copy of the digits in flow, wide as they are, and writes them into a layer over it', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={9.9} receivedAt={T0} clock={clock} staleAfterSeconds={60} />);
    const value = container.querySelector('.csk-time-value')!;
    const live = value.querySelector('.csk-time-value__live')!;
    // The copy is a pseudo-element's content: it is in no text of the page and no accessible name.
    expect(value.getAttribute('data-pad')).toBe('0.0');
    expect(live.textContent).toBe('9.9');
    expect(value.textContent).toBe('9.9');
    // The copy grows with the digit count, and only then.
    act(() => clock.advance(100));
    expect(live.textContent).toBe('10.0');
    expect(value.getAttribute('data-pad')).toBe('00.0');
    act(() => clock.advance(100));
    expect(value.getAttribute('data-pad')).toBe('00.0');
    expect(container.querySelector('.csk-time-value__live')).toBe(live);
  });

  it('pads the decimal alignment as its integer box is: three characters wide, right-aligned', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(
      <RunningTime elapsedSeconds={9.9} receivedAt={T0} clock={clock} align="decimal" staleAfterSeconds={60} />
    );
    const value = container.querySelector('.csk-time-value')!;
    expect(value.getAttribute('data-pad')).toBe('  0.0');
    act(() => clock.advance(100));
    expect(value.getAttribute('data-pad')).toBe(' 00.0');
  });

  it('writes the copy again when a render brings a different digit count, with the digits', () => {
    const clock = createTestClock({ now: T0 });
    const { container, rerender } = render(
      <RunningTime elapsedSeconds={99.9} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
    );
    const value = container.querySelector('.csk-time-value')!;
    expect(value.getAttribute('data-pad')).toBe('00.0');
    rerender(<RunningTime elapsedSeconds={100} receivedAt={T0} clock={clock} staleAfterSeconds={60} />);
    expect(value.getAttribute('data-pad')).toBe('000.0');
    expect(value.textContent).toBe('100.0');
    rerender(<RunningTime elapsedSeconds={5} receivedAt={T0} clock={clock} staleAfterSeconds={60} />);
    expect(value.getAttribute('data-pad')).toBe('0.0');
    expect(value.textContent).toBe('5.0');
  });

  it('shows the delivered value when a re-render equals what it showed before the ticks', () => {
    const clock = createTestClock({ now: T0 });
    const { container, rerender } = render(<RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} />);
    act(() => clock.advance(400));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.5');
    rerender(<RunningTime elapsedSeconds={46.1} receivedAt={clock.now()} clock={clock} />);
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.1');
    act(() => clock.advance(100));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.2');
  });

  it('shows the current digits when a render that was computed earlier commits late', () => {
    const clock = createTestClock({ now: T0 });
    // Renders after the running time within the same pass and moves the clock on before the commit,
    // as a transition that is paused and resumed would.
    function MovesClockOn({ on }: { on: boolean }) {
      if (on) clock.advance(100);
      return null;
    }
    const tree = (on: boolean) => (
      <>
        <RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
        <MovesClockOn on={on} />
      </>
    );
    const { container, rerender } = render(tree(false));
    rerender(tree(true));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.2');
  });

  it('is announced once, not on every tick: no live region, the role is timer', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} />);
    expect(container.querySelector('[aria-live]')).toBeNull();
    expect(container.querySelector('[role="timer"]')).not.toBeNull();
    expect(container.querySelector('[role="timer"]')!.textContent).toBe('46.1');
  });

  it('still turns stale through React, with the age beside the frozen value', () => {
    const clock = createTestClock({ now: T0 });
    const { container } = render(<RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} />);
    act(() => clock.advance(3_000));
    expect(container.querySelector('.csk-running-time--stale')).not.toBeNull();
    expect(container.querySelector('.csk-time-value')).toHaveClass('csk-time-value--stale');
    expect(container.querySelector('.csk-data-age')!.textContent).toBe('před 3 s');
  });
});

describe('RunningTime does not tear down its timer for a delivery on the same course', () => {
  /** A clock that counts the timers installed on it. */
  function counting() {
    const inner = createTestClock({ now: T0 });
    const counts = { installs: 0 };
    const clock: TestClock = {
      ...inner,
      setTimeout: (fn, ms) => {
        counts.installs++;
        return inner.setTimeout(fn, ms);
      },
    };
    return { inner, clock, counts };
  }

  it('adds no timer when the parent re-renders with a delivery that continues the same running time', () => {
    const quiet = counting();
    render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={quiet.clock} staleAfterSeconds={60} />);
    for (let i = 0; i < 40; i++) act(() => quiet.inner.advance(25));

    const busy = counting();
    const { rerender } = render(
      <RunningTime elapsedSeconds={10} receivedAt={T0} clock={busy.clock} staleAfterSeconds={60} />
    );
    for (let i = 0; i < 40; i++) {
      act(() => busy.inner.advance(25));
      // The same running time delivered again: the value moved on by exactly the time since the first receipt.
      const since = busy.inner.now() - T0;
      rerender(
        <RunningTime
          elapsedSeconds={10 + since / 1000}
          receivedAt={busy.inner.now()}
          clock={busy.clock}
          staleAfterSeconds={60}
        />
      );
    }
    expect(busy.counts.installs).toBe(quiet.counts.installs);
    expect(busy.inner.pendingTimers()).toBe(1);
  });

  it('still snaps and ticks on time after a delivery that is on another course', () => {
    const { inner, clock } = counting();
    const { container, rerender } = render(
      <RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
    );
    act(() => inner.advance(130));
    rerender(<RunningTime elapsedSeconds={20.05} receivedAt={inner.now()} clock={clock} staleAfterSeconds={60} />);
    const shown = () => container.querySelector('.csk-time-value')!.textContent;
    expect(shown()).toBe('20.0');
    act(() => inner.advance(49));
    expect(shown()).toBe('20.0');
    act(() => inner.advance(1));
    expect(shown()).toBe('20.1');
    expect(inner.pendingTimers()).toBe(1);
  });

  it('turns stale at the moment of the newest receipt, not of an earlier one', () => {
    const { inner, clock } = counting();
    const { container, rerender } = render(<RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} />);
    act(() => inner.advance(2_000));
    rerender(<RunningTime elapsedSeconds={12} receivedAt={T0 + 2_000} clock={clock} />);
    act(() => inner.advance(1_500));
    expect(container.querySelector('.csk-running-time--stale')).toBeNull();
    act(() => inner.advance(1_500));
    expect(container.querySelector('.csk-running-time--stale')).not.toBeNull();
  });
});

describe('RunningTime when the clock moves between the commit and its passive effect', () => {
  /** Moves the clock on in its layout effect, which runs after the running time's and before any passive effect. */
  function JumpsClock({ clock, by, when }: { clock: TestClock; by: number; when: number }) {
    useLayoutEffect(() => {
      if (when > 0) clock.advance(by);
    }, [clock, by, when]);
    return null;
  }

  it('shows the digit of the clock after the jump when it mounts', () => {
    const clock = createTestClock({ now: T0 + 95 });
    const { container } = render(
      <>
        <RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
        <JumpsClock clock={clock} by={10} when={1} />
      </>
    );
    expect(clock.now()).toBe(T0 + 105);
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.2');
    act(() => clock.advance(95));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.3');
  });

  it('does so at two decimals too', () => {
    const clock = createTestClock({ now: T0 + 7 });
    const { container } = render(
      <>
        <RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} precision={2} staleAfterSeconds={60} />
        <JumpsClock clock={clock} by={5} when={1} />
      </>
    );
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.11');
  });

  it('does so for a delivery that restates the start', () => {
    const clock = createTestClock({ now: T0 });
    const tree = (when: number) => (
      <>
        <RunningTime elapsedSeconds={20.09} receivedAt={T0 + 10} clock={clock} staleAfterSeconds={60} />
        <JumpsClock clock={clock} by={15} when={when} />
      </>
    );
    const first = (
      <RunningTime elapsedSeconds={10} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
    );
    const { container, rerender } = render(first);
    act(() => clock.advance(10));
    rerender(tree(1));
    // Received at +10 ms with 20.09 s: the digit changes at +20 ms, long before the old timer (+100 ms).
    // The clock then moves to +25 ms: 20.1 s, and the next change is at +120 ms.
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('20.1');
    act(() => clock.advance(94));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('20.1');
    act(() => clock.advance(1));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('20.2');
  });

  it('writes the digit before it arms, so a boundary crossed in between is not skipped', () => {
    const clock = createTestClock({ now: T0 + 50 });
    const { container } = render(
      <>
        <RunningTime elapsedSeconds={5} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
        <JumpsClock clock={clock} by={60} when={1} />
      </>
    );
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('5.1');
    act(() => clock.advance(90));
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('5.2');
  });
});

describe('RunningTime writes its markup only when it changes', () => {
  it('assigns no HTML to the digits when a parent re-renders with the same digits', () => {
    const clock = createTestClock({ now: T0 });
    const writes: string[] = [];
    const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')!;
    Object.defineProperty(Element.prototype, 'innerHTML', {
      ...descriptor,
      set(this: Element, value: string) {
        if (this.classList.contains('csk-time-value')) writes.push(value);
        descriptor.set!.call(this, value);
      },
    });
    try {
      const tree = (n: number) => (
        <div data-n={n}>
          <RunningTime elapsedSeconds={46.1} receivedAt={T0} clock={clock} staleAfterSeconds={60} />
        </div>
      );
      const { rerender } = render(tree(0));
      const atMount = writes.length;
      expect(atMount).toBeGreaterThan(0);
      for (let i = 1; i <= 10; i++) rerender(tree(i));
      expect(writes.length).toBe(atMount);
      // The digits moved on by the direct write: a render that shows them is no reason to assign HTML again.
      for (let i = 11; i <= 20; i++) {
        act(() => clock.advance(100));
        rerender(tree(i));
        expect(document.querySelector('.csk-time-value')!.textContent).toBe((46.1 + (i - 10) / 10).toFixed(1));
      }
      expect(writes.length).toBe(atMount);
    } finally {
      Object.defineProperty(Element.prototype, 'innerHTML', descriptor);
    }
  });
});

describe('RunningTime on a shared tick (opt-in)', () => {
  /** Three riders at different phases of the same step. */
  const phases = [0, 30, 70];
  const tree = (clock: TestClock, align: boolean, count = 3) => (
    <ClockProvider clock={clock} alignRunningTimes={align}>
      {phases.slice(0, count).map((phase, i) => (
        <RunningTime key={i} elapsedSeconds={10 + i} receivedAt={T0 - phase} staleAfterSeconds={60} />
      ))}
    </ClockProvider>
  );
  const texts = (container: HTMLElement) =>
    [...container.querySelectorAll('.csk-time-value')].map((el) => el.textContent);
  const expectedAt = (tickInstant: number) =>
    phases.map((phase, i) => shownAt(10 + i, T0 - phase, tickInstant, 60, 1));

  /** A test clock that counts the frames asked for. */
  function framesCounting() {
    const inner = createTestClock({ now: T0 });
    const counts = { frames: 0 };
    const clock: TestClock = {
      ...inner,
      requestFrame: (fn) => {
        counts.frames++;
        return inner.requestFrame(fn);
      },
    };
    return { inner, clock, counts };
  }

  it('is off unless asked for: every instance writes at its own instant', () => {
    const { inner, clock, counts } = framesCounting();
    const { container } = render(tree(clock, false));
    for (let ms = 1; ms <= 300; ms++) {
      act(() => inner.advance(1));
      expect(texts(container)).toEqual(phases.map((phase, i) => shownAt(10 + i, T0 - phase, T0 + ms, 60, 1)));
    }
    expect(counts.frames).toBe(0);
  });

  it('writes all instances in one frame per step, each showing the value of the tick instant', () => {
    const { inner, clock, counts } = framesCounting();
    const { container } = render(tree(clock, true));
    expect(texts(container)).toEqual(expectedAt(T0));
    for (let step = 1; step <= 10; step++) {
      act(() => inner.advance(100));
      // The step has come, the write waits for the frame.
      expect(inner.pendingFrames()).toBe(1);
      act(() => {
        inner.flushFrames();
      });
      expect(texts(container)).toEqual(expectedAt(T0 + step * 100));
    }
    // One frame per step, not one per rider.
    expect(counts.frames).toBe(10);
  });

  it('installs one timer per step however many instances share it, and none for a step nobody needs', () => {
    const installsFor = (count: number) => {
      const inner = createTestClock({ now: T0 });
      let installs = 0;
      const clock: TestClock = { ...inner, setTimeout: (fn, ms) => (installs++, inner.setTimeout(fn, ms)) };
      const utils = render(tree(clock, true, count));
      for (let step = 0; step < 10; step++) {
        act(() => inner.advance(100));
        act(() => {
          inner.flushFrames();
        });
      }
      utils.unmount();
      expect(inner.pendingTimers()).toBe(0);
      return installs;
    };
    // The one armed at mount plus one per step, the same for one rider and for three.
    expect(installsFor(1)).toBe(11);
    expect(installsFor(3)).toBe(11);
  });

  it('shows the value of the last tick instant between two steps, up to one step late', () => {
    const { inner, clock } = framesCounting();
    const { container } = render(tree(clock, true));
    act(() => inner.advance(100));
    act(() => {
      inner.flushFrames();
    });
    act(() => inner.advance(99));
    act(() => {
      inner.flushFrames();
    });
    expect(texts(container)).toEqual(expectedAt(T0 + 100));
  });

  it('starts at the tick instant of the moment it mounts', () => {
    const { inner, clock } = framesCounting();
    act(() => inner.advance(250));
    const { container } = render(tree(clock, true));
    expect(texts(container)).toEqual(expectedAt(T0 + 200));
  });

  it('arms nothing for a frozen value and stops with the last instance', () => {
    const { inner, clock } = framesCounting();
    const { unmount } = render(tree(clock, true));
    expect(inner.pendingTimers()).toBe(1);
    unmount();
    expect(inner.pendingTimers()).toBe(0);
    expect(inner.pendingFrames()).toBe(0);

    const frozen = render(
      <ClockProvider clock={clock} alignRunningTimes>
        <RunningTime elapsedSeconds={10} receivedAt={clock.now() - 10_000} showAge={false} />
      </ClockProvider>
    );
    expect(inner.pendingTimers()).toBe(0);
    frozen.unmount();
  });

  it('turns stale in the frame after its stale instant and then leaves the tick', () => {
    const { inner, clock } = framesCounting();
    const { container } = render(
      <ClockProvider clock={clock} alignRunningTimes>
        <RunningTime elapsedSeconds={10} receivedAt={T0} showAge={false} />
      </ClockProvider>
    );
    for (let i = 0; i < 29; i++) {
      act(() => inner.advance(100));
      act(() => {
        inner.flushFrames();
      });
    }
    // The stale instant has come, but on the shared tick it turns stale in the frame, up to one step later.
    act(() => inner.advance(100));
    expect(container.querySelector('.csk-running-time--stale')).toBeNull();
    act(() => {
      inner.flushFrames();
    });
    expect(container.querySelector('.csk-running-time--stale')).not.toBeNull();
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('13.0');
    expect(inner.pendingTimers()).toBe(0);
    expect(inner.pendingFrames()).toBe(0);
  });

  it('a new delivery snaps to the tick instant and keeps ticking in the shared frame', () => {
    const { inner, clock } = framesCounting();
    const wrap = (elapsed: number, at: number) => (
      <ClockProvider clock={clock} alignRunningTimes>
        <RunningTime elapsedSeconds={elapsed} receivedAt={at} staleAfterSeconds={60} />
      </ClockProvider>
    );
    const { container, rerender } = render(wrap(10, T0));
    act(() => inner.advance(250));
    rerender(wrap(30, inner.now()));
    // Received at +250 ms, the tick instant is +200 ms: before the receipt, so the delivered value stands.
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('30.0');
    act(() => inner.advance(50));
    act(() => {
      inner.flushFrames();
    });
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('30.0');
    act(() => inner.advance(100));
    // The clock is at +400 ms, the last tick instant written was +300 ms: still the earlier digit until the frame.
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('30.0');
    act(() => {
      inner.flushFrames();
    });
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('30.1');
  });
});

describe('RunningTime: every transition with the clock moved between the commit and the passive effect', () => {
  interface P {
    elapsed: number;
    /** Receipt, ms after T0. */
    rcv: number;
    stale: number;
    precision: 1 | 2;
  }
  interface Scenario {
    name: string;
    before: P;
    beforeAt: number;
    after: P;
    at: number;
    /** How far the clock moves between the commit of the change and its passive effect. */
    gap: number;
    via?: 'visibility';
  }
  const base: P = { elapsed: 46.1, rcv: 0, stale: 60, precision: 1 };
  const scenarios: Scenario[] = [
    { name: 'a digit change', before: base, beforeAt: 10, after: base, at: 95, gap: 10 },
    { name: 'the stale turn', before: { ...base, stale: 3 }, beforeAt: 10, after: { ...base, stale: 3 }, at: 2_998, gap: 5 },
    { name: 'a freeze by a shorter staleAfterSeconds', before: base, beforeAt: 10, after: { ...base, stale: 1 }, at: 995, gap: 10 },
    {
      name: 'an unfreeze by a new receipt',
      before: { ...base, stale: 3 },
      beforeAt: 4_000,
      after: { elapsed: 20, rcv: 4_205, stale: 3, precision: 1 },
      at: 4_300,
      gap: 10,
    },
    { name: 'a change of precision', before: base, beforeAt: 2, after: { ...base, precision: 2 }, at: 7, gap: 5 },
    {
      name: 'a restated start',
      before: { elapsed: 10, rcv: 0, stale: 60, precision: 1 },
      beforeAt: 0,
      after: { elapsed: 20.09, rcv: 10, stale: 60, precision: 1 },
      at: 10,
      gap: 15,
    },
    {
      name: 'a receipt 2998 ms old, whose stale instant falls in the gap',
      before: { elapsed: 10, rcv: 0, stale: 60, precision: 1 },
      beforeAt: 0,
      after: { elapsed: 5, rcv: 2_002, stale: 3, precision: 1 },
      at: 5_000,
      gap: 5,
    },
    { name: 'the page shown again', before: base, beforeAt: 50, after: base, at: 195, gap: 10, via: 'visibility' },
    {
      name: 'the page shown again with its stale instant in the gap',
      before: { ...base, stale: 3 },
      beforeAt: 100,
      after: { ...base, stale: 3 },
      at: 2_998,
      gap: 5,
      via: 'visibility',
    },
  ];

  const cases = scenarios.flatMap((s) =>
    (['mount', 'delivery'] as const)
      .filter((variant) => !(variant === 'mount' && s.via))
      .flatMap((variant) => [false, true].map((aligned) => ({ s, variant, aligned })))
  );

  it.each(cases)(
    '$s.name, on $variant, shared tick $aligned',
    ({ s, variant, aligned }) => {
      const clock = createTestClock({ now: T0 + (variant === 'mount' ? s.at : s.beforeAt) });
      const jump = { pending: 0 };
      let visibility: DocumentVisibilityState = 'visible';
      const visibilitySpy = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
      const fire = () =>
        act(() => {
          document.dispatchEvent(new Event('visibilitychange'));
        });

      /** Moves the clock in its layout effect: after the running time's, before any passive effect. */
      function JumpsClock() {
        const [, bump] = useState(0);
        useEffect(() => {
          const onChange = () => bump((n) => n + 1);
          document.addEventListener('visibilitychange', onChange);
          return () => document.removeEventListener('visibilitychange', onChange);
        }, []);
        useLayoutEffect(() => {
          if (jump.pending > 0) {
            const by = jump.pending;
            jump.pending = 0;
            clock.advance(by);
          }
        });
        return null;
      }
      const tree = (p: P) => (
        <ClockProvider clock={clock} alignRunningTimes={aligned}>
          <RunningTime
            elapsedSeconds={p.elapsed}
            receivedAt={T0 + p.rcv}
            staleAfterSeconds={p.stale}
            precision={p.precision}
            showAge={false}
          />
          <JumpsClock />
        </ClockProvider>
      );

      const current = s.after;
      try {
        let utils: ReturnType<typeof render>;
        if (variant === 'mount') {
          jump.pending = s.gap;
          utils = render(tree(s.after));
        } else if (s.via === 'visibility') {
          utils = render(tree(s.before));
          visibility = 'hidden';
          fire();
          act(() => clock.advance(s.at - s.beforeAt));
          expect(clock.pendingTimers()).toBe(0);
          expect(clock.pendingFrames()).toBe(0);
          visibility = 'visible';
          jump.pending = s.gap;
          fire();
        } else {
          utils = render(tree(s.before));
          act(() => clock.advance(s.at - s.beforeAt));
          jump.pending = s.gap;
          utils.rerender(tree(s.after));
        }

        const root = () => utils.container.querySelector('.csk-running-time')!;
        /** What the viewer must see: the display rule at the clock, or at the last tick instant on the shared tick. */
        const check = (label: string) => {
          const step = current.precision === 1 ? 100 : 10;
          const at = aligned ? tickInstant(clock.now(), step) : clock.now();
          const want = runningDisplay(current.elapsed, T0 + current.rcv, at, current.stale, current.precision);
          expect(
            [root().querySelector('.csk-time-value')!.textContent, root().classList.contains('csk-running-time--stale')],
            label
          ).toEqual([want.seconds.toFixed(current.precision), want.stale]);
        };

        expect(clock.now()).toBe(T0 + s.at + s.gap);
        // A member that was on the tick already gets its write in the frame the tick asked for, as in a browser.
        if (aligned && variant === 'delivery') {
          act(() => {
            clock.flushFrames();
          });
        }
        check('right after the gap');
        for (let ms = 1; ms <= 250; ms++) {
          act(() => clock.advance(1));
          if (aligned) {
            act(() => {
              clock.flushFrames();
            });
          }
          check(`${ms} ms after the gap`);
        }
        // At most the one timer of the digits; none once stale (the age is not shown here).
        expect(clock.pendingTimers()).toBeLessThanOrEqual(1);
        if (root().classList.contains('csk-running-time--stale')) {
          expect(clock.pendingTimers()).toBe(0);
          expect(clock.pendingFrames()).toBe(0);
        }
        utils.unmount();
        expect(clock.pendingTimers()).toBe(0);
        expect(clock.pendingFrames()).toBe(0);
      } finally {
        visibilitySpy.mockRestore();
      }
    }
  );

  it('the first instance of a clock and step shows the last tick, not the one before it', () => {
    const clock = createTestClock({ now: T0 + 95 });
    let jumped = false;
    function JumpsOnce() {
      useLayoutEffect(() => {
        if (!jumped) {
          jumped = true;
          clock.advance(10);
        }
      });
      return null;
    }
    const { container } = render(
      <ClockProvider clock={clock} alignRunningTimes>
        <RunningTime elapsedSeconds={46.1} receivedAt={T0} staleAfterSeconds={60} />
        <JumpsOnce />
      </ClockProvider>
    );
    // The tick at +100 ms has passed; its value is 46.2, not the 46.1 of the tick before.
    expect(container.querySelector('.csk-time-value')!.textContent).toBe('46.2');
  });
});

describe('RunningTime and real time', () => {
  let spy: ReturnType<typeof spyOnRealTime> | undefined;
  afterEach(() => spy?.restore());

  it('never reads real time: no Date.now, performance.now, timers or frames from components', () => {
    spy = spyOnRealTime();
    const { tick, deliver, unmount } = setup();
    tick(1_000);
    tick(5_000);
    deliver({ elapsedSeconds: 60 });
    tick(500);
    unmount();
    expect(spy.calls).toEqual([]);
    expect(Date.now).not.toHaveBeenCalled();
  });

  it('the spy does detect real time: the default browser clock is seen', () => {
    spy = spyOnRealTime();
    const { unmount } = render(<RunningTime elapsedSeconds={1} receivedAt={0} />);
    unmount();
    expect(spy.calls.some((c) => c.startsWith('Date.now from') && c.includes('browserClock.ts'))).toBe(true);
  });
});
