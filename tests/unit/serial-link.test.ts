import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import {
  BadProtoVerError,
  CLOSE_STEP_MS,
  NoReplyError,
  OPEN_TRIES_MS,
  PortStuckError,
  QueryTimeoutError,
  SerialLink,
  TransferReplyLostError,
  UnreadablePortError,
  attachLink,
  bauds,
  classifyConnectError,
  speaksCurrentWire,
} from '../../src/dashboard/serial';
import {
  CatchClass,
  EmitMode,
  RenderMode,
  FrameDecoder,
  FrameType,
  Direction,
  RewriteAction,
  PatchSection,
  PROTO_VER,
  TransferStage,
  TransferStatus,
  XFER_LAST,
  encode,
} from '../../src/dashboard/protocol';

type PortArg = ConstructorParameters<typeof SerialLink>[0];

// A scriptable fake SerialPort: a readable stream we can push bytes into and a
// writable stream that captures frames and lets a responder reply.
class MockSerialPort {
  private controller!: ReadableStreamDefaultController<Uint8Array>;
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
  written: Uint8Array[] = [];
  responder: ((frame: { ty: FrameType; seq: number; payload: Uint8Array }) => void) | null = null;
  private dec = new FrameDecoder();

  constructor() {
    this.readable = new ReadableStream<Uint8Array>({
      start: (c) => {
        this.controller = c;
      },
    });
    this.writable = new WritableStream<Uint8Array>({
      write: (chunk) => {
        this.written.push(chunk);
        this.dec.feed(chunk, (f) => this.responder?.(f));
      },
    });
  }

  async open(): Promise<void> {}
  async setSignals(): Promise<void> {}
  async close(): Promise<void> {
    try {
      this.controller.close();
    } catch {
      // already closed
    }
  }
  push(data: Uint8Array): void {
    this.controller.enqueue(data);
  }
}

const asPort = (m: MockSerialPort) => m as unknown as PortArg;

