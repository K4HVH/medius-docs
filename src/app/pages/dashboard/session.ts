/// <reference types="w3c-web-serial" />
import { type Accessor, createEffect, createRoot, createSignal, onCleanup, untrack } from 'solid-js';
import {
  type CatchEvent,
  type ChipFirmware,
  type FirmwareInfo,
  type Health,
  type LogLine,
  type Version,
  ImageState,
  LedMode,
  LedTarget,
  LogLevel,
  OTA_TGT_DEVICE,
  OTA_TGT_HOST,
  isCloned,
  macHex,
  versionString,
} from '../../../dashboard/protocol';
import {
  CONFIRM_TIMEOUT_MS,
  type ConnectVerdict,
  OtherTabError,
  type OpenLink,
  type Probe,
  SerialLink,
  type SerialLinkEvents,
  BadProtoVerError,
  attachLink,
  bauds,
  classifyConnectError,
  probeFromError,
  probeVerdict,
  speaksCurrentWire,
} from '../../../dashboard/serial';
import { type FlashProgress, imageVersion } from '../../../dashboard/flash';
import type { FlashSource, StatsReport, StatsSink } from '../../../dashboard/stats';
import { type Poller, createPoller } from './poll';
import { flashErrorText } from './flashText';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'lost' | 'flashing' | 'error';

// A CATCH event and its box sequence number. All three frame types share the sequence, so any gap is a drop.
export interface InputEventEntry {
  seq: number;
  ev: CatchEvent;
}

export interface UpdateRun {
  device: boolean;
  host: boolean;
  // The page that started the run, and the only one that shows its result.
  page: 'update' | 'advanced';
  outcome: 'running' | 'verified' | 'sent' | 'failed';
  // For each chip sent, once verified: whether it decided on the other slot. A revert lands back on the
  // slot it was running, whatever the versions say.
  landed?: { device?: boolean; host?: boolean };
}

