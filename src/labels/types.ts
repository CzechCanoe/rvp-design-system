import type { ProposalListLabels } from '../components/ProposalList/ProposalList';
import type { StartlistTableLabels } from '../components/StartlistTable/StartlistTable';
import type { RunDetailLabels } from '../components/ResultsTable/RunDetail';
import type { ResultsTableLabels } from '../components/ResultsTable/ResultsTable';
import type { SeasonSparklineLabels } from '../components/SeasonSparkline/SeasonSparkline';
import type { OnCourseRiderLabels } from '../components/OnCoursePanel/OnCourseRider';
import type { OnCoursePanelLabels } from '../components/OnCoursePanel/OnCoursePanel';
import type { RivalsListLabels } from '../components/RivalsList/RivalsList';
import type { EntryTableLabels } from '../components/EntryTable/EntryTable';
import type { ProgramListLabels } from '../components/ProgramList/ProgramList';
import type { StatusBadgeState } from '../components/StatusBadge/StatusBadge';
import type { Mark } from '../components/MarkBadge/MarkBadge';
import type { DeadlineKind } from '../components/DeadlineBadge/DeadlineBadge';
import type * as b from './base';

/** Every label group with all its keys; the keys of the `labels` object of `LabelsProvider`. */
export interface Labels {
  dataAge: b.DataAgeLabels;
  runningTime: b.RunningTimeLabels;
  eventHeader: b.EventHeaderLabels;
  timeline: b.TimelineLabels;
  pagination: b.PaginationLabels;
  modal: b.ModalLabels;
  toast: b.ToastLabels;
  skeleton: b.SkeletonLabels;
  searchInput: b.SearchInputLabels;
  calendar: b.CalendarLabels;
  calendarCards: b.CalendarCardsLabels;
  calendarList: b.CalendarListLabels;
  weekendCalendar: b.WeekendCalendarLabels;
  dropzone: b.DropzoneLabels;
  table: b.TableLabels;
  breadcrumbs: b.BreadcrumbsLabels;
  cskLogo: b.CskLogoLabels;
  bottomBar: b.BottomBarLabels;
  subbar: b.SubbarLabels;
  header: b.HeaderLabels;
  tabs: b.TabsLabels;
  filterPills: b.FilterPillsLabels;
  resultsPanel: b.ResultsPanelLabels;
  timeValue: b.TimeValueLabels;
  progress: b.ProgressLabels;
  wizard: b.WizardLabels;
  input: b.InputLabels;
  avatar: b.AvatarLabels;
  dropdown: b.DropdownLabels;
  gateGrid: b.GateGridLabels;
  penaltyChip: b.PenaltyChipLabels;
  /** Text of each state of `StatusBadge`. */
  statusBadge: Record<StatusBadgeState, string>;
  /** Description (default `title`) of each result mark of `MarkBadge`. */
  markBadge: Record<Mark, string>;
  /** Default text of each kind of `DeadlineBadge`. */
  deadlineBadge: Record<DeadlineKind, string>;
  resultsTable: ResultsTableLabels;
  runDetail: RunDetailLabels;
  startlistTable: StartlistTableLabels;
  onCoursePanel: OnCoursePanelLabels;
  onCourseRider: OnCourseRiderLabels;
  programList: ProgramListLabels;
  proposalList: ProposalListLabels;
  entryTable: EntryTableLabels;
  seasonSparkline: Required<SeasonSparklineLabels>;
  rivalsList: RivalsListLabels;
}
