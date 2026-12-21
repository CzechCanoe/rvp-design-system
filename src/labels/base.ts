/**
 * Default texts of the components that have no label constant of their own.
 * Czech where the 2.2.0 component wrote Czech, English where it wrote English:
 * a consumer that supplies nothing renders exactly what 2.2.0 rendered.
 *
 * This file imports no component, so components can import it without a cycle.
 * The aggregate of all groups is `DEFAULT_LABELS` (`./defaults`).
 */
import type { BadgeSection } from '../components/Badge';
import { formatAgeCs } from '../components/DataAge/formatAge';

export interface DataAgeLabels {
  /** Text before a relative age. */
  updated: string;
  /** Text before an absolute time. */
  stateAt: string;
  /** Text when nothing has been received yet. */
  empty: string;
  /** Connection texts (`ok` is read by screen readers only). */
  ok: string;
  reconnecting: string;
  offline: string;
  /** Relative phrase of an age in seconds; the place for the application's plural rules. */
  age: (ageSeconds: number) => string;
}
export const DATA_AGE_LABELS: DataAgeLabels = {
  updated: 'aktualizováno',
  stateAt: 'stav ze',
  empty: 'zatím bez dat',
  ok: 'připojeno',
  reconnecting: 'obnovuji spojení',
  offline: 'bez spojení',
  age: formatAgeCs,
};

export interface RunningTimeLabels {
  /** Screen-reader text of a stale value. */
  stale: string;
}
export const RUNNING_TIME_LABELS: RunningTimeLabels = { stale: 'zastaveno' };

export interface EventHeaderLabels {
  /** Link back to the calendar. */
  back: string;
}
export const EVENT_HEADER_LABELS: EventHeaderLabels = { back: 'Závody' };

export interface TimelineLabels {
  /** Accessible name of the list. */
  list: string;
}
export const TIMELINE_LABELS: TimelineLabels = { list: 'Časová osa' };

export interface PaginationLabels {
  /** Accessible name of the navigation. */
  navigation: string;
  /** Accessible names of the four buttons (the component's own `labels` prop is the visible icon, not these). */
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
  /** Accessible name of a page button. */
  page: (page: number) => string;
}
export const PAGINATION_LABELS: PaginationLabels = {
  navigation: 'Navigace stránkování',
  firstPage: 'První stránka',
  previousPage: 'Předchozí stránka',
  nextPage: 'Další stránka',
  lastPage: 'Poslední stránka',
  page: (p) => `Stránka ${p}`,
};

export interface ModalLabels {
  close: string;
}
export const MODAL_LABELS: ModalLabels = { close: 'Zavřít dialog' };

export interface ToastLabels {
  /** Accessible name of the dismiss button. */
  dismiss: string;
  /** Accessible name of the toast region. */
  region: string;
}
export const TOAST_LABELS: ToastLabels = { dismiss: 'Zavřít oznámení', region: 'Oznámení' };

export interface SkeletonLabels {
  loading: string;
}
export const SKELETON_LABELS: SkeletonLabels = { loading: 'Načítání' };

export interface SearchInputLabels {
  clear: string;
  noResults: string;
  /** Count of results, `n >= 1`; the place for plural rules. */
  results: (count: number) => string;
}
export const SEARCH_INPUT_LABELS: SearchInputLabels = {
  clear: 'Vymazat hledání',
  noResults: 'Žádné výsledky',
  results: (n) => (n === 1 ? '1 výsledek' : n >= 2 && n <= 4 ? `${n} výsledky` : `${n} výsledků`),
};

export interface CalendarLabels {
  today: string;
  previousMonth: string;
  nextMonth: string;
  /** Accessible name of the day grid. */
  grid: string;
  /** Events of a day, appended to the day's accessible name (`1 událost`, `2 události`). */
  events: (count: number) => string;
  /** Accessible name of the "more" button of a day. */
  moreOf: (hidden: number) => string;
  /** Visible text of the "more" button of a day. */
  more: (hidden: number) => string;
}
export const CALENDAR_LABELS: CalendarLabels = {
  today: 'Dnes',
  previousMonth: 'Předchozí měsíc',
  nextMonth: 'Další měsíc',
  grid: 'Kalendář',
  events: (n) => `${n} událost${n > 1 ? 'í' : ''}`,
  moreOf: (n) => `${n} dalších událostí`,
  more: (n) => `+${n} další`,
};

