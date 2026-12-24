import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@solidjs/testing-library';
import { LockAxis, LockClass, TF_UNIT, TransformOp } from '../../src/dashboard/protocol';

// The card addresses the whole space the box takes, which is the part a radio of fixed axes could
// not reach: a button onto a key or a media usage, and either onto an axis.

const settle = () => new Promise((r) => setTimeout(r, 20));

type Frame = Record<string, number>;

const mock = vi.hoisted(() => ({ sent: [] as Frame[], entries: [] as Frame[] }));

vi.mock('../../src/app/pages/dashboard/context', () => {
  const link = {
    setTransform: async (t: Frame) => {
      mock.sent.push(t);
    },
    removeTransform: async () => {},
    clearTransforms: async () => {},
  };
  return {
    useDashboard: () => ({
      status: () => 'connected',
      updateOnly: () => false,
      health: () => null,
      link: () => link,
      poll: (k: string) => () =>
        k === 'transforms' ? { tableFull: false, entries: mock.entries } : null,
      refreshPoll: () => {},
    }),
  };
});

import DeviceTransform from '../../src/app/pages/dashboard/DeviceTransform';

afterEach(() => {
  cleanup();
  mock.sent = [];
  mock.entries = [];
});

// The usage list is read off the document, and it only exists once the dropdown is open. `which`
// picks source or destination.
const openOptions = async (container: HTMLElement, which: number): Promise<string[]> => {
  fireEvent.click([...container.querySelectorAll('.dd-b')][which] as HTMLElement);
  await settle();
  return [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent ?? '');
};

describe('DeviceTransform', () => {
  it('swaps the two axes, which is what the card opens on', async () => {
    const { getByText } = render(() => <DeviceTransform />);
    fireEvent.click(getByText('Apply'));
    await settle();
    expect(mock.sent).toEqual([
      {
        op: TransformOp.Swap,
        sclass: LockClass.Axis,
        sid: LockAxis.X,
        dclass: LockClass.Axis,
        did: LockAxis.Y,
        level: 0,
        amount: TF_UNIT,
      },
    ]);
  });

  it('reaches a button to key remap, which no fixed axis list could address', async () => {
    const { getByText, getAllByRole, container } = render(() => <DeviceTransform />);
    fireEvent.click(getByText('Remap'));
    await settle();
    // The From row first, then the To row.
    fireEvent.click(getAllByRole('radio', { name: 'Button' })[0]);
    await settle();
    expect(getAllByRole('radio', { name: 'Media' })).toHaveLength(2);
    fireEvent.click(getAllByRole('radio', { name: 'Key' })[1]);
    await settle();
    // The whole keyboard page, not a shortlist.
    expect((await openOptions(container as HTMLElement, 1)).length).toBeGreaterThan(20);
    fireEvent.click(getByText('Apply'));
    await settle();
    expect(mock.sent).toHaveLength(1);
    expect(mock.sent[0].op).toBe(TransformOp.Remap);
    expect(mock.sent[0].sclass).toBe(LockClass.Button);
    expect(mock.sent[0].dclass).toBe(LockClass.Key);
    // A button onto a key has no level and no amount.
    expect([mock.sent[0].level, mock.sent[0].amount]).toEqual([0, 0]);
  });

  it('sends a remap with both fields, so the destination is not the source', async () => {
    const { getByText } = render(() => <DeviceTransform />);
    fireEvent.click(getByText('Remap'));
    await settle();
    fireEvent.click(getByText('Apply'));
    await settle();
    expect(mock.sent).toHaveLength(1);
    expect(mock.sent[0].op).toBe(TransformOp.Remap);
    expect(mock.sent[0].sid).not.toBe(mock.sent[0].did);
  });

  it('leaves the source out of its targets', async () => {
    const { container } = render(() => <DeviceTransform />);
    expect(await openOptions(container as HTMLElement, 1)).toEqual(['Y (up/down)', 'Wheel', 'Pan (horizontal scroll)']);
  });

  it('refuses a level or an amount of 0, which the box would drop with no reply', async () => {
    const { getByText, getAllByRole, container, findByRole } = render(() => <DeviceTransform />);
    fireEvent.click(getByText('Remap'));
    await settle();
    fireEvent.click(getAllByRole('radio', { name: 'Button' })[1]);
    await settle();
    const level = container.querySelector<HTMLInputElement>('input[name="transform-level"]')!;
    fireEvent.input(level, { target: { value: '0' } });
    fireEvent.blur(level);
    await settle();
    fireEvent.click(getByText('Apply'));
    await settle();
    expect(mock.sent).toHaveLength(0);
    expect((await findByRole('alert')).textContent).toBe('The level must be more or less than 0.');
  });

  it('names a read-back entry by its fields', async () => {
    mock.entries = [
      { op: TransformOp.Swap, sclass: 3, sid: 0, dclass: 3, did: 1, level: 0, amount: TF_UNIT },
      { op: TransformOp.Remap, sclass: 0, sid: 3, dclass: 1, did: 4, level: 0, amount: 0 },
    ];
    const { findByText } = render(() => <DeviceTransform />);
    expect(await findByText(/Swap X \(left\/right\) and Y \(up\/down\)/)).toBeTruthy();
    expect(await findByText(/Side 1 to A/)).toBeTruthy();
  });
});
