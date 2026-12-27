/// <reference types="w3c-web-serial" />
// A failed connect, as one verdict.

import type { Version } from '../protocol';
import { BadProtoVerError, NoReplyError, PortStuckError, UnreadablePortError } from './link';

// Another dashboard tab in this browser is connected to the box.
export class OtherTabError extends Error {
  constructor() {
    super('Another tab has this box open.');
    this.name = 'OtherTabError';
  }
}

// The USB IDs of the port that failed, as `vvvv:pppp`; null when the port reports none. Absent when no port was picked.
export interface PortIds {
  ids?: string | null;
}

export type ConnectVerdict =
  | { kind: 'unsupported' }
  | { kind: 'insecure' }
  | { kind: 'no-port' }
  // The port won't open. The browser gives one error for every cause, a program holding it included.
  | ({ kind: 'busy' } & PortIds)
  | { kind: 'tab' }
  | ({ kind: 'stuck' } & PortIds)
  | { kind: 'flashing' }
  | ({ kind: 'silent' } & PortIds)
  | ({ kind: 'unreadable' } & PortIds)
  | { kind: 'needs-click' }
  | { kind: 'old-firmware'; version: Version }
  | ({ kind: 'other'; message: string } & PortIds);

const nameOf = (e: unknown): string =>
  typeof e === 'object' && e !== null && 'name' in e ? String((e as { name: unknown }).name) : '';

const hex4 = (n: number) => n.toString(16).padStart(4, '0');

// A port's USB IDs, or null when it has none (a serial port that isn't USB) or can't say.
export function usbIds(port: SerialPort): string | null {
  try {
    const { usbVendorId: v, usbProductId: p } = port.getInfo();
    return v === undefined || p === undefined ? null : `${hex4(v)}:${hex4(p)}`;
  } catch {
    return null;
  }
}

// `port` is the one the failed connect used; the verdicts that name a port then carry its IDs.
export function classifyConnectError(e: unknown, port?: SerialPort): ConnectVerdict {
  try {
    const v = classify(e, port);
    return port && (v.kind === 'busy' || v.kind === 'stuck' || v.kind === 'silent' || v.kind === 'unreadable' || v.kind === 'other')
      ? { ...v, ids: usbIds(port) }
      : v;
  } catch {
    // A thrown value can be hostile: a null prototype, a throwing getter, a Proxy refusing instanceof.
    return { kind: 'other', message: 'The browser gave no reason' };
  }
}

function classify(e: unknown, port?: SerialPort): ConnectVerdict {
  if (e instanceof BadProtoVerError) return { kind: 'old-firmware', version: e.version };
  if (e instanceof NoReplyError) return { kind: 'silent' };
  if (e instanceof UnreadablePortError) return { kind: 'unreadable' };
  if (e instanceof PortStuckError) return { kind: 'stuck' };
  if (e instanceof OtherTabError) return { kind: 'tab' };
  // Keyed on `name`: a browser DOMException's message is bare text, so only the name survives.
  const name = nameOf(e);
  const message = e instanceof Error ? e.message : String(e);
  if (name === 'NotFoundError') return { kind: 'no-port' };
  // The port is still open in this page.
  if (name === 'InvalidStateError' || /already open/i.test(message)) return { kind: 'stuck' };
  if (name === 'NetworkError' || /failed to open|access denied/i.test(message)) {
    return (port as { connected?: boolean } | undefined)?.connected === false ? { kind: 'no-port' } : { kind: 'busy' };
  }
  // Two SecurityErrors: expired transient activation, which one more click fixes, and a permissions
  // policy block, which it doesn't.
  if (name === 'SecurityError' && !/policy|disallow/i.test(message)) return { kind: 'needs-click' };
  return { kind: 'other', message: message || 'The browser gave no reason' };
}
