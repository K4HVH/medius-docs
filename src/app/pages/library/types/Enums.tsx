import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Enums: Component = () => {
  return (
    <>
      <PageHeader id="enums">
        <p>
          Most are tied to a wire byte or id. Each type lists its values and conversions.
        </p>
      </PageHeader>
      <DocSection id="device-kind" title="DeviceKind" caption="Clone's primary kind">
        <pre class="api-signature">enum DeviceKind {'{'} Unknown, Keyboard, Mouse, Pad {'}'}</pre>
        <p>
          The <code>kind</code> field of a{' '}
          <A href="/library/types/structs#device-info"><code>DeviceInfo</code></A>, by the box's{' '}
          <A href="/native/commands/requests#device-info">kind rules</A>. It also drives{' '}
          <A href="/library/discovery#find-mouse-box"><code>find_mouse_box</code></A>,{' '}
          <A href="/library/discovery#find-keyboard-box"><code>find_keyboard_box</code></A> and{' '}
          <A href="/library/discovery#find-pad-box"><code>find_pad_box</code></A>.{' '}
          <code>Display</code> prints the lowercase name.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Unknown</code></td><td><code>0</code></td><td>Not a mouse, keyboard or game pad, or nothing cloned: <A href="/library/types/structs#device-info"><code>DeviceInfo::is_cloned</code></A> tells them apart.</td></tr>
              <tr><td><code>Keyboard</code></td><td><code>1</code></td><td>A keyboard.</td></tr>
              <tr><td><code>Mouse</code></td><td><code>2</code></td><td>A mouse.</td></tr>
              <tr><td><code>Pad</code></td><td><code>3</code></td><td>A <A href="/native/gamepads">game pad</A>. A keyboard that also presents a pad reads <code>Keyboard</code>, and <A href="/library/types/structs#caps"><code>Caps::has_pad</code></A> finds its pad.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="action" title="Action" caption="Press / release tri-state">
        <pre class="api-signature">enum Action {'{'} SoftRelease, Press, ForceRelease {'}'}</pre>
        <p>
          The override action for an{' '}
          <A href="/library/inject#inject"><code>inject</code></A> call, on any{' '}
          <A href="/library/types/structs#usage"><code>Usage</code></A> class. The
          discriminant is the wire byte. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;Action&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>SoftRelease</code></td><td><code>0</code></td><td>Drop the box's override, press or force. A hold on the real device stays down.</td></tr>
              <tr><td><code>Press</code></td><td><code>1</code></td><td>Force the input down.</td></tr>
              <tr><td><code>ForceRelease</code></td><td><code>2</code></td><td>Force the input up, masking a hold on the real device.</td></tr>
            </tbody>
          </table>
        </div>
        <p>The two releases differ only under a hold on the real device:</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Not held</th><th>Held on the real device</th></tr></thead>
            <tbody>
              <tr><td><code>Press</code></td><td>down</td><td>down</td></tr>
              <tr><td><code>SoftRelease</code></td><td>up</td><td>down (the native bit stands)</td></tr>
              <tr><td><code>ForceRelease</code></td><td>up</td><td>up (masks native)</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="class" title="Class" caption="Class of a momentary usage">
        <pre class="api-signature">enum Class {'{'} Button, Key, Media, PadButton, PadTouch, KeyLight {'}'}</pre>
        <p>
          The class byte of a <A href="/library/types/structs#usage"><code>Usage</code></A>, the same in
          every command that <A href="/native/commands/usage">addresses a control</A>. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;Class&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Button</code></td><td><code>0</code></td><td>A mouse button; id is a <A href="/library/types/structs#button"><code>Button</code></A> id (0 = LEFT .. 4 = SIDE2).</td></tr>
              <tr><td><code>Key</code></td><td><code>1</code></td><td>A keyboard key; id is a HID keycode (0xE0 .. 0xE7 is a modifier).</td></tr>
              <tr><td><code>Media</code></td><td><code>2</code></td><td>A media usage; id is a 16-bit Consumer usage.</td></tr>
              <tr><td><code>PadButton</code></td><td><code>12</code></td><td>A game pad button; id is a <A href="/library/types/enums#pad-button"><code>PadButton</code></A> id.</td></tr>
              <tr><td><code>PadTouch</code></td><td><code>15</code></td><td>A finger on a pad's touchpad; id is a <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A> id.</td></tr>
              <tr><td><code>KeyLight</code></td><td><code>17</code></td><td>A keyboard's light, held while lit; id is a <A href="/library/types/enums#key-light"><code>KeyLight</code></A> id. <A href="/library/output"><code>output</code></A> sets one.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="catch-class" title="CatchClass" caption="What a catch subscription addresses">
        <pre class="api-signature">{`enum CatchClass { Button, Key, Media, Axis,
                  HidIn, HidOut, VendorInterrupt, VendorBulk, Control, Emit, Bus, ClipTransfer,
                  PadButton, PadAxis, PadMotion, PadTouch, PadOutput, KeyLight }`}</pre>
        <p>
          The address space a{' '}
          <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A> picks from, and
          the <code>class</code> of a{' '}
          <A href="/library/types/structs#traffic-event"><code>TrafficEvent</code></A>. Convert with{' '}
          <code>as_u8()</code> and <code>from_u8(u8) -&gt; Option&lt;CatchClass&gt;</code>. Split it
          with <code>is_input()</code> and <code>is_traffic()</code>.{' '}
          <code>direction_meaning()</code> returns a{' '}
          <A href="/library/types/enums#direction-meaning"><code>DirectionMeaning</code></A>.
        </p>
        <p>
          Eight classes address USB traffic, and{' '}
          <A href="/library/types/enums#traffic-class"><code>TrafficClass</code></A> holds the same eight.
          The other ten address controls, at the byte values every command uses.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>id</th><th>Blanket</th></tr></thead>
            <tbody>
              <tr><td><code>Button</code></td><td><code>0</code></td><td>a <A href="/library/types/structs#button"><code>Button</code></A> id (0 = LEFT .. 4 = SIDE2).</td><td>every mouse button.</td></tr>
              <tr><td><code>Key</code></td><td><code>1</code></td><td>a HID keycode (<code>0xE0 .. 0xE7</code> is a modifier).</td><td>every key and modifier.</td></tr>
              <tr><td><code>Media</code></td><td><code>2</code></td><td>a 16-bit Consumer usage.</td><td>every media usage.</td></tr>
              <tr><td><code>Axis</code></td><td><code>3</code></td><td>an <A href="/library/types/enums#axis"><code>Axis</code></A>: X, Y, the wheel, or pan.</td><td>every axis.</td></tr>
              <tr><td><code>HidIn</code></td><td><code>4</code></td><td>an interface number on the real device.</td><td>every HID interface.</td></tr>
              <tr><td><code>HidOut</code></td><td><code>5</code></td><td>an endpoint number.</td><td>every interrupt-OUT endpoint.</td></tr>
              <tr><td><code>VendorInterrupt</code></td><td><code>6</code></td><td>an endpoint number.</td><td>every vendor interrupt endpoint.</td></tr>
              <tr><td><code>VendorBulk</code></td><td><code>7</code></td><td>an endpoint number.</td><td>every vendor bulk endpoint.</td></tr>
              <tr><td><code>Control</code></td><td><code>8</code></td><td>an endpoint number (<code>0</code> = EP0; on EP0, every class and vendor request and each standard request the clone relays).</td><td>every control endpoint.</td></tr>
              <tr><td><code>Emit</code></td><td><code>9</code></td><td>an endpoint number on the clone.</td><td>every emitting endpoint.</td></tr>
              <tr><td><code>Bus</code></td><td><code>10</code></td><td>unused; a bus event has no id.</td><td>every bus event.</td></tr>
              <tr><td><code>ClipTransfer</code></td><td><code>11</code></td><td>the endpoint number (<code>0</code> = EP0) a <A href="/library/clip#frame">clip</A>'s transfer ran on.</td><td>every control endpoint.</td></tr>
              <tr><td><code>PadButton</code></td><td><code>12</code></td><td>a <A href="/library/types/enums#pad-button"><code>PadButton</code></A> id.</td><td>every pad button.</td></tr>
              <tr><td><code>PadAxis</code></td><td><code>13</code></td><td>a <A href="/library/types/enums#pad-axis"><code>PadAxis</code></A> id.</td><td>every stick axis and trigger.</td></tr>
              <tr><td><code>PadMotion</code></td><td><code>14</code></td><td>a <A href="/library/types/enums#pad-motion"><code>PadMotion</code></A> id.</td><td>the gyro and accelerometer.</td></tr>
              <tr><td><code>PadTouch</code></td><td><code>15</code></td><td>a <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A> id.</td><td>both fingers.</td></tr>
              <tr><td><code>PadOutput</code></td><td><code>16</code></td><td>a <A href="/library/types/enums#pad-output"><code>PadOutput</code></A> id.</td><td>every motor, actuator, trigger effect and light.</td></tr>
              <tr><td><code>KeyLight</code></td><td><code>17</code></td><td>a <A href="/library/types/enums#key-light"><code>KeyLight</code></A> id.</td><td>every light the keyboard has.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A blanket is one table entry, not one per id. <code>CatchFilter::watch_class(c)</code> and{' '}
          <code>traffic_class(c)</code> are the per-class blankets, and{' '}
          <code>CatchFilter::everything()</code> is the wildcard over all eighteen. The wire sentinels
          never appear in Rust.
        </p>
        <p>
          The input classes are captured at the emission merge point, <em>before</em>{' '}
          <A href="/library/lock#lock">lock</A> suppression and{' '}
          <A href="/library/inject#inject">injection</A>, so a locked input still reports.{' '}
          <code>Emit</code> is the far end of the same path: what the clone emitted.
        </p>
        <pre class="diagram">{`real device --> [ merge point ] --> locks --> injection --> [ clone emits ] --> game PC
                       |                                           |
          Button / Key / Media / Axis                            Emit
          PadButton / PadAxis / PadMotion / PadTouch`}</pre>
        <p>
          <code>PadOutput</code> and <code>KeyLight</code> report what the PC set, before a lock, a
          transform or an <A href="/library/output"><code>output</code></A> changes it.{' '}
          <code>is_input()</code> and <code>is_traffic()</code> are both <code>false</code> for them.
        </p>
        <p>
          Each traffic event is tapped on one of the box's two chips, and its{' '}
          <A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A> names the chip.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Capture, CatchFilter, Direction, TrafficClass};

// The same target, once as a lock and once as a catch.
device.lock(Button::SIDE1, Direction::Both)?;                    // suppressed in the emitted report
let stream = device.catch_events([
    CatchFilter::watch(Button::SIDE1).on_press(),                // the tap is before suppression
])?;

// A byte-oriented class instead: one vendor interrupt endpoint, IN only, 16 bytes a packet.
let trace = device.catch_events([
    CatchFilter::traffic(TrafficClass::VendorInterrupt, 3)
        .inbound()
        .with_capture(Capture::First(16)),
])?;`}</code></pre>
      </DocSection>

      <DocSection id="direction-meaning" title="DirectionMeaning" caption="Direction reading per catch class">
        <pre class="api-signature">enum DirectionMeaning {'{'} Edge, Sign, Flow, Unused {'}'}</pre>
        <p>
          What <code>CatchClass::direction_meaning()</code> returns.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th><th>Classes</th></tr></thead>
            <tbody>
              <tr><td><code>Edge</code></td><td><code>PRESS</code> or <code>RELEASE</code>.</td><td><code>Button</code>, <code>Key</code>, <code>Media</code>, <code>PadButton</code>, <code>PadTouch</code>, <code>KeyLight</code></td></tr>
              <tr><td><code>Sign</code></td><td>The sign of a delta.</td><td><code>Axis</code></td></tr>
              <tr><td><code>Flow</code></td><td><code>IN</code> or <code>OUT</code>.</td><td>the eight traffic classes</td></tr>
              <tr><td><code>Unused</code></td><td>Events arrive whatever the direction.</td><td><code>PadAxis</code>, <code>PadMotion</code>, <code>PadOutput</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="traffic-class" title="TrafficClass" caption="Byte-oriented half of the address space">
        <pre class="api-signature">enum TrafficClass {'{'} HidIn, HidOut, VendorInterrupt, VendorBulk, Control, Emit, Bus, ClipTransfer {'}'}</pre>
        <p>
          The eight packet-carrying classes, at their{' '}
          <A href="/library/types/enums#catch-class"><code>CatchClass</code></A> byte values. It's a
          separate enum, so <code>CatchFilter::traffic</code> can't take an input class.{' '}
          <code>TrafficClass::ALL</code> lists them, and <code>From</code> and <code>TryFrom</code>{' '}
          convert both ways.
        </p>
      </DocSection>

      <DocSection id="capture" title="Capture" caption="How much of each packet to keep">
        <pre class="api-signature">enum Capture {'{'} Whole, First(u8) {'}'}</pre>
        <p>
          Traffic classes only: a capture on an input class, which carries no packet, is refused.
        </p>
        <p>
          It's a ceiling. The box holds one entry per address and cuts once, so another subscriber
          naming the same address with a wider capture raises yours too. <code>First(0)</code> is{' '}
          <code>Whole</code>. <code>bytes()</code> returns <code>Option&lt;u8&gt;</code>, and{' '}
          <code>widest()</code> resolves two captures.
        </p>
      </DocSection>

      <DocSection id="input" title="Input" caption="One decoded input">
        <pre class="api-signature">{`enum Input {
    Press(Usage), Release(Usage),
    Motion { dx: i16, dy: i16, dz: i16, pan: i16 },
    PadAxes { left_x: i16, left_y: i16, right_x: i16, right_y: i16,
              left_trigger: u16, right_trigger: u16 },
    PadMotion { gyro_x: i32, gyro_y: i32, gyro_z: i32,
                accel_x: i32, accel_y: i32, accel_z: i32 },
    PadTouch { finger: PadTouch, down: bool, at: Touch },
}`}</pre>
        <p>
          What <A href="/library/catch#input-events"><code>input_events</code></A> yields, wrapped in
          an <A href="/library/types/structs#input-event"><code>InputEvent</code></A> with its
          timestamp.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Press</code>, <code>Release</code></td><td>A button, key, media usage, pad button or finger went down or came up.</td></tr>
              <tr><td><code>Motion</code></td><td>The deltas of one native report: X, Y, the wheel and AC Pan.</td></tr>
              <tr><td><code>PadAxes</code></td><td>The sticks and triggers after one of them changed. An axis the pad lacks reads <code>0</code>.</td></tr>
              <tr><td><code>PadMotion</code></td><td>The gyro, in thousandths of a degree a second, and the accelerometer, in millionths of g.</td></tr>
              <tr><td><code>PadTouch</code></td><td>A finger's contact and position. Once it lifts, <code>at</code> holds its last position.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>usage()</code></td><td><code>Option&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code></td><td>The usage pressed or released, or <code>None</code> for any other variant.</td></tr>
              <tr><td><code>is_press()</code>, <code>is_release()</code></td><td><code>bool</code></td><td>Whether it's that edge.</td></tr>
              <tr><td><code>direction()</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td><code>PRESS</code> or <code>RELEASE</code>, or <code>Both</code> for any other variant.</td></tr>
              <tr><td><code>axes()</code></td><td><code>impl Iterator&lt;Item = (<A href="/library/types/enums#axis">Axis</A>, i16)&gt;</code></td><td>Each axis a <code>Motion</code> moved, with its delta. Empty for any other variant.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="motion" title="Motion" caption="Control and amount for move_axis">
        <pre class="api-signature">{`enum Motion {
    Cursor { dx: i16, dy: i16 }, Wheel(i16), Pan(i16),
    Stick { stick: PadStick, x: i32, y: i32 },
    Trigger { trigger: PadTrigger, value: i32 },
    Gyro { x: i32, y: i32, z: i32 },
    Accel { x: i32, y: i32, z: i32 },
    Finger { finger: PadTouch, x: u16, y: u16 },
}`}</pre>
        <p>
          What <A href="/library/move#move"><code>move_axis</code></A> takes. A mouse axis moves by a delta,
          over the full <code>i16</code> range, and a pad control moves to a value.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Moves</th><th>Same as</th></tr></thead>
            <tbody>
              <tr><td><code>Cursor</code></td><td>the pointer, on X and Y</td><td><A href="/library/move#move-rel"><code>move_rel</code></A></td></tr>
              <tr><td><code>Wheel</code></td><td>the wheel</td><td><A href="/library/move#wheel"><code>wheel</code></A></td></tr>
              <tr><td><code>Pan</code></td><td>AC Pan (horizontal scroll)</td><td><A href="/library/move#pan"><code>pan</code></A></td></tr>
              <tr><td><code>Stick</code></td><td>both axes of a stick</td><td><A href="/library/move#move-stick"><code>move_stick</code></A></td></tr>
              <tr><td><code>Trigger</code></td><td>a trigger's pull</td><td><A href="/library/move#move-trigger"><code>move_trigger</code></A></td></tr>
              <tr><td><code>Gyro</code></td><td>the gyro, on all three axes</td><td><A href="/library/move#move-gyro"><code>move_gyro</code></A></td></tr>
              <tr><td><code>Accel</code></td><td>the accelerometer, on all three axes</td><td><A href="/library/move#move-accel"><code>move_accel</code></A></td></tr>
              <tr><td><code>Finger</code></td><td>an injected finger's position</td><td><A href="/library/move#move-finger"><code>move_finger</code></A></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="move-timing" title="MoveTiming" caption="When a move reaches the game PC">
        <pre class="api-signature">enum MoveTiming {'{'} Ride, Now {'}'}</pre>
        <p>
          The <A href="/library/move#move"><code>move_axis</code></A> timing argument, against{' '}
          <A href="/library/options#set-movement-riding">movement riding</A> and{' '}
          <A href="/library/options#set-spread">spreading</A>. Defaults to <code>Ride</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Ride</code></td><td><code>0x00</code></td><td>Follow both options: a mouse delta waits for a native cursor-motion report while riding is on, and X and Y spread while spreading is on. A pad value spreads, and never waits.</td></tr>
              <tr><td><code>Now</code></td><td><code>0x01</code></td><td>Emit whole on the next report, native or not, whatever the options are.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pending-motion" title="PendingMotion" caption="What a move does to held motion">
        <pre class="api-signature">enum PendingMotion {'{'} Keep, Flush, Discard {'}'}</pre>
        <p>
          The <A href="/library/move#move"><code>move_axis</code></A> pending argument, for motion
          already held for a ride. Defaults to <code>Keep</code>, and does nothing with a pad control.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Keep</code></td><td><code>0x00</code></td><td>Leave held motion for its ride.</td></tr>
              <tr><td><code>Flush</code></td><td><code>0x02</code></td><td>Emit held motion now, ignoring the ride window (<A href="/library/move#flush-motion"><code>flush_motion</code></A>).</td></tr>
              <tr><td><code>Discard</code></td><td><code>0x04</code></td><td>Drop held motion (<A href="/library/move#discard-motion"><code>discard_motion</code></A>).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="axis" title="Axis" caption="Single relative axis">
        <pre class="api-signature">enum Axis {'{'} X, Y, Wheel, Pan {'}'}</pre>
        <p>
          A <A href="/library/lock#lock-axis"><code>lock_axis</code></A> or{' '}
          <A href="/library/types/enums#lock-target"><code>LockTarget::Axis</code></A> names one, with a{' '}
          <A href="/library/types/enums#direction"><code>Direction</code></A> for the sign.
          Convert with <code>as_u16()</code> and <code>from_u16()</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>X</code></td><td><code>0</code></td><td>The X cursor axis.</td></tr>
              <tr><td><code>Y</code></td><td><code>1</code></td><td>The Y cursor axis.</td></tr>
              <tr><td><code>Wheel</code></td><td><code>2</code></td><td>The wheel.</td></tr>
              <tr><td><code>Pan</code></td><td><code>3</code></td><td>AC Pan (horizontal scroll).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-button" title="PadButton" caption="Game pad button">
        <pre class="api-signature">enum PadButton {'{'} South, East, West, North, Back, Guide, Start, ..., Misc6, N1, ..., N32 {'}'}</pre>
        <p>
          The same names on every kind of pad.{' '}
          <A href="/native/commands/usage#pad-buttons">Pad button ids</A> gives each one's place on an
          Xbox, PlayStation or Switch pad. It converts <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>South</code>, <code>East</code>, <code>West</code>, <code>North</code></td><td><code class="nw">0-3</code></td><td>The face buttons.</td></tr>
              <tr><td><code>Back</code>, <code>Guide</code>, <code>Start</code></td><td><code class="nw">4-6</code></td><td>The middle buttons.</td></tr>
              <tr><td><code>LeftStick</code>, <code>RightStick</code></td><td><code class="nw">7-8</code></td><td>A stick pressed in.</td></tr>
              <tr><td><code>LeftShoulder</code>, <code>RightShoulder</code></td><td><code class="nw">9-10</code></td><td>The shoulder buttons.</td></tr>
              <tr><td><code>DpadUp</code>, <code>DpadDown</code>, <code>DpadLeft</code>, <code>DpadRight</code></td><td><code class="nw">11-14</code></td><td>The D-pad.</td></tr>
              <tr><td><code>Misc1</code></td><td><code>15</code></td><td>Share, mute or Capture.</td></tr>
              <tr><td><code>RightPaddle1</code>, <code>LeftPaddle1</code>, <code>RightPaddle2</code>, <code>LeftPaddle2</code></td><td><code class="nw">16-19</code></td><td>The back buttons.</td></tr>
              <tr><td><code>Touchpad</code></td><td><code>20</code></td><td>The touchpad pressed in.</td></tr>
              <tr><td><code>Misc2</code> .. <code>Misc6</code></td><td><code class="nw">21-25</code></td><td>Further buttons.</td></tr>
              <tr><td><code>N1</code> .. <code>N32</code></td><td><code class="nw">32-63</code></td><td>A generic pad's buttons in the order it lists them.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Each pad enum with an id has <code>ALL</code> (every variant), <code>as_u16()</code> and{' '}
          <code>from_u16(u16) -&gt; Option&lt;Self&gt;</code>.
        </p>
      </DocSection>
      <DocSection id="pad-axis" title="PadAxis" caption="Stick axis or trigger">
        <pre class="api-signature">enum PadAxis {'{'} LeftX, LeftY, RightX, RightY, LeftTrigger, RightTrigger {'}'}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>LeftX</code>, <code>LeftY</code></td><td><code class="nw">0, 1</code></td><td>The left stick, <code>-32768</code> to <code>32767</code>, right and down positive.</td></tr>
              <tr><td><code>RightX</code>, <code>RightY</code></td><td><code class="nw">2, 3</code></td><td>The right stick, the same.</td></tr>
              <tr><td><code>LeftTrigger</code>, <code>RightTrigger</code></td><td><code class="nw">4, 5</code></td><td>A trigger, <code>0</code> at rest to <code>65535</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-stick" title="PadStick" caption="Stick of a game pad">
        <pre class="api-signature">enum PadStick {'{'} Left, Right {'}'}</pre>
        <p>
          Both axes together, which <A href="/library/move#move-stick"><code>move_stick</code></A> moves.{' '}
          <code>PadStick::ALL</code> holds both.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Its axes</th></tr></thead>
            <tbody>
              <tr><td><code>Left</code></td><td><code>PadAxis::LeftX</code>, <code>PadAxis::LeftY</code></td></tr>
              <tr><td><code>Right</code></td><td><code>PadAxis::RightX</code>, <code>PadAxis::RightY</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-trigger" title="PadTrigger" caption="Trigger of a game pad">
        <pre class="api-signature">enum PadTrigger {'{'} Left, Right {'}'}</pre>
        <p>
          The trigger whose pull <A href="/library/move#move-trigger"><code>move_trigger</code></A> sets, or
          whose effect <A href="/library/output#trigger-effect"><code>output</code></A> sets.{' '}
          <code>PadTrigger::ALL</code> holds both.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Its pull</th><th>Its effect</th></tr></thead>
            <tbody>
              <tr><td><code>Left</code></td><td><code>PadAxis::LeftTrigger</code></td><td><code>PadOutput::EffectLeft</code></td></tr>
              <tr><td><code>Right</code></td><td><code>PadAxis::RightTrigger</code></td><td><code>PadOutput::EffectRight</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-motion" title="PadMotion" caption="Gyro or accelerometer axis">
        <pre class="api-signature">enum PadMotion {'{'} GyroX, GyroY, GyroZ, AccelX, AccelY, AccelZ {'}'}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th><th>Positive</th></tr></thead>
            <tbody>
              <tr><td><code>GyroX</code></td><td><code>0</code></td><td>Pitch, in thousandths of a degree a second.</td><td>The far edge rises.</td></tr>
              <tr><td><code>GyroY</code></td><td><code>1</code></td><td>Yaw, as <code>GyroX</code>.</td><td>The pad turns left.</td></tr>
              <tr><td><code>GyroZ</code></td><td><code>2</code></td><td>Roll, as <code>GyroX</code>.</td><td>The right side rises.</td></tr>
              <tr><td><code>AccelX</code>, <code>AccelY</code>, <code>AccelZ</code></td><td><code class="nw">3-5</code></td><td>Acceleration, in millionths of g. A pad lying flat reads <code>1000000</code> on <code>AccelY</code>.</td><td>Right, up, towards the player.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-touch" title="PadTouch" caption="Finger on the touchpad">
        <pre class="api-signature">enum PadTouch {'{'} First, Second {'}'}</pre>
        <p>
          It converts <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code> for the
          contact. <A href="/library/move#move-finger"><code>move_finger</code></A> sets the position.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>First</code></td><td><code>0</code></td><td>The first finger, or a Steam Controller's left trackpad.</td></tr>
              <tr><td><code>Second</code></td><td><code>1</code></td><td>The second finger, or a Steam Controller's right trackpad.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-touch-axis" title="PadTouchAxis" caption="Axis of a finger's position">
        <pre class="api-signature">enum PadTouchAxis {'{'} FirstX, FirstY, SecondX, SecondY {'}'}</pre>
        <p>
          A finger's position, as an offset from the touchpad's centre: <code>-32768</code> to{' '}
          <code>32767</code>, and <code>0</code> while the finger is up. A{' '}
          <A href="/library/transform#kinds">transform</A> and a{' '}
          <A href="/library/clip#input-triggers">clip trigger</A> take one.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>FirstX</code>, <code>FirstY</code></td><td><code class="nw">2, 3</code></td><td>The first finger, right and down positive.</td></tr>
              <tr><td><code>SecondX</code>, <code>SecondY</code></td><td><code class="nw">4, 5</code></td><td>The second finger, the same.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-motor" title="PadMotor" caption="Rumble motor">
        <pre class="api-signature">enum PadMotor {'{'} Low, High, LeftTrigger, RightTrigger {'}'}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Low</code></td><td><code>0</code></td><td>The heavy motor. A level is <code>0</code> to <code>65535</code>.</td></tr>
              <tr><td><code>High</code></td><td><code>1</code></td><td>The light motor.</td></tr>
              <tr><td><code>LeftTrigger</code>, <code>RightTrigger</code></td><td><code class="nw">2, 3</code></td><td>The motors in the triggers.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-haptic" title="PadHaptic" caption="Haptic actuator">
        <pre class="api-signature">enum PadHaptic {'{'} Left, Right {'}'}</pre>
        <p>
          The game drives an actuator with audio samples, so{' '}
          <A href="/library/lock#scale"><code>scale</code></A> and{' '}
          <A href="/library/lock#lock"><code>lock</code></A> take one, and{' '}
          <A href="/library/output"><code>output</code></A> doesn't.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Left</code></td><td><code>4</code></td><td>The left actuator.</td></tr>
              <tr><td><code>Right</code></td><td><code>5</code></td><td>The right actuator.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-light" title="PadLight" caption="Light on a game pad">
        <pre class="api-signature">enum PadLight {'{'} Colour, Player, Mute, Guide {'}'}</pre>
        <p>
          <A href="/library/output#values"><code>output</code></A> lists what each one takes. A{' '}
          <A href="/library/transform#kinds">transform</A> takes <code>Mute</code> and <code>Guide</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Colour</code></td><td><code>8</code></td><td>The colour light.</td></tr>
              <tr><td><code>Player</code></td><td><code>9</code></td><td>The player lights.</td></tr>
              <tr><td><code>Mute</code></td><td><code>10</code></td><td>The mute button's light.</td></tr>
              <tr><td><code>Guide</code></td><td><code>11</code></td><td>The guide button's light.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="key-light" title="KeyLight" caption="Light on a keyboard">
        <pre class="api-signature">enum KeyLight {'{'} NumLock, CapsLock, ScrollLock, Compose, Kana, Other(u8) {'}'}</pre>
        <p>
          Named by its HID LED usage. It converts{' '}
          <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code> for a catch, a transform
          or a clip trigger, and <A href="/library/output"><code>output</code></A> sets it.{' '}
          <code>as_u16()</code> and <code>from_u16(u16) -&gt; Option&lt;KeyLight&gt;</code> convert the id.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>NumLock</code></td><td><code>1</code></td><td>Num Lock.</td></tr>
              <tr><td><code>CapsLock</code></td><td><code>2</code></td><td>Caps Lock.</td></tr>
              <tr><td><code>ScrollLock</code></td><td><code>3</code></td><td>Scroll Lock.</td></tr>
              <tr><td><code>Compose</code></td><td><code>4</code></td><td>Compose.</td></tr>
              <tr><td><code>Kana</code></td><td><code>5</code></td><td>Kana.</td></tr>
              <tr><td><code>Other(u8)</code></td><td><code class="nw">6-63</code></td><td>Any other LED usage.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-output" title="PadOutput" caption="Motor, actuator, effect or light the game sets">
        <pre class="api-signature">{`enum PadOutput { MotorLow, MotorHigh, MotorLeftTrigger, MotorRightTrigger,
                 HapticLeft, HapticRight, EffectLeft, EffectRight,
                 LightColour, LightPlayer, LightMute, LightGuide }`}</pre>
        <p>
          What <A href="/library/types/structs#catch-filter"><code>watch_pad_output</code></A> and a{' '}
          <A href="/library/clip#input-triggers">clip trigger</A> take. A{' '}
          <A href="/library/types/enums#pad-motor"><code>PadMotor</code></A>,{' '}
          <A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A> or{' '}
          <A href="/library/types/enums#pad-light"><code>PadLight</code></A> converts into one.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MotorLow</code> .. <code>MotorRightTrigger</code></td><td><code class="nw">0-3</code></td><td>A motor's level.</td></tr>
              <tr><td><code>HapticLeft</code>, <code>HapticRight</code></td><td><code class="nw">4, 5</code></td><td>An actuator's audio.</td></tr>
              <tr><td><code>EffectLeft</code>, <code>EffectRight</code></td><td><code class="nw">6, 7</code></td><td>A trigger's effect.</td></tr>
              <tr><td><code>LightColour</code></td><td><code>8</code></td><td>The light's colour.</td></tr>
              <tr><td><code>LightPlayer</code></td><td><code>9</code></td><td>The player lights.</td></tr>
              <tr><td><code>LightMute</code></td><td><code>10</code></td><td>The mute button's light.</td></tr>
              <tr><td><code>LightGuide</code></td><td><code>11</code></td><td>The guide button's light.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="output-target" title="OutputTarget" caption="Motor, trigger or light an output sets">
        <pre class="api-signature">enum OutputTarget {'{'} PadMotor(PadMotor), PadTrigger(PadTrigger), PadLight(PadLight), KeyLight(KeyLight) {'}'}</pre>
        <p>
          What <A href="/library/output#output"><code>output</code></A> addresses. Each payload type converts{' '}
          <code>Into&lt;OutputTarget&gt;</code>. <code>class_id()</code> returns the wire{' '}
          <code>(class, id)</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Payload</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>PadMotor</code></td><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td>A motor's level.</td></tr>
              <tr><td><code>PadTrigger</code></td><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td>The effect on a trigger.</td></tr>
              <tr><td><code>PadLight</code></td><td><A href="/library/types/enums#pad-light"><code>PadLight</code></A></td><td>One of a pad's lights.</td></tr>
              <tr><td><code>KeyLight</code></td><td><A href="/library/types/enums#key-light"><code>KeyLight</code></A></td><td>One of a keyboard's lights.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="output-value" title="OutputValue" caption="Value an output takes">
        <pre class="api-signature">enum OutputValue {'{'} Level(i32), On(bool), Colour(Rgb), Effect(TriggerEffect) {'}'}</pre>
        <p>
          The second argument of <A href="/library/output#output"><code>output</code></A>, which lists{' '}
          <A href="/library/output#values">what each target takes</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Converts from</th><th>For</th></tr></thead>
            <tbody>
              <tr><td><code>Level</code></td><td><code>i32</code>, <code>u16</code>, <code>u8</code></td><td>a motor, or the player, mute or guide light</td></tr>
              <tr><td><code>On</code></td><td><code>bool</code></td><td>a keyboard's light</td></tr>
              <tr><td><code>Colour</code></td><td><A href="/library/types/structs#rgb"><code>Rgb</code></A></td><td>a pad's colour light</td></tr>
              <tr><td><code>Effect</code></td><td><A href="/library/types/structs#trigger-effect"><code>TriggerEffect</code></A></td><td>a trigger</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="release-target" title="ReleaseTarget" caption="Press or output a release ends">
        <pre class="api-signature">enum ReleaseTarget {'{'} Usage(Usage), Output(OutputTarget) {'}'}</pre>
        <p>
          What <A href="/library/inject#press"><code>release</code></A> takes, on{' '}
          <code>Device</code> and in a clip.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Converts from</th><th>Ends</th></tr></thead>
            <tbody>
              <tr><td><code>Usage</code></td><td><A href="/library/types/structs#usage"><code>Usage</code></A>, <code>Button</code>, <code>Key</code>, <code>MediaKey</code>, <code>PadButton</code>, <code>PadTouch</code></td><td>a press or force-release</td></tr>
              <tr><td><code>Output</code></td><td><A href="/library/types/enums#output-target"><code>OutputTarget</code></A>, <code>PadMotor</code>, <code>PadTrigger</code>, <code>PadLight</code>, <code>KeyLight</code></td><td>an <A href="/library/output#release">output</A></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-kind" title="PadKind" caption="Kind of game pad">
        <pre class="api-signature">enum PadKind {'{'} None, Gip, XInput, DualSense, Ds4, SwitchPro, Steam, Generic {'}'}</pre>
        <p>
          The <code>kind</code> of a <A href="/library/types/structs#pad-caps"><code>PadCaps</code></A>.{' '}
          <code>as_u8()</code> and <code>from_u8(u8) -&gt; Option&lt;PadKind&gt;</code> convert the wire
          byte. In a <A href="/library/requests#caps"><code>caps()</code></A> reply, a kind this build
          doesn't name reads <code>Generic</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>None</code></td><td><code>0</code></td><td>No pad.</td></tr>
              <tr><td><code>Gip</code></td><td><code>1</code></td><td>An Xbox One, Xbox Series or licensed pad.</td></tr>
              <tr><td><code>XInput</code></td><td><code>2</code></td><td>An Xbox 360 pad, or a pad in that mode.</td></tr>
              <tr><td><code>DualSense</code></td><td><code>3</code></td><td>A DualSense or DualSense Edge.</td></tr>
              <tr><td><code>Ds4</code></td><td><code>4</code></td><td>A DualShock 4.</td></tr>
              <tr><td><code>SwitchPro</code></td><td><code>5</code></td><td>A Switch Pro Controller.</td></tr>
              <tr><td><code>Steam</code></td><td><code>6</code></td><td>A Steam Controller, 2015 or 2026.</td></tr>
              <tr><td><code>Generic</code></td><td><code>7</code></td><td>Any other HID joystick or game pad.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-output-value" title="PadOutputValue" caption="Value of an output the game set">
        <pre class="api-signature">{`enum PadOutputValue {
    Motor { motor: PadMotor, level: u16, duration: Option<Duration> },
    Haptic { haptic: PadHaptic, peak: u16 },
    Effect { trigger: PadTrigger, effect: PadEffect },
    Colour(Rgb),
    Player(u8), Mute(u8), Guide(u8),
}`}</pre>
        <p>
          The <code>value</code> of a{' '}
          <A href="/library/types/structs#pad-output-event"><code>PadOutputEvent</code></A>, read before a{' '}
          <A href="/library/lock#lock">lock</A>, a <A href="/library/transform">transform</A> or an{' '}
          <A href="/library/output"><code>output</code></A> changes it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Motor</code></td><td>The motor's level, <code>0</code> to <code>65535</code>, and how long it lasts. <code>None</code> lasts until the game changes it.</td></tr>
              <tr><td><code>Haptic</code></td><td>The loudest audio sample since the event before, <code>0</code> to <code>32768</code>.</td></tr>
              <tr><td><code>Effect</code></td><td>The <A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A> and its <A href="/library/types/structs#pad-effect"><code>PadEffect</code></A>.</td></tr>
              <tr><td><code>Colour</code></td><td>The light's colour, an <A href="/library/types/structs#rgb"><code>Rgb</code></A>.</td></tr>
              <tr><td><code>Player</code></td><td>The player lights, one bit a light.</td></tr>
              <tr><td><code>Mute</code></td><td>The mute button's light: <code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td><code>Guide</code></td><td>The guide button's light: its brightness, <code>0</code> off.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-effect-kind" title="PadEffectKind" caption="Kind of trigger effect">
        <pre class="api-signature">enum PadEffectKind {'{'} Off, Feedback, Weapon, Vibration, Other {'}'}</pre>
        <p>
          The <code>kind</code> of a <A href="/library/types/structs#pad-effect"><code>PadEffect</code></A> or a{' '}
          <A href="/library/types/structs#trigger-effect"><code>TriggerEffect</code></A>.{' '}
          <code>as_u8()</code> and <code>from_u8(u8)</code> convert the wire byte.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Off</code></td><td><code>0</code></td><td>No resistance.</td></tr>
              <tr><td><code>Feedback</code></td><td><code>1</code></td><td>Resistance from <code>start</code> to <code>end</code>.</td></tr>
              <tr><td><code>Weapon</code></td><td><code>2</code></td><td>Resistance from <code>start</code> that gives way at <code>end</code>.</td></tr>
              <tr><td><code>Vibration</code></td><td><code>3</code></td><td>Vibration from <code>start</code> to <code>end</code>, at <code>hz</code>.</td></tr>
              <tr><td><code>Other</code></td><td><code>255</code></td><td>Any other effect: read <code>raw</code>. A <code>TriggerEffect</code> can't be one.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="reboot-target" title="RebootTarget" caption="Which chip to restart, and how">
        <pre class="api-signature">enum RebootTarget {'{'} DeviceDownload, HostDownload, DeviceRun, HostRun {'}'}</pre>
        <p>
          Which chip a <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> restarts, and
          into what mode. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;RebootTarget&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>DeviceDownload</code></td><td><code>0</code></td><td>Device chip into ROM download mode, ready to flash over the serial link.</td></tr>
              <tr><td><code>HostDownload</code></td><td><code>1</code></td><td>Host chip into ROM download mode, ready to flash over USB3.</td></tr>
              <tr><td><code>DeviceRun</code></td><td><code>2</code></td><td>Restart the device chip and run its firmware.</td></tr>
              <tr><td><code>HostRun</code></td><td><code>3</code></td><td>Restart the host chip and run its firmware.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="emit-pace" title="EmitPace" caption="What paces injected motion">
        <pre class="api-signature">enum EmitPace {'{'} Learned, Interval, Fixed(u16) {'}'}</pre>
        <p>
          What sets the emit-rate ceiling for injected motion, passed to{' '}
          <A href="/library/options#set-emit-pace"><code>set_emit_pace</code></A> and returned in{' '}
          <A href="/library/types/structs#emit-pace-status"><code>EmitPaceStatus</code></A>. It raises
          the ceiling only: the box still emits only while motion is pending.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Learned</code></td><td>Pace to the learnt native report rate (the default).</td></tr>
              <tr><td><code>Interval</code></td><td>Pace to the cloned mouse's declared poll rate (its <code>bInterval</code>).</td></tr>
              <tr><td><code>Fixed(u16)</code></td><td>Pace to a fixed rate in Hz. Snaps to <code>1000/n</code> and caps at 1 kHz.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="render-mode" title="RenderMode" caption="Texture the box renders motion with">
        <pre class="api-signature">enum RenderMode {'{'} Off, Stock, Despiked, Unsmoothed {'}'}</pre>
        <p>
          Passed to <A href="/library/options#set-render"><code>set_render</code></A> and returned in{' '}
          <A href="/library/types/structs#render-status"><code>RenderStatus</code></A>. The box boots
          at <code>Despiked</code>, which is also this enum's <code>Default</code>. The model is{' '}
          <a href="https://github.com/optima-manent/ABCurves" target="_blank" rel="noreferrer">ABCurves</a>{' '}
          (MIT).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Off</code></td><td>Even fill at the paced rate, no model.</td></tr>
              <tr><td><code>Stock</code></td><td>Render with the bit-exact triangular smoother.</td></tr>
              <tr><td><code>Despiked</code></td><td>Render with the smoother's onset ramped rather than stepped (the default).</td></tr>
              <tr><td><code>Unsmoothed</code></td><td>Render with no smoother. The model receives the raw injection.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="led-target" title="LedTarget" caption="Which chip's status LED to drive">
        <pre class="api-signature">enum LedTarget {'{'} Device, Host, Both {'}'}</pre>
        <p>
          Which chip's LED a <A href="/native/commands/led"><code>LED</code></A> command drives. The
          discriminant is the wire <code>target</code> byte. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;LedTarget&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Device</code></td><td><code>0</code></td><td>The device chip's LED.</td></tr>
              <tr><td><code>Host</code></td><td><code>1</code></td><td>The host chip's LED, relayed over the inter-chip link.</td></tr>
              <tr><td><code>Both</code></td><td><code>2</code></td><td>Both LEDs at once.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="led-mode" title="LedMode" caption="What to drive the LED to">
        <pre class="api-signature">enum LedMode {'{'} Auto, Off, Solid, Blink {'}'}</pre>
        <p>
          What a <A href="/native/commands/led"><code>LED</code></A> command drives the LED to.{' '}
          <code>Auto</code> restores the box's status display. The discriminant is the wire{' '}
          <code>mode</code> byte. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;LedMode&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Auto</code></td><td><code>0</code></td><td>Restore the chip's status display.</td></tr>
              <tr><td><code>Off</code></td><td><code>1</code></td><td>LED dark.</td></tr>
              <tr><td><code>Solid</code></td><td><code>2</code></td><td>Lit steadily at the command's <code>level</code>.</td></tr>
              <tr><td><code>Blink</code></td><td><code>3</code></td><td>Blinks at the command's <code>level</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="lock-target" title="LockTarget" caption="One addressable control">
        <pre class="api-signature">{`enum LockTarget { Axis(Axis), Usage(Usage),
                  PadAxis(PadAxis), PadMotion(PadMotion),
                  PadMotor(PadMotor), PadHaptic(PadHaptic),
                  PadTouchAxis(PadTouchAxis), PadLight(PadLight) }`}</pre>
        <p>
          What a <A href="/library/lock#lock"><code>lock</code></A> weighs and a{' '}
          <A href="/library/types/structs#transform"><code>Transform</code></A> reads and writes.
          Each payload type and any <code>impl Into&lt;Usage&gt;</code> convert{' '}
          <code>Into&lt;LockTarget&gt;</code>, so any of them passes straight in.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Payload</th><th>Locked by</th></tr></thead>
            <tbody>
              <tr><td><code>Axis</code></td><td><A href="/library/types/enums#axis"><code>Axis</code></A>: X, Y, the wheel, or pan</td><td>The sign, a <A href="/library/types/enums#direction"><code>Direction</code></A> of positive, negative or both, or the bearing-relative <code>With</code> / <code>Against</code>.</td></tr>
              <tr><td><code>Usage</code></td><td><A href="/library/types/structs#usage"><code>Usage</code></A>: a button, key, media usage, pad button, or pad finger</td><td>The press or release edge, a <A href="/library/types/enums#direction"><code>Direction</code></A>. A keyboard light is for a transform alone.</td></tr>
              <tr><td><code>PadAxis</code></td><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A></td><td>The same directions as <code>Axis</code>. A trigger takes no <code>Negative</code>.</td></tr>
              <tr><td><code>PadMotion</code></td><td><A href="/library/types/enums#pad-motion"><code>PadMotion</code></A></td><td>The same directions as <code>Axis</code>.</td></tr>
              <tr><td><code>PadMotor</code></td><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td><code>Both</code> or <code>Positive</code>, on the level the game set.</td></tr>
              <tr><td><code>PadHaptic</code></td><td><A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A></td><td><code>Both</code> or <code>Positive</code>, on each audio sample. No transform takes one.</td></tr>
              <tr><td><code>PadTouchAxis</code></td><td><A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A></td><td>Refused, with <A href="/library/types/errors#errors"><code>Error::UnsupportedControl</code></A>. For a transform alone.</td></tr>
              <tr><td><code>PadLight</code></td><td><A href="/library/types/enums#pad-light"><code>PadLight</code></A></td><td>Refused, with the same error. A transform takes <code>Mute</code> and <code>Guide</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>.class_id()</code></td><td><code>(u8, u16)</code></td><td>The wire <code>(class, id)</code> this control encodes to.</td></tr>
              <tr><td><code>LockTarget::from_class_id(class, id)</code></td><td><code>Option&lt;LockTarget&gt;</code></td><td>The inverse. <code>None</code> for a class no control has, or an id its class doesn't have.</td></tr>
              <tr><td><code>.as_axis()</code></td><td><code>Option&lt;<A href="/library/types/enums#axis">Axis</A>&gt;</code></td><td>The relative axis this names, or <code>None</code> for any other control.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="lock-scope" title="LockScope" caption="What a reported lock covers">
        <pre class="api-signature">enum LockScope {'{'} Target(LockTarget), Blanket(Class) {'}'}</pre>
        <p>
          What a <A href="/library/types/structs#lock-entry"><code>LockEntry</code></A> in a{' '}
          <A href="/library/requests#query-locks"><code>query_locks</code></A> reply covers.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Payload</th><th>Covers</th></tr></thead>
            <tbody>
              <tr><td><code>Target</code></td><td><A href="/library/types/enums#lock-target"><code>LockTarget</code></A></td><td>One control.</td></tr>
              <tr><td><code>Blanket</code></td><td><A href="/library/types/enums#class"><code>Class</code></A></td><td>Every button, key, or media usage of the class. A pad blanket reads back as one <code>Target</code> per control.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="direction" title="Direction" caption="Which way, which edge, or which transfer direction">
        <pre class="api-signature">enum Direction {'{'} Both, Positive, Negative, With, Against {'}'}</pre>
        <p>
          The one byte <A href="/native/commands/lock"><code>LOCK</code></A>,{' '}
          <A href="/native/commands/clip"><code>CLIP</code></A> and{' '}
          <A href="/native/commands/catch"><code>CATCH</code></A> all carry. The variants are named
          for the axis reading. The class picks which of the three readings applies, and no class
          carries two. Convert with <code>as_u8()</code> and{' '}
          <code>from_u8(u8) -&gt; Option&lt;Direction&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Axis</th><th>Usage</th><th>Traffic class</th></tr></thead>
            <tbody>
              <tr><td><code>Both</code></td><td><code>0</code></td><td>both signs; on a scale, a full pass to the relative pair</td><td>press and release</td><td>IN and OUT</td></tr>
              <tr><td><code>Positive</code></td><td><code>1</code></td><td><code>+</code></td><td>press</td><td>IN: device to PC</td></tr>
              <tr><td><code>Negative</code></td><td><code>2</code></td><td><code>-</code></td><td>release</td><td>OUT: PC to device</td></tr>
              <tr><td><code>With</code></td><td><code>3</code></td><td>the sign the box is injecting</td><td>refused</td><td>no meaning</td></tr>
              <tr><td><code>Against</code></td><td><code>4</code></td><td>the sign opposing it</td><td>refused</td><td>no meaning</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A media usage has no edges. An edge on one is sent as <code>Both</code>, and reads back as{' '}
          <code>Both</code> in <A href="/library/requests#query-locks"><code>query_locks</code></A>.
        </p>
        <p>
          <code>With</code> and <code>Against</code> are measured against the{' '}
          <A href="/library/options#set-bearing">bearing</A>, not a fixed
          sign, so the sign they cover follows the injection. <code>is_relative()</code> tells them
          apart. They return{' '}
          <A href="/library/types/errors#errors"><code>Error::RelativeDirection</code></A> in a lock on a
          momentary usage, motor or haptic actuator, and in any{' '}
          <A href="/library/catch#catch-events">catch</A> call.
        </p>
        <p>
          The other two readings have separate names:{' '}
          <code>Direction::PRESS</code> and <code>RELEASE</code> for a usage,{' '}
          <code>Direction::IN</code> and <code>OUT</code> for traffic.{' '}
          <code>admits()</code> tests one against another, and <code>of_delta()</code> reads the
          sign of a delta.
        </p>
      </DocSection>
      <DocSection id="bearing-mode" title="BearingMode" caption="How the box reads the injected direction">
        <pre class="api-signature">enum BearingMode {'{'} PerAxis, Vector {'}'}</pre>
        <p>
          Set by <A href="/library/options#set-bearing"><code>set_bearing</code></A>. It resolves{' '}
          <code>Direction::With</code> and <code>Against</code>. Convert with{' '}
          <code>as_u8()</code> and <code>from_u8(u8) -&gt; Option&lt;BearingMode&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>PerAxis</code></td><td><code>0</code></td><td>Each axis compares its sign against its bearing. The default.</td></tr>
              <tr><td><code>Vector</code></td><td><code>1</code></td><td>The native delta is projected onto the injected XY vector, and the relative scale weighs only the part along it.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          In <code>Vector</code>, the relative pair addresses X and Y as one vector. The box applies
          the lower of X's and Y's scale to both axes, so address them together with{' '}
          <A href="/library/lock#lock-all"><code>scale_all</code></A>.{' '}
          <A href="/library/types/structs#locks"><code>Locks</code></A> documents the readback.
        </p>
        <p>
          The projection is the first of two stages. Each axis's <code>Positive</code> /{' '}
          <code>Negative</code> scale then applies to what the projection left on that axis, so it can
          weigh motion the projection moved there.
        </p>
      </DocSection>
      <DocSection id="blanket" title="Blanket" caption="Whole-group lock selector">
        <pre class="api-signature">{`enum Blanket { Aim, Wheel, Buttons, Keys, Media,
               PadButtons, PadAxes, PadMotion, PadTouch, PadMotors }`}</pre>
        <p>
          A whole input group. <A href="/library/lock#lock-all"><code>scale_all</code></A> /{' '}
          <A href="/library/lock#lock-all"><code>lock_all</code></A> weigh one in a single call, and a
          clip's <A href="/library/types/structs#clip-settings"><code>ClipSettings</code></A> auto-lock
          is a list of them. <code>Blanket::ALL</code> holds every group a clip can auto-lock, which
          leaves out <code>PadMotors</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Meaning</th><th>Direction</th></tr></thead>
            <tbody>
              <tr><td><code>Aim</code></td><td>The X and Y cursor axes.</td><td>A sign on each axis, or the relative pair, which is how <code>Vector</code> mode is addressed.</td></tr>
              <tr><td><code>Wheel</code></td><td>The wheel.</td><td>A sign.</td></tr>
              <tr><td><code>Buttons</code></td><td>Every mouse button.</td><td>An edge, on each button.</td></tr>
              <tr><td><code>Keys</code></td><td>Every keyboard key and modifier.</td><td>An edge: <code>Positive</code> blocks presses, <code>Negative</code> releases, <code>Both</code> both.</td></tr>
              <tr><td><code>Media</code></td><td>Every media (Consumer) usage.</td><td>Nothing; media has no edges.</td></tr>
              <tr><td><code>PadButtons</code></td><td>Every pad button.</td><td>An edge, on each button.</td></tr>
              <tr><td><code>PadAxes</code></td><td>Every stick axis and trigger.</td><td>A sign or the relative pair. A trigger takes no <code>Negative</code>, so that direction weighs the sticks alone.</td></tr>
              <tr><td><code>PadMotion</code></td><td>Every gyro and accelerometer axis.</td><td>A sign or the relative pair.</td></tr>
              <tr><td><code>PadTouch</code></td><td>Both fingers.</td><td>An edge, on each finger.</td></tr>
              <tr><td><code>PadMotors</code></td><td>Every motor and both haptic actuators.</td><td><code>Both</code> or <code>Positive</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="log-level" title="LogLevel" caption="Severity tag on a log line">
        <pre class="api-signature">enum LogLevel {'{'} Error, Warn, Info, Debug, Verbose {'}'}</pre>
        <p>
          The severity tag on a <A href="/library/types/structs#log-line"><code>LogLine</code></A>.{' '}
          <code>from_u8(u8)</code> is infallible: an unknown byte falls back to <code>Info</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Error</code></td><td><code>0</code></td><td>A failure the box could not recover from.</td></tr>
              <tr><td><code>Warn</code></td><td><code>1</code></td><td>Something off that the box handled.</td></tr>
              <tr><td><code>Info</code></td><td><code>2</code></td><td>Normal operational notices.</td></tr>
              <tr><td><code>Debug</code></td><td><code>3</code></td><td>Detail for diagnosing a problem.</td></tr>
              <tr><td><code>Verbose</code></td><td><code>4</code></td><td>The finest-grained trace output.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="catch-event" title="CatchEvent" caption="One caught event off the stream">
        <pre class="api-signature">{`enum CatchEvent { Motion(MotionEvent), Usages(UsageSnapshot), Traffic(TrafficEvent),
                  PadAxes(PadAxisEvent), PadMotion(PadMotionEvent),
                  PadTouch(PadTouchEvent), PadOutput(PadOutputEvent) }`}</pre>
        <p>
          What an <A href="/library/catch#event-stream"><code>EventStream</code></A> yields, one
          variant per event frame the box sends. The stream starts with the{' '}
          <A href="/library/catch#catch-events">state</A> of what it watches.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Payload</th><th>Raised by</th></tr></thead>
            <tbody>
              <tr><td><code>Motion</code></td><td><A href="/library/types/structs#motion-event"><code>MotionEvent</code></A></td><td>A cursor or wheel change, from a <A href="/library/types/enums#catch-class"><code>CatchClass::Axis</code></A> filter.</td></tr>
              <tr><td><code>Usages</code></td><td><A href="/library/types/structs#usage-snapshot"><code>UsageSnapshot</code></A></td><td>A button, key, media, pad button, finger contact, or keyboard light change, from a filter on that class.</td></tr>
              <tr><td><code>Traffic</code></td><td><A href="/library/types/structs#traffic-event"><code>TrafficEvent</code></A></td><td>Bytes off a pipe, from any <A href="/library/types/enums#traffic-class"><code>TrafficClass</code></A> filter.</td></tr>
              <tr><td><code>PadAxes</code></td><td><A href="/library/types/structs#pad-axis-event"><code>PadAxisEvent</code></A></td><td>A stick or trigger change, from a <code>PadAxis</code> filter.</td></tr>
              <tr><td><code>PadMotion</code></td><td><A href="/library/types/structs#pad-motion-event"><code>PadMotionEvent</code></A></td><td>A native report carrying motion, from a <code>PadMotion</code> filter.</td></tr>
              <tr><td><code>PadTouch</code></td><td><A href="/library/types/structs#pad-touch-event"><code>PadTouchEvent</code></A></td><td>A finger landing, moving, or lifting, from a <code>PadTouch</code> filter.</td></tr>
              <tr><td><code>PadOutput</code></td><td><A href="/library/types/structs#pad-output-event"><code>PadOutputEvent</code></A></td><td>A motor, actuator, trigger effect, or light the game changed, from a <code>PadOutput</code> filter.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          All of them carry <code>ts_us</code> and a{' '}
          <A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A>. Until the{' '}
          <A href="/library/types/structs#clock-estimate"><code>ClockEstimate</code></A> is applied, a
          stamp compares only with another from the same domain.
        </p>
        <p>
          One rolling <code>seq</code> counter covers every event frame. It counts what the box{' '}
          <em>sent</em>, not what it captured, so loss shows in{' '}
          <A href="/library/types/structs#catch-state"><code>CatchState</code></A>, not as a{' '}
          <code>seq</code> gap.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter};

let stream = device.catch_events([CatchFilter::everything()])?;
match stream.recv()? {
    CatchEvent::Motion(m)  => println!("{} {} {}", m.dx, m.dy, m.dz),
    CatchEvent::Usages(s)  => println!("{} held", s.usages.len()),
    CatchEvent::Traffic(t) => println!("{:?} 0x{:04X}: {} bytes", t.class, t.id, t.true_len),
    pad                    => println!("{pad:?}"),
}`}</code></pre>
      </DocSection>

      <DocSection id="clock-domain" title="ClockDomain" caption="Which chip stamped the event">
        <pre class="api-signature">enum ClockDomain {'{'} HostChip, DeviceChip {'}'}</pre>
        <p>
          The <code>clock</code> field beside every event's <code>ts_us</code>. The box runs two
          unsynchronised microsecond timers. The chip that captured the event stamps it. Convert
          with{' '}
          <code>as_u8()</code> and <code>from_u8(u8) -&gt; Option&lt;ClockDomain&gt;</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Stamped</th></tr></thead>
            <tbody>
              <tr><td><code>HostChip</code></td><td><code>0</code></td><td>On the host chip, in USB interrupt context, when the real device's transfer completed.</td></tr>
              <tr><td><code>DeviceChip</code></td><td><code>1</code></td><td>On the device chip, at the tap, or as it sends the event.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Domain</th><th>Classes stamped there</th></tr></thead>
            <tbody>
              <tr><td><code>HostChip</code></td><td>the input classes, a pad's included, <code>HidIn</code>, and native IN traffic on the vendor classes.</td></tr>
              <tr><td><code>DeviceChip</code></td><td>every <A href="/library/catch#catch-events">starting state</A>, <code>HidOut</code>, the OUT direction of both vendor classes, a <A href="/library/advanced/raw">raw</A> packet on a vendor IN endpoint, <code>Control / Emit / Bus / ClipTransfer / PadOutput / KeyLight</code>, and the releases on a bus reset or a configuration switch.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Both timers are box-local, unrelated to any clock on this machine. They wrap every ~71.6
          minutes (a <code>u32</code> of microseconds) and restart at zero when their chip reboots.
        </p>
        <p>
          A stamp lower than the one before it means a wrap, a reboot, or a domain change. Only the
          domain change shows in the value itself. To put both domains on one timeline, apply the{' '}
          <A href="/library/types/structs#clock-estimate"><code>ClockEstimate</code></A> from{' '}
          <A href="/library/requests#query-catch"><code>query_catch</code></A>.
        </p>
      </DocSection>

      <DocSection id="control-status" title="ControlStatus" caption="Handshake the game PC received">
        <pre class="api-signature">enum ControlStatus {'{'} Ok, Stalled, Naked, Other(u8) {'}'}</pre>
        <p>
          Read it with <code>TrafficEvent::control_status()</code>, which returns{' '}
          <code>None</code> for any class other than{' '}
          <A href="/library/types/enums#catch-class"><code>Control</code></A>. It is{' '}
          <code>flags</code> bits 0-1. Bit 7 is{' '}
          <A href="/library/types/structs#traffic-event"><code>rule_acted()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>flags b0-b1</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Ok</code></td><td><code>0</code></td><td>The transaction completed.</td></tr>
              <tr><td><code>Stalled</code></td><td><code>1</code></td><td>The PC got a STALL: the real device STALLed the request, or a <code>Stall</code> rule refused it.</td></tr>
              <tr><td><code>Naked</code></td><td><code>2</code></td><td>NAKed until the PC gave up: the real device left the request unanswered; it failed on the real device's bus; a <code>Nak</code> rule matched it; the PC abandoned it before the real device finished; a SET_INTERFACE on its interface, a configuration change or a suspend ended it; or the box had no room to pass a step of it on. For a request the PC abandoned, the event comes when the PC's next SETUP on that endpoint replaces it, or 250-300 ms after the PC stopped polling it, whichever is first.</td></tr>
              <tr><td><code>Other(u8)</code></td><td><code>3</code></td><td>A handshake value with no variant in this build, carried verbatim.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="bus-event" title="BusEvent" caption="What happened on the USB bus">
        <pre class="api-signature">{`enum BusEvent { Reset, Suspend, Resume, Configured(u8), Deconfigured,
                SetInterface { interface: u8, alt: u8 },
                DeviceAttached, DeviceDetached, CloneUp, CloneDown }`}</pre>
        <p>
          The kind of a <A href="/library/types/enums#catch-class"><code>CatchClass::Bus</code></A>{' '}
          event. Read it with <code>TrafficEvent::bus_event()</code>, which returns{' '}
          <code>Option&lt;BusEvent&gt;</code>: <code>None</code> for a kind byte this build does not
          name. <code>kind()</code> returns the{' '}
          <A href="/library/types/enums#bus-event-kind"><code>BusEventKind</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Operands</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Reset</code></td><td><code>0</code></td><td>-</td><td>The game PC reset the clone's bus.</td></tr>
              <tr><td><code>Suspend</code></td><td><code>1</code></td><td>-</td><td>The bus went idle and the PC suspended the clone. The box suspends the real device with it.</td></tr>
              <tr><td><code>Resume</code></td><td><code>2</code></td><td>-</td><td>The bus came back, and the box resumes the real device with it.</td></tr>
              <tr><td><code>Configured</code></td><td><code>3</code></td><td><code>a</code> = configuration index</td><td>The PC selected a configuration. The clone is live.</td></tr>
              <tr><td><code>Deconfigured</code></td><td><code>4</code></td><td>-</td><td>The PC dropped the clone back to configuration 0.</td></tr>
              <tr><td><code>SetInterface</code></td><td><code>5</code></td><td><code>a</code> = interface, <code>b</code> = alternate setting</td><td>The PC switched an interface's alternate setting.</td></tr>
              <tr><td><code>DeviceAttached</code></td><td><code>6</code></td><td>-</td><td>The real device appeared on the host chip.</td></tr>
              <tr><td><code>DeviceDetached</code></td><td><code>7</code></td><td>-</td><td>The real device went away.</td></tr>
              <tr><td><code>CloneUp</code></td><td><code>8</code></td><td>-</td><td>The box started presenting the clone to the game PC.</td></tr>
              <tr><td><code>CloneDown</code></td><td><code>9</code></td><td>-</td><td>The box stopped presenting it.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>DeviceAttached</code> and <code>DeviceDetached</code> are the real device on USB3.
          The other eight are on the clone's USB1 bus, which the control PC isn't on.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{BusEvent, CatchEvent, CatchFilter, TrafficClass};