describe('SerialLink', () => {
  it('handshakes: QUERY(VERSION) gets a SEQ-matched RESP(VERSION)', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        // [what=0][proto][major][minor][patch][mac 6B]: a 3.4.2 box on the current wire
        mock.push(
          encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER, 3, 4, 2, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff])),
        );
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const version = await link.handshake();
    expect(version).toEqual({
      protoVer: PROTO_VER,
      fwMajor: 3,
      fwMinor: 4,
      fwPatch: 2,
      mac: [0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff],
      name: '',
    });
    await link.close();
  });

  it('reads the first version reply past a log line cut off before the port opened', async () => {
    const mock = new MockSerialPort();
    mock.push(encode(FrameType.Log, 0, new Uint8Array(200)).slice(0, 60));
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER, 3, 4, 2, 1, 2, 3, 4, 5, 6])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    expect((await link.handshake()).mac).toEqual([1, 2, 3, 4, 5, 6]);
    expect(mock.written).toHaveLength(1); // one query, no flush
    await link.close();
  });

  it('flushes a wedged box decoder, then handshakes on retry', async () => {
    const mock = new MockSerialPort();
    const gotFlush = () =>
      mock.written.some((c) => c.length >= 256 && c.every((b) => b === 0));
    // A wedged box: it ignores QUERY(VERSION) until a flush (a long run of 0x00) has arrived.
    mock.responder = (f) => {
      if (gotFlush() && f.ty === FrameType.Query && f.payload[0] === 0) {
        mock.push(
          encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER, 3, 4, 2, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff])),
        );
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const version = await link.handshake();
    expect(version.protoVer).toBe(PROTO_VER);
    expect(gotFlush()).toBe(true); // the flush was sent before the successful handshake
    await link.close();
  });

  it('queries health and decodes the flag bits', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 1) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([1, 0x03, 0x00])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const health = await link.queryHealth();
    expect(health).toEqual({
      linkUp: true,
      mouseAttached: true,
      cloneConfigured: false,
      injectionActive: false,
      rateConfident: false,
      lockOn: false,
      catchOn: false,
      kbdAttached: false,
      rewriteOn: false,
      patchOn: false,
      transformOn: false,
      padAttached: false,
    });
    await link.close();
  });

  it('decodes the kbd_att bit (all eight flags set)', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 1) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([1, 0xff, 0x00])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const health = await link.queryHealth();
    expect(health).toEqual({
      linkUp: true,
      mouseAttached: true,
      cloneConfigured: true,
      injectionActive: true,
      rateConfident: true,
      lockOn: true,
      catchOn: true,
      kbdAttached: true,
      rewriteOn: false,
      patchOn: false,
      transformOn: false,
      padAttached: false,
    });
    await link.close();
  });

  it('rejects with QueryTimeoutError when the box is silent', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await expect(link.queryVersion(40)).rejects.toBeInstanceOf(QueryTimeoutError);
    await link.close();
  });

  it('rejects a mismatched protocol version, and carries the firmware that answered', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        // RESP(VERSION): [selector][proto][major][minor][patch][mac 6B]. A v3.1.0 box speaks 4.
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, 4, 3, 1, 0, 1, 2, 3, 4, 5, 6])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const err = await link.handshake().then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(BadProtoVerError);
    expect((err as BadProtoVerError).version).toMatchObject({
      protoVer: 4,
      fwMajor: 3,
      fwMinor: 1,
      fwPatch: 0,
    });
    await link.close();
  });

  it('handshakes a box on the oldest protocol one-click update runs on, so it can still be updated', async () => {
    // One-click update arrived with proto 5 (firmware 3.2.0) and nothing it uses has changed since:
    // QUERY(VERSION), QUERY(FIRMWARE), UPDATE/UPDATE_RESP and LOG are all identical at 5 and 6.
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        // a v3.2.1 box: proto 5
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, 5, 3, 2, 1, 1, 2, 3, 4, 5, 6])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const version = await link.handshake();
    expect(version).toMatchObject({ protoVer: 5, fwMajor: 3, fwMinor: 2, fwPatch: 1 });
    await link.close();
  });

  it('connects a box newer than the page, for updating: the update path is fixed', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        // a later release on the protocol after this page's
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER + 1, 3, 5, 0, 1, 2, 3, 4, 5, 6])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const version = await link.handshake();
    expect(version).toMatchObject({ protoVer: PROTO_VER + 1, fwMajor: 3, fwMinor: 5, fwPatch: 0 });
    expect(speaksCurrentWire(version)).toBe(false);
    await link.close();
  });

  // What each protocol byte a box can answer with gets from this page, each row the firmware that
  // reports it. A 3.4.0 box has to connect, or the dashboard cannot update it to 3.4.2.
  it.each([
    [4, [3, 1, 0], 'refused as old firmware'],
    [5, [3, 2, 0], 'update-only'],
    [6, [3, 3, 4], 'update-only'],
    [7, [3, 4, 0], 'update-only'],
    [PROTO_VER, [3, 4, 2], 'full'],
    [PROTO_VER + 1, [3, 5, 0], 'update-only'],
    [PROTO_VER + 7, [4, 0, 0], 'update-only'],
  ])('a box on protocol %i (firmware %j) is %s', async (proto, fw, outcome) => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, proto, ...fw, 1, 2, 3, 4, 5, 6])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const got = await link.handshake().then(
      (v) => (speaksCurrentWire(v) ? 'full' : 'update-only'),
      (e: unknown) => {
        expect(e).toBeInstanceOf(BadProtoVerError);
        const verdict = classifyConnectError(e);
        return verdict.kind === 'old-firmware' ? 'refused as old firmware' : verdict.kind;
      },
    );
    expect(got).toBe(outcome);
    await link.close();
  });

  it('delivers the unsolicited VERSION boot hello (SEQ 0)', async () => {
    const mock = new MockSerialPort();
    let hello = null as null | { fwMajor: number };
    const link = new SerialLink(asPort(mock), {
      onVersionHello: (v) => {
        hello = v;
      },
    });
    await link.open();
    // Protocol 1, firmware 0.1.0: the hello reaches the page before any protocol check.
    mock.push(
      encode(FrameType.Resp, 0, new Uint8Array([0, 1, 0, 1, 0, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06])),
    );
    await new Promise((r) => setTimeout(r, 10));
    expect(hello).toEqual({
      protoVer: 1,
      fwMajor: 0,
      fwMinor: 1,
      fwPatch: 0,
      mac: [0x01, 0x02, 0x03, 0x04, 0x05, 0x06],
      name: '',
    });
    await link.close();
  });

  it('records when the last frame of any kind arrived, and ignores a corrupt one', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    expect(link.lastRxAt).toBe(0);
    const before = Date.now();
    mock.push(encode(FrameType.Log, 0, new Uint8Array([2, 0x68, 0x69])));
    await new Promise((r) => setTimeout(r, 10));
    const afterLog = link.lastRxAt;
    expect(afterLog).toBeGreaterThanOrEqual(before);
    await new Promise((r) => setTimeout(r, 5));
    const bad = encode(FrameType.Log, 0, new Uint8Array([2, 0x68]));
    bad[bad.length - 1] ^= 0xff;
    mock.push(bad);
    await new Promise((r) => setTimeout(r, 10));
    expect(link.lastRxAt).toBe(afterLog);
    mock.push(encode(FrameType.Resp, 0, new Uint8Array([0, 1, 0, 1, 0, 1, 2, 3, 4, 5, 6])));
    await new Promise((r) => setTimeout(r, 10));
    expect(link.lastRxAt).toBeGreaterThan(afterLog);
    await link.close();
  });

  it('gives each movement verb a distinct MOVE flags byte', async () => {
    // One level above the payload builders: this is where a verb wired to the wrong flag hides, since
    // every one of these produces a well-formed MOVE frame either way.
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.moveRel(7, -2);
    await link.moveRelNow(7, -2);
    await link.wheel(3);
    await link.wheelNow(3);
    await link.pan(3);
    await link.panNow(3);
    await link.flushMotion();
    await link.discardMotion();
    // payload starts at byte 5: [SOF][TYPE][SEQ][LEN lo][LEN hi]
    const payloads = mock.written.map((f) => Array.from(f.slice(5, f.length - 2)));
    expect(payloads).toEqual([
      [0, 7, 0, 0xfe, 0xff, 0x00],
      [0, 7, 0, 0xfe, 0xff, 0x01],
      [1, 3, 0, 0x00],
      [1, 3, 0, 0x01],
      [2, 3, 0, 0x00],
      [2, 3, 0, 0x01],
      [0, 0, 0, 0, 0, 0x02],
      [0, 0, 0, 0, 0, 0x04],
    ]);
    expect(mock.written.every((f) => f[1] === FrameType.Move)).toBe(true);
    await link.close();
  });

  it('sends a REBOOT(DeviceDownload) frame on reboot', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    const { RebootTarget } = await import('../../src/dashboard/protocol');
    await link.reboot(RebootTarget.DeviceDownload);
    expect(mock.written).toHaveLength(1);
    const frame = mock.written[0];
    expect(frame[1]).toBe(FrameType.RebootDl);
    expect(frame[5]).toBe(RebootTarget.DeviceDownload);
    await link.close();
  });

  it('queryCaps decodes the unified CAPS reply', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 3) {
        // no mouse; keyboard n_keys=6, kbd_flags=Consumer(0x02); keyboard class change-driven (0x02); no pad; a Caps Lock light
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([3, 0, 0, 0, 6, 0x02, 0x02, ...new Array(14).fill(0), 0x04, ...new Array(7).fill(0)])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const caps = await link.queryCaps();
    expect(caps.keyboard).toEqual({
      nKeys: 6,
      nkro: false,
      hasConsumer: true,
      hasSystem: false,
      hasReportId: false,
    });
    expect(caps.kbdChangeDriven).toBe(true);
    expect(caps.keyLights).toBe(0b100n);
    await link.close();
  });

  it('option queries send QUERY [9, id] and decode the RESP(OPTIONS) reply', async () => {
    const mock = new MockSerialPort();
    const reqs: number[][] = [];
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 9) {
        reqs.push(Array.from(f.payload));
        if (f.payload[1] === 0) {
          // RESP(OPTIONS, IMPERFECT): [9][0][allowed][over_capacity][clone_imperfect]
          mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([9, 0, 1, 0, 0])));
        } else if (f.payload[1] === 1) {
          // RESP(OPTIONS, MOVE_RIDE): [9][1][timeout u16 LE] = 5 ms
          mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([9, 1, 5, 0])));
        } else if (f.payload[1] === 2) {
          // RESP(OPTIONS, EMIT): [9][2][mode=fixed][fixed u16][resolved u16][force u16]
          //                      [advertised u16][force_active] = fixed 500 Hz, nothing forced
          mock.push(
            encode(
              FrameType.Resp,
              f.seq,
              new Uint8Array([9, 2, 2, 0xf4, 0x01, 0xf4, 0x01, 0x7d, 0x00, 0x64, 0x00, 0x01]),
            ),
          );
        } else if (f.payload[1] === 5) {
          // RESP(OPTIONS, RENDER): [9][5][mode=de-spiked][full][ready]
          mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([9, 5, 2, 1, 1])));
        } else if (f.payload[1] === 6) {
          // RESP(OPTIONS, SPREAD): [9][6][percent=100 u16 LE][span=8002 us u32 LE]
          mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([9, 6, 100, 0, 0x42, 0x1f, 0, 0])));
        } else if (f.payload[1] === 7) {
          // RESP(OPTIONS, EXACT_POLL): [9][7][on] = off
          mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([9, 7, 0])));
        }
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    expect(await link.queryImperfect()).toEqual({
      allowed: true,
      overCapacity: false,
      cloneImperfect: false,
    });
    expect(await link.queryMovementRiding()).toBe(5);
    expect(await link.queryEmitPace()).toEqual({
      mode: EmitMode.Fixed,
      fixedHz: 500,
      resolvedHz: 500,
      forceHz: 125,
      advertisedHz: 100,
      forceActive: true,
    });
    expect(await link.queryRender()).toEqual({
      mode: RenderMode.Despiked,
      full: true,
      ready: true,
    });
    expect(await link.querySpread()).toEqual({ percent: 100, spanUs: 8002 });
    expect(await link.queryExactPolling()).toBe(false);
    expect(reqs).toEqual([
      [9, 0],
      [9, 1],
      [9, 2],
      [9, 5],
      [9, 6],
      [9, 7],
    ]); // each option query carries its id byte, correlated on the Q_OPTIONS selector
    await link.close();
  });

  it('setExactPolling sends OPTION [7, on] and waits for no reply', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.setExactPolling(false);
    await link.setExactPolling(true);
    expect(mock.written.map((f) => [f[1], f[5], f[6]])).toEqual([
      [FrameType.Option, 7, 0],
      [FrameType.Option, 7, 1],
    ]);
    await link.close();
  });

  it('sends a KEY frame on key()', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.key(0x04, 1); // press 'A' -> INJECT [class=key=1][id=0x04 u16][action=1]
    expect(mock.written).toHaveLength(1);
    const frame = mock.written[0];
    expect(frame[1]).toBe(FrameType.Inject);
    expect(frame[5]).toBe(1); // class = key
    expect(frame[6]).toBe(0x04); // id lo
    expect(frame[7]).toBe(0x00); // id hi
    expect(frame[8]).toBe(1); // action
    await link.close();
  });

  it('sends an INJECT (media) frame on consumer() with a little-endian usage', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.consumer(0xe9, 1); // press Volume Up -> INJECT [class=media=2][id=0x00E9][action=1]
    expect(mock.written).toHaveLength(1);
    const frame = mock.written[0];
    expect(frame[1]).toBe(FrameType.Inject);
    expect(frame[5]).toBe(2); // class = media
    expect(frame[6]).toBe(0xe9);
    expect(frame[7]).toBe(0x00);
    expect(frame[8]).toBe(1);
    await link.close();
  });

  it('routes catch-stream frames to onEvent tagged by kind', async () => {
    const mock = new MockSerialPort();
    const events: { kind: string; seq: number }[] = [];
    const link = new SerialLink(asPort(mock), {
      onEvent: (ev, seq) => events.push({ kind: ev.kind, seq }),
    });
    await link.open();
    // A motion event, a class-tagged held-usage snapshot (a held button), then a byte-oriented
    // traffic event. Each frame leads with [ts_us u32][clk u8].
    mock.push(
      encode(FrameType.MotionEvent, 10, new Uint8Array([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0])),
    );
    // [ts u32][clk u8][cls u8][dir u8][n u8] then n x [class][id u16 LE]: one held key on the press edge.
    mock.push(
      encode(
        FrameType.UsageEvent,
        11,
        new Uint8Array([0, 0, 0, 0, 0, 1, Direction.Positive, 1, 1, 0x04, 0x00]),
      ),
    );
    mock.push(
      encode(
        FrameType.TrafficEvent,
        12,
        new Uint8Array([0, 0, 0, 0, 1, 4, 0, 0, 1, 0, 2, 0, 0xab, 0xcd]),
      ),
    );
    await new Promise((r) => setTimeout(r, 10));
    expect(events).toEqual([
      { kind: 'motion', seq: 10 },
      { kind: 'usages', seq: 11 },
      { kind: 'traffic', seq: 12 },
    ]);
    await link.close();
  });

  it('sends one CATCH frame per table entry, and clears the table with the wildcard', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    // One vendor interrupt endpoint, IN only, first 16 bytes captured.
    await link.catch({
      cls: CatchClass.VendorInterrupt,
      id: 3,
      dir: Direction.Positive,
      capture: 16,
    });
    // Dropping one entry, rather than the whole table: state 0 with a real address.
    await link.unsubscribeCatch({
      cls: CatchClass.VendorInterrupt,
      id: 3,
      dir: Direction.Positive,
      capture: 16,
    });
    await link.uncatch();
    expect(mock.written).toHaveLength(3);
    // [SOF][TYPE][SEQ][LEN lo][LEN hi] then the payload.
    expect(mock.written[0][1]).toBe(FrameType.Catch);
    expect(Array.from(mock.written[0].slice(5, 11))).toEqual([0x06, 0x03, 0x00, 0x01, 0x01, 0x10]);
    // The same address with state 0 removes just that entry, leaving the rest of the table.
    expect(Array.from(mock.written[1].slice(5, 11))).toEqual([0x06, 0x03, 0x00, 0x01, 0x00, 0x10]);
    // uncatch is class 0xFF / id 0xFFFF / state 0: the whole table in one frame.
    expect(Array.from(mock.written[2].slice(5, 11))).toEqual([0xff, 0xff, 0xff, 0x00, 0x00, 0x00]);
    await link.close();
  });

  it('does not resolve a query from a same-SEQ reply with the wrong selector', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 1) {
        // A stale VERSION reply on the same SEQ must be ignored; the HEALTH reply wins.
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER, 3, 4, 2, 0, 0, 0, 0, 0, 0])));
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([1, 0x0f, 0x00])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const health = await link.queryHealth();
    expect(health.injectionActive).toBe(true);
    await link.close();
  });

  it('handles two concurrent queries without a writer race', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 0) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([0, PROTO_VER, 3, 4, 2, 0, 0, 0, 0, 0, 0])));
      }
      if (f.ty === FrameType.Query && f.payload[0] === 1) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([1, 0x01, 0x00])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const [v, h] = await Promise.all([link.queryVersion(), link.queryHealth()]);
    expect(v).toEqual({ protoVer: PROTO_VER, fwMajor: 3, fwMinor: 4, fwPatch: 2, mac: [0, 0, 0, 0, 0, 0], name: '' });
    expect(h.linkUp).toBe(true);
    await link.close();
  });

  it('rejects a pending query when the link closes', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    const pending = link.queryVersion(5000);
    await link.close();
    await expect(pending).rejects.toThrow();
  });

  // The v3.4.0 advanced control layer (§3.14): the fire-and-forget writes, TRANSFER's SEQ correlation on its
  // own opcode, and the readbacks.
  it('raw() sends a RAW frame of [ep_num][dir][bytes]', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.raw(1, 1, new Uint8Array([1, 0, 5, 0]));   // endpoint 1, dir 1 = IN
    const frame = mock.written[0];
    expect(frame[1]).toBe(FrameType.Raw);
    expect(Array.from(frame.slice(5, 11))).toEqual([1, 1, 1, 0, 5, 0]);
    await link.close();
  });

  const xferChunk = (ep: number, status: number, stage: number, last: boolean, offset: number, data: Uint8Array) =>
    new Uint8Array([ep, status, stage, last ? XFER_LAST : 0, offset & 0xff, offset >> 8, ...data]);

  it('transfer() sends the timeout, and puts a chunked TRANSFER_RESP together by SEQ', async () => {
    const mock = new MockSerialPort();
    const body = Uint8Array.from({ length: 1024 }, (_, i) => (i * 7) & 0xff);
    mock.responder = (f) => {
      if (f.ty !== FrameType.Transfer) return;
      expect(Array.from(f.payload)).toEqual([0, 0xe8, 0x03, 0x80, 6, 0, 2, 0, 0, 0x00, 0x04]);
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0, 1, false, 0, body.subarray(0, 448))));
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0, 1, false, 448, body.subarray(448, 896))));
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0, 2, true, 896, body.subarray(896))));
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const r = await link.transfer(0, 0x80, 6, 0x0200, 0, 1024);
    expect(r.status).toBe(TransferStatus.Ok);
    expect(r.stage).toBe(TransferStage.Status);
    expect(r.data).toEqual(body);
    await link.close();
  });

  it('transfer() takes no chunk that names another endpoint, a reply left on a reused SEQ', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty !== FrameType.Transfer) return;
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(5, 0xfd, 1, true, 0, new Uint8Array([0xee]))));
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(2, 0, 2, true, 0, new Uint8Array([0x01, 0x02]))));
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const r = await link.transfer(2, 0xc0, 1, 0, 0, 2);
    expect(r.ep).toBe(2);
    expect(r.status).toBe(TransferStatus.Ok);
    expect(Array.from(r.data)).toEqual([0x01, 0x02]);
    await link.close();
  });

  it('transfer() resolves a STALL with the data that came before it', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty !== FrameType.Transfer) return;
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0xfd, 1, true, 0, new Uint8Array(64).fill(0x5a))));
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const r = await link.transfer(0, 0xc0, 0x89, 1, 0xa500, 192);
    expect(r.status).toBe(TransferStatus.Stall);
    expect(r.stage).toBe(TransferStage.Data);
    expect(r.data).toHaveLength(64);
    await link.close();
  });

  it('transfer() rejects a reply that a lost chunk left a gap in', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty !== FrameType.Transfer) return;
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0, 1, false, 0, new Uint8Array(448))));
      mock.push(encode(FrameType.TransferResp, f.seq, xferChunk(0, 0, 2, true, 896, new Uint8Array(10))));
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    await expect(link.transfer(0, 0x80, 6, 0x0200, 0, 906)).rejects.toThrow(TransferReplyLostError);
    await link.close();
  });

  it('transfer() waits the timeout it sent plus 2 s for the last chunk, then gives up', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let outcome: unknown = 'pending';
      link.transfer(0, 0x80, 6, 0x0100, 0, 18, new Uint8Array(0), 300).then(
        () => (outcome = 'resolved'),
        (e: unknown) => (outcome = e),
      );
      await vi.advanceTimersByTimeAsync(2299);
      expect(outcome).toBe('pending');
      await vi.advanceTimersByTimeAsync(1);
      expect(outcome).toBeInstanceOf(QueryTimeoutError);
    } finally {
      vi.useRealTimers();
    }
    await link.close();
  });

  it('transfer() refuses a timeout outside 1-65535 ms and OUT data past one frame, sending nothing', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await expect(link.transfer(0, 0x80, 6, 0x0100, 0, 18, new Uint8Array(0), 0)).rejects.toThrow(RangeError);
    await expect(link.transfer(0, 0x80, 6, 0x0100, 0, 18, new Uint8Array(0), 65536)).rejects.toThrow(RangeError);
    await expect(link.transfer(0, 0x00, 9, 0, 0, 502, new Uint8Array(502))).rejects.toThrow(RangeError);
    expect(mock.written).toHaveLength(0);
    await link.close();
  });

  it('setRewrite() and clearRewrite() send REWRITE frames', async () => {
    const mock = new MockSerialPort();
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.setRewrite({
      cls: CatchClass.Control,
      id: 0,
      dir: Direction.Both,
      action: RewriteAction.Patch,
      off: 2,
      match: new Uint8Array([0x21, 0x09]),
      mask: new Uint8Array([0xff, 0xff]),
      payload: new Uint8Array([0xaa]),
    });
    let frame = mock.written[0];
    expect(frame[1]).toBe(FrameType.Rewrite);
    expect(Array.from(frame.slice(5, 5 + 14))).toEqual([8, 0, 0, 0, 1, 2, 2, 0, 2, 0x21, 0x09, 0xff, 0xff, 0xaa]);
    await link.clearRewrite();
    frame = mock.written[1];
    expect(frame[1]).toBe(FrameType.Rewrite);
    expect(Array.from(frame.slice(5, 5 + 9))).toEqual([0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 0]);
    await link.close();
  });

  it('queryRewrite() decodes RESP(REWRITE)', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 12) {
        mock.push(
          encode(
            FrameType.Resp,
            f.seq,
            new Uint8Array([12, 1, 5, 1, 8, 0, 0, 0, 2, 2, 2, 0, 1, 0, 7, 0]),
          ),
        );
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const t = await link.queryRewrite();
    expect(t.tableFull).toBe(true);
    expect(t.gen).toBe(5);
    expect(t.entries[0]).toMatchObject({ cls: 8, action: RewriteAction.Patch, off: 2, plen: 1, hits: 7 });
    await link.close();
  });

  it('setPatch() and applyPatch() send PATCH frames, and queryPatches() decodes the set', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 14) {
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([14, 3, 1, 2, 0, 1, 9, 0, 1, 0])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    await link.setPatch(PatchSection.Report, 0, 1, 9, new Uint8Array([0x04]));
    expect(mock.written[0][1]).toBe(FrameType.Patch);
    expect(Array.from(mock.written[0].slice(5, 5 + 6))).toEqual([2, 0, 1, 9, 0, 0x04]);
    await link.applyPatch();
    expect(mock.written[1][1]).toBe(FrameType.Patch);
    expect(mock.written[1][5]).toBe(0xfe);
    const p = await link.queryPatches();
    expect(p).toMatchObject({ applied: true, pending: true, refused: false, tableFull: false });
    expect(p.entries[0]).toMatchObject({ section: PatchSection.Report, offset: 9, len: 1 });
    await link.close();
  });

  it('queryHealth() decodes the u16 flags, including the advanced control layer bits', async () => {
    const mock = new MockSerialPort();
    mock.responder = (f) => {
      if (f.ty === FrameType.Query && f.payload[0] === 1) {
        // [what=1][flags 0x0301 LE] = link up + rewrite on + patch on.
        mock.push(encode(FrameType.Resp, f.seq, new Uint8Array([1, 0x01, 0x03])));
      }
    };
    const link = new SerialLink(asPort(mock));
    await link.open();
    const h = await link.queryHealth();
    expect(h.linkUp).toBe(true);
    expect(h.rewriteOn).toBe(true);
    expect(h.patchOn).toBe(true);
    expect(h.transformOn).toBe(false);
    await link.close();
  });
});

