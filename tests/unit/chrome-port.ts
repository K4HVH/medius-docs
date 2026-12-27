// A SerialPort whose calls take time, as Chromium's serial_port.cc has it: each round trip takes L.ms; readable/writable are recreated after their stream ends while the port is open;
// close() refuses locked streams and a second close; open() refuses a port that is bound, opening or closing.
import { FrameDecoder, FrameType, PROTO_VER, encode } from '../../src/dashboard/protocol';

export const L = { ms: 3, lateClose: 0, lock: -1 };
const ipc = () => new Promise<void>((r) => setTimeout(r, L.ms));

export class Dev {
  heldBy: unknown = null; // a ChromePort, or 'loader'
  closedAt = -1e12;
  answers = true;
  baud = 6_000_000;
  handshakes = 0;
  cancelHangs = false;
  writeHangs = false;
  openHangs = false;
  slot = 0;
  fw = [3, 6, 0];
  fwState = 2;
  onActivate: () => void = () => {};
  updSeq = 0;
  constructor(readonly mac: number[], readonly name: string, readonly proto = PROTO_VER) {}
  get key() { return this.mac.map((b) => b.toString(16).padStart(2, '0')).join(''); }
}

export class ChromePort {
  connected = true;
  bound = false;
  opening = false;
  closing = false;
  readFatal = false;
  private rs: ReadableStream<Uint8Array> | null = null;
  private ws: WritableStream<Uint8Array> | null = null;
  private ctl: ReadableStreamDefaultController<Uint8Array> | null = null;
  private dec = new FrameDecoder();
  private rate = 0;
  opens = 0;
  opensOk = 0;
  constructor(public dev: Dev | null, readonly info: SerialPortInfo = { usbVendorId: 0x1a86, usbProductId: 0x55d3 }) {}
  getInfo() { return this.info; }
  async open(o: { baudRate: number }) {
    this.opens++;
    if (this.bound) { throw new DOMException("Failed to execute 'open' on 'SerialPort': The port is already open.", 'InvalidStateError'); }
    if (this.opening) { throw new DOMException("Failed to execute 'open' on 'SerialPort': A call to open() is already in progress.", 'InvalidStateError'); }
    this.opening = true;
    if (this.dev?.openHangs) await new Promise(() => {});
    await ipc();
    this.opening = false;
    const d = this.dev;
    if (!d || !this.connected || d.heldBy || Date.now() < d.closedAt + L.lateClose) { throw new DOMException("Failed to execute 'open' on 'SerialPort': Failed to open serial port.", 'NetworkError'); }
    d.heldBy = this;
    this.bound = true;
    this.rate = o.baudRate;
    this.readFatal = false;
    this.opensOk++;
  }
  get readable(): ReadableStream<Uint8Array> | null {
    if (this.rs) return this.rs;
    if (!this.bound || this.opening || this.closing || this.readFatal) return null;
    this.rs = new ReadableStream<Uint8Array>({
      start: (c) => { this.ctl = c; },
      cancel: async () => { if (this.dev?.cancelHangs) await new Promise(() => {}); await ipc(); this.rs = null; this.ctl = null; },
    }, { highWaterMark: 0 });
    return this.rs;
  }
  get writable(): WritableStream<Uint8Array> | null {
    if (this.ws) return this.ws;
    if (!this.bound || this.opening || this.closing) return null;
    this.ws = new WritableStream<Uint8Array>({
      write: async (chunk) => {
        if (this.dev?.writeHangs) await new Promise(() => {});
        await ipc();
        if (!this.connected) throw new DOMException('The device has been lost.', 'NetworkError');
        this.dec.feed(chunk, (f) => this.answer(f));
      },
      abort: async () => { await ipc(); this.ws = null; },
      close: async () => { await ipc(); this.ws = null; },
    });
    return this.ws;
  }
  async setSignals() {
    if (!this.bound) throw new DOMException('The port is closed.', 'InvalidStateError');
    await ipc();
  }
  async close() {
    if (!this.bound) { throw new DOMException('The port is already closed.', 'InvalidStateError'); }
    if (this.closing) { throw new DOMException('A call to close() is already in progress.', 'InvalidStateError'); }
    this.closing = true;
    try {
      const ps: Promise<unknown>[] = [];
      if (this.rs) ps.push(this.rs.cancel());
      if (this.ws) ps.push(this.ws.abort(new DOMException('The port is closing.', 'AbortError')));
      await Promise.all(ps);
      await ipc();
    } catch (e) {
      this.closing = false;
      throw e;
    }
    this.closing = false;
    this.bound = false;
    if (this.dev) { if (this.dev.heldBy === this) this.dev.heldBy = null; this.dev.closedAt = Date.now(); }
  }
  lose() {
    this.connected = false;
    const c = this.ctl;
    this.rs = null; this.ctl = null; this.readFatal = true;
    if (this.dev?.heldBy === this) this.dev.heldBy = null;
    try { c?.error(new DOMException('The device has been lost.', 'NetworkError')); } catch { /* */ }
  }
  push(ty: number, seq: number, p: number[]) { try { this.ctl?.enqueue(encode(ty as FrameType, seq, new Uint8Array(p))); } catch { /* */ } }
  private answer(f: { ty: FrameType; seq: number; payload: Uint8Array }) {
    const d = this.dev;
    if (!d || !d.answers || this.rate !== d.baud) return;
    if (f.ty === FrameType.Update) {
      const [op, tgt] = f.payload;
      const resp = (st: number, arg: number) => this.push(FrameType.UpdateResp, 0, [op, tgt, st, arg & 255, (arg >> 8) & 255, 0, 0]);
      if (op === 0) { d.updSeq = 0; resp(1, 16); }
      else if (op === 1) { d.updSeq++; if (d.updSeq % 16 === 0 || f.payload.length < 4 + 504) resp(2, d.updSeq); }
      else if (op === 2) resp(3, 0);
      else if (op === 3) resp(0, 0);
      else if (op === 4) { resp(0, 0); d.onActivate(); }
      return;
    }
    if (f.ty !== FrameType.Query) return;
    const w = f.payload[0];
    if (w === 0) { d.handshakes++; this.push(FrameType.Resp, f.seq, [0, d.proto, ...d.fw, ...d.mac, ...new TextEncoder().encode(d.name)]); }
    else if (w === 1) this.push(FrameType.Resp, f.seq, [1, 3, 0]);
    else if (w === 11) this.push(FrameType.Resp, f.seq, [11, ...d.fw, d.slot, d.fwState, 1, ...d.fw, d.slot, d.fwState, 0, 0, 0, 0, 0]);
    else this.push(FrameType.Resp, f.seq, [w]);
  }
}
export const as = (p: ChromePort) => p as unknown as SerialPort;

