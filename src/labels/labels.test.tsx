import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { LabelsProvider, useLabels, DEFAULT_LABELS, type LabelsOverride } from './index';
import { DATA_AGE_LABELS } from './base';
import { createTestClock } from '../clock/testClock';
import { DataAge } from '../components/DataAge';
import { Pagination } from '../components/Pagination';
import { PenaltyChip } from '../components/PenaltyChip';
import { GateGrid } from '../components/GateGrid';
import { StatusBadge } from '../components/StatusBadge';
import { MarkBadge } from '../components/MarkBadge';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { Modal } from '../components/Modal';
import { ToastProvider, useToast } from '../components/Toast';
import { SkeletonCard } from '../components/Skeleton';
import { SearchInput } from '../components/SearchInput';
import { Calendar } from '../components/Calendar';
import { CalendarCards } from '../components/Calendar/CalendarCards';
import { CalendarList } from '../components/Calendar/CalendarList';
import { WeekendCalendar } from '../components/WeekendCalendar';
import { Dropzone } from '../components/Dropzone';
import { Table } from '../components/Table';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CSKLogo } from '../components/CSKLogo';
import { BottomBar } from '../components/BottomBar';
import { Subbar } from '../components/Subbar';
import { Header } from '../components/Header';
import { FilterPills } from '../components/FilterPills';
import { ResultsPanel } from '../components/ResultsPanel';
import { TimeValue } from '../components/TimeValue';
import { Progress } from '../components/Progress';
import { Wizard } from '../components/Wizard';
import { Input } from '../components/Input';
import { Avatar, AvatarGroup } from '../components/Avatar';
import { Dropdown } from '../components/Dropdown';
import { Timeline } from '../components/Timeline';
import { EventHeader } from '../components/EventHeader';
import { RunningTime } from '../components/RunningTime';
import { ResultsTable, RunDetail, type RunDetailRun } from '../components/ResultsTable';
import { StartlistTable } from '../components/StartlistTable';
import { OnCoursePanel } from '../components/OnCoursePanel';
import { ProgramList } from '../components/ProgramList';
import { ProposalList } from '../components/ProposalList';
import { EntryTable, type EntryBoat } from '../components/EntryTable';
import { SeasonSparkline, type SeasonSparklineLabels } from '../components/SeasonSparkline';
import { RivalsList } from '../components/RivalsList';
import {
  brRows,
  singleRows,
  markRows,
  categoryRows,
  onCourseRows,
  startlistRows,
} from '../components/ResultsTable/ResultsTable.fixtures';
import { liveRiders, STORY_NOW } from '../components/OnCoursePanel/OnCoursePanel.fixtures';
import {
  categoryOptions,
  checkColumns,
  k1Boats,
  c2Boats,
  proposals,
} from '../components/EntryTable/EntryTable.fixtures';
import labelsDoc from './Labels.mdx?raw';
import { seasonPoints } from '../components/SeasonSparkline/SeasonSparkline.fixtures';

// ---------------------------------------------------------------------------
// Sentinels: every label of the library set to a marker that names its path.
// A function label returns its marker whatever it is given.
// ---------------------------------------------------------------------------

function mark(path: string, value: unknown): unknown {
  if (typeof value === 'string') return `«${path}»`;
  if (typeof value === 'function') return () => `«${path}»`;
  if (Array.isArray(value)) return value.map((_, i) => `«${path}.${i}»`);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mark(`${path}.${k}`, v)]));
  }
  return value;
}

function sentinelLabels(): LabelsOverride {
  return Object.fromEntries(
    Object.entries(DEFAULT_LABELS).map(([group, keys]) => [group, mark(group, keys)])
  ) as LabelsOverride;
}

