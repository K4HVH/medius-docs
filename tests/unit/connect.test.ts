import { describe, it, expect, vi } from 'vitest';
import {
  BadProtoVerError,
  NoReplyError,
  OtherTabError,
  PortStuckError,
  UnreadablePortError,
  classifyConnectError,
} from '../../src/dashboard/serial';
import { PROTO_VER, type Version } from '../../src/dashboard/protocol';

// Each protocol with the firmware that reports it: 3.1.0 is protocol 4 and 3.4.2 the current wire.
const FW: Record<number, [number, number, number]> = {
  4: [3, 1, 0],
  [PROTO_VER]: [3, 4, 2],
};
const version = (protoVer: number): Version => ({
  protoVer,
  fwMajor: FW[protoVer][0],
  fwMinor: FW[protoVer][1],
  fwPatch: FW[protoVer][2],
  mac: [0x58, 0x8c, 0x81, 0xdf, 0x1e, 0x28],
  name: 'Medius-1E28',
});
const cancel = () => new DOMException('No port selected', 'NotFoundError');

const portWith = (info: { usbVendorId?: number; usbProductId?: number }) => ({ getInfo: () => info }) as unknown as SerialPort;

describe('the port a failed connect names', () => {
  it('a verdict from a port carries its USB IDs as lowercase hex', () => {
    const port = portWith({ usbVendorId: 0x1a86, usbProductId: 0x55d3 });
    expect(classifyConnectError(new NoReplyError(), port)).toEqual({ kind: 'silent', ids: '1a86:55d3' });
    expect(classifyConnectError(new UnreadablePortError(), port)).toEqual({ kind: 'unreadable', ids: '1a86:55d3' });
    expect(classifyConnectError(new Error('boom'), port)).toEqual({ kind: 'other', message: 'boom', ids: '1a86:55d3' });
    expect(classifyConnectError(new NoReplyError(), portWith({ usbVendorId: 0x303a, usbProductId: 0x1 }))).toEqual({ kind: 'silent', ids: '303a:0001' });
  });

  it('a port with no USB IDs, or one that cannot say, is null', () => {
    expect(classifyConnectError(new NoReplyError(), portWith({}))).toEqual({ kind: 'silent', ids: null });
    expect(classifyConnectError(new NoReplyError(), portWith({ usbVendorId: 0x1a86 }))).toEqual({ kind: 'silent', ids: null });
    const throwing = { getInfo: () => { throw new Error('gone'); } } as unknown as SerialPort;
    expect(classifyConnectError(new NoReplyError(), throwing)).toEqual({ kind: 'silent', ids: null });
  });

  it('a verdict with no port names none', () => {
    expect(classifyConnectError(new NoReplyError())).toEqual({ kind: 'silent' });
    expect(classifyConnectError(cancel(), portWith({ usbVendorId: 0x1a86, usbProductId: 0x55d3 }))).toEqual({ kind: 'no-port' });
  });
});

describe('classifyConnectError', () => {
  it('a refused protocol version is old firmware, and carries the version', () => {
    expect(classifyConnectError(new BadProtoVerError(version(4)))).toEqual({
      kind: 'old-firmware',
      version: version(4),
    });
  });

  it('a port that opens but cannot be read is unreadable', () => {
    expect(classifyConnectError(new UnreadablePortError())).toEqual({ kind: 'unreadable' });
  });

  it('an unanswered handshake is silent', () => {
    expect(classifyConnectError(new NoReplyError())).toEqual({ kind: 'silent' });
  });

  it('a cancelled or empty chooser is no-port', () => {
    expect(classifyConnectError(cancel())).toEqual({ kind: 'no-port' });
  });

  it('a port that will not open is busy, however Web Serial words it', () => {
    expect(classifyConnectError(new Error('Failed to open serial port.'))).toEqual({ kind: 'busy' });
    // Keyed on the name, because a browser's DOMException extends Error and its message is the
    // bare text: reading the message alone only worked under the test environment's split realms.
    expect(classifyConnectError(new DOMException('x', 'NetworkError'))).toEqual({ kind: 'busy' });
    expect(classifyConnectError({ name: 'NotFoundError', message: 'nope' })).toEqual({
      kind: 'no-port',
    });
  });

  it("a port this page hasn't closed is stuck, one another tab holds names the tab, and one that left is no-port", () => {
    const at = { getInfo: () => ({ usbVendorId: 0x1a86, usbProductId: 0x55d3 }) };
    const stuck = { kind: 'stuck', ids: '1a86:55d3' };
    expect(classifyConnectError(new PortStuckError(), at as SerialPort)).toEqual(stuck);
    expect(classifyConnectError(new DOMException('The port is already open.', 'InvalidStateError'), at as SerialPort)).toEqual(stuck);
    expect(classifyConnectError(new OtherTabError(), at as SerialPort)).toEqual({ kind: 'tab' });
    const refused = new DOMException('Failed to open serial port.', 'NetworkError');
    expect(classifyConnectError(refused, { ...at, connected: true } as SerialPort)).toEqual({ kind: 'busy', ids: '1a86:55d3' });
    expect(classifyConnectError(refused, { ...at, connected: false } as SerialPort)).toEqual({ kind: 'no-port' });
  });

  it('separates a browser that wants another click from a feature the page is not allowed', () => {
    // Transient activation expiring is fixed by pressing the button again; a permissions policy
    // blocking the whole feature is not, and telling someone to click again would be a loop.
    expect(
      classifyConnectError(
        new DOMException('Must be handling a user gesture to show a permission request.', 'SecurityError'),
      ),
    ).toEqual({ kind: 'needs-click' });
    const blocked = classifyConnectError(
      new DOMException("Access to the feature 'serial' is disallowed by permission policy.", 'SecurityError'),
    );
    expect(blocked.kind).toBe('other');
  });

  it('a thrown value with a hostile name getter does not take the attempt down', () => {
    const hostile = {
      get name(): string {
        throw new Error('gotcha');
      },
      message: 'weird',
    };
    expect(() => classifyConnectError(hostile)).not.toThrow();
  });

  it('a failure with nothing to say still says something', () => {
    expect(classifyConnectError(new Error(''))).toEqual({
      kind: 'other',
      message: 'The browser gave no reason',
    });
  });

  it('anything else keeps its message', () => {
    expect(classifyConnectError(new Error('boom'))).toEqual({ kind: 'other', message: 'boom' });
    expect(classifyConnectError('boom')).toEqual({ kind: 'other', message: 'boom' });
  });
});