export interface CalendarCardsLabels {
  /** Whole component without events (`emptyMessage` prop overrides). */
  empty: string;
  /** Event count of a month card. */
  eventCount: (count: number) => string;
  /** Month card without events: header and body. */
  noEvents: string;
  noEventsBody: string;
  /** "More" button of a card. */
  more: (hidden: number) => string;
}
export const CALENDAR_CARDS_LABELS: CalendarCardsLabels = {
  empty: 'Žádné nadcházející události',
  eventCount: (n) => `${n} ${n < 5 ? 'akce' : 'akcí'}`,
  noEvents: 'žádné akce',
  noEventsBody: 'Žádné naplánované akce',
  more: (n) => `+${n} ${n === 1 ? 'další' : 'dalších'}`,
};

export interface CalendarListLabels {
  /** Whole list without events (`emptyMessage` prop overrides). */
  empty: string;
  viewAll: string;
  more: (hidden: number) => string;
}
export const CALENDAR_LIST_LABELS: CalendarListLabels = {
  empty: 'Žádné nadcházející události',
  viewAll: 'Zobrazit vše',
  more: (n) => `+${n} dalších událostí`,
};

export interface WeekendCalendarLabels {
  /** Screen-reader text of the favourite star of an event. */
  watched: string;
  /** Visible code of the section badge of an event; a missing section keeps its default (DV, RY, VT). */
  sections: Partial<Record<BadgeSection, string>>;
}
export const WEEKEND_CALENDAR_LABELS: WeekendCalendarLabels = {
  watched: 'Sledovaný závod',
  sections: { dv: 'DV', ry: 'RY', vt: 'VT' },
};

export interface DropzoneLabels {
  dropOne: string;
  dropMany: string;
  formats: (accept: string) => string;
  /** Hint with the size limit, given the formatted size (`1 MB`). */
  maxSize: (formattedSize: string) => string;
  unsupportedType: (fileName: string) => string;
  tooLarge: (fileName: string, maxSize: string) => string;
  tooMany: (maxFiles: number) => string;
  remove: (fileName: string) => string;
}
export const DROPZONE_LABELS: DropzoneLabels = {
  dropOne: 'Přetáhněte soubor nebo klikněte pro výběr',
  dropMany: 'Přetáhněte soubory nebo klikněte pro výběr',
  formats: (accept) => `Podporované formáty: ${accept}`,
  maxSize: (size) => `Max velikost: ${size}`,
  unsupportedType: (name) => `Typ souboru "${name}" není podporován`,
  tooLarge: (name, max) => `Soubor "${name}" je příliš velký (max ${max})`,
  tooMany: (n) => `Maximální počet souborů je ${n}`,
  remove: (name) => `Odebrat ${name}`,
};

export interface TableLabels {
  selectAll: string;
  selectRow: (rowNumber: number) => string;
  loading: string;
  empty: string;
}
export const TABLE_LABELS: TableLabels = {
  selectAll: 'Select all rows',
  selectRow: (n) => `Select row ${n}`,
  loading: 'Loading',
  empty: 'Žádná data',
};

export interface BreadcrumbsLabels {
  navigation: string;
}
export const BREADCRUMBS_LABELS: BreadcrumbsLabels = { navigation: 'Drobečková navigace' };

export interface CskLogoLabels {
  /** `alt` of the logo image. */
  alt: string;
}
export const CSK_LOGO_LABELS: CskLogoLabels = { alt: 'ČSK - Český svaz kanoistů' };

