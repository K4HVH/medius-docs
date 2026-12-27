// The box list over ports that take time to open and close, and refuse a second open or close meanwhile.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot, createSignal } from 'solid-js';
import { type Boxes, type BoxesDeps, NEW_BOX, RETRY_MS, createBoxes } from '../../src/app/pages/dashboard/boxes';
import { SHOW_MS } from '../../src/app/pages/dashboard/session';
import { createBoxStore } from '../../src/app/pages/dashboard/store';
import { ChromePort, Dev, L, Locks, Serial } from './chrome-port';

const roots: (() => void)[] = [];
const [flashing] = createSignal(false);
const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const dev = (n: number, name: string, proto?: number) => new Dev([1, 2, 3, 4, 5, n], name, proto);
const store = (...held: Dev[]) => {
  const s = createBoxStore(null);
  for (const d of held) s.hold(d.key, d.name);
  if (held[0]) s.setSelected(held[0].key);
  return s;
};
const mount = (serial: Serial, saved = store(), locks = new Locks()): Boxes =>
  createRoot((dispose) => {
    roots.push(dispose);
    const deps = { serial, store: saved, supported: true, secure: true, nativeFlashing: flashing, locks, choose: (all: boolean) => serial.choose(all) };
    const b = createBoxes(deps as unknown as BoxesDeps);
    b.start();
    return b;
  });
const session = (b: Boxes, d: Dev) => b.entries().find((e) => e.key === d.key)!.session;
const busy = { kind: 'busy', ids: '1a86:55d3' };

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(L, { ms: 3, lateClose: 0, lock: -1 });
  // The real one takes real time, which these tests' clock doesn't wait for.
  vi.spyOn(crypto.subtle, 'digest').mockResolvedValue(new ArrayBuffer(32));
});
afterEach(() => {
  vi.restoreAllMocks();
  while (roots.length) roots.pop()!();
  vi.useRealTimers();
});

