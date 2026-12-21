import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Labels } from './types';

/** What an application supplies: any group, any key, everything optional. */
export type LabelsOverride = { [K in keyof Labels]?: Partial<Labels[K]> };

const LabelsContext = createContext<LabelsOverride | undefined>(undefined);

export interface LabelsProviderProps {
  /** Texts the components write themselves; what is not supplied stays at the default. */
  labels: LabelsOverride;
  children: ReactNode;
}

/**
 * Supplies the texts of the whole library (visible texts and accessible names).
 * Nested providers merge key by key; a `labels` prop of a component beats the provider.
 * Define `labels` once (module scope or `useMemo`), a new object per render re-renders the components below.
 */
export function LabelsProvider({ labels, children }: LabelsProviderProps) {
  const parent = useContext(LabelsContext);
  const merged = useMemo<LabelsOverride>(() => {
    if (!parent) return labels;
    const out: Record<string, unknown> = { ...parent };
    for (const key of Object.keys(labels) as (keyof Labels)[]) {
      out[key] = { ...(parent[key] as object | undefined), ...(labels[key] as object | undefined) };
    }
    return out as LabelsOverride;
  }, [parent, labels]);
  return <LabelsContext.Provider value={merged}>{children}</LabelsContext.Provider>;
}

/**
 * The texts of one component: `defaults`, then the provider's group, then the component's own override.
 * `defaults` are the component's exported constant, passed in so this module imports no component.
 */
export function useLabels<K extends keyof Labels>(
  group: K,
  defaults: Labels[K],
  override?: Partial<Labels[K]>
): Labels[K] {
  const supplied = useContext(LabelsContext)?.[group] as Partial<Labels[K]> | undefined;
  return useMemo(
    () => (supplied || override ? { ...defaults, ...supplied, ...override } : defaults),
    [defaults, supplied, override]
  );
}
