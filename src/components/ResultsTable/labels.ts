import type { ReactNode } from 'react';
import type { ResultRow } from './types';

// ============================================================================
// Labels
// ============================================================================

/** Texts of the table. Czech defaults; every one can be overridden via `labels`. */
export interface ResultsTableLabels {
  /** Rank column header. Default `#`, or the category when rows carry `categoryRank`. */
  rank: ReactNode;
  bib: ReactNode;
  athlete: ReactNode;
  club: ReactNode;
  /** Mobile header of the stacked runs (`pair`). */
  runs: ReactNode;
  /**
   * Desktop headers of the runs (`pair`). An array is a new object on every render when
   * written inline, which breaks the row memoisation (see `ResultsTableProps.labels`).
   */
  runLabels: ReactNode[];
  /** Header of the run column (`single`). */
  singleRun: ReactNode;
  result: ReactNode;
  diff: ReactNode;
  /** Header of the start column (`startlist`). */
  start: ReactNode;
  /** Screen-reader header of the expand column. */
  detailColumn: string;
  /** Screen-reader header of the favourites column. */
  favoriteColumn: string;
  /** Result slot of a row on course. */
  onCourse: string;
  /** Result slot of a row whose standing is not settled yet (`diff: not-yet`). */
  waiting: string;
  /** Result slot of an `NR` row. */
  nonRanked: string;
  /** Screen-reader text of a missing rank. */
  noRank: string;
  /** Screen-reader text of a penalty that is not judged yet. */
  notJudged: string;
  /** Class rank under the category rank. */
  overall: (rank: number) => string;
  /** Accessible name of the expand button. */
  toggle: (row: ResultRow) => string;
  /** Accessible name of the favourite star. */
  favorite: (row: ResultRow) => string;
  /** Content of an empty table. */
  empty: ReactNode;
}

export const RESULTS_TABLE_LABELS: ResultsTableLabels = {
  rank: '#',
  bib: 'St. č.',
  athlete: 'Závodník',
  club: 'Oddíl',
  runs: 'Jízdy',
  runLabels: ['1. jízda', '2. jízda'],
  singleRun: 'Čas · tr.',
  result: 'Výsledek',
  diff: 'Ztráta',
  start: 'Start',
  detailColumn: 'Detail',
  favoriteColumn: 'Oblíbení',
  onCourse: 'na trati',
  waiting: 'čeká',
  nonRanked: 'mimo pořadí',
  noRank: 'bez pořadí',
  notJudged: 'neposouzeno',
  overall: (rank) => `${rank}. celk.`,
  toggle: (row) => `Detail: ${row.name}`,
  favorite: (row) => `Oblíbený: ${row.name}`,
  empty: 'Žádné výsledky',
};
