import { isValidElement } from 'react';

const MAX_DEPTH = 4;

/**
 * Equality by value for the data a rider is made of: numbers, strings, plain
 * objects and arrays are compared by what they hold, so a consumer that
 * rebuilds equal objects on every frame does not redraw a rider that did not
 * change. React elements and functions are compared by identity (their content
 * is not data), so a rider with an inline function or a fresh element redraws.
 */
export function sameValue(a: unknown, b: unknown, depth = 0): boolean {
  if (Object.is(a, b)) return true;
  if (depth >= MAX_DEPTH || typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (isValidElement(a) || isValidElement(b)) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => sameValue(item, b[i], depth + 1))
    );
  }
  const pa = Object.getPrototypeOf(a);
  if (pa !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return (
    keysA.length === keysB.length &&
    keysA.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], depth + 1)
    )
  );
}

/** `memo` comparison: every prop equal by value. */
export function samePropsByValue<P extends object>(prev: Readonly<P>, next: Readonly<P>): boolean {
  const keysPrev = Object.keys(prev) as Array<keyof P>;
  const keysNext = Object.keys(next);
  return keysPrev.length === keysNext.length && keysPrev.every((key) => sameValue(prev[key], next[key]));
}
