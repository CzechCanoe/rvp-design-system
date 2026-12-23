import type { TimeValuePrecision } from '../TimeValue/formatTime';

/**
 * `runningStaleAfterSeconds` of the c123 contract (CONTRACTS §2.6): the local
 * tick runs at most this long past the client's receipt of the last running value.
 */
export const RUNNING_STALE_AFTER_SECONDS = 3;

export interface RunningDisplay {
  /** Seconds to show, floored to the precision (a running clock never rounds up). */
  seconds: number;
  /** True once `staleAfterSeconds` have passed since receipt: the value is frozen. */
  stale: boolean;
}

/**
 * Display of a running time at clock time `now`: the last delivered
 * `elapsedSeconds` plus local time since its receipt, capped at
 * `staleAfterSeconds`. Past the cap the display stays frozen at the capped
 * value (no jump back) and is stale.
 */
export function runningDisplay(
  elapsedSeconds: number,
  receivedAt: number,
  now: number,
  staleAfterSeconds: number,
  precision: TimeValuePrecision
): RunningDisplay {
  const staleAfterMs = Math.max(0, staleAfterSeconds) * 1000;
  const ageMs = Math.max(0, now - receivedAt);
  const stale = ageMs >= staleAfterMs;
  const factor = precision === 1 ? 10 : 100;
  const raw = elapsedSeconds + Math.min(ageMs, staleAfterMs) / 1000;
  // Small epsilon so binary noise (46.3 * 10 = 462.99999…) does not floor a digit away.
  return { seconds: Math.floor(raw * factor + 1e-6) / factor, stale };
}

/**
 * Milliseconds from clock time `now` until the digits shown for `shownSeconds`
 * change, or until the value turns stale, whichever comes first; `null` when
 * the value is already stale or not a finite number and nothing will change. Computed from the clock
 * each time, so a timer that ran late does not push the next change later.
 */
export function msUntilRunningChange(
  shownSeconds: number,
  elapsedSeconds: number,
  receivedAt: number,
  now: number,
  staleAfterSeconds: number,
  precision: TimeValuePrecision
): number | null {
  // A value that is not a number has no next digit: arming a timer for it would re-arm at 0 ms forever.
  if (!Number.isFinite(shownSeconds)) return null;
  const staleAfterMs = Math.max(0, staleAfterSeconds) * 1000;
  const factor = precision === 1 ? 10 : 100;
  const sinceReceipt = now - receivedAt;
  if (Math.max(0, sinceReceipt) >= staleAfterMs) return null;

  // First whole millisecond at which the display shows the next digit.
  const nextDigitAge = ((Math.round(shownSeconds * factor) + 1) / factor - elapsedSeconds) * 1000;
  let delay = Math.max(0, Math.floor(nextDigitAge - sinceReceipt) - 1);
  const nextSeconds = Math.round(shownSeconds * factor + 1) / factor;
  while (
    delay < staleAfterMs &&
    runningDisplay(elapsedSeconds, receivedAt, now + delay, staleAfterSeconds, precision).seconds < nextSeconds
  ) {
    delay++;
  }
  // The stale instant changes the look even when no digit changes with it.
  return Math.max(0, Math.min(delay, receivedAt + staleAfterMs - now));
}
