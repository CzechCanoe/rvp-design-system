import { forwardRef, type HTMLAttributes } from 'react';
import { PenaltyChip, type PenaltyChipSize } from '../PenaltyChip';
import { useLabels } from '../../labels/context';
import { GATE_GRID_LABELS } from '../../labels/base';
import './GateGrid.css';

export interface GateGridGate {
  gate: number;
  penalty: number | null;
  upstream?: boolean;
}

export interface GateGridProps extends HTMLAttributes<HTMLDivElement> {
  gates: GateGridGate[];
  size?: PenaltyChipSize;
  /** Course configuration is not available */
  unavailable?: boolean;
}

/**
 * Wrapping grid of per-gate penalties: each chip shows its gate number, coloured by
 * the penalty (grey 0, amber 2, red 50, dotted frame = not judged yet); the penalty
 * is in the chip's `title` and `aria-label`.
 */
export const GateGrid = forwardRef<HTMLDivElement, GateGridProps>(
  ({ gates, size = 'md', unavailable = false, className, ...props }, ref) => {
    const labels = useLabels('gateGrid', GATE_GRID_LABELS);
    const classes = ['csk-gate-grid', `csk-gate-grid--${size}`, className].filter(Boolean).join(' ');
    if (unavailable) {
      return (
        <div ref={ref} className={`${classes} csk-gate-grid--unavailable`} {...props}>
          {labels.unavailable}
        </div>
      );
    }
    return (
      <div ref={ref} role="group" aria-label={labels.group} className={classes} {...props}>
        {gates.map((g) => (
          <PenaltyChip key={g.gate} gate={g.gate} penalty={g.penalty} upstream={g.upstream} size={size} />
        ))}
      </div>
    );
  }
);

GateGrid.displayName = 'GateGrid';
