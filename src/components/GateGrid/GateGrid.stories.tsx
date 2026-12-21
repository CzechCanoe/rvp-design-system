import type { Meta, StoryObj } from '@storybook/react';
import { GateGrid, type GateGridGate } from './GateGrid';
import { LabelsProvider } from '../../labels';

const gates: GateGridGate[] = Array.from({ length: 24 }, (_, i) => ({
  gate: i + 1,
  penalty: i === 4 ? 2 : i === 11 ? 50 : i > 20 ? null : 0,
  upstream: i === 7 || i === 15 || i === 18,
}));

const meta = {
  title: 'Components/GateGrid',
  component: GateGrid,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Wrapping grid of per-gate penalties. Each chip shows the gate number; the colour carries the penalty ' +
          '(grey 0, amber 2, red 50, dotted frame = not judged yet), the penalty is in `title` (hover) and ' +
          '`aria-label`. `unavailable` shows "bez konfigurace tratě".',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: { size: { control: 'select', options: ['sm', 'md'] }, unavailable: { control: 'boolean' } },
  args: { gates, size: 'md', style: { maxWidth: 320 } },
} satisfies Meta<typeof GateGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Every tone as an upstream gate: the up arrow is the mark, so it reads on grey, amber, red and the dotted frame. */
const upstreamGates: GateGridGate[] = [
  { gate: 1, penalty: 0 },
  { gate: 2, penalty: 0, upstream: true },
  { gate: 3, penalty: 2 },
  { gate: 4, penalty: 2, upstream: true },
  { gate: 5, penalty: 50 },
  { gate: 6, penalty: 50, upstream: true },
  { gate: 7, penalty: null },
  { gate: 8, penalty: null, upstream: true },
  { gate: 9, penalty: 0 },
  { gate: 10, penalty: 0, upstream: true },
  { gate: 11, penalty: 2, upstream: true },
  { gate: 12, penalty: 0 },
];

export const UpstreamGates: Story = {
  args: { gates: upstreamGates },
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <GateGrid {...args} />
      <GateGrid {...args} size="sm" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Upstream gates carry a small up arrow before the number; there is no italic or underline. The accessible name ' +
          'says „proti proudu“ (hover a chip for the `title`).',
      },
    },
  },
};

/** The accessible names and the group name in another language, supplied through `LabelsProvider`. */
const english = {
  gateGrid: { group: 'Gate penalties' },
  penaltyChip: {
    describe: ({ gate, penalty, upstream }: { gate?: number; penalty: number | null; upstream: boolean }) =>
      `${gate !== undefined ? `Gate ${gate}` : 'Penalty'}: ${penalty === null ? 'not judged' : `${penalty} s`}${upstream ? ', upstream' : ''}`,
  },
};

export const UpstreamGatesEnglish: Story = {
  args: { gates: upstreamGates },
  render: (args) => (
    <LabelsProvider labels={english}>
      <GateGrid {...args} />
    </LabelsProvider>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The same grid with its texts supplied by the application: hover a chip, „Gate 4: 2 s, upstream“.',
      },
    },
  },
};
export const Small: Story = { args: { size: 'sm' } };
export const Unavailable: Story = { args: { unavailable: true } };