// The firmware each protocol this port answers with belongs to: 3.1.0 is protocol 4, 3.3.4 is 6 (on the
// previous control rate), and 3.4.2 is the current wire.
const RATED_FW: Record<number, number[]> = { 4: [3, 1, 0], 6: [3, 3, 4], [PROTO_VER]: [3, 4, 2] };

// A port that behaves like Web Serial across a close: its streams exist only while it is open, and the
// box behind it answers only at the rate its firmware runs the control link at.
class RatedPort {
  opens: number[] = [];
  closes = 0;
  private isOpen = false;
  private rs: ReadableStream<Uint8Array> | null = null;
  private ws: WritableStream<Uint8Array> | null = null;
  private controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  private baud = 0;

  constructor(
    private readonly boxBaud: number,
    private readonly protoVer = PROTO_VER,
    private readonly openError: Error | null = null,
    // Opens, but every read fails at once: Chromium after pyserial left the tty's read minimum at 0.
    private readonly unreadable = false,
  ) {}

  // As in Chromium, an open port hands out a fresh readable once the previous one was cancelled.
  get readable(): ReadableStream<Uint8Array> | null {
    if (!this.isOpen) return null;
    if (!this.rs) {
      this.rs = new ReadableStream<Uint8Array>({
        start: (c) => {
          this.controller = c;
          if (this.unreadable) c.error(new DOMException('The device has been lost.', 'NetworkError'));
        },
        cancel: () => {
          this.rs = null;
          this.controller = null;
        },
      });
    }
    return this.rs;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.isOpen ? this.ws : null;
  }

