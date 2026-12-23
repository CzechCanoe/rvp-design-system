import { forwardRef, useCallback, useContext, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import type { Clock, ClockHandle } from '../../clock/Clock';
import { useClock } from '../../clock/useClock';
import { msUntilNextAgeChange } from './formatAge';
import { useLabels } from '../../labels/context';
import { DATA_AGE_LABELS } from '../../labels/base';
import { useIsomorphicLayoutEffect } from '../../hooks';
import { DataAgeVariantContext, type DataAgeVariant } from './DataAgeVariantContext';
import './DataAge.css';

export type DataAgeMode = 'relative' | 'absolute';
export type DataAgeConnection = 'ok' | 'reconnecting' | 'offline';

export interface DataAgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * When the data arrived, in the clock's time (`clock.now()` at receipt, epoch ms).
   * Never the server's `observedAt`. `null` = nothing received yet.
   */
  receivedAt: number | null;
  /** Clock to measure age with; defaults to the nearest `ClockProvider`, else the browser clock. */
  clock?: Clock;
  /** `relative` → „aktualizováno před 1 s“ (ticks every second), `absolute` → „stav ze 14:32:10“. */
  mode?: DataAgeMode;
  /**
   * `default` → prefix + age („aktualizováno před 4 s“, connection text visible when not `ok`).
   * `compact` → dot + age only („● před 4 s“, „● 14:32:10“) for a one-row header: the prefix and the connection
   * text stay for screen readers (visually hidden) and in `title`; the dot is always drawn (connection colour, else the text colour).
   * Omitted: `compact` inside `EventHeader condensed`, else `default`.
   */
  variant?: DataAgeVariant;
  /**
   * Connection liveness as a dot + text in the same line (never a banner). Omit for no dot.
   * Dot colour and shape: `ok` green filled disc, `reconnecting` amber half-filled, `offline` grey hollow ring
   * (never red: red is reserved for LIVE). Inside `data-tone="on-dark"` (EventHeader) the colours are lightened for the navy band.
   */
  connection?: DataAgeConnection;
  /** Text before the age; default `aktualizováno` (relative) / `stav ze` (absolute); `''` for none. */
  label?: string;
  /** Override connection texts (defaults: ok „připojeno“ for screen readers only, „obnovuji spojení“, „bez spojení“). */
  connectionLabels?: Partial<Record<DataAgeConnection, string>>;
  /** Text when `receivedAt` is `null` (default „zatím bez dat“). */
  emptyLabel?: string;
  /** Relative phrase for an age in seconds (default Czech: „právě teď“, „před 5 s“, „před 2 min“). */
  formatAge?: (ageSeconds: number) => string;
  /** Locale of the absolute time (default `cs-CZ`). */
  locale?: string;
  /** IANA time zone of the absolute time (default: the viewer's). */
  timeZone?: string;
}

/**
 * How old the shown data is, measured from its receipt on the injected clock,
 * optionally with connection liveness. Inline, one line, never a banner.
 * `variant="compact"` (automatic in `EventHeader condensed`) draws only a dot and the short age.
 */
