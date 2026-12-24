import { For, Show, type JSX } from 'solid-js';
import { Chip } from '../../../components/display/Chip';
import {
  DeviceKind,
  deviceKindLabel,
  hasKeyboard,
  hasMouse,
  hasPad,
  imperfectReason,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PadAxis,
  PadOut,
  type PadCaps,
  isCloned,
  isComposite,
  keyLightIds,
  keyLightName,
  macHex,
  nativeHz,
  padIds,
  padKindLabel,
  vidPid,
} from '../../../dashboard/protocol';
import { Panel } from '../../shell/Panel';
import { useDashboard } from './context';
import { touchName } from './pads';

// bcdUSB is binary-coded decimal: 0x0200 -> "2.00", 0x0201 -> "2.01".
const bcd = (n: number) => `${n >> 8}.${(n >> 4) & 0xf}${n & 0xf}`;

// A label and its value, one row of a panel's table.
const Row = (props: { label: string; children: JSX.Element }) => (
  <tr>
    <td>{props.label}</td>
    <td>{props.children}</td>
  </tr>
);

const CapChip = (props: { on: boolean; children: JSX.Element }) => (
  <Chip variant={props.on ? 'success' : 'neutral'}>{props.children}</Chip>
);

const padFields = (pad: PadCaps): { name: string; on: boolean }[] => {
  const any = (cls: number, from: number, to: number) => padIds(pad, cls).some((id) => id >= from && id <= to);
  return [
    { name: 'Left stick', on: any(PAD_AXIS, PadAxis.LeftX, PadAxis.LeftY) },
    { name: 'Right stick', on: any(PAD_AXIS, PadAxis.RightX, PadAxis.RightY) },
    { name: 'Triggers', on: any(PAD_AXIS, PadAxis.LeftTrigger, PadAxis.RightTrigger) },
    { name: 'Gyro', on: any(PAD_MOTION, 0, 2) },
    { name: 'Accelerometer', on: any(PAD_MOTION, 3, 5) },
    { name: touchName(pad.kind), on: any(PAD_TOUCH, 0, 1) },
    { name: 'Motors', on: any(PAD_OUT, PadOut.MotorLow, PadOut.MotorHigh) },
    { name: 'Trigger motors', on: any(PAD_OUT, PadOut.MotorLeftTrigger, PadOut.MotorRightTrigger) },
    { name: 'Haptic actuators', on: any(PAD_OUT, PadOut.HapticLeft, PadOut.HapticRight) },
    { name: 'Trigger effects', on: any(PAD_OUT, PadOut.EffectLeft, PadOut.EffectRight) },
    { name: 'Lights', on: any(PAD_OUT, PadOut.LightColour, PadOut.LightGuide) },
  ];
};

export const CapabilitiesPanel = () => {
  const dash = useDashboard();
  const mouseAttached = () => dash.health()?.mouseAttached === true;
  // The shared poller: the Options panels poll `imperfect` too.
  const device = dash.poll('deviceInfo');
  const caps = dash.poll('caps');
  const imperfect = dash.poll('imperfect');
  const reason = () => (imperfect() ? imperfectReason(imperfect()!) : null);

  return (
    <Panel id="capabilities" title="Capabilities">
      <Show when={caps()} fallback={<p class="mut">No device cloned yet.</p>}>
        {(c) => (
          <>
            <Show when={device() && !isCloned(device()!)}>
              <p class="mut">
                {mouseAttached() || reason() ? 'A device is attached but not cloned; the box log says why.' : 'No device cloned yet.'}
              </p>
            </Show>
            <table class="vals">
              <tbody>
                <Show when={device()?.product}>
                  <Row label="Product">{device()!.product}</Row>
                </Show>
                <Show when={device() && device()!.kind !== DeviceKind.Unknown}>
                  <Row label="Kind">
                    <Chip variant="neutral">{deviceKindLabel(device()!.kind)}</Chip>
                  </Row>
                </Show>
                <Show when={device() && isCloned(device()!)}>
                  <Row label="USB ID">
                    <code>{vidPid(device()!)}</code>
                    <span class="mut"> · USB {bcd(device()!.bcdUsb)}</span>
                  </Row>
                </Show>
                <Show when={dash.version?.()?.mac?.length}>
                  <Row label="Box ID">
                    <code>{macHex(dash.version()!)}</code>
                  </Row>
                </Show>
                <Show when={dash.version?.()?.name}>
                  <Row label="Box name">
                    <code>{dash.version()!.name}</code>
                  </Row>
                </Show>
                <Show when={device() && isCloned(device()!) && !hasMouse(c()) && !hasKeyboard(c()) && !hasPad(c())}>
                  <Row label="Input">
                    <span class="mut">Cloned, with no input features to inject into</span>
                  </Row>
                </Show>
              </tbody>
            </table>

            <Show when={hasMouse(c())}>
              <p class="sublabel">Mouse</p>
              <table class="vals">
                <tbody>
                  <Row label="Buttons">{c().mouse.nButtons}</Row>
                  <Row label="Interfaces">
                    {c().mouse.nHid}
                    {isComposite(c().mouse) ? ' · composite' : ''}
                  </Row>
                  <Row label="Fields">
                    <div class="chips">
                      <CapChip on={c().mouse.hasX}>X axis</CapChip>
                      <CapChip on={c().mouse.hasY}>Y axis</CapChip>
                      <CapChip on={c().mouse.hasWheel}>Wheel</CapChip>
                      <CapChip on={c().mouse.hasPan}>Pan</CapChip>
                      <CapChip on={c().mouse.hasReportId}>Report ID</CapChip>
                    </div>
                  </Row>
                </tbody>
              </table>
            </Show>

            <Show when={hasKeyboard(c())}>
              <p class="sublabel">Keyboard</p>
              <table class="vals">
                <tbody>
                  <Row label="Rollover">{c().keyboard.nkro ? 'NKRO' : `${c().keyboard.nKeys}-key`}</Row>
                  <Row label="Fields">
                    <div class="chips">
                      <CapChip on={c().keyboard.hasConsumer}>Media keys</CapChip>
                      <CapChip on={c().keyboard.hasSystem}>System keys</CapChip>
                      <CapChip on={c().keyboard.hasReportId}>Report ID</CapChip>
                    </div>
                  </Row>
                  <Row label="Lights">
                    <Show when={keyLightIds(c().keyLights).length} fallback={<span class="mut">None</span>}>
                      <div class="chips">
                        <For each={keyLightIds(c().keyLights)}>{(id) => <CapChip on>{keyLightName(id).replace(/ light$/, '')}</CapChip>}</For>
                      </div>
                    </Show>
                  </Row>
                </tbody>
              </table>
            </Show>

            <Show when={hasPad(c())}>
              <p class="sublabel">Game pad</p>
              <table class="vals">
                <tbody>
                  <Row label="Type">{padKindLabel(c().pad.kind)}</Row>
                  <Row label="Pad">
                    <Chip variant={dash.health()?.padAttached ? 'success' : 'neutral'}>
                      {dash.health()?.padAttached ? 'Connected' : 'Not connected'}
                    </Chip>
                  </Row>
                  <Row label="Buttons">{padIds(c().pad, PAD_BTN).length}</Row>
                  <Row label="Fields">
                    <div class="chips">
                      <For each={padFields(c().pad)}>{(f) => <CapChip on={f.on}>{f.name}</CapChip>}</For>
                    </div>
                  </Row>
                </tbody>
              </table>
            </Show>

            <Show when={imperfect() && ((device() && isCloned(device()!)) || reason())}>
              <p class="sublabel">Clone</p>
              <table class="vals">
                <tbody>
                  <Row label="Full clone">
                    <Show when={reason()} fallback={<Chip variant="success">Yes</Chip>}>
                      <Chip variant="warning">No</Chip>
                    </Show>
                  </Row>
                  <Show when={reason()}>
                    <Row label="Reason">{reason()}</Row>
                  </Show>
                  <Show when={device() && isCloned(device()!)}>
                    <Row label="Serial number">
                      <Chip variant={device()?.hasSerial ? 'success' : 'neutral'}>
                        {device()?.hasSerial ? 'Cloned' : 'None'}
                      </Chip>
                    </Row>
                  </Show>
                </tbody>
              </table>
            </Show>
          </>
        )}
      </Show>
    </Panel>
  );
};

