// Names and pickers for the controls no other table lists.

import { BusEventKind, INJ_AXIS, LockAxis, type NamedUsage, type PadKind, usageName } from '../../../dashboard/protocol';

export const AXES: NamedUsage[] = [
  { id: LockAxis.X, name: 'X (left/right)', group: 'Axes' },
  { id: LockAxis.Y, name: 'Y (up/down)', group: 'Axes' },
  { id: LockAxis.Wheel, name: 'Wheel', group: 'Axes' },
  { id: LockAxis.Pan, name: 'Pan (horizontal scroll)', group: 'Axes' },
];

export const controlName = (cls: number, id: number, pad: PadKind): string =>
  cls === INJ_AXIS ? (AXES.find((a) => a.id === id)?.name ?? `axis ${id}`) : usageName(cls, id, pad);

const BUS_NAMES: Record<BusEventKind, string> = {
  [BusEventKind.Reset]: 'Reset',
  [BusEventKind.Suspend]: 'Suspend',
  [BusEventKind.Resume]: 'Resume',
  [BusEventKind.Configured]: 'Configured',
  [BusEventKind.Deconfigured]: 'Deconfigured',
  [BusEventKind.SetInterface]: 'Interface setting changed',
  [BusEventKind.DeviceAttached]: 'Device attached',
  [BusEventKind.DeviceDetached]: 'Device detached',
  [BusEventKind.CloneUp]: 'Clone up',
  [BusEventKind.CloneDown]: 'Clone down',
};
export const BUS_EVENTS: NamedUsage[] = Object.entries(BUS_NAMES).map(([id, name]) => ({ id: Number(id), name, group: 'Bus' }));