  async open({ baudRate }: { baudRate: number }): Promise<void> {
    this.opens.push(baudRate);
    if (this.isOpen) throw new DOMException('The port is already open.', 'InvalidStateError');
    if (this.openError) throw this.openError;
    this.baud = baudRate;
    this.isOpen = true;
    const dec = new FrameDecoder();
    this.ws = new WritableStream<Uint8Array>({
      write: (chunk) => dec.feed(chunk, (f) => this.answer(f)),
    });
  }

  async setSignals(): Promise<void> {}

  // Chromium's only refusals: a port that is not open, and streams still locked.
  async close(): Promise<void> {
    if (!this.isOpen) throw new DOMException('The port is already closed.', 'InvalidStateError');
    if (this.rs?.locked || this.ws?.locked) throw new TypeError('Cannot cancel a locked stream');
    this.closes++;
    try {
      this.controller?.close();
    } catch {
      // already cancelled by the reader
    }
    this.isOpen = false;
    this.rs = null;
    this.ws = null;
    this.controller = null;
  }

  private answer(f: { ty: FrameType; seq: number; payload: Uint8Array }): void {
    if (this.baud !== this.boxBaud || f.ty !== FrameType.Query || f.payload[0] !== 0) return;
    this.controller?.enqueue(
      encode(FrameType.Resp, f.seq, new Uint8Array([0, this.protoVer, ...RATED_FW[this.protoVer], 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff])),
    );
  }
}

