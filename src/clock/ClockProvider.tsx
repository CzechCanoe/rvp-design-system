import type { ReactNode } from 'react';
import type { Clock } from './Clock';
import { AlignRunningTimesContext, ClockContext } from './ClockContext';

export interface ClockProviderProps {
  /** Clock for every time-aware component below (RunningTime, DataAge). */
  clock: Clock;
  /**
   * Opt-in, off by default. All `RunningTime`s below write their digits together in one animation frame per
   * step of their precision (every 0.1 s at one decimal), each showing the value of that tick instant, so
   * several riders cost one frame per step instead of one each. A digit may then change up to one step later
   * than without it (up to 0.1 s at one decimal). Without it every `RunningTime` writes at its own instant.
   */
  alignRunningTimes?: boolean;
  children?: ReactNode;
}

/**
 * Provides one `Clock` to a subtree. Applications put it at the root with
 * their own clock (the one they use to stamp `receivedAt`); tests and stories
 * pass `createTestClock()`. Without a provider, components use a shared
 * `createBrowserClock()`. A component's own `clock` prop wins over the provider.
 */
export function ClockProvider({ clock, alignRunningTimes = false, children }: ClockProviderProps) {
  return (
    <ClockContext.Provider value={clock}>
      <AlignRunningTimesContext.Provider value={alignRunningTimes}>{children}</AlignRunningTimesContext.Provider>
    </ClockContext.Provider>
  );
}