export interface BottomBarLabels {
  navigation: string;
}
export const BOTTOM_BAR_LABELS: BottomBarLabels = { navigation: 'Hlavní navigace' };

export interface SubbarLabels {
  navigation: string;
}
export const SUBBAR_LABELS: SubbarLabels = { navigation: 'Sekce webu' };

export interface HeaderLabels {
  /** Link back to the main site. */
  home: string;
  /** Accessible name of the menu button. */
  toggle: string;
  /** Accessible name of the mobile drawer dialog. */
  drawer: string;
  navigation: string;
  mobileNavigation: string;
}
export const HEADER_LABELS: HeaderLabels = {
  home: 'Zpět na kanoe.cz',
  toggle: 'Menu',
  drawer: 'Menu',
  navigation: 'Hlavní navigace',
  mobileNavigation: 'Mobilní navigace',
};

export interface TabsLabels {
  previous: string;
  next: string;
}
export const TABS_LABELS: TabsLabels = { previous: 'Předchozí', next: 'Další' };

export interface FilterPillsLabels {
  search: string;
  clearAll: string;
  clearSearch: (query: string) => string;
  clearFilter: (filterLabel: string) => string;
}
export const FILTER_PILLS_LABELS: FilterPillsLabels = {
  search: 'Hledání',
  clearAll: 'Zrušit vše',
  clearSearch: (q) => `Zrušit hledání "${q}"`,
  clearFilter: (label) => `Zrušit filtr ${label}`,
};

export interface ResultsPanelLabels {
  toolbar: string;
}
export const RESULTS_PANEL_LABELS: ResultsPanelLabels = { toolbar: 'Nástroje tabulky' };

export interface TimeValueLabels {
  unknown: string;
}
export const TIME_VALUE_LABELS: TimeValueLabels = { unknown: 'neznámo' };

export interface ProgressLabels {
  bar: string;
  steps: string;
  step: (index: number, label: string) => string;
  stepCompleted: (index: number, label: string) => string;
  stepCurrent: (index: number, label: string) => string;
}
export const PROGRESS_LABELS: ProgressLabels = {
  bar: 'Průběh',
  steps: 'Kroky procesu',
  step: (i, label) => `Krok ${i}: ${label}`,
  stepCompleted: (i, label) => `Krok ${i}: ${label} (dokončeno)`,
  stepCurrent: (i, label) => `Krok ${i}: ${label} (aktuální)`,
};

export interface WizardLabels {
  navigation: string;
}
export const WIZARD_LABELS: WizardLabels = { navigation: 'Progress' };

export interface InputLabels {
  clear: string;
}
export const INPUT_LABELS: InputLabels = { clear: 'Clear input' };

export interface AvatarLabels {
  /** `alt` of an image without a name. */
  image: string;
  group: string;
}
export const AVATAR_LABELS: AvatarLabels = { image: 'Avatar', group: 'Avatar group' };

export interface DropdownLabels {
  menu: string;
}
export const DROPDOWN_LABELS: DropdownLabels = { menu: 'Menu' };

export interface GateGridLabels {
  /** Accessible name of the group of gates. */
  group: string;
  /** Text when the course configuration is not available. */
  unavailable: string;
}
export const GATE_GRID_LABELS: GateGridLabels = {
  group: 'Penalizace na brankách',
  unavailable: 'bez konfigurace tratě',
};

export interface PenaltyChipLabels {
  /**
   * Accessible name and `title` of a chip: the gate (absent for a run's penalty sum),
   * the penalty in seconds (`null` = not judged yet) and whether the gate is upstream.
   */
  describe: (info: { gate?: number; penalty: number | null; upstream: boolean }) => string;
}
export const PENALTY_CHIP_LABELS: PenaltyChipLabels = {
  describe: ({ gate, penalty, upstream }) => {
    const what = penalty === null ? 'neposouzeno' : `${penalty} s`;
    return `${gate !== undefined ? `Branka ${gate}` : 'Penalizace'}: ${what}${upstream ? ', proti proudu' : ''}`;
  },
};
