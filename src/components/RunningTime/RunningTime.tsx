import { forwardRef, useCallback, useContext, useEffect, useReducer, useRef, useState, type HTMLAttributes } from 'react';
import type { Clock, ClockHandle } from '../../clock/Clock';
import { useClock } from '../../clock/useClock';
import { AlignRunningTimesContext } from '../../clock/ClockContext';
import { joinSharedTick, tickInstant } from '../../clock/sharedTick';
import { TimeValue, type TimeValueAlign, type TimeValuePrecision } from '../TimeValue';
import { formatTimeParts } from '../TimeValue/formatTime';
import { useIsomorphicLayoutEffect } from '../../hooks';
import { DataAge } from '../DataAge';
import { RUNNING_STALE_AFTER_SECONDS, msUntilRunningChange, runningDisplay } from './runningDisplay';
import { useLabels } from '../../labels/context';
import { RUNNING_TIME_LABELS } from '../../labels/base';
import './RunningTime.css';

export interface RunningTimeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Last delivered running time in seconds (`running.elapsedSeconds`), shown as delivered. */
  elapsedSeconds: number;
  /**
   * When `elapsedSeconds` arrived, in the clock's time (`clock.now()` at receipt).
   * A new value is a new `elapsedSeconds` and/or `receivedAt`; the display snaps to it.
   */
  receivedAt: number;
  /** Clock to tick with; defaults to the nearest `ClockProvider`, else the browser clock. */
  clock?: Clock;
  /** Seconds past receipt after which the tick stops and the value shows as stale (default 3). */
  staleAfterSeconds?: number;
  /** Decimal places (default 1). */
  precision?: TimeValuePrecision;
  /** Passed to `TimeValue`. */
  align?: TimeValueAlign;
  /** Show the age next to a stale value (default true). */
  showAge?: boolean;
  /** Text before the age (default `''`: just „před 4 s“). */
  ageLabel?: string;
  /** Relative phrase for the age, see `DataAge`. */
  formatAge?: (ageSeconds: number) => string;
  /** Screen-reader text for a stale value (default `zastaveno`). */
  staleLabel?: string;
}

/**
 * The text of the invisible in-flow copy: as wide as the digits, with every digit a zero (digits are tabular, so
 * any digit is as wide as a zero). With the decimal alignment the integer part is right-aligned in three
 * characters, as its box is.
 */
function padText(seconds: number, precision: TimeValuePrecision, decimal: boolean): string {
  const { sign, int, frac } = formatTimeParts(seconds, precision, false);
  const whole = decimal ? `${sign}${int}`.padStart(3, ' ') : `${sign}${int}`;
  return `${whole}.${frac}`.replace(/\d/g, '0');
}

/** The digits as `TimeValue` draws them, in the layer over the copy. Only a sign, digits and a dot: safe as markup. */
function digitsHtml(seconds: number, precision: TimeValuePrecision, decimal: boolean): string {
  const { sign, int, frac } = formatTimeParts(seconds, precision, false);
  return (
    '<span class="csk-time-value__live">' +
    (decimal
      ? `<span class="csk-time-value__int">${sign}${int}</span><span class="csk-time-value__frac">.${frac}</span>`
      : `${sign}${int}.${frac}`) +
    '</span>'
  );
}

function setText(element: Element, text: string) {
  const first = element.firstChild;
  if (first && first.nodeType === 3 && !first.nextSibling) {
    if (first.nodeValue !== text) first.nodeValue = text;
  } else {
    element.textContent = text;
  }
}

/**
 * Writes the digits into the existing text nodes of the layer; nothing is created or removed while they tick.
 * The in-flow copy changes only when the digit count does.
 */
function writeDigits(node: HTMLElement, seconds: number, precision: TimeValuePrecision, decimal: boolean) {
  const { sign, int, frac } = formatTimeParts(seconds, precision, false);
  const pad = padText(seconds, precision, decimal);
  if (node.getAttribute('data-pad') !== pad) node.setAttribute('data-pad', pad);
  const live = node.firstElementChild;
  if (!live) {
    node.innerHTML = digitsHtml(seconds, precision, decimal);
    return;
  }
  const [intNode, fracNode] = [live.children[0], live.children[1]];
  if (decimal && intNode && fracNode) {
    setText(intNode, `${sign}${int}`);
    setText(fracNode, `.${frac}`);
  } else if (decimal) {
    live.innerHTML = digitsHtml(seconds, precision, true).replace(/^<span[^>]*>|<\/span>$/g, '');
  } else {
    setText(live, `${sign}${int}.${frac}`);
  }
}