export interface BoxSession {
  supported: boolean;
  secure: boolean;
  status: Accessor<ConnectionStatus>;
  version: Accessor<Version | null>;
  // A box on an older protocol connects only to be updated.
  updateOnly: Accessor<boolean>;
  health: Accessor<Health | null>;
  error: Accessor<string | null>;
  // Why the last connect failed; null before any attempt and after a success.
  verdict: Accessor<ConnectVerdict | null>;
  link: Accessor<SerialLink | null>;
  name: Accessor<string | null>;
  present: Accessor<boolean>;
  // A remembered box with no port yet, while a port that may be its own is checked.
  checking: Accessor<boolean>;
  // Connected and not disconnected since; a held box reconnects whenever it is found.
  held: Accessor<boolean>;
  probe: Accessor<Probe | null>;
  connect: (all?: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
  // Disconnect, and drop what this browser keeps about the box.
  forget: () => Promise<void>;
  identify: () => Promise<void>;
  identifying: Accessor<boolean>;
  // Subscribe a card to a readback while mounted; cards share one query per value.
  poll: Poller['subscribe'];
  // True when a readback's layout doesn't decode.
  pollUnreadable: Poller['unreadable'];
  // Re-read now; call after a write.
  refreshPoll: Poller['refresh'];
  // Sends a RESET. `clears` counts them, so a card can tell one from a release the box made unprompted.
  clearAll: () => Promise<void>;
  clears: Accessor<number>;
  updateProgress: Accessor<FlashProgress | null>;
  update: Accessor<UpdateRun | null>;
  clearUpdate: () => void;
  firmwareInfo: Accessor<FirmwareInfo | null>;
  readFirmwareInfo: () => Promise<FirmwareInfo | null>;
  // 'verified' only when the box came back and replied; 'sent' means transfer and activate succeeded
  // but nothing confirmed the running version.
  updateOverControl: (
    images: { device?: Uint8Array; host?: Uint8Array },
    page: UpdateRun['page'],
    source?: FlashSource,
  ) => Promise<'verified' | 'sent' | 'failed'>;
  deviceLog: Accessor<string[]>;
  // Every line ever added, so a view of a log at its cap still knows which lines are new.
  deviceLogAdded: Accessor<number>;
  clearDeviceLog: () => void;
  inputEvents: Accessor<InputEventEntry[]>;
  inputEventsAdded: Accessor<number>;
  clearInputEvents: () => void;
  // A raw catch-stream tap for a consumer that buffers events itself; returns an unsubscribe.
  subscribeEvents: (fn: (ev: CatchEvent, seq: number) => void) => () => void;
}

export interface SessionHooks {
  supported: boolean;
  secure: boolean;
  nativeFlashing: Accessor<boolean>;
  makeLink?: (port: SerialPort, events: SerialLinkEvents) => SerialLink;
  // The chooser, for a session with no port; `all` lists every port, with no USB ID filter.
  // 'mine' when the port is this session's.
  acquire?: (all: boolean) => Promise<ConnectVerdict | null | 'mine'>;
  checking?: () => boolean;
  exclusive?: <T>(port: SerialPort, fn: () => Promise<T>) => Promise<T>;
  // Null while another tab holds the box; call the result to release it.
  claim?: (mac: string) => Promise<(() => void) | null>;
  seen?: (port: SerialPort, probe: Probe) => boolean;
  held?: (mac: string, name: string) => void;
  released?: (mac: string) => void;
  forgotten?: (mac: string) => void;
  report?: StatsSink;
}

export interface SessionControl {
  port: Accessor<SerialPort | null>;
  mac: Accessor<string | null>;
  setPort: (port: SerialPort | null) => void;
  setProbe: (probe: Probe | null) => void;
  attach: () => Promise<Version>;
  // Connects over the link a probe left open.
  adopt: (open: OpenLink) => Promise<void>;
  settled: () => Promise<void>;
  dispose: () => void;
}

export const LOST_AFTER_MISSES = 3;
// The stats' DEVICE_INFO interval, when no card reads it faster.
export const DEVICE_REPORT_MS = 5000;
export const REATTACH_MS = 1000;
export const IDENTIFY_MS = 3000;

function formatLogLine(line: LogLine): string {
  return `[${LogLevel[line.level]}] ${line.text}`;
}

export { flashErrorText };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The newest `cap` entries, and a count of everything added, which change together in one signal. A device sends
// hundreds of reports a second, and redrawing for each one kept the page from its keepalive, so entries show in
// groups. A full group shows at once, so no entry leaves the list unseen.
export const SHOW_MS = 50;
export function createFeed<T>(cap: number) {
  const [feed, setFeed] = createSignal<{ list: T[]; added: number }>({ list: [], added: 0 });
  let waiting: T[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const take = (): T[] => {
    clearTimeout(timer);
    timer = undefined;
    const taken = waiting;
    waiting = [];
    return taken;
  };
  const show = () => {
    const fresh = take();
    setFeed((f) => ({ list: [...f.list, ...fresh].slice(-cap), added: f.added + fresh.length }));
  };
  onCleanup(take);
  return {
    list: () => feed().list,
    added: () => feed().added,
    push: (entry: T) => {
      waiting.push(entry);
      if (waiting.length >= cap) show();
      else timer ??= setTimeout(show, SHOW_MS);
    },
    clear: () => {
      take();
      setFeed((f) => ({ list: [], added: f.added }));
    },
  };
}

// 'host': the main chip came back and decided, and the USB3 chip never did.
type Verdict = 'ok' | 'gone' | 'host';

// An image marked invalid is about to reboot into the other one, so it is no verdict either.
const decided = (c: ChipFirmware) =>
  c.state !== ImageState.PendingVerify && c.state !== ImageState.Invalid && c.state !== ImageState.Aborted;

class AttachCancelled extends Error {}
class ForeignBoxError extends Error {
  constructor() {
    super('Another box answered on this port.');
  }
}

const versionOf = (p: Probe | null): Version | null => (p && 'version' in p ? p.version : null);

const chipVersion = (c: ChipFirmware | null | undefined) => (c ? `${c.major}.${c.minor}.${c.patch}` : null);

// A run's length for the stats, on a clock no system time change moves.
const elapsed = (since: number) => Math.min(3_600_000, Math.max(0, Math.round(performance.now() - since)));

export const boxId = (v: Version | null): string | null =>
  v && v.mac.length === 6 && v.mac.some((b) => b !== 0) ? macHex(v) : null;

export function createBoxSession(
  // `held`: a box this browser remembers, listed before its port is found.
  init: { port: SerialPort | null; probe?: Probe | null; held?: { mac: string; name: string } },
  hooks: SessionHooks,
): { api: BoxSession; ctl: SessionControl } {
  return createRoot((disposeRoot) => {
    const build = hooks.makeLink ?? ((p: SerialPort, ev: SerialLinkEvents) => new SerialLink(p, ev));
    const [status, setStatus] = createSignal<ConnectionStatus>('disconnected');
    const [version, setVersion] = createSignal<Version | null>(null);
    const [error, setError] = createSignal<string | null>(null);
    const [verdict, setVerdict] = createSignal<ConnectVerdict | null>(null);
    const [link, setLink] = createSignal<SerialLink | null>(null);
    const [port, setPortSig] = createSignal<SerialPort | null>(init.port);
    const [probe, setProbe] = createSignal<Probe | null>(init.probe ?? null);
    const [mac, setMac] = createSignal<string | null>(init.held?.mac ?? boxId(versionOf(init.probe ?? null)));
    const [held, setHeld] = createSignal(!!init.held);
    const [identifying, setIdentifying] = createSignal(false);
    const [updateProgress, setUpdateProgress] = createSignal<FlashProgress | null>(null);
    const [update, setUpdate] = createSignal<UpdateRun | null>(null);
    const [firmwareInfo, setFirmwareInfo] = createSignal<FirmwareInfo | null>(null);
    const log = createFeed<string>(500);
    const caught = createFeed<InputEventEntry>(200);
    const [seenName, setSeenName] = createSignal<string | null>(init.held?.name ?? versionOf(init.probe ?? null)?.name ?? null);
    const eventTaps = new Set<(ev: CatchEvent, seq: number) => void>();

    // An update waiting for its verdict reattaches without a connect, and owns the status until it ends.
    let updating = false;
    let disposed = false;
    let lastBaud = init.probe?.kind === 'box' ? init.probe.baud : undefined;
    // Bumped to stop a running reattach loop.
    let lostGen = 0;
    let misses = 0;
    let mark = 0;
    let identifyRun: Promise<void> | null = null;
    let attachRun: Promise<unknown> | null = null;
    let releaseClaim: (() => void) | null = null;
    const exclusive = <T,>(p: SerialPort, fn: () => Promise<T>) => (hooks.exclusive ? hooks.exclusive(p, fn) : fn());
    const letGo = () => {
      releaseClaim?.();
      releaseClaim = null;
    };
    const report = (r: StatsReport) => {
      try {
        hooks.report?.(r);
      } catch {
        /* counting must not break a connect or a flash */
      }
    };
    const reportBox = (v: Version, info: FirmwareInfo | null) => {
      const id = boxId(v);
      if (id) report({ type: 'box', mac: id, fw: versionString(v), hostFw: chipVersion(info?.host), proto: v.protoVer });
    };
    // The USB3 chip's version comes from one FIRMWARE read.
    const announce = (l: SerialLink, v: Version) => {
      if (!hooks.report) return;
      void l
        .queryFirmware()
        .catch(() => null)
        .then((info) => reportBox(v, info));
    };

    const onKeepalive = (answered: boolean) => {
      if (answered) {
        misses = 0;
        return;
      }
      const l = link();
      if (!l || updating || status() !== 'connected') return;
      // Any frame since the first miss means the box is there and only lost a reply.
      if (misses === 0 || l.lastRxAt !== mark) {
        misses = 1;
        mark = l.lastRxAt;
        return;
      }
      if (++misses >= LOST_AFTER_MISSES) {
        misses = 0;
        void goLost();
      }
    };

    // Fed a derived link so an update, or a chip in ROM download, silences every readback.
    const poller = createPoller(() => (status() === 'flashing' || hooks.nativeFlashing() ? null : link()), {
      onKeepalive,
      keepalive: () => {
        const v = version();
        return v && !speaksCurrentWire(v) ? 'version' : 'health';
      },
    });
    // The keepalive polls health on the current wire; this only reads it.
    const health = poller.peek('health');
    const polledVersion = poller.peek('version');

    createEffect(() => {
      const n = polledVersion()?.name ?? version()?.name ?? versionOf(probe())?.name;
      if (n) setSeenName(n);
    });
    createEffect(() => {
      const m = mac();
      const n = seenName();
      if (status() === 'connected' && m && n) hooks.held?.(m, n);
    });

    const resetView = () => {
      setVersion(null);
      setFirmwareInfo(null);
      setLink(null);
      poller.reset();
    };

    const makeLink = (p: SerialPort): SerialLink => {
      const events: SerialLinkEvents = {};
      const nl = build(p, events);
      listen(nl, events);
      return nl;
    };
    const listen = (nl: SerialLink, events: SerialLinkEvents) => {
      Object.assign(events, {
        onLog: (ln) => log.push(formatLogLine(ln)),
        onEvent: (ev, seq) => {
          caught.push({ seq, ev });
          eventTaps.forEach((fn) => fn(ev, seq));
        },
        onClose: () => {
          // Only the stored link: another may already own this port.
          if (link() !== nl) return;
          if (!updating && held() && status() === 'connected') {
            void goLost();
            return;
          }
          if (!updating) {
            setStatus('disconnected');
            setVersion(null);
            setFirmwareInfo(null);
            setError(null);
          }
          setLink(null);
          poller.reset();
          // The port is still open with its writer locked; otherwise the next connect can't get a writer.
          void nl.close().catch(() => undefined);
        },
      } satisfies SerialLinkEvents);
    };

    // Another MAC on this port is another box; this session drops the port.
    const claim = (p: SerialPort, pr: Probe & { version: Version }): boolean => {
      const known = mac();
      const id = boxId(pr.version);
      const accepted = hooks.seen?.(p, pr) ?? true;
      if (known !== null && id !== null && known !== id) {
        if (port() === p) setPortSig(null);
        return false;
      }
      return accepted;
    };

    const dropLink = async () => {
      const l = link();
      setLink(null);
      poller.reset();
      await l?.close().catch(() => undefined);
    };

    const goLost = async () => {
      setStatus('lost');
      setFirmwareInfo(null);
      await dropLink();
      void reattach(++lostGen);
    };

    // A reattach with no port to try waits for one, rather than waking every second.
    let portBack: (() => void) | null = null;
    createEffect(() => {
      if (port() && portBack) {
        portBack();
        portBack = null;
      }
    });

    const reattach = async (gen: number) => {
      let pause = true;
      for (;;) {
        if (pause) await sleep(REATTACH_MS);
        pause = true;
        if (disposed || gen !== lostGen || status() !== 'lost') return;
        const p = port();
        if (!p) {
          await new Promise<void>((r) => (portBack = r));
          pause = false;
          continue;
        }
        // Nothing writes to a box whose chip may be in ROM download.
        if (hooks.nativeFlashing()) continue;
        try {
          const found = await exclusive(p, async () => {
            if (disposed || gen !== lostGen || status() !== 'lost' || port() !== p) return null;
            const { link: nl, version: v, baud } = await attachLink(p, makeLink, bauds(lastBaud));
            if (disposed || gen !== lostGen || status() !== 'lost' || port() !== p || !claim(p, { kind: 'box', version: v, device: null, baud })) {
              await nl.close().catch(() => undefined);
              return null;
            }
            return { nl, v, baud };
          });
          if (!found) {
            if (disposed || gen !== lostGen || status() !== 'lost') return;
            continue;
          }
          lastBaud = found.baud;
          setVersion(found.v);
          setLink(found.nl);
          poller.reset();
          setStatus('connected');
          announce(found.nl, found.v);
          return;
        } catch (e) {
          // A box back on firmware too old to update won't answer differently next time.
          if (e instanceof BadProtoVerError) {
            setProbe(probeFromError(e, p));
            setVerdict(classifyConnectError(e, p));
            setStatus('disconnected');
            return;
          }
        }
      }
    };

    let attaches = 0;
    const attach = async (open?: OpenLink): Promise<Version> => {
      const turn = ++attaches;
      const p = port();
      if (!p) {
        await open?.link.close().catch(() => undefined);
        throw new DOMException('No port selected.', 'NotFoundError');
      }
      ++lostGen;
      setError(null);
      setVerdict(null);
      setUpdateProgress(null);
      // A box that comes back keeps the log and events it was showing.
      const back = status() === 'lost';
      setStatus('connecting');
      const gone = () => disposed || status() !== 'connecting' || port() !== p;
      const run = (async () => {
        if (!back) {
          log.clear();
          caught.clear();
        }
        let nl: SerialLink | null = open?.link ?? null;
        const take = async (id: string | null) => {
          if (!id || releaseClaim || !hooks.claim) return;
          const got = await hooks.claim(id);
          // An attach cut short by a disconnect may have been given it first.
          if (releaseClaim) return got?.();
          if (!got) throw new OtherTabError();
          releaseClaim = got;
        };
        try {
          await take(mac());
          const { link: l, version: v, baud } = open ?? (await exclusive(p, () => attachLink(p, makeLink, bauds(lastBaud))));
          nl = l;
          if (open) listen(l, open.events);
          const prev = probe();
          const found: Probe = { kind: 'box', version: v, device: prev?.kind === 'box' ? prev.device : null, baud };
          if (gone()) throw new AttachCancelled();
          if (!claim(p, found)) throw new ForeignBoxError();
          const id = boxId(v);
          await take(id);
          if (gone()) throw new AttachCancelled();
          lastBaud = baud;
          setMac(id ?? mac());
          setProbe(found);
          setVersion(v);
          setLink(l);
          // Reset before the cards mount, so each slot is queried once.
          poller.reset();
          setStatus('connected');
          setHeld(true);
          announce(l, v);
          return v;
        } catch (e) {
          await nl?.close().catch(() => undefined);
          if (turn === attaches) letGo();
          if (!(e instanceof AttachCancelled) && !(e instanceof ForeignBoxError)) {
            const found = probeFromError(e, p);
            setProbe(found);
            if ('version' in found) hooks.seen?.(p, found);
          }
          if (status() === 'connecting') setStatus('disconnected');
          throw e;
        }
      })();
      attachRun = run;
      try {
        return await run;
      } finally {
        if (attachRun === run) attachRun = null;
      }
    };

    const connect = async (all = false) => {
      const s = status();
      if (s === 'connecting' || s === 'connected' || s === 'flashing' || (s === 'lost' && port())) return;
      if (hooks.nativeFlashing()) return;
      // `all` opens the chooser even for a session that has a port, to pick another.
      if (!port() || all) {
        if (!hooks.acquire) return;
        const had = port() !== null;
        setError(null);
        setVerdict(null);
        setStatus('connecting');
        let v: ConnectVerdict | null | 'mine';
        try {
          v = await hooks.acquire(all);
        } catch (e) {
          // Nothing may escape, or the page sticks on "Connecting..." until a reload.
          v = classifyConnectError(e);
        }
        if (status() === 'connecting') {
          letGo();
          setStatus('disconnected');
        }
        // This box's port was found or picked, or came while the chooser was open.
        if (v === 'mine' || (!had && held() && port())) return connect();
        // A cancelled chooser leaves the reason already shown.
        setVerdict(v?.kind === 'no-port' && probeVerdict(probe()) ? null : v);
        return;
      }
      await run();
    };

    const run = async (open?: OpenLink): Promise<void> => {
      const p = port();
      try {
        await attach(open);
      } catch (e) {
        // Replugged meanwhile: the box is on another port now.
        if (e instanceof AttachCancelled && held() && port() && port() !== p) return run();
        // A port handed to another box's entry says nothing about this box.
        if (!(e instanceof AttachCancelled) && !(e instanceof ForeignBoxError)) setVerdict(classifyConnectError(e, port() ?? undefined));
      }
    };

    const disconnect = async () => {
      ++lostGen;
      const l = link();
      const m = mac();
      // Status first: the cards unmount on it and release their holds over the still-open link.
      setStatus('disconnected');
      resetView();
      setError(null);
      setVerdict(null);
      setUpdateProgress(null);
      setUpdate(null);
      setHeld(false);
      letGo();
      if (m) hooks.released?.(m);
      if (l) await l.close().catch(() => undefined);
    };

    const forget = async () => {
      const m = mac();
      await disconnect();
      if (m) hooks.forgotten?.(m);
    };

    const identify = (): Promise<void> => {
      const l = link();
      if (identifyRun || !l || status() !== 'connected') return identifyRun ?? Promise.resolve();
      setIdentifying(true);
      // A refused blink rejects for the caller to show; the restore can fail on a box already gone.
      const run = (async () => {
        await l.led(LedTarget.Both, LedMode.Blink, 255);
        await sleep(IDENTIFY_MS);
        if (link() === l) await l.led(LedTarget.Both, LedMode.Auto, 0).catch(() => undefined);
      })()
        .finally(() => {
          identifyRun = null;
          setIdentifying(false);
        });
      identifyRun = run;
      return run;
    };

    const [clears, setClears] = createSignal(0);
    const clearAll = async () => {
      await link()!.reset();
      setClears((n) => n + 1);
    };
    const subscribeEvents = (fn: (ev: CatchEvent, seq: number) => void) => {
      eventTaps.add(fn);
      return () => eventTaps.delete(fn);
    };

    const readFirmwareInfo = async (): Promise<FirmwareInfo | null> => {
      const l = link();
      if (!l) return null;
      try {
        const info = await l.queryFirmware();
        setFirmwareInfo(info);
        return info;
      } catch {
        return null;
      }
    };

    // Reopens after an activate at whichever rate the box answers; false if it never came back. The
    // status stays the caller's.
    const tryReconnect = async (): Promise<boolean> => {
      await sleep(2000);
      for (let attempt = 0; attempt < 4; attempt++) {
        // The port as it is now: a replug during the update brings another.
        const p = port();
        try {
          if (!p) throw new AttachCancelled();
          const { link: nl, version: v, baud } = await exclusive(p, () => attachLink(p, makeLink));
          lastBaud = baud;
          setVersion(v);
          setLink(nl);
          poller.reset();
          return true;
        } catch {
          await sleep(1000);
        }
      }
      return false;
    };

    // Reattaches whenever the box stops answering: a revert reboots the main chip, maybe onto the other
    // control rate. No verdict by the deadline means the update is not verified.
    const awaitVerdict = async (hostExpected: boolean): Promise<Verdict> => {
      const deadline = Date.now() + CONFIRM_TIMEOUT_MS;
      const fail = async (why: Verdict) => {
        await dropLink();
        setVersion(null);
        setFirmwareInfo(null);
        return why;
      };
      // The handshake's version can predate a revert that kept the rate; the read that decided cannot.
      const settle = async (info: FirmwareInfo): Promise<Verdict> => {
        const query = () => link()?.queryVersion().catch(() => undefined);
        const v = (await query()) ?? (await query()) ?? version();
        if (v) setVersion({ ...v, fwMajor: info.device.major, fwMinor: info.device.minor, fwPatch: info.device.patch });
        return 'ok';
      };
      let last: FirmwareInfo | null = null;
      for (;;) {
        // A second read before abandoning the link: one lost reply is not a reboot.
        const info = link() ? ((await readFirmwareInfo()) ?? (await readFirmwareInfo())) : null;
        if (info && decided(info.device) && (!hostExpected || (info.host && decided(info.host)))) return settle(info);
        last = info ?? last;
        if (Date.now() >= deadline) return fail(last && decided(last.device) ? 'host' : 'gone');
        if (info) {
          await sleep(500);
          continue;
        }
        await dropLink();
        if (!(await tryReconnect())) return fail('gone');
      }
    };

    // Each chip writes its spare slot and the box reverts anything that won't boot. The host image is
    // relayed over the inter-chip link.
    const updateOverControl = async (
      images: { device?: Uint8Array; host?: Uint8Array },
      page: UpdateRun['page'],
      source: FlashSource = 'release',
    ): Promise<'verified' | 'sent' | 'failed'> => {
      // One run at a time: a second would interleave sessions on the box and overwrite the first's result.
      if (updating || status() === 'flashing') return 'failed';
      const l = link();
      if (!l) {
        setError('Connect to the box first.');
        return 'failed';
      }
      if (!images.device && !images.host) return 'failed';
      const run = { device: images.device !== undefined, host: images.host !== undefined, page };
      const started = performance.now();
      // Where each chip runs now: a chip whose update lands decides on the other slot.
      let before: FirmwareInfo | null = null;
      const finish = <O extends 'verified' | 'sent' | 'failed'>(outcome: O, landed?: UpdateRun['landed']): O => {
        setUpdate({ ...run, outcome, ...(landed ? { landed } : {}) });
        report({
          type: 'flash',
          mac: mac(),
          page,
          route: 'usb2',
          chips: run.device && run.host ? 'both' : run.device ? 'device' : 'host',
          source,
          kind: null,
          to: { device: imageVersion(images.device, 'app'), host: imageVersion(images.host, 'app') },
          from: { device: chipVersion(before?.device), host: chipVersion(before?.host) },
          result: landed && Object.values(landed).includes(false) ? 'reverted' : outcome,
          ms: elapsed(started),
        });
        return outcome;
      };
      setError(null);
      setUpdate({ ...run, outcome: 'running' });
      setStatus('flashing');
      const read = () => l.queryFirmware().catch(() => null);
      before = (await read()) ?? (await read());
      if (!before) {
        setError("The box didn't answer. Check USB2, then try again.");
        await dropLink();
        letGo();
        setStatus('error');
        return finish('failed');
      }
      try {
        // Host first: the device chip's running firmware relays its image.
        if (images.host) {
          setUpdateProgress({ phase: 'writing', chip: 'host', written: 0, total: images.host.length });
          await l.stageFirmware(OTA_TGT_HOST, images.host, (written, total) =>
            setUpdateProgress({ phase: 'writing', chip: 'host', written, total }),
          );
        }
        if (images.device) {
          setUpdateProgress({ phase: 'writing', chip: 'device', written: 0, total: images.device.length });
          await l.stageFirmware(OTA_TGT_DEVICE, images.device, (written, total) =>
            setUpdateProgress({ phase: 'writing', chip: 'device', written, total }),
          );
        }
        // A USB3 chip that answered before the activate has to answer after it, whatever was sent.
        const hostBefore = ((await read()) ?? (await read()))?.host != null;
        setUpdateProgress({ phase: 'restarting' });
        updating = true;
        await l.activateFirmware();
        // The link is reopened either way; the main chip reboots unless only the USB3 chip was sent.
        resetView();
        await l.close().catch(() => undefined);
        const hostExpected = images.host !== undefined || hostBefore;
        const back = await tryReconnect();
        if (back) setUpdateProgress({ phase: 'verifying' });
        const result = back ? await awaitVerdict(hostExpected) : 'gone';
        setUpdateProgress({ phase: 'done' });
        if (result !== 'ok') {
          // Shared, not page-local, so it survives a tab change; Device, Control and Update show it.
          setError(
            result === 'host'
              ? "The update was sent, but the USB3 chip isn't answering. Replug the box, then connect. If it still isn't answering, open Set up."
              : 'The update was sent, but the box did not come back. Replug it, then connect.',
          );
          if (result === 'gone') setProbe({ kind: 'silent' });
          letGo();
          setStatus('disconnected');
          return finish('sent');
        }
        setStatus('connected');
        // The decided read the verdict ended on.
        const after = firmwareInfo();
        // A chip that answered only after the run has no slot to compare: it landed if it runs the image.
        const moved = (a: ChipFirmware | null | undefined, b: ChipFirmware | null | undefined, image?: Uint8Array) =>
          !!b && (a ? a.slot !== b.slot : chipVersion(b) === imageVersion(image, 'app'));
        const done = finish('verified', {
          ...(images.device ? { device: moved(before.device, after?.device, images.device) } : {}),
          ...(images.host ? { host: moved(before.host, after?.host, images.host) } : {}),
        });
        const v = version();
        if (v) reportBox(v, after);
        return done;
      } catch (e) {
        // Disarm what is staged, host first, or the next activate commits it alone and splits the chips'
        // versions. One try per target, on a short timeout: an answering box replies at once.
        const staged: number[] = [];
        if (images.host) staged.push(OTA_TGT_HOST);
        if (images.device) staged.push(OTA_TGT_DEVICE);
        for (const t of staged) {
          try {
            await l.abortUpdate(t, 3000);
          } catch {
            /* the activate's error is the one to report */
          }
        }
        setError(flashErrorText(e));
        // A port back before this settled has already started a fresh connect, which owns the status.
        if (status() !== 'connecting' && status() !== 'connected') {
          await dropLink();
          letGo();
          setStatus('error');
        }
        return finish('failed');
      } finally {
        updating = false;
      }
    };

    const updateOnly = () => {
      const v = version();
      return status() === 'connected' && v !== null && !speaksCurrentWire(v);
    };

    // A box connected only to be updated may not know DEVICE_INFO.
    if (hooks.report) {
      createEffect(() => {
        const id = mac();
        if (status() !== 'connected' || updateOnly() || !id) return;
        // Untracked: a subscribe's first read follows the poller's link, and a ROM download elsewhere moves it.
        const device = untrack(() => poller.subscribe('deviceInfo', DEVICE_REPORT_MS));
        let last = '';
        createEffect(() => {
          const d = device();
          // The kind too: the box can settle it from use after the clone is up.
          if (!d || !isCloned(d) || `${d.vid}:${d.pid}:${d.kind}` === last) return;
          last = `${d.vid}:${d.pid}:${d.kind}`;
          report({ type: 'device', mac: id, vid: d.vid, pid: d.pid, kind: d.kind, product: d.product || null });
        });
      });
    }

    const setPort = (p: SerialPort | null) => {
      if (p !== port()) setPortSig(p);
    };

    const api: BoxSession = {
      supported: hooks.supported,
      secure: hooks.secure,
      status,
      version,
      updateOnly,
      health,
      error,
      verdict: () => verdict() ?? ((status() === 'disconnected' && !error()) || (status() === 'lost' && !port()) ? probeVerdict(probe()) : null),
      link,
      name: seenName,
      present: () => port() !== null,
      checking: () => held() && !port() && !!hooks.checking?.(),
      held,
      probe,
      connect,
      disconnect,
      forget,
      identify,
      identifying,
      poll: poller.subscribe,
      pollUnreadable: poller.unreadable,
      refreshPoll: poller.refresh,
      clearAll,
      clears,
      updateProgress,
      update,
      clearUpdate: () => setUpdate(null),
      firmwareInfo,
      readFirmwareInfo,
      updateOverControl,
      deviceLog: log.list,
      deviceLogAdded: log.added,
      clearDeviceLog: log.clear,
      inputEvents: caught.list,
      inputEventsAdded: caught.added,
      clearInputEvents: caught.clear,
      subscribeEvents,
    };

    const ctl: SessionControl = {
      port,
      mac,
      setPort,
      setProbe: (p) => {
        setProbe(p);
        setVerdict(null);
        if (p?.kind === 'box') lastBaud = p.baud;
        if (mac() === null) setMac(boxId(versionOf(p)));
      },
      attach: () => attach(),
      adopt: run,
      settled: async () => {
        await attachRun?.catch(() => undefined);
      },
      dispose: () => {
        disposed = true;
        ++lostGen;
        letGo();
        // Never close the port mid-update; the box would time the session out with a half-written slot.
        if (status() !== 'flashing') void link()?.close().catch(() => undefined);
        disposeRoot();
      },
    };

    return { api, ctl };
  });
}
