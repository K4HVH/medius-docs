/// <reference types="w3c-web-serial" />
import type { DeviceInfo, Version } from '../protocol';
import { type ConnectVerdict, type PortIds, classifyConnectError, usbIds } from './connect';
import { SerialLink, attachLink, speaksCurrentWire } from './link';

export type Probe =
  | { kind: 'box'; version: Version; device: DeviceInfo | null; baud: number }
  | { kind: 'old-firmware'; version: Version }
  | ({ kind: 'busy' } & PortIds)
  | ({ kind: 'silent' } & PortIds)
  | ({ kind: 'unreadable' } & PortIds)
  | ({ kind: 'other'; message: string } & PortIds);

export function probeFromError(e: unknown, port?: SerialPort): Probe {
  const v = classifyConnectError(e, port);
  if (v.kind === 'old-firmware') return v;
  if (v.kind === 'busy' || v.kind === 'silent' || v.kind === 'unreadable') return v;
  return { kind: 'other', message: v.kind === 'other' ? v.message : 'The port went away', ids: port ? usbIds(port) : undefined };
}

export async function probePort(
  port: SerialPort,
  make: (port: SerialPort) => SerialLink = (p) => new SerialLink(p),
): Promise<Probe> {
  let attached: Awaited<ReturnType<typeof attachLink>>;
  try {
    attached = await attachLink(port, make);
  } catch (e) {
    return probeFromError(e, port);
  }
  const { link, version, baud } = attached;
  const device = speaksCurrentWire(version) ? await link.queryDeviceInfo().catch(() => null) : null;
  await link.close().catch(() => undefined);
  return { kind: 'box', version, device, baud };
}

export function probeVerdict(p: Probe | null): ConnectVerdict | null {
  if (!p || p.kind === 'box') return null;
  return p;
}