type Fn = (ev: Event) => void;
export class Serial {
  private l = new Map<string, Set<Fn>>();
  chosen: ChromePort | null = null;
  choosers: boolean[] = [];
  chooserAt: number[] = [];
  gate: Promise<void> | null = null;
  constructor(public ports: ChromePort[]) {}
  async getPorts() { return this.ports.map(as); }
  async choose(all: boolean) {
    this.choosers.push(all); this.chooserAt.push(Date.now());
    if (this.gate) await this.gate;
    if (!this.chosen) throw new DOMException('No port selected by the user.', 'NotFoundError');
    return as(this.chosen);
  }
  addEventListener(t: string, f: Fn) { if (!this.l.has(t)) this.l.set(t, new Set()); this.l.get(t)!.add(f); }
  removeEventListener(t: string, f: Fn) { this.l.get(t)?.delete(f); }
  emit(t: string, p: ChromePort) { for (const f of [...(this.l.get(t) ?? [])]) f({ target: as(p) } as unknown as Event); }
  plug(p: ChromePort) { this.ports.push(p); this.emit('connect', p); }
  unplug(p: ChromePort) { this.ports = this.ports.filter((x) => x !== p); p.lose(); this.emit('disconnect', p); }
}

// Web Locks shared by tabs, each request an IPC.
export class Locks {
  held: { name: string }[] = [];
  private wait: { name: string; run: () => void }[] = [];
  request(name: string, opts: { signal?: AbortSignal; ifAvailable?: boolean }, cb: (l: unknown) => unknown): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const run = () => {
        const h = { name };
        this.held.push(h);
        resolve(Promise.resolve(cb(h)).finally(() => {
          this.held = this.held.filter((x) => x !== h);
          const i = this.wait.findIndex((w) => w.name === name);
          if (i >= 0) this.wait.splice(i, 1)[0].run();
        }));
      };
      setTimeout(() => {
        if (opts.signal?.aborted) return reject(new DOMException('aborted', 'AbortError'));
        if (!this.held.some((h) => h.name === name)) return run();
        if (opts.ifAvailable) return resolve(Promise.resolve(cb(null)));
        const w = { name, run };
        this.wait.push(w);
        opts.signal?.addEventListener('abort', () => {
          if (!this.wait.includes(w)) return;
          this.wait = this.wait.filter((x) => x !== w);
          reject(new DOMException('aborted', 'AbortError'));
        });
      }, L.lock < 0 ? L.ms : L.lock);
    });
  }
  async query() { await ipc(); return { held: [...this.held] }; }
}
