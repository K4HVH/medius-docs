import { type Accessor, Match, type Setter, Show, Switch, createMemo, createSignal } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { EXACT_POLL_PROTO, PatchSection, TransferStatus, anyPending } from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { boxId } from './session';
import { Panel } from '../../shell/Panel';
import { type FixIO, type Offer, type Outcome, type Signals, allowImperfect, exactPollingOff, isPuck, logitechFix, offerFor, offerKey, puckFix } from './fixes';

const KEPT = 'medius.fixes.kept';

// Offers put away with Dismiss (by device and fix), and Logitech mice the fix showed can't go faster. If
// storage throws (a private window), they are kept for this page only. So is a device the box reads no ids
// for, since every such device has the same key.
const remembered = new Set<string>();
const kept = (): Set<string> => {
  try {
    for (const k of JSON.parse(localStorage.getItem(KEPT) ?? '[]') as string[]) remembered.add(k);
  } catch {
    // remembered alone
  }
  return remembered;
};
const keep = (k: string) => {
  remembered.add(k);
  if (k.startsWith('unread/')) return;
  try {
    localStorage.setItem(KEPT, JSON.stringify([...kept()].filter((x) => !x.startsWith('unread/'))));
  } catch {
    // remembered alone
  }
};
const offerSlot = (s: Signals, o: Offer) => `${offerKey(s)}/${o.kind}${o.kind === 'imperfect' && o.update ? '-update' : ''}`;
const tried = (s: Signals) => `${offerKey(s)}/logitech-tried`;

// A fix under way or just done, kept per box. If the panel goes away (another page, or the box answering
// late), the fix is not lost and a second one can't start beside it.
interface Run {
  shown: Accessor<Offer | null>;
  setShown: Setter<Offer | null>;
  running: Accessor<boolean>;
  setRunning: Setter<boolean>;
  result: Accessor<Outcome | null>;
  setResult: Setter<Outcome | null>;
}
const runs = new Map<string, Run>();
const runFor = (box: string): Run => {
  let r = runs.get(box);
  if (!r) {
    const [shown, setShown] = createSignal<Offer | null>(null);
    const [running, setRunning] = createSignal(false);
    const [result, setResult] = createSignal<Outcome | null>(null);
    r = { shown, setShown, running, setRunning, result, setResult };
    runs.set(box, r);
  }
  return r;
};

const title = (o: Offer): string =>
  ({
    imperfect: 'Device not cloned',
    logitech: `Logitech mouse at ${'hz' in o ? o.hz : 0} Hz`,
    exactPolling: 'Mouse that clicks late',
    puck: 'Steam Controller puck that disconnects',
    razer: 'Razer mouse at 125 Hz',
  })[o.kind];

const said = (o: Outcome): string =>
  ({
    fast: 'Done. The mouse runs at 1000 Hz through the box.',
    capped: `Done. This mouse's USB speed caps it at ${'hz' in o ? o.hz : 0} Hz through the box.`,
    native: `This mouse can't go faster through the box, so it stays at ${'hz' in o ? o.hz : 0} Hz.`,
    replug: `Saved, but the box reports ${'hz' in o ? o.hz : 0} Hz. Unplug the mouse from the box and plug it back in.`,
    gone: "Saved, but the mouse hasn't come back. Unplug it from the box and plug it back in.",
    allowed: 'Done. The device is cloned.',
    exactOff: 'Done. Exact polling is off.',
    patched: 'Done. The puck is patched.',
    unneeded: "This puck doesn't need the patch, so nothing was changed.",
    unread: "The puck didn't answer. Try again.",
    checking: 'The box is still checking its new firmware. Try again in a minute.',
    refused: "The box didn't take the setting. Try again.",
    silent: "The box isn't answering.",
    changed: 'A different device is plugged in now, so nothing was changed.',
  })[o.kind];

const WORKING: Partial<Record<Offer['kind'], string>> = {
  exactPolling: 'Turning Exact polling off.',
  puck: 'Reconnecting the puck.',
};

const GOOD: ReadonlySet<Outcome['kind']> = new Set(['fast', 'capped', 'native', 'allowed', 'exactOff', 'patched', 'unneeded']);