const plural = (n: number) => `${n} ${n === 1 ? 'packet' : 'packets'}`;

export const PerformancePanel = () => {
  const dash = useDashboard();
  // The rate describes the pad where the clone is one, and else the mouse or keyboard.
  const device = dash.poll('deviceInfo');
  const isPad = () => device()?.kind === DeviceKind.Pad;
  const attached = () => (isPad() ? dash.health()?.padAttached : dash.health()?.mouseAttached) === true;
  const rate = dash.poll('rate');
  const stats = dash.poll('stats');

  return (
    <Panel id="performance" title="Performance">
      <table class="vals">
        <tbody>
          <Show when={rate()} fallback={<Row label="Report rate">Not measured</Row>}>
            {(r) => (
              <Row label="Report rate">
                <Show
                  when={!r().changeDriven}
                  fallback={<span class="mut">{isPad() ? 'On change' : 'On key change'} (~{Math.round(1_000_000 / r().pollPeriodUs)} Hz polled)</span>}
                >
                  <Show when={attached()} fallback={<span class="mut">{isPad() ? 'No pad connected' : 'No mouse'}</span>}>
                    <Show when={nativeHz(r()) !== null} fallback={<span class="mut">Waiting...</span>}>
                      {nativeHz(r())} Hz
                    </Show>
                  </Show>
                </Show>
              </Row>
            )}
          </Show>
          <Show when={stats()}>
            {(s) => (
              <>
                <Row label="PC delivery">
                  <Chip variant={s().txDrops > 0 || s().txWedges > 0 ? 'warning' : 'success'}>
                    {s().txDrops} dropped, {s().txWedges} recovered
                  </Chip>
                </Row>
                <Row label="Device link">
                  <Chip variant={s().linkRxDrops > 0 ? 'warning' : 'success'}>{s().linkRxDrops} dropped</Chip>
                </Row>
                <Row label="Host link">
                  <Chip variant={s().hostRxDrops > 0 ? 'warning' : 'success'}>{s().hostRxDrops} dropped</Chip>
                </Row>
                {/* Relay drops are stream load, so info rather than warning. */}
                <Row label="Relay">
                  <Chip variant={s().relayDrops > 0 ? 'info' : 'success'}>{s().relayDrops} dropped</Chip>
                </Row>
                <Show when={isPad()}>
                  <Row label="Audio to PC">
                    <Chip variant={s().audioInDrops > 0 ? 'warning' : 'success'}>{plural(s().audioInDrops)} lost</Chip>
                  </Row>
                  <Row label="Audio to pad">
                    <Chip variant={s().audioOutDrops > 0 ? 'warning' : 'success'}>{plural(s().audioOutDrops)} lost</Chip>
                  </Row>
                </Show>
              </>
            )}
          </Show>
        </tbody>
      </table>
    </Panel>
  );
};

const DeviceInfo = () => (
  <>
    <CapabilitiesPanel />
    <PerformancePanel />
  </>
);

export default DeviceInfo;