describe('attachLink', () => {
  const make = (p: SerialPort) => new SerialLink(p);
  const asSerial = (r: RatedPort) => r as unknown as SerialPort;

  it('stops at the current rate when the box answers there', async () => {
    const port = new RatedPort(6_000_000);
    const { link, version } = await attachLink(asSerial(port), make);
    expect(version.protoVer).toBe(PROTO_VER);
    expect(port.opens).toEqual([6_000_000]);
    expect(port.closes).toBe(0);
    await link.close();
  });

  it('reaches a box on the previous rate, closing the silent attempt before reopening', async () => {
    // a 3.3.4 box: protocol 6, on the rate firmware before 3.4.0 runs
    const port = new RatedPort(4_000_000, 6);
    const { link, version } = await attachLink(asSerial(port), make);
    expect(version.protoVer).toBe(6);
    expect(port.opens).toEqual([6_000_000, 4_000_000]);
    expect(port.closes).toBe(1);
    await link.close();
  }, 10000);

  it('a port that opens but cannot be read is unreadable, and is not tried at another rate', async () => {
    const port = new RatedPort(6_000_000, PROTO_VER, null, true);
    await expect(attachLink(asSerial(port), make)).rejects.toBeInstanceOf(UnreadablePortError);
    expect(port.opens).toEqual([6_000_000]);
  });

  it('a box silent at every rate is NoReplyError, and leaves the port closed', async () => {
    const port = new RatedPort(115_200);
    await expect(attachLink(asSerial(port), make)).rejects.toBeInstanceOf(NoReplyError);
    expect(port.opens).toEqual([6_000_000, 4_000_000]);
    expect(port.closes).toBe(2);
    expect(port.readable).toBeNull();
  }, 10000);

  it('a box on a protocol this page cannot speak is not retried at another rate', async () => {
    const port = new RatedPort(6_000_000, 4); // a 3.1.0 box: protocol 4
    await expect(attachLink(asSerial(port), make)).rejects.toBeInstanceOf(BadProtoVerError);
    expect(port.opens).toEqual([6_000_000]);
    expect(port.readable).toBeNull();
  });

  it('tries the rates in the order given, and says which one answered', async () => {
    const port = new RatedPort(4_000_000, 6);
    const { link, baud } = await attachLink(asSerial(port), make, bauds(4_000_000));
    expect(port.opens).toEqual([4_000_000]);
    expect(baud).toBe(4_000_000);
    await link.close();
  });

  it('puts a known rate first and keeps the rest in their usual order', () => {
    expect(bauds()).toEqual([6_000_000, 4_000_000]);
    expect(bauds(4_000_000)).toEqual([4_000_000, 6_000_000]);
    expect(bauds(6_000_000)).toEqual([6_000_000, 4_000_000]);
  });

  it('a port that will not open is not retried at another rate', async () => {
    const port = new RatedPort(6_000_000, PROTO_VER, new DOMException('Failed to open serial port.', 'NetworkError'));
    vi.useFakeTimers();
    const refused = expect(attachLink(asSerial(port), make)).rejects.toMatchObject({ name: 'NetworkError' });
    await vi.advanceTimersByTimeAsync(OPEN_TRIES_MS + 500);
    await refused;
    vi.useRealTimers();
    expect(new Set(port.opens)).toEqual(new Set([6_000_000]));
  });
});

