import { forwardRef, useEffect, useReducer, useRef, useState, type HTMLAttributes } from 'react';
import type { Clock, ClockHandle } from '../../clock/Clock';
import { useClock } from '../../clock/useClock';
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

/** The digits as `TimeValue` draws them. Only a sign, digits and a dot, so it is safe as markup. */
function digitsHtml(seconds: number, precision: TimeValuePrecision, decimal: boolean): string {
  const { sign, int, frac } = formatTimeParts(seconds, precision, false);
  return decimal
    ? `<span class="csk-time-value__int">${sign}${int}</span><span class="csk-time-value__frac">.${frac}</span>`
    : `${sign}${int}.${frac}`;
}

function setText(element: Element, text: string) {
  const first = element.firstChild;
  if (first && first.nodeType === 3 && !first.nextSibling) {
    if (first.nodeValue !== text) first.nodeValue = text;
  } else {
    element.textContent = text;
  }
}

/** Writes the digits into the existing text nodes; nothing is created or removed while they tick. */
function writeDigits(node: HTMLElement, seconds: number, precision: TimeValuePrecision, decimal: boolean) {
  const { sign, int, frac } = formatTimeParts(seconds, precision, false);
  const [intNode, fracNode] = [node.children[0], node.children[1]];
  if (decimal && intNode && fracNode) {
    setText(intNode, `${sign}${int}`);
    setText(fracNode, `.${frac}`);
  } else if (decimal) {
    node.innerHTML = digitsHtml(seconds, precision, true);
  } else {
    setText(node, `${sign}${int}.${frac}`);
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
    const display = runningDisplay(elapsedSeconds, receivedAt, clock.now(), staleAfterSeconds, precision);
    const { stale } = display;
    const decimal = align === 'decimal';
    const digitsRef = useRef<HTMLSpanElement>(null);

    // After every commit the digits element shows the clock at the commit: the ticks below write it
    // directly, so React's own idea of its content may be older than the page, and a render that was
    // computed earlier must not put an older digit back.
    useIsomorphicLayoutEffect(() => {
      const now = runningDisplay(elapsedSeconds, receivedAt, clock.now(), staleAfterSeconds, precision);
      if (digitsRef.current && Number.isFinite(now.seconds)) {
        writeDigits(digitsRef.current, now.seconds, precision, decimal);
      }
    });

    // One timer for the moment the shown digits next change (or the value turns stale), re-armed from
    // the clock after each change so lateness never accumulates. A changed digit is written into the
    // digits element itself: no React render of this component or of anything above it. Only the turn
    // to stale renders (the age appears). Nothing is armed when stale, hidden or not a number.
    useEffect(() => {
      if (stale || !visible) return undefined;
      let handle: ClockHandle | undefined;
      const tickDigits = () => {
        const now = clock.now();
        const next = runningDisplay(elapsedSeconds, receivedAt, now, staleAfterSeconds, precision);
        if (digitsRef.current && Number.isFinite(next.seconds)) {
          writeDigits(digitsRef.current, next.seconds, precision, decimal);
        }
        if (next.stale) {
          forceRender();
          return;
        }
        const delay = msUntilRunningChange(next.seconds, elapsedSeconds, receivedAt, now, staleAfterSeconds, precision);
        if (delay !== null) handle = clock.setTimeout(tickDigits, delay);
      };
      tickDigits();
      return () => {
        if (handle !== undefined) clock.clearTimeout(handle);
      };
    }, [clock, elapsedSeconds, receivedAt, staleAfterSeconds, precision, stale, visible, decimal]);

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
            dangerouslySetInnerHTML={{ __html: digitsHtml(display.seconds, precision, decimal) }}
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