describe('box list, with ports that take time', () => {
  it('a remembered box connects over one open, whether it was there at the start or plugged in later', async () => {
    for (const ms of [1, 3, 10])
      for (const lock of [0, 5, 40])
        for (const later of [false, true]) {
          Object.assign(L, { ms, lock, lateClose: 50 });
          const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
          p.dev = a;
          const serial = new Serial(later ? [] : [p]);
          const b = mount(serial, store(a));
          await run(200);
          if (later) serial.plug(p);
          await run(200);
          expect([ms, lock, later, session(b, a).status(), p.opens]).toEqual([ms, lock, later, 'connected', 1]);
          roots.pop()!();
          await run(100);
        }
  });

  it('a box unplugged while connected is back within 0.2 s of its replug, with its log', async () => {
    const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
    p.dev = a;
    const serial = new Serial([p]);
    const b = mount(serial, store(a));
    await run(500);
    p.push(8, 0, [1, 0, 0, 0, 0, 0x68, 0x69]);
    await run(SHOW_MS);
    expect(session(b, a).deviceLog()).toHaveLength(1);
    serial.unplug(p);
    await run(3000);
    expect(session(b, a).status()).toBe('lost');
    serial.plug(new ChromePort(a));
    await run(200);
    expect(session(b, a).status()).toBe('connected');
    expect(session(b, a).deviceLog()).toHaveLength(1);
  });

  it('a box unplugged while another tab still has its claim is not connected with no port', async () => {
    const [a, p, locks] = [dev(1, 'Desk'), new ChromePort(null), new Locks()];
    p.dev = a;
    let free = () => {};
    void locks.request(`medius-box:${a.key}`, {}, () => new Promise<void>((r) => (free = r)));
    await run(10);
    const serial = new Serial([p]);
    const b = mount(serial, store(a), locks);
    await run(500);
    expect(session(b, a).status()).toBe('connecting');
    serial.unplug(p);
    await run(100);
    free();
    await run(100);
    expect([session(b, a).status(), session(b, a).present()]).toEqual(['disconnected', false]);
    expect(locks.held).toEqual([]);
  });

  it('a box plugged in behind the open chooser connects once the chooser is cancelled', async () => {
    const a = dev(1, 'Desk');
    const serial = new Serial([]);
    const b = mount(serial, store(a));
    await run(100);
    let cancel = () => {};
    serial.gate = new Promise((r) => (cancel = r));
    void b.scope().connect();
    await run(100);
    serial.plug(new ChromePort(a));
    await run(500);
    cancel();
    await run(500);
    expect(session(b, a).status()).toBe('connected');
  });

  it("Connect reaches the chooser past another port that won't open, in time for the click", async () => {
    const [a, other] = [dev(1, 'Desk'), dev(9, 'Other')];
    other.heldBy = 'a program';
    for (const saved of [store(a), store()]) {
      const serial = new Serial([new ChromePort(other)]);
      const b = mount(serial, saved);
      await run(5000);
      serial.chosen = new ChromePort(a);
      const at = Date.now();
      void b.scope().connect();
      await run(5000);
      expect(serial.chooserAt.map((t) => t - at <= RETRY_MS)).toEqual([true]);
      expect(session(b, a).status()).toBe('connected');
      roots.pop()!();
      await run(100);
    }
  });

  it('a silent port that opens late leaves the chooser its 5 s', async () => {
    const [a, other] = [dev(1, 'Desk'), dev(9, 'Other')];
    other.heldBy = 'a program';
    other.answers = false;
    const serial = new Serial([new ChromePort(other)]);
    const b = mount(serial, store(a));
    await run(5000);
    const at = Date.now();
    void b.scope().connect();
    await run(1700);
    other.heldBy = null;
    await run(5000);
    expect(serial.chooserAt.map((t) => t - at)).toEqual([RETRY_MS]);
  });

  it('Connect on one box never connects another', async () => {
    const [a, other] = [dev(1, 'Desk'), dev(2, 'Other')];
    other.heldBy = 'a program';
    const saved = store(a);
    const serial = new Serial([new ChromePort(other)]);
    const b = mount(serial, saved);
    await run(5000);
    other.heldBy = null;
    void b.scope().connect();
    await run(5000);
    expect(b.selected()?.key).toBe(a.key);
    expect(session(b, other).status()).toBe('disconnected');
    expect(saved.held().map((h) => h.mac)).toEqual([a.key]);
    expect(serial.choosers).toEqual([false]);
  });

  it("a port that isn't USB gives no other box a reason, and never holds up its chooser", async () => {
    const [a, port] = [dev(1, 'Desk'), dev(7, 'Virtual')];
    port.heldBy = 'nothing answers here';
    const serial = new Serial([]);
    const b = mount(serial, store(a));
    await run(100);
    serial.chosen = new ChromePort(port, {});
    void b.scope().connect(true);
    await run(5000);
    // The card that asked says so, and stays.
    expect(b.selected()?.key).toBe(a.key);
    expect(session(b, a).verdict()).toEqual({ kind: 'busy', ids: null });
    serial.chosen = new ChromePort(a);
    void b.scope().connect();
    await run(100);
    expect(session(b, a).status()).toBe('connected');
  });

  it('the stored box keeps the page while its port is tried, with another box ready', async () => {
    const [a, other] = [dev(1, 'Desk'), dev(2, 'Other')];
    a.heldBy = 'a program';
    const b = mount(new Serial([new ChromePort(a), new ChromePort(other)]), store(a, other));
    const shown = new Set<string | undefined>();
    for (let t = 0; t < 4000; t += 10) {
      await run(10);
      shown.add(b.selected()?.key);
    }
    expect([...shown]).toEqual([a.key]);
    expect(session(b, a).verdict()).toEqual(busy);
    expect(session(b, other).status()).toBe('connected');
  });

  it('a remembered box reads as checking until every port has been tried', async () => {
    const [a, other] = [dev(1, 'Desk'), dev(9, 'Other')];
    other.answers = false;
    const b = mount(new Serial([new ChromePort(other)]), store(a));
    await run(100);
    expect([session(b, a).checking(), session(b, a).verdict()]).toEqual([true, null]);
    await run(5000);
    expect([session(b, a).checking(), session(b, a).verdict()]).toEqual([false, { kind: 'silent', ids: '1a86:55d3' }]);
  });

  it('Forget on the only box takes the page back to Set up, after a reload too', async () => {
    const a = dev(1, 'Desk');
    const saved = store(a);
    const b = mount(new Serial([]), saved);
    await run(100);
    expect(b.selectedKind()).toBe('medius');
    await b.scope().forget();
    expect([b.selectedKind(), b.entries().length, saved.selected()]).toEqual(['other', 0, null]);
    const again = mount(new Serial([]), saved);
    await run(100);
    expect(again.selectedKind()).toBe('other');
  });

  it('each box says which tab or program has it', async () => {
    const [a, other, locks] = [dev(1, 'Desk'), dev(2, 'Other'), new Locks()];
    mount(new Serial([new ChromePort(a)]), store(a), locks);
    await run(500);
    other.heldBy = 'a program';
    const b = mount(new Serial([new ChromePort(a), new ChromePort(other)]), store(a, other), locks);
    await run(5000);
    expect(session(b, a).verdict()).toEqual({ kind: 'tab' });
    expect(session(b, other).verdict()).toEqual(busy);
  });

  it('a box another tab has keeps its row when it is unplugged', async () => {
    const [a, locks, p] = [dev(1, 'Desk'), new Locks(), new ChromePort(null)];
    p.dev = a;
    void locks.request(`medius-box:${a.key}`, {}, () => new Promise<void>(() => {}));
    await run(10);
    const serial = new Serial([p]);
    const b = mount(serial, store(a), locks);
    await run(5000);
    expect(session(b, a).verdict()).toEqual({ kind: 'tab' });
    serial.unplug(p);
    await run(100);
    expect(b.entries().map((e) => e.key)).toEqual([a.key]);
    expect(session(b, a).present()).toBe(false);
  });

  it("Set up's Connect reports a remembered box connected, not silent", async () => {
    const a = dev(1, 'Desk');
    const serial = new Serial([]);
    const b = mount(serial, store(a));
    await run(100);
    b.select(NEW_BOX);
    serial.chosen = new ChromePort(a);
    let got: unknown;
    void b.add().then((r) => (got = r.ok && r.entry.session.status()));
    await run(500);
    expect(got).toBe('connected');
  });

  it("a box installed again connects at Set up's last step without the chooser", async () => {
    const a = dev(1, 'Desk');
    const serial = new Serial([]);
    const b = mount(serial, store(a));
    await run(100);
    b.select(NEW_BOX);
    const before = b.snapshot();
    serial.plug(new ChromePort(a));
    await run(20);
    let got: unknown = 'pending';
    void b.connectNew(before).then((v) => (got = v));
    await run(1000);
    expect([got, session(b, a).status(), serial.choosers]).toEqual([null, 'connected', []]);
  });

  it('leaves no port open and no claim held, whenever the page goes', async () => {
    for (let t = 0; t <= 60; t += 3) {
      const [a, p, locks] = [dev(1, 'Desk'), new ChromePort(null), new Locks()];
      p.dev = a;
      mount(new Serial([p]), store(a), locks);
      await run(t);
      roots.pop()!();
      await run(5000);
      expect([t, p.bound, locks.held.length]).toEqual([t, false, 0]);
    }
  });

  it.each([true, false])('Disconnect in one tab leaves the box free in the other (storage event: %s)', async (told) => {
    const [a, locks] = [dev(1, 'Desk'), new Locks()];
    const m = new Map<string, string>();
    const storage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
    const first = createBoxStore(storage);
    first.hold(a.key, a.name);
    first.setSelected(a.key);
    const t1 = mount(new Serial([new ChromePort(a)]), first, locks);
    await run(500);
    const t2 = mount(new Serial([new ChromePort(a)]), createBoxStore(storage), locks);
    await run(4000);
    expect(session(t2, a).verdict()).toEqual({ kind: 'tab' });
    void session(t1, a).disconnect();
    if (told) window.dispatchEvent(new StorageEvent('storage', { key: null }));
    await run(100);
    window.dispatchEvent(new Event('focus'));
    await run(4000);
    expect([told, t2.scope().status(), a.heldBy, locks.held]).toEqual([told, 'disconnected', null, []]);
    if (told) expect(t2.entries().filter((e) => e.session.held())).toEqual([]);
  });

  it('a driver that never finishes a write or an open gets a reason, and the buttons back', async () => {
    for (const hang of ['writeHangs', 'openHangs'] as const) {
      const a = dev(1, 'Desk');
      a[hang] = true;
      const b = mount(new Serial([new ChromePort(a)]), store(a));
      await run(12_000);
      expect([hang, session(b, a).verdict(), session(b, a).checking()]).toEqual([hang, { kind: 'stuck', ids: '1a86:55d3' }, false]);
      const [x, other] = [dev(1, 'Desk'), dev(9, 'Other')];
      other[hang] = true;
      const c = mount(new Serial([new ChromePort(other)]), store(x));
      await run(12_000);
      expect([hang, session(c, x).status(), session(c, x).checking()]).toEqual([hang, 'disconnected', false]);
    }
  });

  it('Show all ports connects the port the card already has', async () => {
    for (const loader of [true, false]) {
      const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
      p.dev = a;
      const serial = new Serial([p]);
      const b = mount(serial, store(a));
      await run(500);
      void session(b, a).disconnect();
      await run(200);
      if (loader) {
        a.heldBy = 'loader';
        void session(b, a).connect();
        await run(4000);
        expect(session(b, a).verdict()).toEqual(busy);
        a.heldBy = null;
      }
      serial.chosen = p;
      void session(b, a).connect(true);
      await run(1000);
      expect([loader, session(b, a).status(), session(b, a).verdict()]).toEqual([loader, 'connected', null]);
    }
  });

  it('a remembered box with no power reads as silent, and connects once it has some', async () => {
    const a = dev(1, 'Desk');
    a.answers = false;
    const b = mount(new Serial([new ChromePort(a)]), store(a));
    await run(8000);
    expect(session(b, a).verdict()).toEqual({ kind: 'silent', ids: '1a86:55d3' });
    a.answers = true;
    window.dispatchEvent(new Event('focus'));
    await run(1000);
    expect(session(b, a).status()).toBe('connected');
  });

  it('an update is verified over the port the box comes back on', async () => {
    for (const away of [800, 3000]) {
      const a = dev(1, 'Desk');
      let p = new ChromePort(a);
      const serial = new Serial([p]);
      const b = mount(serial, store(a));
      await run(500);
      a.onActivate = () =>
        void setTimeout(() => {
          a.answers = false;
          serial.unplug(p);
          setTimeout(() => {
            Object.assign(a, { answers: true, slot: 1, fw: [3, 7, 0] });
            p = new ChromePort(a);
            serial.plug(p);
          }, away);
        }, 60);
      let out: unknown;
      void session(b, a).updateOverControl({ device: new Uint8Array(20_000).fill(0xe9) }, 'update').then((r) => (out = r));
      for (let i = 0; i < 200; i++) await run(100);
      expect([away, out, session(b, a).status(), session(b, a).version()?.fwMinor]).toEqual([away, 'verified', 'connected', 7]);
    }
  });

  it('a lost box says a program took its port', async () => {
    const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
    p.dev = a;
    const serial = new Serial([p]);
    const b = mount(serial, store(a));
    await run(500);
    serial.unplug(p);
    await run(1000);
    expect(session(b, a).verdict()).toBeNull();
    a.heldBy = 'loader';
    serial.plug(new ChromePort(a));
    await run(5000);
    expect([session(b, a).status(), session(b, a).verdict()]).toEqual(['lost', busy]);
  });

  it('a box replugged while its claim waits connects once the claim is free', async () => {
    const [a, p, locks] = [dev(1, 'Desk'), new ChromePort(null), new Locks()];
    p.dev = a;
    let free = () => {};
    void locks.request(`medius-box:${a.key}`, {}, () => new Promise<void>((r) => (free = r)));
    await run(10);
    const serial = new Serial([p]);
    const b = mount(serial, store(a), locks);
    await run(300);
    serial.unplug(p);
    await run(300);
    serial.plug(new ChromePort(a));
    await run(500);
    free();
    await run(3000);
    expect([session(b, a).status(), locks.held.length]).toEqual(['connected', 1]);
  });

  it('the reason for a shut port follows the other tab out', async () => {
    const [a, locks] = [dev(1, 'Desk'), new Locks()];
    mount(new Serial([new ChromePort(a)]), store(a), locks);
    await run(500);
    const p = new ChromePort(a);
    const b = mount(new Serial([p]), store(a), locks);
    await run(4000);
    expect(session(b, a).verdict()).toEqual({ kind: 'tab' });
    roots.shift()!();
    await run(500);
    p.open = async () => {
      throw new DOMException('already open', 'InvalidStateError');
    };
    window.dispatchEvent(new Event('focus'));
    await run(6000);
    expect(session(b, a).verdict()).toEqual({ kind: 'stuck', ids: '1a86:55d3' });
  });

  it('a new port heard of before the old one goes brings the box back', async () => {
    const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
    p.dev = a;
    const serial = new Serial([p]);
    const b = mount(serial, store(a));
    await run(500);
    p.lose();
    serial.plug(new ChromePort(a));
    await run(300);
    serial.emit('disconnect', p);
    await run(5000);
    expect([session(b, a).status(), b.entries().map((e) => e.key)]).toEqual(['connected', [a.key]]);
  });

  it('a box replugged as the page opens has one row', async () => {
    const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
    p.dev = a;
    const serial = new Serial([p]);
    const b = mount(serial, store(a));
    serial.unplug(p);
    serial.plug(new ChromePort(a));
    await run(1000);
    expect([session(b, a).status(), b.entries().map((e) => e.key)]).toEqual(['connected', [a.key]]);
  });

  it('an update cut off partway leaves the port and the claim free', async () => {
    const [a, p, locks] = [dev(1, 'Desk'), new ChromePort(null), new Locks()];
    p.dev = a;
    const b = mount(new Serial([p]), store(a), locks);
    await run(500);
    let out: unknown;
    void session(b, a).updateOverControl({ device: new Uint8Array(20_000).fill(0xe9) }, 'update').then((r) => (out = r));
    await run(20);
    a.answers = false;
    for (let i = 0; i < 300; i++) await run(100);
    expect([out, session(b, a).status(), a.heldBy, locks.held]).toEqual(['failed', 'error', null, []]);
    a.answers = true;
    void session(b, a).connect();
    await run(500);
    expect([session(b, a).status(), session(b, a).error(), locks.held.length]).toEqual(['connected', null, 1]);
  });

  it('Retry on a lost box, with the chooser cancelled, frees its claim', async () => {
    const [a, p, locks] = [dev(1, 'Desk'), new ChromePort(null), new Locks()];
    p.dev = a;
    const serial = new Serial([p]);
    const b = mount(serial, store(a), locks);
    await run(500);
    serial.unplug(p);
    await run(1000);
    expect([session(b, a).status(), locks.held.length]).toEqual(['lost', 1]);
    void session(b, a).connect();
    await run(1000);
    expect([session(b, a).status(), locks.held]).toEqual(['disconnected', []]);
  });

  it('a remembered box that went silent is tried again when the page is looked at', async () => {
    const [a, p] = [dev(1, 'Desk'), new ChromePort(null)];
    p.dev = a;
    const b = mount(new Serial([p]), store(a));
    await run(500);
    a.answers = false;
    void session(b, a).updateOverControl({ device: new Uint8Array(100) }, 'update');
    await run(10_000);
    void session(b, a).connect();
    await run(10_000);
    expect(session(b, a).verdict()).toEqual({ kind: 'silent', ids: '1a86:55d3' });
    a.answers = true;
    window.dispatchEvent(new Event('focus'));
    await run(1000);
    expect(session(b, a).status()).toBe('connected');
  });
});
