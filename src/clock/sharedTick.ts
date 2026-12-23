import type { Clock, ClockHandle } from './Clock';

/** Something that writes its value at a tick instant (epoch ms on the clock, a multiple of the step). */
export interface SharedTickMember {
  tick(instant: number): void;
}

interface Group {
  members: Set<SharedTickMember>;
  timer?: ClockHandle;
  frame?: ClockHandle;
}

const groups = new WeakMap<Clock, Map<number, Group>>();

/** The latest tick instant at or before `now`. */
export function tickInstant(now: number, stepMs: number): number {
  return Math.floor(now / stepMs) * stepMs;
}

/**
 * Joins the shared tick of a clock and step: one clock timer for the next step, then one frame in which every
 * member writes. Members of one group never arm anything of their own, so three running times cost one frame per
 * step, not three. The group stops when its last member leaves. Returns the function that leaves.
 */
export function joinSharedTick(clock: Clock, stepMs: number, member: SharedTickMember): () => void {
  let byStep = groups.get(clock);
  if (!byStep) groups.set(clock, (byStep = new Map()));
  let group = byStep.get(stepMs);
  if (!group) byStep.set(stepMs, (group = { members: new Set() }));
  const current = group;

  const arm = () => {
    const now = clock.now();
    const next = tickInstant(now, stepMs) + stepMs;
    current.timer = clock.setTimeout(() => {
      current.timer = undefined;
      current.frame = clock.requestFrame(() => {
        current.frame = undefined;
        const instant = tickInstant(clock.now(), stepMs);
        for (const m of [...current.members]) m.tick(instant);
        if (current.members.size > 0) arm();
      });
    }, next - now);
  };

  current.members.add(member);
  if (current.timer === undefined && current.frame === undefined) arm();

  return () => {
    if (!current.members.delete(member) || current.members.size > 0) return;
    if (current.timer !== undefined) clock.clearTimeout(current.timer);
    if (current.frame !== undefined) clock.cancelFrame(current.frame);
    current.timer = undefined;
    current.frame = undefined;
  };
}