/** Every default text of the library as a plain string (functions are checked through their markers). */
function defaultTexts(): string[] {
  const texts = new Set<string>();
  const walk = (value: unknown) => {
    if (typeof value === 'string') {
      if (value.length >= 3) texts.add(value);
    } else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  walk(DEFAULT_LABELS);
  return [...texts];
}

function leafPaths(): string[] {
  return Object.entries(DEFAULT_LABELS).flatMap(([group, keys]) =>
    Object.keys(keys).map((key) => `${group}.${key}`)
  );
}

// ---------------------------------------------------------------------------
// One case per component: data that is not a default text, and the keys that
// must show up as markers.
// ---------------------------------------------------------------------------

const runs: RunDetailRun[] = [
  { label: 'Run A', time: 90.38, penalty: 2, total: 92.38, counts: true, gates: [{ gate: 1, penalty: null }] },
  { label: 'Run B', time: 91, penalty: { state: 'not-yet' }, total: 91, counts: false },
];
const errorBoat: EntryBoat = {
  id: 'err',
  category: 'adult',
  members: [{ id: 'm', name: 'Member', checks: [{ label: 'Check', tone: 'error' }] }],
};
/** The reference riders without the second line (its text is data, not a label). */
const riders = () => liveRiders(STORY_NOW).map((r) => ({ ...r, secondary: undefined }));
const NOW = Date.UTC(2026, 9, 4, 12, 32, 52);
const clock = () => createTestClock({ now: NOW });
const noop = () => undefined;

interface Case {
  name: string;
  render: () => ReactElement;
  /** Keys (`group.key`) expected as markers in the output; a bare group name stands for all its keys. */
  uses: string[];
  /** Interaction after the render. */
  after?: () => void;
}

const cases: Case[] = [
  {
    name: 'DataAge',
    render: () => (
      <>
        <DataAge receivedAt={NOW - 5000} clock={clock()} connection="offline" />
        <DataAge receivedAt={NOW - 5000} clock={clock()} mode="absolute" connection="reconnecting" />
        <DataAge receivedAt={NOW - 5000} clock={clock()} connection="ok" />
        <DataAge receivedAt={null} clock={clock()} />
      </>
    ),
    uses: ['dataAge'],
  },
  {
    name: 'RunningTime',
    render: () => <RunningTime elapsedSeconds={12} receivedAt={NOW - 20_000} clock={clock()} />,
    uses: ['runningTime.stale'],
  },
  { name: 'EventHeader', render: () => <EventHeader title="Race" backHref="#" />, uses: ['eventHeader.back'] },
  { name: 'Timeline', render: () => <Timeline items={[{ id: 1, title: 'One' }]} />, uses: ['timeline.list'] },
  {
    name: 'Pagination',
    render: () => (
      <>
        <Pagination currentPage={3} totalPages={9} onPageChange={noop} />
        <Pagination currentPage={3} totalPages={9} onPageChange={noop} variant="minimal" />
      </>
    ),
    uses: ['pagination'],
  },
  {
    name: 'Modal',
    render: () => (
      <Modal open onClose={noop} title="T">
        x
      </Modal>
    ),
    uses: ['modal.close'],
  },
  {
    name: 'Toast',
    render: () => {
      function Show() {
        const { toast } = useToast();
        return <button onClick={() => toast('hi')}>go</button>;
      }
      return (
        <ToastProvider>
          <Show />
        </ToastProvider>
      );
    },
    after: () => {
      fireEvent.click(screen.getByText('go'));
    },
    uses: ['toast'],
  },
  { name: 'SkeletonCard', render: () => <SkeletonCard />, uses: ['skeleton.loading'] },
  {
    name: 'SearchInput',
    render: () => (
      <>
        <SearchInput value="a" onChange={noop} resultsCount={0} />
        <SearchInput value="a" onChange={noop} resultsCount={3} />
      </>
    ),
    uses: ['searchInput'],
  },
  {
    name: 'Calendar',
    render: () => (
      <Calendar
        date={new Date(2026, 9, 4)}
        events={[1, 2, 3, 4, 5, 6].map((i) => ({
          id: `e${i}`,
          title: `Race ${i}`,
          start: new Date(2026, 9, 4),
          section: 'dv' as const,
        }))}
        onDayClick={noop}
      />
    ),
    uses: ['calendar'],
  },
  {
    name: 'CalendarCards',
    render: () => (
      <>
        <CalendarCards
          events={[1, 2, 3, 4, 5, 6].map((i) => ({ id: `e${i}`, title: `Race ${i}`, start: new Date(2030, 9, i) }))}
          startFromCurrentMonth={false}
          maxEventsPerMonth={2}
        />
        <CalendarCards events={[{ id: 'a', title: 'A', start: new Date(2030, 11, 4) }]} startFromCurrentMonth={false} />
        <CalendarCards events={[]} />
      </>
    ),
    uses: ['calendarCards'],
  },
  {
    name: 'CalendarList',
    render: () => (
      <>
        <CalendarList
          events={[1, 2, 3].map((i) => ({ id: `e${i}`, title: `Race ${i}`, start: new Date(2030, 9, i) }))}
          maxEvents={1}
          title="Races"
          showViewAll
          onViewAllClick={noop}
        />
        <CalendarList events={[]} />
      </>
    ),
    uses: ['calendarList'],
  },
  {
    name: 'WeekendCalendar',
    render: () => (
      <WeekendCalendar weekends={[{ dates: 'Dates', events: [{ id: 'a', section: 'dv', title: 'Race', favorite: true }] }]} />
    ),
    uses: ['weekendCalendar.watched', 'weekendCalendar.sections'],
  },
  {
    name: 'Dropzone',
    render: () => (
      <>
        <Dropzone accept="image/png" maxSize={10} />
        <Dropzone multiple />
      </>
    ),
    uses: ['dropzone.dropOne', 'dropzone.dropMany', 'dropzone.formats', 'dropzone.maxSize'],
  },
  {
    name: 'Dropzone (with a file)',
    render: () => <Dropzone files={[{ id: 'f', file: new File(['x'], 'a.png', { type: 'image/png' }) }]} />,
    uses: ['dropzone.remove'],
  },
  {
    name: 'Table',
    render: () => (
      <>
        <Table columns={[{ key: 'a', header: 'A' }]} data={[{ a: 1 }]} rowKey="a" selectable loading />
        <Table columns={[{ key: 'a', header: 'A' }]} data={[]} rowKey="a" />
      </>
    ),
    uses: ['table'],
  },
  {
    name: 'Breadcrumbs',
    render: () => <Breadcrumbs items={[{ label: 'A', href: '#' }, { label: 'B' }]} />,
    uses: ['breadcrumbs.navigation'],
  },
  { name: 'CSKLogo', render: () => <CSKLogo />, uses: ['cskLogo.alt'] },
  {
    name: 'BottomBar',
    render: () => <BottomBar items={[{ id: 'a', icon: <span />, label: 'A', href: '#' }]} />,
    uses: ['bottomBar.navigation'],
  },
  { name: 'Subbar', render: () => <Subbar items={[{ label: 'A', href: '#' }]} />, uses: ['subbar.navigation'] },
  {
    name: 'Header',
    render: () => (
      <>
        <Header brand="B" navigation={<a href="#">n</a>} variant="site" />
        <Header brand="B" variant="satellite" homeLink="#" />
      </>
    ),
    uses: ['header'],
  },
  {
    name: 'FilterPills',
    render: () => (
      <FilterPills
        filters={[{ key: 'k', label: 'Filter' }]}
        searchQuery="q"
        onRemove={noop}
        onClearSearch={noop}
        onClearAll={noop}
      />
    ),
    uses: ['filterPills'],
  },
  {
    name: 'ResultsPanel',
    render: () => <ResultsPanel search={<span>s</span>}>body</ResultsPanel>,
    uses: ['resultsPanel.toolbar'],
  },
  { name: 'TimeValue', render: () => <TimeValue value={null} />, uses: ['timeValue.unknown'] },
  {
    name: 'Progress',
    render: () => (
      <>
        <Progress value={3} />
        <Progress
          variant="steps"
          currentStep={1}
          steps={[
            { id: 1, label: 'One' },
            { id: 2, label: 'Two' },
            { id: 3, label: 'Three' },
          ]}
        />
      </>
    ),
    uses: ['progress'],
  },
  {
    name: 'Wizard',
    render: () => (
      <Wizard
        steps={[
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ]}
        activeStep="a"
      />
    ),
    uses: ['wizard.navigation'],
  },
  { name: 'Input', render: () => <Input value="x" onChange={noop} clearable />, uses: ['input.clear'] },
  {
    name: 'Avatar',
    render: () => (
      <AvatarGroup>
        <Avatar src="x.png" />
      </AvatarGroup>
    ),
    uses: ['avatar'],
  },
  {
    name: 'Dropdown',
    render: () => <Dropdown trigger={<button>t</button>} items={[{ id: 'a', label: 'A' }]} open />,
    uses: ['dropdown.menu'],
  },
  {
    name: 'PenaltyChip and GateGrid',
    render: () => (
      <>
        <PenaltyChip penalty={2} gate={4} upstream />
        <GateGrid gates={[{ gate: 1, penalty: 0 }]} />
        <GateGrid gates={[]} unavailable />
      </>
    ),
    uses: ['penaltyChip.describe', 'gateGrid'],
  },
  {
    name: 'StatusBadge',
    render: () => (
      <>
        {(['official', 'provisional', 'review', 'unknown', 'live', 'stale'] as const).map((s) => (
          <StatusBadge key={s} state={s} />
        ))}
      </>
    ),
    uses: ['statusBadge'],
  },
  {
    name: 'MarkBadge',
    render: () => (
      <>
        {(['DNS', 'DNS-A', 'DNS-B', 'DNF', 'DSQ', 'DSQ-R', 'DQB', 'CAP', 'RAL', 'NR'] as const).map((m) => (
          <MarkBadge key={m} mark={m} />
        ))}
      </>
    ),
    uses: ['markBadge'],
  },
  {
    name: 'DeadlineBadge',
    render: () => (
      <>
        {(['open', 'closing', 'closed', 'late'] as const).map((k) => (
          <DeadlineBadge key={k} kind={k} />
        ))}
      </>
    ),
    uses: ['deadlineBadge'],
  },
  {
    name: 'ResultsTable',
    render: () => (
      <>
        <ResultsTable rows={[...brRows, ...markRows]} columns="pair" onToggle={noop} onFavoriteChange={noop} />
        <ResultsTable rows={[...singleRows, ...onCourseRows]} columns="single" />
        <ResultsTable rows={categoryRows} columns="single" />
        <ResultsTable rows={startlistRows} columns="startlist" />
        <ResultsTable rows={[]} />
      </>
    ),
    uses: ['resultsTable'],
  },
  {
    name: 'RunDetail',
    render: () => (
      <>
        <RunDetail bib={35} runs={runs} />
        <RunDetail runs={[]} />
        <RunDetail runs={[]} loading />
      </>
    ),
    uses: ['runDetail'],
  },
  {
    name: 'StartlistTable',
    render: () => (
      <StartlistTable
        rows={startlistRows.map((r) => ({
          id: r.id,
          bib: r.bib,
          name: r.name,
          starts: r.runs.map((run) => ({ time: run.start, mark: run.mark })),
          favorite: r.favorite,
        }))}
        onFavoriteChange={noop}
      />
    ),
    uses: ['bib', 'athlete', 'club', 'start', 'favoriteColumn', 'favorite'].map((k) => `startlistTable.${k}`),
  },
  {
    name: 'StartlistTable (empty)',
    render: () => <StartlistTable rows={[]} />,
    uses: ['startlistTable.empty'],
  },
  {
    name: 'OnCoursePanel',
    render: () => (
      <OnCoursePanel
        riders={[
          ...riders(),
          {
            bib: 50,
            name: 'Rider',
            status: 'running',
            time: { elapsedSeconds: 5, receivedAt: STORY_NOW - 400 },
            penalty: 2,
            timeToBeat: { mode: 'target', value: 80, holder: 'Holder' },
            rank: 3,
          },
          {
            bib: 51,
            name: 'Rider2',
            status: 'running',
            time: { elapsedSeconds: 5, receivedAt: STORY_NOW - 10_000 },
            timeToBeat: { mode: 'delta', value: 1.5, holder: 'Holder' },
          },
        ]}
        leader={{ name: 'Leader', time: 80 }}
        onCollapsedChange={noop}
        clock={createTestClock({ now: STORY_NOW })}
      />
    ),
    uses: ['onCoursePanel.title', 'onCoursePanel.collapse', 'onCoursePanel.leader', 'onCourseRider'],
  },
  {
    name: 'OnCoursePanel (collapsed)',
    render: () => (
      <OnCoursePanel
        riders={riders()}
        collapsed
        stale
        receivedAt={STORY_NOW - 42_000}
        onCollapsedChange={noop}
        clock={createTestClock({ now: STORY_NOW })}
      />
    ),
    uses: ['onCoursePanel.expand'],
  },
  {
    name: 'ProgramList',
    render: () => (
      <ProgramList
        days={[
          {
            label: 'Day',
            items: [
              { time: '9:00', title: 'Run', running: true, progress: { done: 3, total: 9 }, state: 'live' },
              { time: '10:00', title: 'Final', current: true, href: '#' },
            ],
          },
        ]}
      />
    ),
    uses: ['programList'],
  },
  {
    name: 'ProposalList',
    render: () => <ProposalList proposals={proposals} onConfirm={noop} onReject={noop} />,
    uses: ['proposalList'],
  },
  {
    name: 'EntryTable',
    render: () => (
      <>
        <EntryTable
          caption="K1"
          boats={[...k1Boats, ...c2Boats]}
          checkColumns={checkColumns}
          categoryOptions={categoryOptions}
          onRemove={noop}
          onReplaceMember={noop}
        />
        <EntryTable caption="K1 only" boats={[...k1Boats, errorBoat]} checkColumns={checkColumns} categoryOptions={categoryOptions} />
        <EntryTable caption="none" boats={[]} checkColumns={checkColumns} categoryOptions={categoryOptions} />
      </>
    ),
    uses: ['entryTable'],
  },
  {
    name: 'SeasonSparkline',
    render: () => <SeasonSparkline points={seasonPoints.map((p, i) => ({ ...p, provisional: i === 8 }))} />,
    uses: ['seasonSparkline'],
  },
  {
    name: 'RivalsList',
    render: () => (
      <RivalsList
        items={[
          { id: 'a', rank: 1, name: 'A', points: 100 },
          { id: 'b', rank: 2, name: 'B', points: 90, self: true },
          { id: 'c', rank: 3, name: 'C', points: 80 },
        ]}
      />
    ),
    uses: ['rivalsList'],
  },
];

// Keys that appear only with a browser layout: the carousel arrows of Tabs show when the strip scrolls.
const NEEDS_LAYOUT = ['tabs.previous', 'tabs.next'];
// Messages that reach the application only through `onError` (checked in their own test below).
const THROUGH_CALLBACK = ['dropzone.unsupportedType', 'dropzone.tooLarge', 'dropzone.tooMany'];
// Parts of the chart's text alternative; they reach the page through `seasonSparkline.description` (own test below).
const COMPOSED = ['seasonSparkline.point', 'seasonSparkline.provisional'];
const ELSEWHERE = [...NEEDS_LAYOUT, ...THROUGH_CALLBACK, ...COMPOSED];

function expandUses(uses: string[]): string[] {
  return uses.flatMap((u) =>
    u in DEFAULT_LABELS
      ? Object.keys((DEFAULT_LABELS as unknown as Record<string, object>)[u]).map((k) => `${u}.${k}`)
      : [u]
  );
}

const sources = import.meta.glob('../components/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** What a reader gets: text nodes plus the attributes that carry words (not class, id or data). */
function writtenText(root: Element): string {
  const out: string[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) out.push(node.textContent ?? '');
    if (node instanceof Element) {
      for (const attr of Array.from(node.attributes)) {
        if (!/^(class|id|for|style|data-.*|aria-labelledby|aria-describedby|aria-controls|d|points|viewBox|href|src|type|role)$/.test(attr.name)) {
          out.push(attr.value);
        }
      }
    }
    node.childNodes.forEach(visit);
  };
  visit(root);
  return out.join(' ¦ ');
}

/**
   * This scan sees: any word with Czech diacritics anywhere in code; and, as text a reader gets, a capitalised
   * word or a phrase in JSX text, in the attributes aria-label / title / alt / placeholder / label, and in the
   * default of a prop or variable named *Label / *Message / *Title / *Text. It cannot see a text assembled from
   * variables, a lowercase single word in a plain object or array, or `content:` in CSS; the sentinel cases
   * above cover what renders, this scan covers what no case renders.
   */
export function scanSource(source: string): string[] {
  const wordLike = (text: string) =>
    /[a-zA-Zá-žÁ-Ž]{3,}/.test(text) && (/^[A-ZÁ-Ž]/.test(text) || /\s/.test(text)) && !/[.?&|=:;(){}[\]]/.test(text);
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const found: string[] = [];
  for (const line of code.match(/.*[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ].*/g) ?? []) found.push(line.trim());
  for (const m of code.matchAll(/\b(?:aria-label|title|alt|placeholder|label)=(?:"([^"]*)"|'([^']*)')/g)) found.push(m[1] ?? m[2]);
  for (const m of code.matchAll(/(?:Label|Message|Title|Text)\w*\s*(?:=|\?\?|\|\|)\s*(?:'([^']+)'|"([^"]+)")/g)) found.push(m[1] ?? m[2]);
  for (const m of code.matchAll(/>\s*([^<>{}=;()\n]*[A-Za-zÀ-ž]{3,}[^<>{}=;()\n]*)\s*</g)) found.push(m[1].trim());
  for (const m of code.matchAll(/^\s+([A-ZÀ-Ž][A-Za-zÀ-ž ,.']*[a-zà-ž.])\s*$/gm)) found.push(m[1]);
  return found.filter((text) => /[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(text) || wordLike(text));
}

describe('labels: every text a component writes comes from the labels', () => {
  const defaults = defaultTexts();

  for (const c of cases) {
    it(`${c.name}: writes the supplied texts and no default text`, () => {
      render(<LabelsProvider labels={sentinelLabels()}>{c.render()}</LabelsProvider>);
      c.after?.();
      // The markers name their keys (`«runDetail.empty»`); take them out before looking for default words.
      const html = writtenText(document.body);
      const unmarked = html.replace(/«[^»]*»/g, '');
      expect(
        defaults.filter((text) => unmarked.includes(text)),
        `default texts still written by ${c.name}`
      ).toEqual([]);
      for (const key of expandUses(c.uses)) {
        if (ELSEWHERE.includes(key)) continue;
        expect(html, `${key} is not written by ${c.name}`).toContain(`«${key}`);
      }
    });
  }

  it('the cases cover every label key', () => {
    const covered = new Set(cases.flatMap((c) => expandUses(c.uses)));
    expect(leafPaths().filter((p) => !covered.has(p) && !ELSEWHERE.includes(p))).toEqual([]);
  });

  it('SeasonSparkline: the point texts are composed into the supplied description', () => {
    const labels = sentinelLabels();
    const group = labels.seasonSparkline!;
    labels.seasonSparkline = { ...group, description: (_points, texts) => texts.join('|') };
    const { container } = render(
      <LabelsProvider labels={labels}>
        <SeasonSparkline points={[{ place: 3, label: 'a' }, { place: 2, label: 'b', provisional: true }]} />
      </LabelsProvider>
    );
    const text = container.querySelector('desc')!.textContent;
    expect(text).toContain('«seasonSparkline.point»');
    expect(text).toContain('«seasonSparkline.provisional»');
  });

  it('Dropzone: the messages that reach onError are the supplied ones', () => {
    const onError = vi.fn();
    render(
      <LabelsProvider labels={sentinelLabels()}>
        <Dropzone accept="image/png" maxSize={10} maxFiles={1} onError={onError} />
      </LabelsProvider>
    );
    const input = document.querySelector('input[type="file"]')!;
    const png = (name: string, size = 1) => new File(['x'.repeat(size)], name, { type: 'image/png' });
    fireEvent.change(input, { target: { files: [new File(['x'], 'doc.txt', { type: 'text/plain' })] } });
    fireEvent.change(input, { target: { files: [png('big.png', 50)] } });
    fireEvent.change(input, { target: { files: [png('a.png'), png('b.png')] } });
    const messages = onError.mock.calls.map((call) => String(call[0])).join(' ');
    for (const key of THROUGH_CALLBACK) expect(messages).toContain(`«${key}»`);
  });

  it('the documentation lists every group and key with its default', () => {
    const missing: string[] = [];
    for (const [group, keys] of Object.entries(DEFAULT_LABELS)) {
      const start = labelsDoc.indexOf(`### \`${group}\``);
      if (start < 0) {
        missing.push(group);
        continue;
      }
      const next = labelsDoc.indexOf('\n### ', start + 1);
      const section = labelsDoc.slice(start, next < 0 ? undefined : next);
      for (const [key, value] of Object.entries(keys)) {
        const row = section.split('\n').find((line) => line.startsWith(`| \`${key}\` |`));
        if (!row) missing.push(`${group}.${key}`);
        else if (typeof value === 'string' && value && !row.includes(value.replace(/\|/g, '\\|'))) missing.push(`${group}.${key} default`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('no component source writes a word of its own, Czech or English', () => {
    // Files that hold the default texts (constants), and mock pages of stories.
    const holders = [
      'ProposalList.tsx', 'StartlistTable.tsx', 'RunDetail.tsx', 'SeasonSparkline.tsx', 'OnCourseRider.tsx',
      'OnCoursePanel.tsx', 'RivalsList.tsx', 'EntryTable.tsx', 'ProgramList.tsx', 'StatusBadge.tsx',
      'MarkBadge.tsx', 'DeadlineBadge.tsx', 'labels.ts', 'formatAge.ts',
    ];
    // What is legitimately fixed text in a component source: `file suffix: text`. Keep it empty if you can.
    // (The two entries are TypeScript generics that the `>...<` pattern mistakes for JSX text.)
    const allowed: string[] = ['Table/Table.tsx: extends Omit', 'Table/Table.tsx: ReturnType'];
    const offenders: string[] = [];
    for (const [file, source] of Object.entries(sources)) {
      if (/\.(stories|test|fixtures)\./.test(file)) continue;
      if (file.includes('/KanoeCzContext/') || file.endsWith('layoutStoryParts.tsx')) continue;
      if (holders.some((h) => file.endsWith('/' + h))) continue;
      for (const text of scanSource(source)) {
        const rel = file.replace('../components/', '');
        if (!allowed.includes(`${rel}: ${text}`)) offenders.push(`${rel}: ${text}`);
      }
    }
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(offenders).toEqual([]);
  });

  it('the scan finds ASCII-only Czech and English words in the places it looks at', () => {
    // A guard of the guard: the scan function itself, on a made-up source.
    const code = `<button aria-label="Odebrat soubor">Smazat</button><i title='Close' /> const closeLabel = 'Zavrit';`;
    expect(scanSource(code)).toEqual(expect.arrayContaining(['Odebrat soubor', 'Close', 'Smazat', 'Zavrit']));
    expect(scanSource('const a = 1; <div className="csk-x">{value}</div>')).toEqual([]);
  });
});

describe('LabelsProvider', () => {
  it('leaves the Czech defaults without a provider', () => {
    render(<Pagination currentPage={2} totalPages={5} onPageChange={noop} />);
    expect(screen.getByRole('navigation', { name: 'Navigace stránkování' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Další stránka' })).toBeInTheDocument();
  });

  it('supplies one key and keeps the others at the default', () => {
    render(
      <LabelsProvider labels={{ pagination: { nextPage: 'Next page' } }}>
        <Pagination currentPage={2} totalPages={5} onPageChange={noop} />
      </LabelsProvider>
    );
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Předchozí stránka' })).toBeInTheDocument();
  });

  it('a prop of the component beats the provider, the provider beats the default', () => {
    render(
      <LabelsProvider labels={{ pagination: { navigation: 'From provider', nextPage: 'Next page' } }}>
        <Pagination currentPage={2} totalPages={5} onPageChange={noop} ariaLabel="From prop" />
      </LabelsProvider>
    );
    expect(screen.getByRole('navigation', { name: 'From prop' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
  });

  it('a `labels` prop of a table beats the provider key by key', () => {
    render(
      <LabelsProvider labels={{ resultsTable: { athlete: 'Athlete', club: 'Club' } }}>
        <ResultsTable rows={singleRows} labels={{ club: 'Team' }} />
      </LabelsProvider>
    );
    expect(screen.getAllByText('Athlete').length).toBeGreaterThan(0);
    expect(screen.queryByText('Club')).toBeNull();
    expect(screen.getAllByText('Team').length).toBeGreaterThan(0);
  });

  it('nested providers merge key by key', () => {
    render(
      <LabelsProvider labels={{ pagination: { nextPage: 'Outer next', previousPage: 'Outer previous' } }}>
        <LabelsProvider labels={{ pagination: { nextPage: 'Inner next' } }}>
          <Pagination currentPage={2} totalPages={5} onPageChange={noop} />
        </LabelsProvider>
      </LabelsProvider>
    );
    expect(screen.getByRole('button', { name: 'Inner next' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outer previous' })).toBeInTheDocument();
  });

  it('a text with a number takes a function, so the application applies its own plural rules', () => {
    const age = (s: number) => `${s} second${s === 1 ? '' : 's'} ago`;
    const { container } = render(
      <LabelsProvider labels={{ dataAge: { updated: 'updated', age } }}>
        <DataAge receivedAt={NOW - 1000} clock={clock()} />
        <DataAge receivedAt={NOW - 5000} clock={clock()} />
      </LabelsProvider>
    );
    expect(container.textContent).toBe('updated 1 second agoupdated 5 seconds ago');
    expect(DATA_AGE_LABELS.age(5)).toBe('před 5 s');
  });

  it('the count of search results is a function too', () => {
    render(
      <LabelsProvider labels={{ searchInput: { results: (n) => `${n} hits` } }}>
        <SearchInput defaultValue="a" resultsCount={7} />
      </LabelsProvider>
    );
    expect(screen.getByText('7 hits')).toBeInTheDocument();
  });

  it('useLabels returns the defaults object itself when nothing is supplied', () => {
    let seen: unknown;
    function Probe() {
      seen = useLabels('modal', DEFAULT_LABELS.modal);
      return null;
    }
    render(<Probe />);
    expect(seen).toBe(DEFAULT_LABELS.modal);
  });
});

describe('Pagination accessible names', () => {
  it('have their own keys and a per-component prop; the visible `labels` icons are untouched', () => {
    render(
      <LabelsProvider labels={{ pagination: { firstPage: 'Go first', nextPage: 'Provider next' } }}>
        <Pagination
          currentPage={3}
          totalPages={9}
          onPageChange={noop}
          labels={{ next: <b data-testid="visible-next">N</b> }}
          ariaLabels={{ nextPage: 'Prop next', lastPage: 'Prop last' }}
        />
      </LabelsProvider>
    );
    expect(screen.getByRole('button', { name: 'Go first' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Prop next' })).toContainElement(screen.getByTestId('visible-next'));
    expect(screen.getByRole('button', { name: 'Prop last' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Předchozí stránka' })).toBeInTheDocument();
  });
});

describe('WeekendCalendar section codes', () => {
  it('may be supplied partly; the defaults fill the gaps', () => {
    render(
      <LabelsProvider labels={{ weekendCalendar: { sections: { dv: 'WW' } } }}>
        <WeekendCalendar
          weekends={[
            {
              dates: 'D',
              events: [
                { id: 'a', section: 'dv', title: 'A' },
                { id: 'b', section: 'ry', title: 'B' },
              ],
            },
          ]}
        />
      </LabelsProvider>
    );
    expect(screen.getByText('WW')).toBeInTheDocument();
    expect(screen.getByText('RY')).toBeInTheDocument();
  });

  it('come from the labels', () => {
    render(
      <LabelsProvider labels={{ weekendCalendar: { sections: { dv: 'WW', ry: 'FS', vt: 'RK' } } }}>
        <WeekendCalendar weekends={[{ dates: 'D', events: [{ id: 'a', section: 'dv', title: 'Race' }] }]} />
      </LabelsProvider>
    );
    expect(screen.getByText('WW')).toBeInTheDocument();
    expect(screen.queryByText('DV')).toBeNull();
  });

  it('stay DV / RY / VT by default', () => {
    render(<WeekendCalendar weekends={[{ dates: 'D', events: [{ id: 'a', section: 'ry', title: 'Race' }] }]} />);
    expect(screen.getByText('RY')).toBeInTheDocument();
  });
});

describe('2.2.0 label types stay assignable', () => {
  it('a complete SeasonSparklineLabels object of 2.2.0 still compiles and renders the default title', () => {
    // 2.2.0 shape: no `title`. A required `title` would fail `npm run typecheck` on this line.
    const old: SeasonSparklineLabels = {
      point: (p) => `${p.place}.`,
      description: (points, texts) => `${points.length}: ${texts.join(', ')}`,
      provisional: 'tbd',
    };
    const { container } = render(<SeasonSparkline points={[{ label: 'a', place: 2 }]} labels={old} />);
    expect(container.querySelector('title')?.textContent).toBe('Umístění v sezóně');
  });
});

describe('upstream gate', () => {
  it('says upstream in the accessible name through the labels', () => {
    render(
      <LabelsProvider
        labels={{
          penaltyChip: {
            describe: ({ gate, penalty, upstream }) =>
              `Gate ${gate}: ${penalty === null ? 'not judged' : `${penalty} s`}${upstream ? ', upstream' : ''}`,
          },
        }}
      >
        <GateGrid
          gates={[
            { gate: 1, penalty: 0 },
            { gate: 2, penalty: 2, upstream: true },
          ]}
        />
      </LabelsProvider>
    );
    const group = screen.getByRole('group', { name: 'Penalizace na brankách' });
    expect(within(group).getByRole('img', { name: 'Gate 2: 2 s, upstream' })).toHaveClass('csk-penalty-chip--upstream');
    expect(within(group).getByRole('img', { name: 'Gate 1: 0 s' })).not.toHaveClass('csk-penalty-chip--upstream');
  });

  it('keeps the Czech name by default', () => {
    render(<PenaltyChip penalty={2} gate={7} upstream />);
    expect(screen.getByRole('img', { name: 'Branka 7: 2 s, proti proudu' })).toBeInTheDocument();
  });
});
