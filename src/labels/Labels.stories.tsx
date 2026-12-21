import type { Meta, StoryObj } from '@storybook/react';
import { createTestClock, ClockProvider } from '../clock';
import { LabelsProvider, type LabelsOverride } from './index';
import { EventHeader } from '../components/EventHeader';
import { DataAge } from '../components/DataAge';
import { StatusBadge } from '../components/StatusBadge';
import { ResultsPanel } from '../components/ResultsPanel';
import { ResultsTable, RunDetail } from '../components/ResultsTable';
import type { RunDetailRun } from '../components/ResultsTable';
import { ProgramList } from '../components/ProgramList';
import { OnCoursePanel } from '../components/OnCoursePanel';
import { GateGrid } from '../components/GateGrid';
import { Pagination } from '../components/Pagination';
import { brRows } from '../components/ResultsTable/ResultsTable.fixtures';
import { liveRiders, STORY_NOW } from '../components/OnCoursePanel/OnCoursePanel.fixtures';

/** A second language for the whole library: what an application supplies once, next to its own texts. */
export const english: LabelsOverride = {
  dataAge: {
    updated: 'updated',
    stateAt: 'state at',
    empty: 'no data yet',
    ok: 'connected',
    reconnecting: 'reconnecting',
    offline: 'offline',
    age: (s) => (s < 1 ? 'just now' : s < 60 ? `${Math.floor(s)} s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`),
  },
  eventHeader: { back: 'Races' },
  statusBadge: {
    official: 'Official',
    provisional: 'Provisional',
    review: 'Under review',
    unknown: 'Unknown',
    live: 'Live',
    stale: 'Stopped',
  },
  markBadge: { DNS: 'Did not start', DNF: 'Did not finish', DSQ: 'Disqualified' },
  resultsPanel: { toolbar: 'Table tools' },
  resultsTable: {
    bib: 'Bib',
    athlete: 'Athlete',
    club: 'Club',
    runs: 'Runs',
    runLabels: ['Run 1', 'Run 2'],
    singleRun: 'Time · pen.',
    result: 'Result',
    diff: 'Gap',
    start: 'Start',
    detailColumn: 'Detail',
    favoriteColumn: 'Favourites',
    onCourse: 'on course',
    waiting: 'waiting',
    nonRanked: 'not ranked',
    noRank: 'no rank',
    notJudged: 'not judged',
    overall: (rank) => `${rank}. overall`,
    toggle: (row) => `Detail: ${row.name}`,
    favorite: (row) => `Favourite: ${row.name}`,
    empty: 'No results',
  },
  runDetail: {
    bib: 'Bib',
    time: 'Time',
    penalty: 'Pen.',
    total: 'Total',
    counts: 'counts',
    notJudged: 'not judged',
    empty: 'Detail not available',
    loading: 'Loading detail',
  },
  gateGrid: { group: 'Gate penalties', unavailable: 'no course configuration' },
  penaltyChip: {
    describe: ({ gate, penalty, upstream }) =>
      `${gate !== undefined ? `Gate ${gate}` : 'Penalty'}: ${penalty === null ? 'not judged' : `${penalty} s`}${upstream ? ', upstream' : ''}`,
  },
  onCoursePanel: { title: 'On course', collapse: 'Collapse the On course panel', expand: 'Expand the On course panel', leader: 'leads' },
  onCourseRider: {
    atStart: 'at the start',
    finishedPending: 'finished · result pending',
    toLeader: 'to the leader',
    stopped: 'stopped',
    target: 'to beat',
    deltaTo: 'to the time of',
    split: 'split',
    penalty: 'pen.',
    rank: 'Provisional rank',
  },
  programList: {
    live: 'Live',
    progress: (done, total) => `${done} of ${total} finished`,
    list: 'Programme',
    current: 'Current',
  },
  pagination: {
    navigation: 'Pagination',
    firstPage: 'First page',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    lastPage: 'Last page',
    page: (p) => `Page ${p}`,
  },
};

const NOW = Date.UTC(2026, 9, 4, 13, 24, 45);
const clock = createTestClock({ now: NOW });
const onCourseClock = createTestClock({ now: STORY_NOW });

const runs: RunDetailRun[] = [
  { label: 'Run 1', time: 89.83, penalty: 0, total: 89.83, counts: true, gates: [{ gate: 1, penalty: 0 }, { gate: 2, penalty: 2, upstream: true }, { gate: 3, penalty: null }] },
  { label: 'Run 2', time: 91.1, penalty: 2, total: 93.1, counts: false },
];

const meta = {
  title: 'Context/Labels in use',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Texts supplied by the application (see **Context/Labels**). The stories wrap a component set in a ' +
          '`LabelsProvider` with an English label set: nothing on the page stays Czech except the data itself (names, clubs).',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Header, badges, results table with an opened row, on-course panel, programme, pagination: all in English. */
export const SecondLanguage: Story = {
  render: () => (
    <LabelsProvider labels={english}>
      <ClockProvider clock={clock}>
        <div style={{ maxWidth: 720, display: 'grid', gap: 16 }}>
          <EventHeader
            title="K1 men · final"
            subtitle="Prague – Troja"
            backHref="#"
            status={<StatusBadge state="provisional" />}
            dataAge={<DataAge receivedAt={NOW - 4000} connection="ok" />}
          />
          <ClockProvider clock={onCourseClock}>
            <OnCoursePanel riders={liveRiders(STORY_NOW)} leader={{ name: 'HNILICA Lukas', time: 89.83 }} onCollapsedChange={() => undefined} />
          </ClockProvider>
          <ResultsPanel>
            <ResultsTable
              rows={brRows.slice(0, 4)}
              columns="pair"
              expandedId={brRows[0].id}
              onToggle={() => undefined}
              onFavoriteChange={() => undefined}
              renderDetail={() => <RunDetail bib={brRows[0].bib} runs={runs} />}
            />
          </ResultsPanel>
          <ProgramList
            days={[
              {
                label: 'Sunday',
                items: [
                  { time: '9:00', title: 'K1 men · run 1', state: 'official', progress: { done: 14, total: 14 } },
                  { time: '11:30', title: 'K1 men · final', running: true, progress: { done: 9, total: 14 }, state: 'live' },
                  { time: '14:00', title: 'C1 men', current: true },
                ],
              },
            ]}
          />
          <Pagination currentPage={3} totalPages={9} onPageChange={() => undefined} />
        </div>
      </ClockProvider>
    </LabelsProvider>
  ),
};

/** The gate grid in the second language, with upstream gates marked by the arrow. */
export const GatesSecondLanguage: Story = {
  render: () => (
    <LabelsProvider labels={english}>
      <div style={{ maxWidth: 320 }}>
        <GateGrid
          gates={[
            { gate: 1, penalty: 0 },
            { gate: 2, penalty: 0, upstream: true },
            { gate: 3, penalty: 2, upstream: true },
            { gate: 4, penalty: 50, upstream: true },
            { gate: 5, penalty: null, upstream: true },
            { gate: 6, penalty: 2 },
          ]}
        />
      </div>
    </LabelsProvider>
  ),
};