describe('a port slow to let go', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const refusing = (name: string, times: number) => {
    const mock = new MockSerialPort();
    const [readable, writable] = [mock.readable, mock.writable];
    const port = Object.assign(mock, { readable: null, writable: null, opens: 0, closes: 0 }) as unknown as MockSerialPort & { opens: number; closes: number };
    port.open = async () => {
      if (++port.opens <= times) throw new DOMException('Failed to open serial port.', name);
      Object.assign(port, { readable, writable });
    };
    port.close = async () => void port.closes++;
    return port;
  };

  it('a refused open is tried again until the port is free', async () => {
    const port = refusing('NetworkError', 3);
    const opened = new SerialLink(asPort(port)).open();
    await vi.advanceTimersByTimeAsync(1000);
    await opened;
    expect(port.opens).toBe(4);
    expect(port.closes).toBe(0);
  });

  it('a port this page left open is closed and opened again, and named stuck if that never works', async () => {
    const port = refusing('InvalidStateError', 1);
    const opened = new SerialLink(asPort(port)).open();
    await vi.advanceTimersByTimeAsync(1000);
    await opened;
    expect(port.closes).toBe(1);
    const never = expect(new SerialLink(asPort(refusing('InvalidStateError', 1e9))).open()).rejects.toBeInstanceOf(PortStuckError);
    await vi.advanceTimersByTimeAsync(OPEN_TRIES_MS + 500);
    await never;
  });

  it('a port that left is not tried again', async () => {
    const port = Object.assign(refusing('NetworkError', 1e9), { connected: false });
    await expect(new SerialLink(asPort(port)).open()).rejects.toMatchObject({ name: 'NetworkError' });
    expect(port.opens).toBe(1);
  });

  it('close ends on time when a read and a write never finish, and still closes the port', async () => {
    const closed = vi.fn(async () => {});
    const port = {
      open: async () => {},
      setSignals: async () => {},
      close: closed,
      readable: new ReadableStream<Uint8Array>({ cancel: () => new Promise(() => {}) }),
      writable: new WritableStream<Uint8Array>({ write: () => new Promise(() => {}) }),
    };
    const link = new SerialLink(port as unknown as PortArg);
    await link.open();
    void link.queryHealth().catch(() => undefined);
    const done = vi.fn();
    void link.close().then(done);
    await vi.advanceTimersByTimeAsync(CLOSE_STEP_MS * 4);
    expect(done).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('a port that never finishes closing is stuck', async () => {
    const mock = new MockSerialPort();
    mock.close = () => new Promise(() => {});
    const link = new SerialLink(asPort(mock));
    await link.open();
    const stuck = expect(link.close()).rejects.toBeInstanceOf(PortStuckError);
    await vi.advanceTimersByTimeAsync(CLOSE_STEP_MS * 4);
    await stuck;
  });
});
