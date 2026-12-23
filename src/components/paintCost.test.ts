import { describe, expect, it } from 'vitest';
// The stylesheets as text (`?raw` is the one CSS import that vitest.config.ts lets through).
import resultsTableCss from './ResultsTable/ResultsTable.css?raw';
import statusBadgeCss from './StatusBadge/StatusBadge.css?raw';
import skeletonCss from './Skeleton/Skeleton.css?raw';

/** Declarations of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1].replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('paint cost of a page that repaints ten times a second', () => {
  it('the results table is a paint unit of its own, so a changing digit elsewhere does not repaint every row', () => {
    expect(rule(resultsTableCss, '.csk-results-table')).toMatch(/isolation:\s*isolate/);
  });

  it('the table is isolated, not contained: containment would clip what must overflow', () => {
    expect(rule(resultsTableCss, '.csk-results-table')).not.toMatch(/(^|[\s;])contain\s*:/);
  });

  it('the live dot pulses on the compositor', () => {
    expect(rule(statusBadgeCss, '.csk-status-badge__dot')).toMatch(/will-change:\s*opacity/);
  });

  it('the live dot still stops pulsing under reduced motion', () => {
    expect(statusBadgeCss).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.csk-status-badge__dot\s*\{\s*animation:\s*none;/
    );
  });

  it('the skeleton pulse is an opacity animation on the compositor too', () => {
    expect(rule(skeletonCss, '.csk-skeleton--pulse')).toMatch(/will-change:\s*opacity/);
  });
});
