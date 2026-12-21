/**
 * All label groups with their default texts: the table behind `LabelsProvider`.
 * The group names are the keys of the `labels` object; the table of all keys and defaults is the Storybook page
 * Context/Labels (`src/labels/Labels.mdx`).
 */
import { PROPOSAL_LIST_LABELS } from '../components/ProposalList/ProposalList';
import { STARTLIST_TABLE_LABELS } from '../components/StartlistTable/StartlistTable';
import { RUN_DETAIL_LABELS } from '../components/ResultsTable/RunDetail';
import { RESULTS_TABLE_LABELS } from '../components/ResultsTable/ResultsTable';
import { SEASON_SPARKLINE_LABELS } from '../components/SeasonSparkline/SeasonSparkline';
import { ON_COURSE_RIDER_LABELS } from '../components/OnCoursePanel/OnCourseRider';
import { ON_COURSE_PANEL_LABELS } from '../components/OnCoursePanel/OnCoursePanel';
import { RIVALS_LIST_LABELS } from '../components/RivalsList/RivalsList';
import { ENTRY_TABLE_LABELS } from '../components/EntryTable/EntryTable';
import { PROGRAM_LIST_LABELS } from '../components/ProgramList/ProgramList';
import { STATUS_BADGE_LABELS } from '../components/StatusBadge/StatusBadge';
import { MARK_DESCRIPTIONS } from '../components/MarkBadge/MarkBadge';
import { DEADLINE_LABELS } from '../components/DeadlineBadge/DeadlineBadge';
import * as base from './base';
import type { Labels } from './types';

export const DEFAULT_LABELS: Labels = {
  dataAge: base.DATA_AGE_LABELS,
  runningTime: base.RUNNING_TIME_LABELS,
  eventHeader: base.EVENT_HEADER_LABELS,
  timeline: base.TIMELINE_LABELS,
  pagination: base.PAGINATION_LABELS,
  modal: base.MODAL_LABELS,
  toast: base.TOAST_LABELS,
  skeleton: base.SKELETON_LABELS,
  searchInput: base.SEARCH_INPUT_LABELS,
  calendar: base.CALENDAR_LABELS,
  calendarCards: base.CALENDAR_CARDS_LABELS,
  calendarList: base.CALENDAR_LIST_LABELS,
  weekendCalendar: base.WEEKEND_CALENDAR_LABELS,
  dropzone: base.DROPZONE_LABELS,
  table: base.TABLE_LABELS,
  breadcrumbs: base.BREADCRUMBS_LABELS,
  cskLogo: base.CSK_LOGO_LABELS,
  bottomBar: base.BOTTOM_BAR_LABELS,
  subbar: base.SUBBAR_LABELS,
  header: base.HEADER_LABELS,
  tabs: base.TABS_LABELS,
  filterPills: base.FILTER_PILLS_LABELS,
  resultsPanel: base.RESULTS_PANEL_LABELS,
  timeValue: base.TIME_VALUE_LABELS,
  progress: base.PROGRESS_LABELS,
  wizard: base.WIZARD_LABELS,
  input: base.INPUT_LABELS,
  avatar: base.AVATAR_LABELS,
  dropdown: base.DROPDOWN_LABELS,
  gateGrid: base.GATE_GRID_LABELS,
  penaltyChip: base.PENALTY_CHIP_LABELS,
  statusBadge: STATUS_BADGE_LABELS,
  markBadge: MARK_DESCRIPTIONS,
  deadlineBadge: DEADLINE_LABELS,
  resultsTable: RESULTS_TABLE_LABELS,
  runDetail: RUN_DETAIL_LABELS,
  startlistTable: STARTLIST_TABLE_LABELS,
  onCoursePanel: ON_COURSE_PANEL_LABELS,
  onCourseRider: ON_COURSE_RIDER_LABELS,
  programList: PROGRAM_LIST_LABELS,
  proposalList: PROPOSAL_LIST_LABELS,
  entryTable: ENTRY_TABLE_LABELS,
  seasonSparkline: SEASON_SPARKLINE_LABELS,
  rivalsList: RIVALS_LIST_LABELS,
};
