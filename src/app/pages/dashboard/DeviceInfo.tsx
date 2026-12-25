import { Show, type JSX } from 'solid-js';
import { Chip } from '../../../components/display/Chip';
import {
  DeviceKind,
  deviceKindLabel,
  hasKeyboard,
  hasMouse,
  hasPad,
  imperfectReason,
  PAD_AXIS,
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

type Parts = [name: string, on: boolean][];

// What a device has, as one line.
const Has = (props: { parts: Parts }) => <>{props.parts.filter(([, on]) => on).map(([name]) => name).join(', ') || 'None'}</>;

// A count of losses is a badge only when there are some.
const Drops = (props: { lost: boolean; variant?: 'info'; children: JSX.Element }) => (
  <Show when={props.lost} fallback={props.children}>
    <Chip variant={props.variant ?? 'warning'}>{props.children}</Chip>
  </Show>
);

const padParts = (pad: PadCaps): Parts => {
  const any = (cls: number, from: number, to: number) => padIds(pad, cls).some((id) => id >= from && id <= to);
  return [
    ['Left stick', any(PAD_AXIS, PadAxis.LeftX, PadAxis.LeftY)],
    ['Right stick', any(PAD_AXIS, PadAxis.RightX, PadAxis.RightY)],
    ['Triggers', any(PAD_AXIS, PadAxis.LeftTrigger, PadAxis.RightTrigger)],
    ['Gyro', any(PAD_MOTION, 0, 2)],
    ['Accelerometer', any(PAD_MOTION, 3, 5)],
    [touchName(pad.kind), any(PAD_TOUCH, 0, 1)],
    ['Motors', any(PAD_OUT, PadOut.MotorLow, PadOut.MotorHigh)],
    ['Trigger motors', any(PAD_OUT, PadOut.MotorLeftTrigger, PadOut.MotorRightTrigger)],
    ['Haptics', any(PAD_OUT, PadOut.HapticLeft, PadOut.HapticRight)],
    ['Trigger effects', any(PAD_OUT, PadOut.EffectLeft, PadOut.EffectRight)],
    ['Lights', any(PAD_OUT, PadOut.LightColour, PadOut.LightGuide)],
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
                {mouseAttached() || reason() ? "The attached device isn't cloned. The Log tab says why." : 'No device cloned yet.'}
              </p>
            </Show>
            <table class="vals">
              <tbody>
                <Show when={device()?.product}>
                  <Row label="Product">{device()!.product}</Row>
                </Show>
                <Show when={device() && device()!.kind !== DeviceKind.Unknown}>
                  <Row label="Kind">
                    {deviceKindLabel(device()!.kind)}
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
                    <Has
                      parts={[
                        ['X axis', c().mouse.hasX],
                        ['Y axis', c().mouse.hasY],
                        ['Wheel', c().mouse.hasWheel],
                        ['Pan', c().mouse.hasPan],
                        ['Report ID', c().mouse.hasReportId],
                      ]}
                    />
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
                    <Has
                      parts={[
                        ['Media keys', c().keyboard.hasConsumer],
                        ['System keys', c().keyboard.hasSystem],
                        ['Report ID', c().keyboard.hasReportId],
                      ]}
                    />
                  </Row>
                  <Row label="Lights">
                    <Has parts={keyLightIds(c().keyLights).map((id) => [keyLightName(id).replace(/ light$/, ''), true])} />
                  </Row>
                </tbody>
              </table>
            </Show>

            <Show when={hasPad(c())}>
              <p class="sublabel">Controller</p>
              <table class="vals">
                <tbody>
                  <Row label="Type">{padKindLabel(c().pad.kind)}</Row>
                  <Row label="Fields">
                    <Has parts={padParts(c().pad)} />
                  </Row>
                </tbody>
              </table>
            </Show>

            <Show when={imperfect() && ((device() && isCloned(device()!)) || reason())}>
              <p class="sublabel">Clone</p>
              <table class="vals">
                <tbody>
                  <Row label="Faithful">
                    <Show when={reason()} fallback="Yes">
                      <Chip variant="warning">No</Chip>
                    </Show>
                  </Row>
                  <Show when={reason()}>
                    <Row label="Reason">{reason()}</Row>
                  </Show>
                  <Show when={device() && isCloned(device()!)}>
                    <Row label="Serial number">
                      {device()?.hasSerial ? 'Cloned' : 'None'}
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
  // RATE describes the controller on a controller's clone, else the mouse or keyboard.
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
                  <Show when={attached()} fallback={<span class="mut">{isPad() ? 'No controller connected' : 'No mouse'}</span>}>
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
                  <Drops lost={s().txDrops > 0 || s().txWedges > 0}>
                    {s().txDrops} dropped, {s().txWedges} recovered
                  </Drops>
                </Row>
                <Row label="Main link">
                  <Drops lost={s().linkRxDrops > 0}>{s().linkRxDrops} dropped</Drops>
                </Row>
                <Row label="USB3 chip link">
                  <Drops lost={s().hostRxDrops > 0}>{s().hostRxDrops} dropped</Drops>
                </Row>
                {/* Relay drops are stream load, so info rather than warning. */}
                <Row label="Relay">
                  <Drops lost={s().relayDrops > 0} variant="info">{s().relayDrops} dropped</Drops>
                </Row>
                <Show when={isPad() || s().audioInDrops > 0 || s().audioOutDrops > 0}>
                  <Row label="Audio to PC">
                    <Drops lost={s().audioInDrops > 0}>{plural(s().audioInDrops)} dropped</Drops>
                  </Row>
                  <Row label="Audio to device">
                    <Drops lost={s().audioOutDrops > 0}>{plural(s().audioOutDrops)} dropped</Drops>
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