/** False while the page is hidden: a hidden page shows nothing, so nothing is armed for it. */
function usePageVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState !== 'hidden');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return visible;
}

/**
 * A running time that ticks locally between deliveries, only through the
 * injected `Clock` (`setTimeout`: one timer per shown change, none while frozen or hidden). It snaps to every new value and freezes
 * `staleAfterSeconds` after receipt, measured on the same clock; it then shows
 * the frozen value as stale with its age. When the athlete leaves the course,
 * render `TimeValue` instead (this component never decides a finish).
 */
export const RunningTime = forwardRef<HTMLSpanElement, RunningTimeProps>(
  (
    {
      elapsedSeconds,
      receivedAt,
      clock: clockProp,
      staleAfterSeconds = RUNNING_STALE_AFTER_SECONDS,
      precision = 1,
      align,
      showAge = true,
      ageLabel = '',
      formatAge,
      staleLabel,
      className,
      ...props
    },
    ref
  ) => {
    const labels = useLabels('runningTime', RUNNING_TIME_LABELS);
    const clock = useClock(clockProp);
    const [, forceRender] = useReducer((n: number) => n + 1, 0);
    const visible = usePageVisible();
    const shared = useContext(AlignRunningTimesContext);
    const step = precision === 1 ? 100 : 10;
    // On the shared tick every instance shows the value of the last tick instant, so all write together.
    const viewNow = () => (shared ? tickInstant(clock.now(), step) : clock.now());
    const display = runningDisplay(elapsedSeconds, receivedAt, viewNow(), staleAfterSeconds, precision);
    const { stale } = display;
    const decimal = align === 'decimal';
    const digitsRef = useRef<HTMLSpanElement>(null);
    // The markup is set once per structure (decimal or not, precision). The digits after that are written by
    // the component itself, so a render never assigns HTML again for digits it already wrote.
    const structure = `${decimal}:${precision}:${Number.isFinite(display.seconds)}`;
    const markupRef = useRef<{ structure: string; markup: { __html: string }; pad: string } | null>(null);
    if (markupRef.current?.structure !== structure) {
      markupRef.current = {
        structure,
        markup: { __html: digitsHtml(display.seconds, precision, decimal) },
        pad: padText(display.seconds, precision, decimal),
      };
    }
    const { markup, pad: initialPad } = markupRef.current;

    // What the timers need, read at the moment they fire: a delivery changes these without tearing a timer down.
    const latest = useRef({ elapsedSeconds, receivedAt, staleAfterSeconds, precision, decimal });
    useIsomorphicLayoutEffect(() => {
      latest.current = { elapsedSeconds, receivedAt, staleAfterSeconds, precision, decimal };
    });

    // After every commit the digits element shows the clock at the commit: the ticks below write it
    // directly, so React's own idea of its content may be older than the page, and a render that was
    // computed earlier must not put an older digit back.
    useIsomorphicLayoutEffect(() => {
      const now = runningDisplay(elapsedSeconds, receivedAt, viewNow(), staleAfterSeconds, precision);
      if (digitsRef.current && Number.isFinite(now.seconds)) {
        writeDigits(digitsRef.current, now.seconds, precision, decimal);
      }
    });

    // One timer for the moment the shown digits next change (or the value turns stale), re-armed from the
    // clock each time so lateness never accumulates. A changed digit is written into the digits element
    // itself: no React render of this component or of anything above it. Only the turn to stale renders
    // (the age appears). Nothing is armed when stale, hidden or not a number. A delivery does not tear the
    // timer down: a timer that is due sooner than the new next change fires early, recomputes from the
    // newest props and re-arms; only a timer due later than the new next change is replaced.
    const armed = useRef<{ handle: ClockHandle; due: number; clock: Clock } | null>(null);
    const cancel = useCallback(() => {
      if (armed.current) armed.current.clock.clearTimeout(armed.current.handle);
      armed.current = null;
    }, []);
    useEffect(() => cancel, [cancel]);
    useEffect(() => {
      if (stale || !visible || shared) {
        cancel();
        return;
      }
      const tickDigits = () => {
        armed.current = null;
        const p = latest.current;
        const now = clock.now();
        const next = runningDisplay(p.elapsedSeconds, p.receivedAt, now, p.staleAfterSeconds, p.precision);
        if (digitsRef.current && Number.isFinite(next.seconds)) {
          writeDigits(digitsRef.current, next.seconds, p.precision, p.decimal);
        }
        if (next.stale) {
          forceRender();
          return;
        }
        arm(next.seconds, now);
      };
      const arm = (shown: number, now: number) => {
        const p = latest.current;
        const delay = msUntilRunningChange(shown, p.elapsedSeconds, p.receivedAt, now, p.staleAfterSeconds, p.precision);
        if (delay === null) {
          cancel();
          return;
        }
        const due = now + delay;
        if (armed.current && armed.current.clock === clock && armed.current.due <= due) return;
        cancel();
        armed.current = { handle: clock.setTimeout(tickDigits, delay), due, clock };
      };
      // The clock may have moved since the commit wrote the digits: write what it shows now, then arm from it,
      // so a boundary crossed in between is neither shown late nor skipped.
      const now = clock.now();
      const current = runningDisplay(elapsedSeconds, receivedAt, now, staleAfterSeconds, precision);
      if (digitsRef.current && Number.isFinite(current.seconds)) {
        writeDigits(digitsRef.current, current.seconds, precision, decimal);
      }
      // Its stale instant may have fallen into the same gap: nothing is left to arm, so turn stale now.
      if (current.stale) {
        cancel();
        forceRender();
        return;
      }
      arm(current.seconds, now);
    }, [clock, elapsedSeconds, receivedAt, staleAfterSeconds, precision, stale, visible, shared, decimal, cancel]);

    // The opt-in shared tick: one timer and one frame for every running time of the clock and step.
    useEffect(() => {
      if (!shared || stale || !visible) return undefined;
      // The tick may have passed, or the stale instant fallen, between the commit and this effect: show the
      // last tick's value now, and a member that joins afterwards waits for the next tick as the others do.
      const p0 = latest.current;
      const first = runningDisplay(p0.elapsedSeconds, p0.receivedAt, tickInstant(clock.now(), step), p0.staleAfterSeconds, p0.precision);
      if (digitsRef.current && Number.isFinite(first.seconds)) {
        writeDigits(digitsRef.current, first.seconds, p0.precision, p0.decimal);
      }
      if (first.stale) {
        forceRender();
        return undefined;
      }
      let leave = () => {};
      leave = joinSharedTick(clock, step, {
        tick: (instant) => {
          const p = latest.current;
          const next = runningDisplay(p.elapsedSeconds, p.receivedAt, instant, p.staleAfterSeconds, p.precision);
          if (digitsRef.current && Number.isFinite(next.seconds)) {
            writeDigits(digitsRef.current, next.seconds, p.precision, p.decimal);
          }
          if (next.stale) {
            leave();
            forceRender();
          }
        },
      });
      return () => leave();
    }, [shared, clock, step, stale, visible]);

    const classNames = ['csk-running-time', stale && 'csk-running-time--stale', className]
      .filter(Boolean)
      .join(' ');

    return (
      <span ref={ref} className={classNames} role="timer" data-stale={stale ? '' : undefined} {...props}>
        {Number.isFinite(display.seconds) ? (
          <span
            ref={digitsRef}
            className={[
              'csk-time-value',
              `csk-time-value--${stale ? 'stale' : 'running'}`,
              decimal && 'csk-time-value--align-decimal',
            ]
              .filter(Boolean)
              .join(' ')}
            data-state="known"
            data-pad={initialPad}
            dangerouslySetInnerHTML={markup}
          />
        ) : (
          <TimeValue value={display.seconds} precision={precision} variant={stale ? 'stale' : 'running'} align={align} />
        )}
        {stale && <span className="csk-running-time__sr">{staleLabel ?? labels.stale}</span>}
        {stale && showAge && (
          <DataAge
            className="csk-running-time__age"
            receivedAt={receivedAt}
            clock={clock}
            label={ageLabel}
            formatAge={formatAge}
          />
        )}
      </span>
    );
  }
);

RunningTime.displayName = 'RunningTime';