const FIXES = { imperfect: allowImperfect, logitech: logitechFix, exactPolling: exactPollingOff, puck: puckFix };

// The Overview's offer of a setting the connected device needs, made from what the box reports.
export default function DeviceFixes() {
  const dash = useDashboard();
  const navigate = useNavigate();
  const imperfect = dash.poll('imperfect');
  const emit = dash.poll('emit');
  const device = dash.poll('deviceInfo');
  const rate = dash.poll('rate');
  // A box on older firmware has no such option to ask for.
  const hasExact = (dash.version()?.protoVer ?? 0) >= EXACT_POLL_PROTO;
  const exactPolling = hasExact ? dash.poll('exactPolling') : () => null;
  const puck = createMemo(() => isPuck(device()));
  const patches = createMemo(() => (puck() ? dash.poll('patches') : () => null));
  const signals = (): Signals => ({
    version: dash.version(),
    device: device(),
    imperfect: imperfect(),
    emit: emit(),
    rate: rate(),
    exactPolling: exactPolling(),
    patches: patches()(),
  });
  const run = () => runFor(boxId(dash.version()) ?? 'none');
  const [put, setPut] = createSignal(0);
  const offer = createMemo(() => {
    put();
    const s = signals();
    const o = offerFor(s);
    if (!o || kept().has(offerSlot(s, o))) return null;
    return o.kind === 'logitech' && kept().has(tried(s)) ? null : o;
  });
  const current = () => (run().running() || run().result() ? run().shown() : offer());
  let status: HTMLParagraphElement | undefined;

  const io: FixIO = {
    now: () => Date.now(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    confirmed: async () => {
      const l = dash.link();
      return l ? !anyPending(await l.queryFirmware(1000)) : null;
    },
    emit: async () => (await dash.link()?.queryEmitPace(1000)) ?? null,
    imperfect: async () => (await dash.link()?.queryImperfect(1000)) ?? null,
    exactPolling: async () => (await dash.link()?.queryExactPolling(1000)) ?? null,
    patches: async () => (await dash.link()?.queryPatches(1000)) ?? null,
    configuration: async () => {
      const r = await dash.link()?.transfer(0, 0x80, 0x06, 0x0200, 0, 4096);
      return r?.status === TransferStatus.Ok ? r.data : null;
    },
    setEmit: async (mode, rateHz, forceHz) => {
      await dash.link()?.setEmitPace(mode, rateHz, forceHz);
    },
    allowImperfect: async () => {
      await dash.link()?.allowImperfectClones(true);
    },
    setExactPolling: async (on) => {
      await dash.link()?.setExactPolling(on);
    },
    patchConfiguration: async (offset, value) => {
      await dash.link()?.setPatch(PatchSection.Config, 0, 0, offset, new Uint8Array([value]));
      await dash.link()?.applyPatch();
    },
  };

  // What the box says now, read fresh: the polls run seconds behind, and the device may have changed.
  const fresh = async (): Promise<Signals> => {
    const l = dash.link();
    const read = <T,>(p: Promise<T> | undefined) => (p ?? Promise.resolve(null)).catch(() => null);
    const [d, i, e, x, p] = await Promise.all([
      read(l?.queryDeviceInfo(1000)),
      read(l?.queryImperfect(1000)),
      read(l?.queryEmitPace(1000)),
      read(hasExact ? l?.queryExactPolling(1000) : undefined),
      read(puck() ? l?.queryPatches(1000) : undefined),
    ]);
    return { ...signals(), device: d, imperfect: i, emit: e, exactPolling: x, patches: p };
  };

  const apply = (o: Offer) => {
    const r = run();
    if (r.running() || o.kind === 'razer') return;
    const fix = FIXES[o.kind];
    const at = signals();
    r.setShown(o);
    r.setResult(null);
    r.setRunning(true);
    status?.focus();
    void (async (): Promise<Outcome> => {
      const now = await fresh();
      if (!now.imperfect && !now.emit) return { kind: 'silent' };
      const still = offerFor(now);
      if (!still || still.kind !== o.kind || offerKey(now) !== offerKey(at)) return { kind: 'changed' };
      return fix(io);
    })()
      .catch((): Outcome => ({ kind: 'silent' }))
      .then((out) => {
        if (out.kind === 'native' || out.kind === 'unneeded') {
          keep(out.kind === 'native' ? tried(at) : offerSlot(at, o));
          setPut((n) => n + 1);
        }
        r.setResult(out);
        r.setRunning(false);
        dash.refreshPoll('imperfect');
        dash.refreshPoll('emit');
        if (hasExact) dash.refreshPoll('exactPolling');
        if (o.kind === 'puck') dash.refreshPoll('patches');
      });
  };
  // The panel goes with the offer: focus moves to the Overview tab, which stays.
  const leave = () => queueMicrotask(() => document.querySelector<HTMLElement>('[data-tab="overview"]')?.focus());
  const dismiss = (o: Offer) => {
    keep(offerSlot(signals(), o));
    setPut((n) => n + 1);
    leave();
  };
  const close = () => {
    run().setResult(null);
    run().setShown(null);
    leave();
  };

  return (
    <Show when={current()}>
      {(o) => (
        <Panel id="device-fix" title={title(o())} wide transient>
          <Switch>
            <Match when={run().result()}>
              {(r) => (
                <div class="acts">
                  <Button variant={GOOD.has(r().kind) ? 'primary' : 'secondary'} onClick={close}>
                    Close
                  </Button>
                </div>
              )}
            </Match>
            <Match when={o().kind === 'imperfect' && (o() as { update: boolean }).update}>
              <p>
                It needs Imperfect clone. Update first: on this firmware Windows can keep resetting it.
              </p>
              <div class="acts">
                <Button variant="primary" onClick={() => navigate('/dashboard/update')}>
                  Update
                </Button>
                <Button variant="secondary" loading={run().running()} disabled={run().running()} onClick={() => apply(o())}>
                  {run().running() ? 'Applying...' : 'Allow imperfect anyway'}
                </Button>
                <Show when={!run().running()}>
                  <Button variant="secondary" onClick={() => dismiss(o())}>
                    Dismiss
                  </Button>
                </Show>
              </div>
            </Match>
            <Match when={o().kind === 'imperfect'}>
              <p>It needs Imperfect clone.</p>
              <Actions label="Allow imperfect" running={run().running()} onApply={() => apply(o())} onDismiss={() => dismiss(o())} />
            </Match>
            <Match when={o().kind === 'logitech'}>
              <p>
                It can report at 1000 Hz through the box.
              </p>
              <Actions label="Force 1000 Hz" running={run().running()} onApply={() => apply(o())} onDismiss={() => dismiss(o())} />
            </Match>
            <Match when={o().kind === 'exactPolling'}>
              <p>
                It sends clicks late while Exact polling is on.
              </p>
              <Actions label="Turn off Exact polling" running={run().running()} onApply={() => apply(o())} onDismiss={() => dismiss(o())} />
            </Match>
            <Match when={o().kind === 'puck'}>
              <p>
                The PC can keep resetting it over a part the box can't relay. The patch hides that part.
              </p>
              <Actions label="Patch the puck" running={run().running()} onApply={() => apply(o())} onDismiss={() => dismiss(o())} />
            </Match>
            <Match when={o().kind === 'razer'}>
              <p>
                Plug it into the PC, set its highest polling rate in Razer Synapse, then plug it back into the box.
              </p>
              <div class="acts">
                <Button variant="secondary" onClick={() => dismiss(o())}>
                  Dismiss
                </Button>
              </div>
            </Match>
          </Switch>
          {/* Rendered before it has text, so a screen reader announces the text. */}
          <p role="status" tabindex="-1" ref={status} classList={{ mut: run().running() }}>
            {run().result()
              ? said(run().result()!)
              : run().running()
                ? WORKING[o().kind] ?? 'Restarting the box. This takes up to a minute.'
                : ''}
          </p>
        </Panel>
      )}
    </Show>
  );
}

const Actions = (props: { label: string; running: boolean; onApply: () => void; onDismiss: () => void }) => (
  <div class="acts">
    <Button variant="primary" loading={props.running} disabled={props.running} onClick={props.onApply}>
      {props.running ? 'Applying...' : props.label}
    </Button>
    <Show when={!props.running}>
      <Button variant="secondary" onClick={props.onDismiss}>
        Dismiss
      </Button>
    </Show>
  </div>
);
