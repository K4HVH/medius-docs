import { Match, Show, Switch } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { Progress } from '../../../components/feedback/Progress';
import { versionString } from '../../../dashboard/protocol';
import type { ConnectVerdict } from '../../../dashboard/serial';
import { NEW_BOX, useBoxes, useDashboard } from './context';
import { WiringPorts } from './PortDiagram';

// Shared by every page that gates on these two conditions.
export const BAD_BROWSER = "This browser can't talk to your box. Open this page in Chrome or Edge on a computer.";
export const BAD_CONTEXT = "This page isn't secure. Open medius.k4tech.net/dashboard instead.";

// Why a port a page tried didn't connect as a box, in the connect card's words where the card has them.
const NOT_CONNECTED: Partial<Record<ConnectVerdict['kind'], (at: string) => string>> = {
  silent: (at) => `That port${at} isn't a Medius box. Pick another, or install Medius.`,
  'old-firmware': () => "That box's firmware is too old to connect. Install Medius.",
  'no-port': () => "This browser can't see your box. Close any program using it, then unplug USB2 and plug it back in.",
  busy: (at) => `The port${at} won't open. Close any program using it. If that doesn't help, unplug USB2 and plug it back in.`,
  tab: () => 'Another dashboard tab has this box open. Close that tab.',
  stuck: (at) => `The box's last connection${at} hasn't closed. Unplug USB2 and plug it back in.`,
  flashing: () => 'Wait for the flash to finish.',
  unreadable: (at) => `This computer can't read from the box${at}. Unplug USB2 and plug it back in.`,
  'needs-click': () => 'The browser needs one more click before it asks.',
  other: (at) => `Couldn't connect${at && ` on the port${at}`}. Unplug the box's cables and plug them back in.`,
};

// The failed port's USB IDs in brackets, for a verdict from a port the user picked: ` (1a86:55d3)` or ` (no USB IDs)`.
export const portAt = (v: ConnectVerdict | null): string =>
  v && 'ids' in v && v.ids !== undefined ? ` (${v.ids ?? 'no USB IDs'})` : '';

// Every USB serial port has IDs, the box's included.
const notUsb = (v: ConnectVerdict) => (v.kind === 'busy' || v.kind === 'stuck' || v.kind === 'silent') && v.ids === null;

export const notConnected = (v: ConnectVerdict) =>
  notUsb(v)
    ? "That port (no USB IDs) isn't your box. Plug USB2 into this computer, then pick another."
    : (NOT_CONNECTED[v.kind] ?? NOT_CONNECTED.silent!)(portAt(v));

// The link under Connect: the same chooser with no USB ID filter, for a port the filtered list leaves out.
export const ShowAllPorts = (props: { disabled?: boolean; onClick: () => void }) => (
  <Button variant="subtle" size="compact" disabled={props.disabled} onClick={props.onClick}>
    Show all ports
  </Button>
);

export interface ConnectViewProps {
  supported: boolean;
  secure: boolean;
  error: string | null;
  verdict: ConnectVerdict | null;
  busy: boolean;
  connect: (all?: boolean) => void;
  onSetup?: () => void;
  // For a box this browser remembers and can't find.
  onForget?: () => void;
}