export const DataAge = forwardRef<HTMLSpanElement, DataAgeProps>(
  (
    {
      receivedAt,
      clock: clockProp,
      mode = 'relative',
      variant: variantProp,
      connection,
      label,
      connectionLabels,
      emptyLabel,
      formatAge,
      locale = 'cs-CZ',
      timeZone,
      className,
      ...props
    },
    ref
  ) => {
    const labels = useLabels('dataAge', DATA_AGE_LABELS);
    const clock = useClock(clockProp);
    const contextVariant = useContext(DataAgeVariantContext);
    const variant = variantProp ?? contextVariant ?? 'default';
    const compact = variant === 'compact';
    const hasData = receivedAt !== null && Number.isFinite(receivedAt);
    const [, setTick] = useState(0);

    const timeFormat = useMemo(
      () =>
        new Intl.DateTimeFormat(locale, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hourCycle: 'h23',
          timeZone,
        }),
      [locale, timeZone]
    );

    let prefix = '';
    let value: string;
    let dateTime: string | undefined;
    if (!hasData) {
      value = emptyLabel ?? labels.empty;
    } else {
      const at = receivedAt as number;
      dateTime = new Date(at).toISOString();
      prefix = label ?? (mode === 'absolute' ? labels.stateAt : labels.updated);
      value =
        mode === 'absolute'
          ? timeFormat.format(at)
          : (formatAge ?? labels.age)(Math.max(0, clock.now() - at) / 1000);
    }
    const text = prefix ? `${prefix} ${value}` : value;

    // Relative mode renders again exactly when the shown age text changes. One timer stays armed while the
    // receipt moves: a timer due sooner than the new text change fires early, finds the text unchanged and
    // only re-arms, with no render; so a consumer that stamps every frame installs about one timer a second
    // and renders nothing for it. Only a receipt that makes the text change sooner replaces the armed timer.
    const latest = useRef<{ receivedAt: number | null; age: (seconds: number) => string; shown: string }>({
      receivedAt: null,
      age: labels.age,
      shown: value,
    });
    useIsomorphicLayoutEffect(() => {
      latest.current = { receivedAt: hasData ? (receivedAt as number) : null, age: formatAge ?? labels.age, shown: value };
    });
    const armed = useRef<{ handle: ClockHandle; due: number; clock: Clock } | null>(null);
    const cancel = useCallback(() => {
      if (armed.current) armed.current.clock.clearTimeout(armed.current.handle);
      armed.current = null;
    }, []);
    const schedule = useCallback(() => {
      const l = latest.current;
      if (l.receivedAt === null) {
        cancel();
        return;
      }
      const now = clock.now();
      const due = now + msUntilNextAgeChange(now - l.receivedAt);
      if (armed.current && armed.current.clock === clock && armed.current.due <= due) return;
      cancel();
      const handle = clock.setTimeout(() => {
        armed.current = null;
        const current = latest.current;
        if (current.receivedAt === null) return;
        const shown = current.age(Math.max(0, clock.now() - current.receivedAt) / 1000);
        if (shown !== current.shown) setTick((n) => n + 1);
        else schedule();
      }, due - now);
      armed.current = { handle, due, clock };
    }, [clock, cancel]);
    useEffect(() => cancel, [cancel]);
    useEffect(() => {
      if (mode !== 'relative' || !hasData) cancel();
      else schedule();
    });

    const connectionText = connection
      ? (connectionLabels?.[connection] ?? labels[connection])
      : undefined;

    const classNames = [
      'csk-data-age',
      compact && 'csk-data-age--compact',
      connection && `csk-data-age--${connection}`,
      className,
    ]
      .filter(Boolean)
      .join(' ');

    if (compact) {
      // Dot + age only; everything the default form shows is still read out and in the tooltip.
      const fullText = connectionText && connection !== 'ok' ? `${connectionText} · ${text}` : text;
      return (
        <span ref={ref} className={classNames} data-mode={mode} title={fullText} {...props}>
          <span className="csk-data-age__dot" aria-hidden="true" />
          {connectionText && <span className="csk-data-age__sr">{`${connectionText}, `}</span>}
          {prefix && <span className="csk-data-age__sr">{`${prefix} `}</span>}
          {dateTime ? (
            <time className="csk-data-age__text" dateTime={dateTime}>
              {value}
            </time>
          ) : (
            <span className="csk-data-age__text">{value}</span>
          )}
        </span>
      );
    }

    return (
      <span ref={ref} className={classNames} data-mode={mode} {...props}>
        {connection && <span className="csk-data-age__dot" aria-hidden="true" />}
        {connection && connectionText && (
          <span className={connection === 'ok' ? 'csk-data-age__sr' : 'csk-data-age__connection'}>
            {connectionText}
          </span>
        )}
        {connection && connection !== 'ok' && connectionText && (
          <span className="csk-data-age__sep" aria-hidden="true">
            ·
          </span>
        )}
        {dateTime ? (
          <time className="csk-data-age__text" dateTime={dateTime}>
            {text}
          </time>
        ) : (
          <span className="csk-data-age__text">{text}</span>
        )}
      </span>
    );
  }
);

DataAge.displayName = 'DataAge';