let stream = device.catch_events([CatchFilter::traffic_class(TrafficClass::Bus)])?;
if let CatchEvent::Traffic(t) = stream.recv()? {
    match t.bus_event() {
        Some(BusEvent::Configured(n))              => println!("configuration {n}"),
        Some(BusEvent::SetInterface { interface, alt }) => println!("iface {interface} alt {alt}"),
        Some(kind)                                 => println!("{kind:?}"),
        None                                       => {}
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="bus-event-kind" title="BusEventKind" caption="Bus event without its operands">
        <pre class="api-signature">{`enum BusEventKind { Reset, Suspend, Resume, Configured, Deconfigured, SetInterface,
                    DeviceAttached, DeviceDetached, CloneUp, CloneDown }`}</pre>
        <p>
          What a <A href="/library/clip#input-triggers">clip trigger</A> names, so{' '}
          <code>Configured</code> covers every configuration. The bytes and meanings are{' '}
          <A href="/library/types/enums#bus-event"><code>BusEvent</code></A>'s.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{BusEventKind, ClipAction, ClipTrigger, Edge};

// Play from the start each time the PC wakes.
let wake = ClipTrigger::new(BusEventKind::Resume, Edge::Press, ClipAction::Restart);
device.clip().bind(wake)?;`}</code></pre>
      </DocSection>

      <DocSection id="transform-op" title="TransformOp" caption="What a transform does with its source">
        <pre class="api-signature">enum TransformOp {'{'} Remap, Swap, Copy {'}'}</pre>
        <p>
          The <code>op</code> of a <A href="/library/types/structs#transform"><code>Transform</code></A>.{' '}
          <code>as_u8()</code> and <code>from_u8()</code> convert the wire byte.{' '}
          <code>admits(source, dest)</code> checks a pair, as the crate does before sending.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Pairs it admits</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>Remap</code></td><td><code>0</code></td><td>any two different controls a <A href="/library/transform#kinds">transform takes</A></td><td>The destination gets the source, and the source reads as untouched.</td></tr>
              <tr><td><code>Swap</code></td><td><code>1</code></td><td>two different controls of one kind</td><td>Two remaps, one each way.</td></tr>
              <tr><td><code>Copy</code></td><td><code>2</code></td><td>as <code>Remap</code></td><td>The destination gets the source, and the source stays.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          To weigh a control or reverse it in place, use{' '}
          <A href="/library/lock#scale"><code>scale</code></A>.
        </p>
      </DocSection>
      <DocSection id="clip-state" title="ClipState" caption="Clip lifecycle state">
        <pre class="api-signature">enum ClipState {'{'} Idle, Playing, Paused, Faulted {'}'}</pre>
        <p>
          The box's clip state on{' '}
          <A href="/library/types/structs#clip-status"><code>ClipStatus::state</code></A>, from{' '}
          <A href="/library/requests#clip-status"><code>ClipHandle::query_status()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Idle</code></td><td><code>0</code></td><td>No clip playing (empty, or a loaded clip parked at its start).</td></tr>
              <tr><td><code>Playing</code></td><td><code>1</code></td><td>Draining the ring, one entry per native frame.</td></tr>
              <tr><td><code>Paused</code></td><td><code>2</code></td><td>Paused mid-clip, keeping the cursor, any held input, and its pad values and outputs. Resumes from the same spot.</td></tr>
              <tr><td><code>Faulted</code></td><td><code>3</code></td><td>An append was dropped or the ring overflowed. Recover with <code>clear</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="edge" title="Edge" caption="Which edge fires a clip trigger">
        <pre class="api-signature">enum Edge {'{'} Both, Press, Release {'}'}</pre>
        <p>
          Which edge of the source fires a{' '}
          <A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A>. Shares wire
          values with{' '}
          <A href="/library/types/enums#direction"><code>Direction</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Both</code></td><td><code>0</code></td><td>Fire on either edge. For a usage alone.</td></tr>
              <tr><td><code>Press</code></td><td><code>1</code></td><td>Fire when a usage is pressed or lit, a value goes past the level, or a bus event comes.</td></tr>
              <tr><td><code>Release</code></td><td><code>2</code></td><td>Fire when a usage is released or goes dark, a value comes back from the level, or a bus event comes. Refused on a mouse axis.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="clip-source" title="ClipSource" caption="Control, output or bus event a trigger fires on">
        <pre class="api-signature">{`enum ClipSource { Usage(Usage), Axis(Axis), PadAxis(PadAxis), PadMotion(PadMotion),
                  PadTouchAxis(PadTouchAxis), PadOutput(PadOutput), Bus(BusEventKind) }`}</pre>
        <p>
          The <code>on</code> of a{' '}
          <A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A>.{' '}
          <A href="/library/clip#input-triggers">Control triggers</A> lists the edges and level each takes.{' '}
          <code>class_id()</code> returns the wire <code>(class, id)</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Converts from</th><th>Fires on</th></tr></thead>
            <tbody>
              <tr><td><code>Usage</code></td><td><A href="/library/types/structs#usage"><code>Usage</code></A>, <code>Button</code>, <code>Key</code>, <code>MediaKey</code>, <code>PadButton</code>, <code>PadTouch</code>, <code>KeyLight</code></td><td>a native press or release, or the PC turning a light on or off</td></tr>
              <tr><td><code>Axis</code></td><td><A href="/library/types/enums#axis"><code>Axis</code></A></td><td>the counts in one native report</td></tr>
              <tr><td><code>PadAxis</code></td><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A></td><td>a native stick axis or trigger</td></tr>
              <tr><td><code>PadMotion</code></td><td><A href="/library/types/enums#pad-motion"><code>PadMotion</code></A></td><td>a native gyro or accelerometer axis</td></tr>
              <tr><td><code>PadTouchAxis</code></td><td><A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A></td><td>one axis of a native finger's position</td></tr>
              <tr><td><code>PadOutput</code></td><td><A href="/library/types/enums#pad-output"><code>PadOutput</code></A>, <code>PadMotor</code>, <code>PadHaptic</code>, <code>PadLight</code></td><td>an output the game sets on the pad</td></tr>
              <tr><td><code>Bus</code></td><td><A href="/library/types/enums#bus-event-kind"><code>BusEventKind</code></A></td><td>a bus event</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="clip-action" title="ClipAction" caption="What a fired clip trigger does">
        <pre class="api-signature">enum ClipAction {'{'} Start, Stop, Pause, Resume, Restart, Toggle {'}'}</pre>
        <p>
          What a bound{' '}
          <A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A> or{' '}
          <A href="/library/types/structs#clip-packet-trigger"><code>ClipPacketTrigger</code></A>{' '}
          does to the clip when it fires. The discriminant doubles as the{' '}
          <A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A> op byte for the same
          action.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Start</code></td><td><code>0</code></td><td>Play from the ring's head, or resume a pause.</td></tr>
              <tr><td><code>Stop</code></td><td><code>1</code></td><td>Stop playback and rewind to the head.</td></tr>
              <tr><td><code>Pause</code></td><td><code>2</code></td><td>Hold playback mid-clip.</td></tr>
              <tr><td><code>Resume</code></td><td><code>3</code></td><td>Continue a paused clip from where it stopped.</td></tr>
              <tr><td><code>Restart</code></td><td><code>4</code></td><td>Rewind to the head and play from the start.</td></tr>
              <tr><td><code>Toggle</code></td><td><code>5</code></td><td>Play if idle or paused, stop if playing.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="update-target" title="UpdateTarget" caption="Which chip an update op addresses">
        <pre class="api-signature">enum UpdateTarget {'{'} Device, Host {'}'}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Device</code></td><td><code>0</code></td><td>The PC-facing chip, written directly over the control port.</td></tr>
              <tr><td><code>Host</code></td><td><code>1</code></td><td>The chip that reads the real device, relayed over the inter-chip link.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="image-state" title="ImageState" caption="Where a booted image is in its probation">
        <pre class="api-signature">enum ImageState {'{'} New, PendingVerify, Valid, Invalid, Aborted, Unknown(u8) {'}'}</pre>
        <p>
          The bootloader's record for a slot. See{' '}
          <A href="/native/commands/update#rollback">rollback</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>New</code></td><td><code>0</code></td><td>Selected but not yet booted.</td></tr>
              <tr><td><code>PendingVerify</code></td><td><code>1</code></td><td>Booted and on probation. Rollback is still possible.</td></tr>
              <tr><td><code>Valid</code></td><td><code>2</code></td><td>Confirmed by the image itself.</td></tr>
              <tr><td><code>Invalid</code></td><td><code>3</code></td><td>The image asked to be rolled back.</td></tr>
              <tr><td><code>Aborted</code></td><td><code>4</code></td><td>Booted once and never confirmed.</td></tr>
              <tr><td><code>Unknown(u8)</code></td><td>any other</td><td>The raw byte. <code>0xFF</code> is no entry for this slot.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="transfer-status" title="TransferStatus" caption="How a control transfer ended">
        <pre class="api-signature">enum TransferStatus {'{'} Ok, Busy, Suspended, Error, Refused, Stall, NoAnswer, NoDevice, Other(u8) {'}'}</pre>
        <p>
          The <code>status</code> of a{' '}
          <A href="/library/types/structs#transfer-outcome"><code>TransferOutcome</code></A> that{' '}
          <A href="/library/advanced/transfer#transfer"><code>transfer</code></A> returns, and of a{' '}
          <code>ClipTransfer</code> event through <code>TrafficEvent::transfer_status()</code>.{' '}
          <code>as_u8()</code> and <code>from_u8(u8)</code> convert the wire byte (native{' '}
          <A href="/native/commands/transfer#status"><code>TRANSFER_RESP</code></A>'s{' '}
          <code>status</code>). An unknown byte is carried through as <code>Other</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Ok</code></td><td><code>0x00</code></td><td>The transfer completed.</td></tr>
              <tr><td><code>Busy</code></td><td><code>0xF9</code></td><td>The game PC had the pipe: its transfer held it until the timeout and nothing was sent (stage <code>Setup</code>), or its next request on that endpoint, or a bus event it caused, took the pipe in the stage named.</td></tr>
              <tr><td><code>Suspended</code></td><td><code>0xFA</code></td><td>The game PC has suspended the clone, and the real device with it. Nothing was sent.</td></tr>
              <tr><td><code>Error</code></td><td><code>0xFB</code></td><td>The real device's packets were corrupt past three tries or ran past the buffer the host asked for, or the host chip had no channel free to send the transfer on.</td></tr>
              <tr><td><code>Refused</code></td><td><code>0xFC</code></td><td>Never sent: the opt-in is off, <code>ep</code> names no control endpoint the real device declares, another transfer is outstanding, or the box had no room for it then (the link between its chips was full, or an earlier transfer's reply still held its place, for up to 1 s).</td></tr>
              <tr><td><code>Stall</code></td><td><code>0xFD</code></td><td>The real device STALLed, in the stage named.</td></tr>
              <tr><td><code>NoAnswer</code></td><td><code>0xFE</code></td><td>The real device NAKed until the timeout, in the stage named; or the host chip's reply was lost between the chips; or the reply's next chunk waited 1 s to be passed on to the control port, in the data stage. A <code>ClipTransfer</code> event also reads it when no answer came in 4 s.</td></tr>
              <tr><td><code>NoDevice</code></td><td><code>0xFF</code></td><td>No real device is attached.</td></tr>
              <tr><td><code>Other(u8)</code></td><td>any other</td><td>A status byte this build doesn't name.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::TransferStatus;

match reply.status {
    TransferStatus::Ok => println!("{} bytes", reply.data().len()),
    TransferStatus::Stall => println!("STALL in {:?}, {} bytes before it", reply.stage, reply.data().len()),
    TransferStatus::NoAnswer => println!("no answer in {:?}", reply.stage),
    TransferStatus::Busy | TransferStatus::Suspended => println!("the game PC had the real device"),
    TransferStatus::Refused => println!("refused: opt-in off, undeclared endpoint, or a transfer outstanding"),
    other => println!("{other:?}"),
}`}</code></pre>
      </DocSection>
      <DocSection id="transfer-stage" title="TransferStage" caption="Where a control transfer ended">
        <pre class="api-signature">enum TransferStage {'{'} Setup, Data, Status, Other(u8) {'}'}</pre>
        <p>
          The <code>stage</code> of a{' '}
          <A href="/library/types/structs#transfer-outcome"><code>TransferOutcome</code></A> that{' '}
          <A href="/library/advanced/transfer#transfer"><code>transfer</code></A> returns.{' '}
          <code>as_u8()</code> and <code>from_u8(u8)</code> convert the wire byte. An unknown byte is
          carried through as <code>Other</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Setup</code></td><td><code>0</code></td><td>The setup packet.</td></tr>
              <tr><td><code>Data</code></td><td><code>1</code></td><td>The data stage.</td></tr>
              <tr><td><code>Status</code></td><td><code>2</code></td><td>The status stage, where a completed transfer ends.</td></tr>
              <tr><td><code>Other(u8)</code></td><td>any other</td><td>A stage byte this build doesn't name.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="rewrite-class" title="RewriteClass" caption="Which traffic a rewrite rule addresses">
        <pre class="api-signature">enum RewriteClass {'{'} HidIn, HidOut, VendorInterrupt, VendorBulk, Control, Emit, Any {'}'}</pre>
        <p>
          The class picks the traffic a{' '}
          <A href="/library/types/structs#rewrite-rule"><code>RewriteRule</code></A> addresses, and the
          id picks the address within it. Together they are the writable half of{' '}
          <A href="/library/catch">catch</A>'s address space.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Variant</th><th>Byte</th><th>Traffic</th><th>id</th></tr>
            </thead>
            <tbody>
              <tr><td><code>HidIn</code></td><td><code>4</code></td><td>A native HID report, as it arrived; see <A href="/library/advanced/rewrite#hid-in-motion">motion</A>.</td><td>the interface number</td></tr>
              <tr><td><code>HidOut</code></td><td><code>5</code></td><td>A report the PC writes to the real device.</td><td>the endpoint number</td></tr>
              <tr><td><code>VendorInterrupt</code></td><td><code>6</code></td><td>Interrupt traffic on a vendor interface.</td><td>the endpoint number</td></tr>
              <tr><td><code>VendorBulk</code></td><td><code>7</code></td><td>Bulk traffic on a vendor interface.</td><td>the endpoint number</td></tr>
              <tr><td><code>Control</code></td><td><code>8</code></td><td>A proxied control transfer, and the only class that may answer or rewrite the native reply. On EP0, it covers the requests the clone relays to the real device: class and vendor ones, and the standard ones the clone holds no answer for. A control endpoint above 0 carries every request.</td><td>the endpoint number (<code>0</code> = EP0)</td></tr>
              <tr><td><code>Emit</code></td><td><code>9</code></td><td>What the clone emits, after the renderer: injected and rendered frames as well as relayed ones.</td><td>the endpoint number</td></tr>
              <tr><td><code>Any</code></td><td><code>0xFF</code></td><td>Every surface a packet crosses, so a report meets the rule at <code>HidIn</code> and again at <code>Emit</code>. <code>Pass</code>, <code>Patch</code> and <code>Replace</code> only, ranked below every other class.</td><td>ignored</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The parsed-input and bus classes are not rewritable.{' '}
          <code>as_u8()</code> and <code>from_u8()</code> convert the wire byte.
        </p>
      </DocSection>
      <DocSection id="rewrite-action" title="RewriteAction" caption="What the top-ranked rewrite rule does">
        <pre class="api-signature">enum RewriteAction {'{'} Pass, Drop, Patch, Replace, Answer, Stall, Nak, ReplyPatch, ReplyReplace {'}'}</pre>
        <p>
          The top-ranked rule's action sets what happens to a matched packet. The class column says
          which <A href="/library/types/enums#rewrite-class"><code>RewriteClass</code></A> accepts the
          action. A report-only action on a control class, or the reverse, returns{' '}
          <A href="/library/types/errors#errors"><code>Error::RewriteActionClass</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Variant</th><th>Byte</th><th>Class</th><th>Payload</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>Pass</code></td><td><code>0</code></td><td>any</td><td>no</td><td>Matched, but left untouched: a shadow over a broader rule.</td></tr>
              <tr><td><code>Drop</code></td><td><code>1</code></td><td>report</td><td>no</td><td>Not delivered. An <code>Emit</code> drop emits nothing; a <code>HidIn</code> drop removes the native report while injection still emits.</td></tr>
              <tr><td><code>Patch</code></td><td><code>2</code></td><td>any</td><td>yes</td><td>Overwrite the payload bytes at <code>offset</code>, length preserved. On <code>Control</code>, an OUT request's data stage only.</td></tr>
              <tr><td><code>Replace</code></td><td><code>3</code></td><td>any</td><td>yes</td><td>The packet becomes the payload. On <code>Control</code>, the payload overwrites the start of an OUT request's data stage and <code>wLength</code> is kept.</td></tr>
              <tr><td><code>Answer</code></td><td><code>4</code></td><td>control</td><td>yes</td><td>Answer from the payload without forwarding the request to the real device.</td></tr>
              <tr><td><code>Stall</code></td><td><code>5</code></td><td>control</td><td>no</td><td>Protocol STALL.</td></tr>
              <tr><td><code>Nak</code></td><td><code>6</code></td><td>control</td><td>no</td><td>NAK until the PC gives up.</td></tr>
              <tr><td><code>ReplyPatch</code></td><td><code>7</code></td><td>control</td><td>yes</td><td>Overwrite the native reply at <code>offset</code>.</td></tr>
              <tr><td><code>ReplyReplace</code></td><td><code>8</code></td><td>control</td><td>yes</td><td>Replace the native reply with the payload.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="patch-section" title="PatchSection" caption="Which descriptor a patch overwrites">
        <pre class="api-signature">enum PatchSection {'{'} Device, Config, Report, String, Bos {'}'}</pre>
        <p>
          The section names the descriptor a{' '}
          <A href="/library/types/structs#patch"><code>Patch</code></A> overwrites, and that patch's{' '}
          <code>cfg</code> and <code>index</code> address within it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Variant</th><th>Byte</th><th>Overwrites</th><th><code>cfg</code> / <code>index</code></th></tr></thead>
            <tbody>
              <tr><td><code>Device</code></td><td><code>0</code></td><td>The 18-byte device descriptor.</td><td>ignored</td></tr>
              <tr><td><code>Config</code></td><td><code>1</code></td><td>A configuration descriptor.</td><td><code>cfg</code> is the configuration index, counting from 0</td></tr>
              <tr><td><code>Report</code></td><td><code>2</code></td><td>An interface's report descriptor.</td><td><code>cfg</code> is that index, <code>index</code> the interface number</td></tr>
              <tr><td><code>String</code></td><td><code>3</code></td><td>A string descriptor, replaced whole: ≤126 bytes, one UTF-16 code unit per byte. Index <code>0</code>, the language list, is not patched.</td><td><code>index</code> is the string index; <code>offset</code> ignored</td></tr>
              <tr><td><code>Bos</code></td><td><code>4</code></td><td>The BOS descriptor.</td><td>ignored</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

    </>
  );
};

export default Enums;