export const ConnectView = (props: ConnectViewProps) => {
  const navigate = useNavigate();
  const boxes = useBoxes();
  const setup = () => (props.onSetup ? props.onSetup() : navigate('/dashboard/setup'));
  // From a box's page, a new box goes through Add box first, since Set up belongs to no box.
  const newBox = () => {
    if (!props.onSetup) boxes.select(NEW_BOX);
    setup();
  };
  const verdict = () => props.verdict;
  const busy = () => props.busy;

  const Connect = (p: { label?: string }) => (
    <Button
      variant="primary"
      loading={busy()}
      disabled={!props.supported || busy()}
      onClick={() => props.connect(false)}
    >
      {busy() ? 'Connecting...' : (p.label ?? 'Connect')}
    </Button>
  );
  const AllPorts = () => <ShowAllPorts disabled={!props.supported || busy()} onClick={() => props.connect(true)} />;

  const NeverInstalled = () => (
    <Button variant="subtle" size="compact" onClick={newBox}>
      Add box
    </Button>
  );

  // Callers mount this inside a panel. Without a usable port the reason leads, as for every other
  // failure, with the wiring under it and no Connect.
  if (!props.supported || !props.secure)
    return (
      <div class="cv">
        <div class="callout callout--warning" role="alert">{props.supported ? BAD_CONTEXT : BAD_BROWSER}</div>
        <WiringPorts />
      </div>
    );

  return (
    <div aria-live="polite" class="cv">
      {/* Above the switch: a flash or update failure has no verdict, and a stale verdict would hide
          it. Ungated on status: an update whose box never came back leaves 'disconnected'. */}
      <Show when={props.error}>
        {(msg) => (
          <div class="callout callout--danger" role="alert">
            {msg()}
          </div>
        )}
      </Show>
      <Switch>
        <Match when={!verdict()}>
          <WiringPorts />
          <div class="acts">
            <Connect />
          </div>
        </Match>

        <Match when={verdict()?.kind === 'unsupported'}>
          <div class="callout callout--warning" role="alert">{BAD_BROWSER}</div>
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>

        <Match when={verdict()?.kind === 'insecure'}>
          <div class="callout callout--warning" role="alert">{BAD_CONTEXT}</div>
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>

        <Match when={verdict()?.kind === 'no-port'}>
          <div class="callout callout--danger" role="alert">
            {notConnected({ kind: 'no-port' })}
          </div>
          <WiringPorts />
          <div class="acts">
            <Connect label="Retry" />
            <Show when={!props.onForget}>
              <NeverInstalled />
            </Show>
          </div>
        </Match>

        <Match when={verdict()?.kind === 'needs-click'}>
          <div class="callout callout--danger" role="alert">
            The browser needs one more click before it asks.
          </div>
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>

        <Match when={['busy', 'tab', 'stuck', 'flashing'].includes(verdict()?.kind ?? '') || (verdict() && notUsb(verdict()!))}>
          <div class="callout callout--danger" role="alert">
            {notConnected(verdict()!)}
          </div>
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>

        <Match when={verdict()?.kind === 'unreadable'}>
          <div class="callout callout--danger" role="alert">
            This computer can't read from the box{portAt(verdict())}. Unplug USB2 and plug it back in.
          </div>
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>

        <Match when={verdict()?.kind === 'silent'}>
          <div class="callout callout--danger" role="alert">
            The box{portAt(verdict())} isn't answering. Check USB1 is plugged in too.
          </div>
          <WiringPorts />
          <div class="acts">
            <Connect label="Retry" />
            <Show when={!props.onForget}>
              <NeverInstalled />
            </Show>
          </div>
        </Match>

        <Match when={verdict()?.kind === 'old-firmware'}>
          {(() => {
            const v = verdict();
            const ver = v?.kind === 'old-firmware' ? v.version : null;
            return (
              <>
                <div class="callout callout--danger" role="alert">
                  <Show when={ver} fallback="This box's firmware is too old to update from here.">
                    {(x) => <>This box runs v{versionString(x())}, too old to update from here.</>}
                  </Show>{' '}
                  Set it up once with the installer. After that it updates in one click.
                </div>
                <div class="acts">
                  <Button variant="primary" onClick={setup}>
                    Set up
                  </Button>
                </div>
              </>
            );
          })()}
        </Match>

        <Match when={verdict()?.kind === 'other'}>
          {(() => {
            const v = verdict();
            return (
              <div class="callout callout--danger" role="alert">
                {notConnected(v ?? { kind: 'other', message: '' })}
                <div class="callout-detail">
                  {v?.kind === 'other' ? v.message : ''}
                </div>
              </div>
            );
          })()}
          <div class="acts">
            <Connect label="Retry" />
          </div>
        </Match>
      </Switch>
      <Show when={!['unsupported', 'insecure', 'old-firmware'].includes(verdict()?.kind ?? '')}>
        <div class="acts">
          <AllPorts />
          <Show when={props.onForget}>
            <Button variant="subtle" size="compact" disabled={busy()} onClick={() => props.onForget!()}>
              Forget
            </Button>
          </Show>
        </div>
      </Show>
    </div>
  );
};

export const ConnectPanel = (props: { onSetup?: () => void }) => {
  const dash = useDashboard();
  return (
    <Switch
      fallback={
        <ConnectView
          supported={dash.supported}
          secure={dash.secure}
          error={dash.error()}
          verdict={dash.verdict()}
          busy={dash.status() === 'connecting'}
          connect={(all) => void dash.connect(all)}
          onSetup={props.onSetup}
        />
      }
    >
      <Match when={dash.held() && !dash.present()}>
        <ConnectView
          supported={dash.supported}
          secure={dash.secure}
          error={dash.error()}
          verdict={dash.verdict() ?? (dash.checking() ? null : { kind: 'no-port' })}
          busy={dash.status() === 'connecting' || dash.checking()}
          connect={(all) => void dash.connect(all)}
          onForget={dash.verdict()?.kind === 'tab' ? undefined : () => void dash.forget()}
        />
      </Match>
      <Match when={dash.status() === 'lost'}>
        <div class="callout callout--danger" role="alert">
          The box isn't answering. Check USB1 is plugged in too.
        </div>
        <div class="acts mid">
          <span class="reconnect" role="status">
            <Progress type="circular" aria-hidden="true" />
            Reconnecting...
          </span>
          <Button variant="secondary" onClick={() => void dash.disconnect()}>
            Disconnect
          </Button>
        </div>
      </Match>
    </Switch>
  );
};
