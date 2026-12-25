// Names and pickers for the controls no other table lists.

import { BusEventKind, INJ_AXIS, INJ_KEY, KEY_LIGHT, LockAxis, type NamedUsage, PadKind, usageName } from '../../../dashboard/protocol';

export const AXES: NamedUsage[] = [
  { id: LockAxis.X, name: 'X (left/right)', group: 'Axes' },
  { id: LockAxis.Y, name: 'Y (up/down)', group: 'Axes' },
  { id: LockAxis.Wheel, name: 'Wheel', group: 'Axes' },
  { id: LockAxis.Pan, name: 'Pan (horizontal scroll)', group: 'Axes' },
];

export const controlName = (cls: number, id: number, pad: PadKind): string => {
  if (cls === INJ_AXIS) return AXES.find((a) => a.id === id)?.name ?? `axis ${id}`;
  const name = usageName(cls, id, pad);
  // A controller has an A button too.
  return cls === INJ_KEY && pad !== PadKind.None ? `${name} key` : name;
};

// What a switch does on its two edges.
export const edgeNames = (cls: number): [string, string] => (cls === KEY_LIGHT ? ['On', 'Off'] : ['Press', 'Release']);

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
