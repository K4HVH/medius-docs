/// <reference types="w3c-web-serial" />
import { type Accessor, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import type { Version } from '../../../dashboard/protocol';
import {
  CH343_PID,
  type ConnectVerdict,
  type OpenLink,
  type Probe,
  type SerialLink,
  type SerialLinkEvents,
  WCH_VID,
  classifyConnectError,
  isShut,
  probeFromError,
  probePort,
  requestMediusPort,
  usbIds,
} from '../../../dashboard/serial';
import type { StatsSink } from '../../../dashboard/stats';
import { type BoxSession, type SessionControl, boxId, createBoxSession } from './session';
import { type BoxIcon, type BoxStore, type HeldBox, NEW_BOX, STORE_KEY } from './store';

export { NEW_BOX } from './store';

export interface BoxEntry {
  readonly key: string;
  session: BoxSession;
}

interface Entry extends BoxEntry {
  setKey: (key: string) => void;
  ctl: SessionControl;
}

export type AddResult = { ok: true; entry: BoxEntry } | { ok: false; verdict: ConnectVerdict };

export interface Snapshot {
  answering: ReadonlySet<string>;
  all: ReadonlySet<string>;
}

export interface Boxes {
  supported: boolean;
  secure: boolean;
  start: () => void;
  entries: Accessor<BoxEntry[]>;
  selected: Accessor<BoxEntry | null>;
  // Which dashboard pages the selection gets: 'medius' for a Medius box's (Device, Control, Update), 'other' for
  // Set up; null while a port this browser knows is still being checked and may be the box.
  selectedKind: Accessor<'medius' | 'other' | null>;
  // The selected session, else a blank one whose Connect opens the chooser.
  scope: Accessor<BoxSession>;
  select: (key: string) => void;
  // `all` opens the chooser with no USB ID filter.
  add: (all?: boolean) => Promise<AddResult>;
  // A port the page already took from the chooser, added as `add` adds the one it picks.
  addPort: (port: SerialPort) => Promise<AddResult>;
  rescan: () => Promise<void>;
  snapshot: () => Snapshot;
  connectNew: (before: Snapshot, all?: boolean) => Promise<ConnectVerdict | null>;
  anyUpdating: Accessor<boolean>;
  icon: (key: string) => BoxIcon;
  setIcon: (key: string, icon: BoxIcon) => void;
}

export interface SerialLike {
  getPorts(): Promise<SerialPort[]>;
  addEventListener(type: 'connect' | 'disconnect', fn: (ev: Event) => void): void;
  removeEventListener(type: 'connect' | 'disconnect', fn: (ev: Event) => void): void;
}

export interface LocksLike {
  request(name: string, opts: { signal: AbortSignal }, cb: (lock: unknown) => unknown): Promise<unknown>;
  query(): Promise<{ held?: { name?: string }[] }>;
}

export interface BoxesDeps {
  serial: SerialLike | null;
  store: BoxStore;
  supported: boolean;
  secure: boolean;
  nativeFlashing: Accessor<boolean>;
  locks?: LocksLike;
  probe?: (port: SerialPort, keep: (open: OpenLink) => boolean) => Promise<Probe>;
  makeLink?: (port: SerialPort, events: SerialLinkEvents) => SerialLink;
  choose?: (all: boolean) => Promise<SerialPort>;
  stats?: StatsSink;
}

const isControlPort = (p: SerialPort) => {
  const i = p.getInfo();
  return i.usbVendorId === WCH_VID && i.usbProductId === CH343_PID;
};

const isPortKey = (key: string) => key.startsWith('port:');

const versionOf = (p: Probe | null): Version | null => (p && 'version' in p ? p.version : null);

// Connected, or answered a probe on any protocol this page can reach, a newer one included.
const answers = (s: BoxSession): boolean => {
  if (s.status() === 'connected') return true;
  const p = s.probe();
  return s.status() === 'disconnected' && p?.kind === 'box';
};

const REPLUG_TRIES = 4;
const REPLUG_FIRST_MS = 1000;
const LOCK = 'medius-box:';
// A tab that was just reloaded or closed gives up its boxes a moment later.
export const CLAIM_WAIT_MS = 2000;
// Chrome opens the chooser only within 5 s of the click.
export const RETRY_MS = 2500;

// Call inside a reactive owner; its cleanup releases every port.
export function createBoxes(deps: BoxesDeps): Boxes {
  const probeFn = deps.probe ?? ((p: SerialPort, keep: (open: OpenLink) => boolean) => probePort(p, deps.makeLink, keep));
  const choose = deps.choose ?? ((all: boolean) => requestMediusPort(all));
  const [entries, setEntries] = createSignal<Entry[]>([]);
  const [selKey, setSelKey] = createSignal<string | null>(deps.store.selected());
  const [icons, setIcons] = createSignal(deps.store.icons());
  const portKeys = new Map<SerialPort, string>();
  const present = new Set<SerialPort>();
  const probing = new Map<SerialPort, Promise<void>>();
  const chains = new Map<SerialPort, Promise<unknown>>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  // Set once the ports this browser may use are listed at start; until then the kind is unknown (null).
  const [scanned, setScanned] = createSignal(false);
  // Set once each of those ports has had its first check.
  const [checked, setChecked] = createSignal(false);
  let counter = 0;
  let started = false;
  let disposed = false;

  const byKey = (k: string) => entries().find((e) => e.key === k);
  // A port that may be a remembered box's is being checked.
  const checking = () =>
    !deps.nativeFlashing() &&
    (!checked() || entries().some((e) => isPortKey(e.key) && e.session.present() && !e.session.probe()));
  const byPort = (p: SerialPort) => {
    const k = portKeys.get(p);
    return k === undefined ? undefined : byKey(k);
  };
  const bySession = (s: BoxSession) => entries().find((e) => e.session === s);
  const busyWith = (e: Entry) => e.session.status() !== 'disconnected' || e.session.identifying();
  const remembered = (mac: string) => deps.store.held().some((h) => h.mac === mac);
  const setIcon = (key: string, icon: BoxIcon) => {
    deps.store.setIcon(key, icon);
    setIcons(deps.store.icons());
  };

  // One open per port at a time.
  const exclusive = <T,>(port: SerialPort, fn: () => Promise<T>): Promise<T> => {
    const run = (chains.get(port) ?? Promise.resolve()).then(fn);
    const tail = run.catch(() => undefined);
    chains.set(port, tail);
    void tail.then(() => {
      if (chains.get(port) === tail) chains.delete(port);
    });
    return run;
  };

  const claims = new Set<string>();
  const claim = (mac: string): Promise<(() => void) | null> => {
    const locks = deps.locks;
    if (!locks) return Promise.resolve(() => {});
    const late = new AbortController();
    const t = setTimeout(() => late.abort(), CLAIM_WAIT_MS);
    return new Promise((resolve) => {
      locks
        .request(LOCK + mac, { signal: late.signal }, () => {
          clearTimeout(t);
          claims.add(mac);
          return new Promise<void>((release) =>
            resolve(() => {
              claims.delete(mac);
              release();
            }),
          );
        })
        .catch(() => resolve(null));
    });
  };
  const [elsewhere, setElsewhere] = createSignal<ReadonlySet<string>>(new Set());
  // Whether other tabs' boxes account for every port this page can't open. Their locks name boxes, not ports.
  const inOtherTabs = async (): Promise<boolean> => {
    const { held = [] } = (await deps.locks?.query().catch(() => null)) ?? {};
    const macs = held.map((l) => l.name ?? '').filter((n) => n.startsWith(LOCK)).map((n) => n.slice(LOCK.length));
    const theirs = new Set(macs.filter((m) => !claims.has(m)));
    setElsewhere(theirs);
    const free = [...present].map(byPort).filter((e) => !e || !busyWith(e));
    return theirs.size > 0 && theirs.size >= free.length;
  };

  const choosing = (key: string) => {
    setSelKey(key);
    if (!isPortKey(key) && key !== NEW_BOX) deps.store.setSelected(key);
  };

  const remove = (e: Entry) => {
    setEntries((list) => list.filter((x) => x !== e));
    for (const [p, k] of portKeys) if (k === e.key) portKeys.delete(p);
    e.ctl.dispose();
  };

  // In place: the list's row, and its focus, belong to this object.
  const rekey = (e: Entry, key: string) => {
    for (const [p, k] of portKeys) if (k === e.key) portKeys.set(p, key);
    const wasSelected = selKey() === e.key;
    e.setKey(key);
    if (wasSelected) choosing(key);
  };

  const absorb = (e: Entry, into: Entry) => {
    const wasSelected = selKey() === e.key;
    remove(e);
    if (wasSelected) choosing(into.key);
  };

  // False when the port belongs to another entry: the one owning the box that answered on it.
  const seen = (s: BoxSession, port: SerialPort, pr: Probe): boolean => {
    const self = bySession(s);
    const mac = boxId(versionOf(pr));
    if (!self || !mac || self.key === mac) return !!self;
    const known = self.ctl.mac();
    if (known !== null && known !== mac) {
      portKeys.delete(port);
      queueMicrotask(() => void place(port, pr));
      return false;
    }
    const other = byKey(mac);
    if (other) {
      const op = other.ctl.port();
      // Same MAC on two ports: keep the first.
      if (op && op !== port) return false;
      const wasSelected = selKey() === other.key;
      remove(other);
      rekey(self, mac);
      if (wasSelected) choosing(mac);
    } else rekey(self, mac);
    portKeys.set(port, mac);
    return true;
  };

  const make = (key: string, port: SerialPort | null, probe: Probe | null, held?: HeldBox): Entry => {
    let api: BoxSession;
    const made = createBoxSession(
      { port, probe, held },
      {
        supported: deps.supported,
        secure: deps.secure,
        nativeFlashing: deps.nativeFlashing,
        makeLink: deps.makeLink,
        exclusive,
        claim,
        acquire: (all) => acquire(all, bySession(api)),
        checking,
        seen: (p, pr) => seen(api, p, pr),
        held: (mac, name) => deps.store.hold(mac, name),
        released: (mac) => {
          deps.store.release(mac);
          const e = bySession(api);
          if (e && !e.ctl.port()) remove(e);
        },
        forgotten: (mac) => {
          setIcon(mac, 'box');
          if (deps.store.selected() === mac) deps.store.setSelected(null);
          if (selKey() === mac) setSelKey(null);
        },
        report: deps.stats,
      },
    );
    api = made.api;
    const [k, setKey] = createSignal(key);
    return {
      get key() {
        return k();
      },
      setKey,
      session: made.api,
      ctl: made.ctl,
    };
  };

  const listPort = (port: SerialPort): Entry => {
    const known = byPort(port);
    if (known) return known;
    const key = `port:${++counter}`;
    const e = make(key, port, null);
    portKeys.set(port, key);
    setEntries((list) => [...list, e]);
    return e;
  };

  const place = async (port: SerialPort, pr: Probe, opened: OpenLink | null = null): Promise<void> => {
    const e = settle(port, pr);
    const status = e?.session.status();
    const takes = status === 'lost' || ((status === 'disconnected' || status === 'error') && remembered(e!.key));
    if (!e || pr.kind !== 'box' || !takes) {
      // Awaited: the port's next open waits its turn behind this.
      await opened?.link.close().catch(() => undefined);
    } else if (opened) void e.ctl.adopt(opened);
    else void e.session.connect();
  };

  // The entry the port now belongs to, or null.
  const settle = (port: SerialPort, pr: Probe): Entry | null => {
    if (disposed || !present.has(port)) return null;
    const mac = boxId(versionOf(pr));
    let e = byPort(port);
    if (!mac) {
      e ??= listPort(port);
      e.ctl.setProbe(pr);
      return e;
    }
    if (e && e.key !== mac && e.ctl.mac() !== null) {
      e.ctl.setPort(null);
      portKeys.delete(port);
      if (!e.session.held()) remove(e);
      e = undefined;
    }
    const owner = byKey(mac);
    if (owner && owner !== e) {
      const op = owner.ctl.port();
      if (op && op !== port && present.has(op)) {
        if (e) remove(e);
        return null;
      }
      if (e) absorb(e, owner);
      e = owner;
      e.ctl.setPort(port);
      portKeys.set(port, mac);
    } else if (e) {
      if (e.key !== mac) rekey(e, mac);
    } else {
      e = make(mac, port, null);
      portKeys.set(port, mac);
      setEntries((list) => [...list, e!]);
    }
    e.ctl.setProbe(pr);
    return e;
  };

  const probe = (port: SerialPort): Promise<void> => {
    if (deps.nativeFlashing()) return Promise.resolve();
    const running = probing.get(port);
    if (running) return running;
    const run = exclusive(port, async () => {
      // A session may have taken the port while this waited its turn.
      const e = byPort(port);
      if (e && busyWith(e)) return;
      let pr: Probe;
      let opened: OpenLink | null = null;
      // A remembered box connects over the probe's link: a port reopened the moment it closed can be refused.
      const keep = (o: OpenLink) => {
        const mac = boxId(o.version);
        if (disposed || !mac || !(remembered(mac) || byKey(mac)?.session.status() === 'lost')) return false;
        opened = o;
        return true;
      };
      try {
        pr = await probeFn(port, keep);
      } catch (err) {
        pr = probeFromError(err);
      }
      if (isShut(pr) && (await inOtherTabs()) && pr.kind === 'busy') pr = { kind: 'tab' };
      await place(port, pr, opened);
    }).finally(() => probing.delete(port));
    probing.set(port, run);
    return run;
  };

  const heldWithoutPort = () => entries().some((e) => e.session.held() && !e.ctl.port());

  // A held box replugged while it boots is silent at first.
  const retryNew = (port: SerialPort, left = REPLUG_TRIES, wait = REPLUG_FIRST_MS) => {
    const t = setTimeout(() => {
      timers.delete(t);
      const e = byPort(port);
      if (disposed || !present.has(port) || !e || e.ctl.mac() !== null || !heldWithoutPort()) return;
      void probe(port).then(() => {
        if (left > 1) retryNew(port, left - 1, wait * 2);
      });
    }, wait);
    timers.add(t);
  };

  const open = async (s: BoxSession) => {
    if (deps.nativeFlashing()) return;
    const e = bySession(s);
    const p = e?.ctl.port();
    if (!e || !p || s.status() !== 'disconnected') return;
    await probing.get(p);
    if (s.probe()?.kind !== 'box') await probe(p);
    await e.ctl.settled();
    if (s.probe()?.kind === 'box') await s.connect();
  };

  const select = (key: string) => choosing(key);

  // `stay` leaves the selection where it is unless the port turns out to be a box.
  const add = async (all = false, stay = false): Promise<AddResult> => {
    if (!deps.serial) return { ok: false, verdict: { kind: 'unsupported' } };
    if (deps.nativeFlashing()) return { ok: false, verdict: { kind: 'flashing' } };
    let port: SerialPort;
    try {
      port = await choose(all);
    } catch (err) {
      return { ok: false, verdict: classifyConnectError(err) };
    }
    return addPort(port, stay);
  };

  const addPort = async (port: SerialPort, stay = false): Promise<AddResult> => {
    if (deps.nativeFlashing()) return { ok: false, verdict: { kind: 'flashing' } };
    present.add(port);
    listPort(port);
    await probe(port);
    // The probe may have merged it into a remembered entry.
    const e = byPort(port);
    if (!e) return { ok: false, verdict: { kind: 'other', message: 'The port went away' } };
    const box = e.session.probe()?.kind === 'box';
    if (box || !stay) choosing(e.key);
    await e.ctl.settled();
    // The probe just ran, so a port with no box keeps that verdict instead of waiting through a second check.
    if (box) await open(e.session);
    return { ok: true, entry: e };
  };

  // Connect on a card with no port: a port that wouldn't open is tried again, then the chooser is shown.
  const acquire = async (all: boolean, self?: Entry): Promise<ConnectVerdict | null | 'mine'> => {
    const missing = !!self && !self.ctl.port();
    const again = entries().flatMap((e) => {
      const p = isPortKey(e.key) ? e.ctl.port() : null;
      return p && usbIds(p) !== null && (isShut(e.session.probe()) || probing.has(p)) ? [p] : [];
    });
    if (!all && !deps.nativeFlashing() && again.length) {
      await Promise.race([Promise.all(again.map(probe)), new Promise((r) => setTimeout(r, RETRY_MS))]);
      if (missing && self.ctl.port()) return 'mine';
      const got = (kinds: Probe['kind'][]) => again.map(byPort).find((e) => kinds.includes(e?.session.probe()?.kind ?? 'other'));
      const found = self ? undefined : got(['box']);
      if (found) {
        choosing(found.key);
        await found.ctl.settled();
        await open(found.session);
        return found.session.verdict();
      }
      const reason = self ? undefined : got(['old-firmware', 'unreadable']);
      if (reason) return reason.session.verdict();
    }
    const r = await add(all, true);
    if (!r.ok) return r.verdict;
    return r.entry === self ? 'mine' : r.entry.session.verdict();
  };

  const rescan = async () => {
    await Promise.all([...present].map((p) => probe(p)));
  };

  const snapshot = (): Snapshot => ({
    answering: new Set(entries().filter((e) => answers(e.session)).map((e) => e.key)),
    all: new Set(entries().map((e) => e.key)),
  });

  const connectNew = async (before: Snapshot, all = false): Promise<ConnectVerdict | null> => {
    await rescan();
    const now = (e: Entry) => answers(e.session) || e.session.status() === 'connecting';
    const fresh = entries().find((e) => !before.answering.has(e.key) && now(e));
    if (fresh) {
      choosing(fresh.key);
      await fresh.ctl.settled();
      await open(fresh.session);
      return fresh.session.status() === 'connected' ? null : fresh.session.verdict();
    }
    // A single port that appeared during the install is the box installed, whatever it says.
    const appeared = entries().filter((e) => !before.all.has(e.key) && e.session.status() !== 'connected');
    if (appeared.length === 1) {
      const v = appeared[0].session.verdict();
      if (v) {
        choosing(appeared[0].key);
        return v;
      }
    }
    const r = await add(all);
    if (!r.ok) return r.verdict;
    const s = r.entry.session;
    return s.status() === 'connected' ? null : (s.verdict() ?? { kind: 'silent' });
  };

  const selected = createMemo<BoxEntry | null>(() => {
    const list = entries();
    const k = selKey();
    if (k === NEW_BOX) return null;
    const at = k !== null ? list.find((e) => e.key === k) : undefined;
    // The stored box may be on a port still being checked; no other box takes its place meanwhile.
    if (at || (k !== null && !isPortKey(k) && !checked())) return at ?? null;
    return (
      list.find((e) => e.session.held() && e.session.present()) ??
      list.find((e) => e.session.probe()?.kind === 'box') ??
      list.find((e) => !isPortKey(e.key)) ??
      null
    );
  });

  // This browser has connected a Medius box before.
  const known = () => (selKey() !== null && !isPortKey(selKey()!)) || deps.store.held().length > 0;
  const selectedKind = createMemo((): 'medius' | 'other' | null => {
    if (!scanned()) return null;
    const e = selected();
    const checking = (x: BoxEntry) => x.session.present() && !x.session.probe();
    if (!e) {
      if (selKey() === NEW_BOX) return 'other';
      if (entries().some((x) => isPortKey(x.key) && checking(x))) return null;
      return known() ? 'medius' : 'other';
    }
    const p = e.session.probe();
    if (p?.kind === 'old-firmware') return 'other';
    if (!isPortKey(e.key)) return 'medius';
    if (checking(e)) return null;
    return p?.kind === 'box' ? 'medius' : 'other';
  });

  const blank = createBoxSession(
    { port: null },
    {
      supported: deps.supported,
      secure: deps.secure,
      nativeFlashing: deps.nativeFlashing,
      acquire,
    },
  );
  // A remembered box with no port, and the blank card when no box has one, say why a plugged-in port isn't a box
  // yet. Plain silence counts for a remembered box alone: a CH343 that isn't a box is silent too.
  createEffect(() => {
    const ports = entries()
      .filter((e) => isPortKey(e.key))
      .map((e) => e.session.probe());
    const why = ports.filter((p): p is Probe => p?.kind === 'unreadable' || isShut(p));
    const quiet = ports.find((p) => p?.kind === 'silent' && p.ids !== null) ?? null;
    // A port with no USB IDs is no box, and one another tab has open is the box that tab names.
    const mine = why.find((p) => p.kind !== 'tab' && !('ids' in p && p.ids === null)) ?? quiet;
    const theirs = elsewhere();
    const missing = entries().filter((e) => e.session.held() && !e.ctl.port());
    const none = entries().every((e) => !e.ctl.port() || isPortKey(e.key));
    untrack(() => {
      blank.ctl.setProbe(none ? (why[0] ?? null) : null);
      for (const e of missing) e.ctl.setProbe(why.length && theirs.has(e.key) ? { kind: 'tab' } : mine);
    });
  });

  // A port that came during a ROM flash was left unchecked.
  createEffect(on(deps.nativeFlashing, (now, was) => void (was && !now && rescan()), { defer: true }));

  const onConnect = (ev: Event) => {
    const p = ev.target as SerialPort;
    if (!isControlPort(p)) return;
    present.add(p);
    listPort(p);
    void probe(p).then(() => {
      if (byPort(p)?.ctl.mac() === null && heldWithoutPort()) retryNew(p);
    });
  };
  const onDisconnect = (ev: Event) => {
    const p = ev.target as SerialPort;
    present.delete(p);
    const e = byPort(p);
    portKeys.delete(p);
    if (e && e.ctl.port() === p) {
      if (e.session.held() && remembered(e.key)) e.ctl.setPort(null);
      else remove(e);
    }
    // A box replugged on another port that was heard of first.
    for (const q of present) {
      if (portKeys.has(q)) continue;
      listPort(q);
      void probe(q);
    }
  };
  // Shut ports, and silent ones that may be a remembered box: a probe writes to whatever is behind the adapter.
  const onFocus = () => {
    const missing = heldWithoutPort();
    for (const e of entries()) {
      const p = e.ctl.port();
      const pr = e.session.probe();
      if (p && !busyWith(e) && (isShut(pr) || ((missing || e.session.held()) && pr?.kind === 'silent'))) void probe(p);
    }
  };
  const onVisible = () => {
    if (!document.hidden) onFocus();
  };
  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== STORE_KEY && ev.key !== null) return;
    setIcons(deps.store.icons());
    // Disconnected or forgotten in another tab.
    for (const e of entries()) {
      const idle = ['disconnected', 'lost'].includes(e.session.status());
      if (idle && e.session.held() && !remembered(e.key)) void e.session.disconnect();
    }
  };

  const start = () => {
    if (started || disposed) return;
    started = true;
    deps.serial?.addEventListener('connect', onConnect);
    deps.serial?.addEventListener('disconnect', onDisconnect);
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    // Without Web Serial nothing is found or ruled out: the selection's kind stays unknown, and every page stays.
    if (!deps.serial) return;
    setEntries(deps.store.held().map((h) => make(h.mac, null, null, h)));
    void (async () => {
      let ports: SerialPort[] = [];
      try {
        ports = (await deps.serial?.getPorts()) ?? [];
      } catch {
        ports = [];
      }
      if (disposed) return;
      // One unplugged while the list was on its way has had its disconnect event already.
      ports = ports.filter((p) => isControlPort(p) && (p as { connected?: boolean }).connected !== false);
      for (const p of ports) {
        present.add(p);
        listPort(p);
      }
      setScanned(true);
      await Promise.all(ports.map((p) => probe(p)));
      setChecked(true);
    })();
  };

  onCleanup(() => {
    disposed = true;
    for (const t of timers) clearTimeout(t);
    if (started) {
      deps.serial?.removeEventListener('connect', onConnect);
      deps.serial?.removeEventListener('disconnect', onDisconnect);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
    }
    for (const e of entries()) e.ctl.dispose();
    blank.ctl.dispose();
  });

  return {
    supported: deps.supported,
    secure: deps.secure,
    start,
    entries,
    selected,
    selectedKind,
    scope: () => selected()?.session ?? blank.api,
    select,
    add,
    addPort,
    rescan,
    snapshot,
    connectNew,
    anyUpdating: () => entries().some((e) => e.session.status() === 'flashing'),
    icon: (key) => icons()[key] ?? 'box',
    setIcon,
  };
}
