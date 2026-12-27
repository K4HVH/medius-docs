/// <reference types="w3c-web-serial" />
import type { DeviceInfo, Version } from '../protocol';
import { type ConnectVerdict, type PortIds, classifyConnectError, usbIds } from './connect';
import { SerialLink, type SerialLinkEvents, attachLink, speaksCurrentWire } from './link';

export type Probe =
  | { kind: 'box'; version: Version; device: DeviceInfo | null; baud: number }
  | { kind: 'old-firmware'; version: Version }
  | ({ kind: 'busy' } & PortIds)
  | { kind: 'tab' }
  | ({ kind: 'stuck' } & PortIds)
  | ({ kind: 'silent' } & PortIds)
  | ({ kind: 'unreadable' } & PortIds)
  | ({ kind: 'other'; message: string } & PortIds);

export function probeFromError(e: unknown, port?: SerialPort): Probe {
  const v = classifyConnectError(e, port);
  if (v.kind === 'old-firmware') return v;
  if (v.kind === 'busy' || v.kind === 'tab' || v.kind === 'stuck' || v.kind === 'silent' || v.kind === 'unreadable') return v;
  return { kind: 'other', message: v.kind === 'other' ? v.message : 'The port went away', ids: port ? usbIds(port) : undefined };
}

// The probe's link, still open. Its new owner fills in `events`.
export interface OpenLink {
  link: SerialLink;
  events: SerialLinkEvents;
  version: Version;
  baud: number;
}

// `keep` returns true to take the open link; otherwise the port is closed again.
export async function probePort(
  port: SerialPort,
  make: (port: SerialPort, events: SerialLinkEvents) => SerialLink = (p, ev) => new SerialLink(p, ev),
  keep?: (open: OpenLink) => boolean,
): Promise<Probe> {
  const events: SerialLinkEvents = {};
  let attached: Awaited<ReturnType<typeof attachLink>>;
  try {
    attached = await attachLink(port, (p) => make(p, events));
  } catch (e) {
    return probeFromError(e, port);
  }
  const { link, version, baud } = attached;
  const device = speaksCurrentWire(version) ? await link.queryDeviceInfo().catch(() => null) : null;
  if (!keep?.({ link, events, version, baud })) await link.close().catch(() => undefined);
  return { kind: 'box', version, device, baud };
}

// The port wouldn't open, so whether it's a Medius box isn't known.
export const isShut = (p: Probe | null): boolean => p?.kind === 'busy' || p?.kind === 'tab' || p?.kind === 'stuck';

export function probeVerdict(p: Probe | null): ConnectVerdict | null {
  if (!p || p.kind === 'box') return null;
  return p;
}
