import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Structs: Component = () => {
  return (
    <>
      <PageHeader id="structs">
        <p>
          Public fields, returned by queries and discovery.
        </p>
      </PageHeader>
      <DocSection id="version" title="Version" caption="Firmware identity and box id">
        <p>
          Firmware identity from{' '}
          <A href="/library/requests#version"><code>query_version()</code></A>. <code>Display</code>{' '}
          prints <code>fw M.m.p</code> and omits <code>proto_ver</code>, so read{' '}
          <code>proto_ver</code> from the field.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>proto_ver</code></td><td><code>u8</code></td><td>Wire-protocol version the firmware speaks (<code>12</code> here).</td></tr>
              <tr><td><code>fw_major</code></td><td><code>u8</code></td><td>Firmware major version.</td></tr>
              <tr><td><code>fw_minor</code></td><td><code>u8</code></td><td>Firmware minor version.</td></tr>
              <tr><td><code>fw_patch</code></td><td><code>u8</code></td><td>Firmware patch version.</td></tr>
              <tr><td><code>mac</code></td><td><code>[u8; 6]</code></td><td>The device chip's base MAC, a stable per-box id.</td></tr>
              <tr><td><code>name</code></td><td><code>String</code></td><td>The box's human-readable name (a synthesised default when unset), set via <A href="/library/options#set-name"><code>set_name</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mac_hex()</code></td><td><code>String</code></td><td>The MAC as 12 lowercase hex digits, the id used by <A href="/library/discovery#open-by-id"><code>open_by_id</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Version;

let v = Version { proto_ver: 12, fw_major: 3, fw_minor: 6, fw_patch: 0, mac: [0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc], name: "Loki".into() };
assert_eq!(v.to_string(), "fw 3.6.0"); // Display omits proto_ver
assert_eq!(v.mac_hex(), "123456789abc");
println!("{v} (protocol {}, box {}, name {})", v.proto_ver, v.mac_hex(), v.name);`}</code></pre>
      </DocSection>
      <DocSection id="health" title="Health" caption="Box readiness flags">
        <p>
          Box readiness from <A href="/library/requests#health"><code>query_health()</code></A>, one
          bool per bit of a <code>u16</code> flags word. <code>from_flags(u16)</code> and{' '}
          <code>to_flags()</code> convert it: bits 0-7 hold the first eight fields, and the high byte
          holds the last four.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>True when</th></tr></thead>
            <tbody>
              <tr><td><code>link_up</code></td><td><code>bool</code></td><td>The link to the host chip is up.</td></tr>
              <tr><td><code>mouse_attached</code></td><td><code>bool</code></td><td>A real mouse is plugged in.</td></tr>
              <tr><td><code>clone_configured</code></td><td><code>bool</code></td><td>The game PC has configured the clone.</td></tr>
              <tr><td><code>injection_active</code></td><td><code>bool</code></td><td>The box is holding at least one injected button or move, a non-zero <A href="/library/move#move-stick">pad value</A>, or an <A href="/library/output"><code>output</code></A>.</td></tr>
              <tr><td><code>rate_confident</code></td><td><code>bool</code></td><td>A mouse or pad is bound and the native-rate estimator window is full, so <A href="/library/types/structs#rate"><code>Rate</code></A> is trustworthy.</td></tr>
              <tr><td><code>lock_on</code></td><td><code>bool</code></td><td>At least one input is off a full pass, whether <A href="/library/lock#lock"><code>lock</code></A>ed or merely <A href="/library/lock#scale"><code>scale</code></A>d.</td></tr>
              <tr><td><code>catch_on</code></td><td><code>bool</code></td><td>The <A href="/library/catch#catch-events"><code>catch</code></A> table holds at least one <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A>, whatever class it addresses.</td></tr>
              <tr><td><code>kbd_attached</code></td><td><code>bool</code></td><td>A keyboard is attached on the host chip, cloned and injectable.</td></tr>
              <tr><td><code>rewrite_on</code></td><td><code>bool</code></td><td>The <A href="/library/advanced/rewrite">rewrite-rule table</A> is non-empty.</td></tr>
              <tr><td><code>patch_on</code></td><td><code>bool</code></td><td>The clone serves a <A href="/library/advanced/patch">descriptor-patch set</A>.</td></tr>
              <tr><td><code>transform_on</code></td><td><code>bool</code></td><td>A <A href="/library/transform">transform</A> is active.</td></tr>
              <tr><td><code>pad_attached</code></td><td><code>bool</code></td><td>A <A href="/native/gamepads">game pad</A> is attached. On a dongle or puck, one is connected to it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Health;

let h = Health::from_flags(0b0000_0011); // link_up | mouse_attached
assert!(h.link_up && h.mouse_attached);
assert!(!h.clone_configured && !h.rewrite_on);
assert_eq!(h.to_flags(), 0b0000_0011); // round-trips to the same word`}</code></pre>
      </DocSection>
      <DocSection id="device-info" title="DeviceInfo" caption="Clone's USB identity, kind, product">
        <p>
          USB identity from{' '}
          <A href="/library/requests#device-info"><code>device_info()</code></A>. With nothing cloned,
          every field is zero or empty, and <code>is_cloned()</code> reads false. A clone with no HID
          interface (an Xbox pad, <code>n_hid</code> 0 in <A href="#caps"><code>Caps</code></A>)
          still has its identity filled in. <code>Display</code> prints <code>VVVV:PPPP product</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>vid</code></td><td><code>u16</code></td><td>USB vendor id (idVendor).</td></tr>
              <tr><td><code>pid</code></td><td><code>u16</code></td><td>USB product id (idProduct).</td></tr>
              <tr><td><code>bcd_device</code></td><td><code>u16</code></td><td>Device release (bcdDevice).</td></tr>
              <tr><td><code>bcd_usb</code></td><td><code>u16</code></td><td>USB version (bcdUSB), e.g. <code>0x0200</code>.</td></tr>
              <tr><td><code>has_serial</code></td><td><code>bool</code></td><td>The clone serves a serial string.</td></tr>
              <tr><td><code>has_bos</code></td><td><code>bool</code></td><td>The clone serves a BOS descriptor.</td></tr>
              <tr><td><code>kind</code></td><td><A href="/library/types/enums#device-kind"><code>DeviceKind</code></A></td><td>The real device's primary kind.</td></tr>
              <tr><td><code>product</code></td><td><code>String</code></td><td>The product string the real device serves, in ASCII with <code>?</code> for each character outside it (empty when it serves none).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{DeviceInfo, DeviceKind};

let d = DeviceInfo {
    vid: 0x046D, pid: 0xC08B, bcd_device: 0, bcd_usb: 0x0201,
    has_serial: true, has_bos: true, kind: DeviceKind::Mouse, product: "G502".into(),
};
assert_eq!(d.to_string(), "046D:C08B G502"); // Display is VVVV:PPPP product
assert!(d.is_cloned());
assert!(!DeviceInfo::default().is_cloned()); // nothing cloned`}</code></pre>
      </DocSection>
      <DocSection id="caps" title="Caps" caption="Whole clone: mouse, keyboard, game pad">
        <p>
          Everything one <A href="/library/requests#caps"><code>caps()</code></A> query returns.{' '}
          <code>has_mouse()</code> / <code>has_keyboard()</code> / <code>has_pad()</code> report which
          are bound.{' '}
          <code>is_composite()</code> is true when the clone has &gt;1 HID interface.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mouse</code></td><td><A href="/library/types/structs#mouse-caps"><code>MouseCaps</code></A></td><td>The mouse half (all-zero when no mouse is bound).</td></tr>
              <tr><td><code>keyboard</code></td><td><A href="/library/types/structs#kbd-caps"><code>KbdCaps</code></A></td><td>The keyboard half (all-zero when no keyboard is bound).</td></tr>
              <tr><td><code>mouse_change_driven</code></td><td><code>bool</code></td><td>Always false: mouse motion is continuous, so its <A href="/library/types/structs#rate"><code>Rate</code></A> has a learned cadence.</td></tr>
              <tr><td><code>kbd_change_driven</code></td><td><code>bool</code></td><td>True when a keyboard is bound: it reports only on a key change, so its rate has no continuous cadence.</td></tr>
              <tr><td><code>pad</code></td><td><A href="/library/types/structs#pad-caps"><code>PadCaps</code></A></td><td>The game pad half (all-zero with no pad).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let caps = device.caps()?;
if caps.has_keyboard() && caps.keyboard.has_consumer {
    // media injection works on this clone
}
println!("{} mouse buttons", caps.mouse.n_buttons);`}</code></pre>
      </DocSection>
      <DocSection id="mouse-caps" title="MouseCaps" caption="What the cloned mouse can do">
        <p>
          Semantic capabilities from{' '}
          <A href="/library/requests#caps"><code>caps()</code></A>. Every
          field is zero when no relative-axis mouse interface is bound.{' '}
          <code>is_composite()</code> is true when <code>n_hid &gt; 1</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n_buttons</code></td><td><code>u8</code></td><td>Buttons the mouse report carries.</td></tr>
              <tr><td><code>has_x</code></td><td><code>bool</code></td><td>The report carries an X axis.</td></tr>
              <tr><td><code>has_y</code></td><td><code>bool</code></td><td>The report carries a Y axis.</td></tr>
              <tr><td><code>has_wheel</code></td><td><code>bool</code></td><td>The report carries a wheel.</td></tr>
              <tr><td><code>pan</code></td><td><code>bool</code></td><td>The report carries an AC Pan (horizontal scroll) axis.</td></tr>
              <tr><td><code>has_report_id</code></td><td><code>bool</code></td><td>The mouse report sits behind a HID report ID.</td></tr>
              <tr><td><code>n_hid</code></td><td><code>u8</code></td><td>Cloned HID interfaces. <code>&gt;1</code> = composite. 0 with nothing cloned, or for a clone with no HID interface (<A href="#device-info"><code>DeviceInfo::is_cloned</code></A> tells them apart).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::MouseCaps;

let c = MouseCaps { n_buttons: 5, has_x: true, has_y: true, has_wheel: true, pan: false, has_report_id: false, n_hid: 1 };
assert!(!c.is_composite()); // single HID interface`}</code></pre>
      </DocSection>
      <DocSection id="pad-caps" title="PadCaps" caption="What the cloned game pad has">
        <p>
          The pad half of <A href="/library/requests#caps"><code>caps()</code></A>. Each mask holds one
          bit per id. When a pad leaves its dongle or puck, the fields stay as they were and{' '}
          <A href="/library/types/structs#health"><code>Health::pad_attached</code></A> goes{' '}
          <code>false</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><A href="/library/types/enums#pad-kind"><code>PadKind</code></A></td><td>Which kind of pad, or <code>None</code>.</td></tr>
              <tr><td><code>buttons</code></td><td><code>u64</code></td><td>The <A href="/library/types/enums#pad-button"><code>PadButton</code></A> ids the pad has.</td></tr>
              <tr><td><code>axes</code></td><td><code>u8</code></td><td>The <A href="/library/types/enums#pad-axis"><code>PadAxis</code></A> ids the pad has.</td></tr>
              <tr><td><code>motion</code></td><td><code>u8</code></td><td>The <A href="/library/types/enums#pad-motion"><code>PadMotion</code></A> ids the pad has.</td></tr>
              <tr><td><code>touch</code></td><td><code>u8</code></td><td>The <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A> ids the pad has.</td></tr>
              <tr><td><code>outputs</code></td><td><code>u16</code></td><td>The <A href="/library/types/enums#pad-output"><code>PadOutput</code></A> ids the pad has.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>has_button(button)</code></td><td><code>bool</code></td><td>Whether the pad has this button.</td></tr>
              <tr><td><code>has_axis(axis)</code></td><td><code>bool</code></td><td>Whether it has this stick axis or trigger.</td></tr>
              <tr><td><code>has_motion(axis)</code></td><td><code>bool</code></td><td>Whether it has this motion axis.</td></tr>
              <tr><td><code>has_touch(finger)</code></td><td><code>bool</code></td><td>Whether it reports this finger.</td></tr>
              <tr><td><code>has_output(output)</code></td><td><code>bool</code></td><td>Whether it has this output. Takes a <code>PadMotor</code>, <code>PadHaptic</code> or <code>PadLight</code> too.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{PadAxis, PadMotor, PadStick};

let caps = device.caps()?;
if caps.has_pad() && caps.pad.has_axis(PadAxis::RightX) {
    device.move_stick(PadStick::Right, 4200, 0)?;
}
println!("{:?}, rumble {}", caps.pad.kind, caps.pad.has_output(PadMotor::Low));`}</code></pre>
      </DocSection>
      <DocSection id="rate" title="Rate" caption="Native report rate the box tracks">
        <p>
          Live rate from <A href="/library/requests#query-rate"><code>query_rate()</code></A>.{' '}
          <code>native_hz()</code> converts the period to hertz. It returns <code>None</code> while{' '}
          <code>native_period_us</code> is <code>0</code>. On a change-driven input,{' '}
          <code>poll_period_us</code> is the only rate.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>native_period_us</code></td><td><code>u16</code></td><td>Realised native report period in µs; <code>0</code> = not learned, or change-driven.</td></tr>
              <tr><td><code>poll_period_us</code></td><td><code>u16</code></td><td>Cloned inject-endpoint poll period in µs.</td></tr>
              <tr><td><code>confident</code></td><td><code>bool</code></td><td>The estimator window is full.</td></tr>
              <tr><td><code>change_driven</code></td><td><code>bool</code></td><td>The active input is event-driven (keyboard, media, or a pad that reports on change), with no continuous cadence.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Rate;

let r = Rate { native_period_us: 1000, poll_period_us: 1000, confident: true, change_driven: false };
assert_eq!(r.native_hz(), Some(1000.0));`}</code></pre>
      </DocSection>
      <DocSection id="stats" title="Stats" caption="Delivery and telemetry counters">
        <p>
          Delivery counters from <A href="/library/requests#query-stats"><code>query_stats()</code></A>,
          decoded from the 41-byte <A href="/native/commands/requests#stats"><code>RESP(STATS)</code></A>.
        </p>
        <p>
          The narrowed fields saturate instead of wrapping. The six <code>u32</code> counters are full
          width, and <code>session</code> wraps.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>inject_emits</code></td><td><code>u32</code></td><td>Pure-injection reports emitted.</td></tr>
              <tr><td><code>tx_drops</code></td><td><code>u16</code></td><td>Reports the game PC never received: one the clone's IN queue could not hold, one the host chip's forwarder or link could not take, or one cut short when a setting switch, a halt or a suspend stopped its stream (should stay 0).</td></tr>
              <tr><td><code>tx_merges</code></td><td><code>u16</code></td><td>Backed-up reports merged instead of queued.</td></tr>
              <tr><td><code>tx_maxdepth</code></td><td><code>u8</code></td><td>Deepest the TX queue has reached.</td></tr>
              <tr><td><code>tx_wedges</code></td><td><code>u8</code></td><td>Wedged-endpoint recoveries (should stay 0).</td></tr>
              <tr><td><code>wakeups</code></td><td><code>u16</code></td><td>Remote wakeups the clone signalled to the game PC, for the real device or an injection.</td></tr>
              <tr><td><code>reset_count</code></td><td><code>u16</code></td><td>USB bus resets seen.</td></tr>
              <tr><td><code>config_count</code></td><td><code>u16</code></td><td>SET_CONFIGURATION events (re-enumerations).</td></tr>
              <tr><td><code>link_rx_drops</code></td><td><code>u32</code></td><td>Input frames the device chip could not take off the link from the host chip (should stay 0).</td></tr>
              <tr><td><code>host_rx_drops</code></td><td><code>u32</code></td><td>The same count on the host chip, relayed over the link (should stay 0).</td></tr>
              <tr><td><code>relay_drops</code></td><td><code>u32</code></td><td>Relayed traffic and commands that went no further (none of it native input). Each of these counts: a vendor IN packet the host chip's link wouldn't carry, or that found its endpoint's queue full of the control PC's <code>RAW</code> packets; a native zero-length packet answering a poll the PC didn't make (the one poll the box runs ahead of a suspended PC); an OUT packet the box had no room to queue, that failed three times on the real device's bus, or that a bus reset or <code>SET_INTERFACE</code> overtook; a <code>RAW</code> OUT packet with no room to wait; a relayed request, or a packet or step of one, the box couldn't queue (the request then ends, NAKed until the game PC gives up); a flagged <code>MOVE</code> the motion batch couldn't take; any frame other than native input that either chip's link receive ring dropped; a frame from the control PC that its receive ring had no room for (one per frame); an overrun of the control port's UART (one per overrun, however many frames it cost).</td></tr>
              <tr><td><code>session</code></td><td><code>u16</code></td><td>Releases of some or all of the session state a host set: held input, pad values, outputs, locks, subscriptions, rules, transforms, the clip, and an LED override. The library re-sends all but the LED override. Also moves when a pad connects after the box discarded input for it. 0 at boot. It wraps, so compare for inequality. The library watches it for <A href="/library/lifecycle#restart">session recovery</A>. The native <A href="/native/commands/requests#stats"><code>RESP(STATS)</code></A> lists what counts.</td></tr>
              <tr><td><code>host_restarts</code></td><td><code>u16</code></td><td>Restarts of the host chip since the device chip booted. A host-chip restart is too short to drop the inter-chip link, so nothing else counts it. Should stay 0 outside an <A href="/library/update#update-firmware"><code>update_firmware</code></A> or a <A href="/library/admin#reboot"><code>reboot</code></A>.</td></tr>
              <tr><td><code>audio_in_drops</code></td><td><code>u32</code></td><td>Audio packets lost from the real device to the PC, such as a pad's microphone. Should stay 0 with <A href="/library/options#set-exact-polling">exact polling</A> on.</td></tr>
              <tr><td><code>audio_out_drops</code></td><td><code>u32</code></td><td>Audio packets lost from the PC to the real device, such as a pad's speaker and haptics. Should stay 0 with exact polling on.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="locks" title="Locks" caption="Active input scales">
        <p>
          The active set from <A href="/library/requests#query-locks"><code>query_locks()</code></A>,
          a list of <A href="/library/types/structs#lock-entry"><code>LockEntry</code></A> across
          every class, one per direction not passing untouched. The wire format is on the native{' '}
          <A href="/native/commands/requests#locks"><code>LOCKS</code></A> reply.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>entries()</code></td><td><code>&amp;[<A href="/library/types/structs#lock-entry">LockEntry</A>]</code></td><td>Every weighed direction, one entry each, across specific targets and whole-class blankets.</td></tr>
              <tr><td><code>scale_of(target, dir)</code></td><td><code>i16</code></td><td>Percent of the native value kept there. 100 when nothing weighs it. Where entries overlap, it reports the one that keeps least by magnitude, the negative one on a tie: a block outranks a reversal of any size. <code>Both</code> does the same across every direction. That isn't the figure a delta meets: a delta gets one scale from each pair, multiplied.</td></tr>
              <tr><td><code>is_locked(target, dir)</code></td><td><code>bool</code></td><td>Whether it is blocked outright. A direction merely weighed is not locked. <code>Both</code> asks about the two fixed signs, or the positive one alone on a trigger, motor or haptic actuator. Ask for a relative one by name.</td></tr>
              <tr><td><code>from_entries(Vec&lt;LockEntry&gt;)</code></td><td><code>Locks</code></td><td>Build one from entries, for tests and the <A href="/library/features/mock"><code>MockBox</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Case</th><th>Contents</th></tr></thead>
            <tbody>
              <tr><td>A blanket key lock</td><td>One entry per blocked edge, never <code>Both</code>.</td></tr>
              <tr><td>A media lock, blanket or specific</td><td>Direction <code>Both</code>, always. Media has no edges.</td></tr>
              <tr><td>A pad lock, blanket or specific</td><td>One entry per control and direction, never <code>Both</code>.</td></tr>
              <tr><td>A relative direction under <A href="/library/types/enums#bearing-mode"><code>BearingMode::Vector</code></A></td><td>The effective scale, the lower of X's and Y's, on both axes, and the same for each of a pad's sticks.</td></tr>
              <tr><td>85 entries reached</td><td>The rest is absent, with nothing marking it (native <A href="/native/commands/requests#locks"><code>LOCKS</code></A> budget).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Button, Direction};

let locks = device.query_locks()?;
if locks.is_locked(Axis::X, Direction::Positive) {
    // native +X is zeroed
}
if locks.is_locked(Button::LEFT, Direction::Negative) {
    // a left-click is latched down: the release edge is blocked
}
// how much of a delta opposing the injection survives
println!("{}%", locks.scale_of(Axis::X, Direction::Against));`}</code></pre>
      </DocSection>
      <DocSection id="lock-entry" title="LockEntry" caption="One entry in a Locks list">
        <pre class="api-signature">struct LockEntry {'{'} scope: LockScope, direction: Direction, scale: i16 {'}'}</pre>
        <p>
          One weighed direction in a <A href="/library/types/structs#locks"><code>Locks</code></A>{' '}
          list. Entries mirror the <A href="/native/commands/lock"><code>LOCK</code></A> frame field
          for field, so an entry is the frame that reproduces it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>scope</code></td><td><A href="/library/types/enums#lock-scope"><code>LockScope</code></A></td><td>A specific axis, usage or pad control, or a whole-class blanket.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td>Which direction of it this entry weighs.</td></tr>
              <tr><td><code>scale</code></td><td><code>i16</code></td><td>Percent of the native value kept, signed: a negative scale reverses what it keeps. A momentary usage is one bit, so the box stores the block or pass it applies, never a value between them or a negative one.</td></tr>
            </tbody>
          </table>
        </div>
        <p><code>is_block()</code> is <code>scale == 0</code>: blocked outright rather than weighed.</p>
      </DocSection>
      <DocSection id="bearing" title="Bearing" caption="What With and Against are measured against">
        <pre class="api-signature">struct Bearing {'{'} window: Option&lt;Duration&gt;, mode: BearingMode {'}'}</pre>
        <p>
          The configured bearing from{' '}
          <A href="/library/options#query-bearing"><code>query_bearing()</code></A>. The native{' '}
          <A href="/native/commands/lock#bearing">bearing</A> describes what it does.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>window</code></td><td><code>Option&lt;Duration&gt;</code></td><td>How long an axis holds the direction of its last injected delta. <code>None</code> is off: <code>With</code> and <code>Against</code> then do nothing, whatever their scale.</td></tr>
              <tr><td><code>mode</code></td><td><code>BearingMode</code></td><td><code>PerAxis</code>: each axis reads its sign. <code>Vector</code>: the native delta is projected onto the injected direction, and the relative scale weighs only the part along it.</td></tr>
            </tbody>
          </table>
        </div>
        <p><code>is_live()</code> reports whether a bearing is held.</p>
      </DocSection>
      <DocSection id="catch-filter" title="CatchFilter" caption="What to catch, and how much">
        <pre class="api-signature">struct CatchFilter {'{'} /* private */ {'}'}</pre>
        <p>
          One entry in the table passed to{' '}
          <A href="/library/catch#catch-events"><code>catch_events</code></A> or{' '}
          <A href="/library/catch#input-events"><code>input_events</code></A>, built with a
          constructor.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Constructor</th><th>Addresses</th></tr></thead>
            <tbody>
              <tr><td><code>CatchFilter::watch(usage)</code></td><td>One <A href="/library/types/structs#usage"><code>Usage</code></A>: a button, key, media usage, pad button, pad finger or keyboard light.</td></tr>
              <tr><td><code>CatchFilter::watch_axis(axis)</code></td><td>One <A href="/library/types/enums#axis"><code>Axis</code></A>.</td></tr>
              <tr><td><code>CatchFilter::watch_class(class)</code></td><td>Every usage in one <A href="/library/types/enums#class"><code>Class</code></A>.</td></tr>
              <tr><td><code>CatchFilter::watch_axes()</code></td><td>Every axis.</td></tr>
              <tr><td><code>CatchFilter::all_input()</code></td><td>All eight input classes, a pad's four included, as a <code>[CatchFilter; 8]</code>. Pad outputs and keyboard lights aren't input.</td></tr>
              <tr><td><code>CatchFilter::watch_pad_axis(axis)</code></td><td>One <A href="/library/types/enums#pad-axis"><code>PadAxis</code></A>.</td></tr>
              <tr><td><code>CatchFilter::watch_pad_axes()</code></td><td>Every stick axis and trigger.</td></tr>
              <tr><td><code>CatchFilter::watch_pad_motion()</code></td><td>The gyro and accelerometer, one event per native report that carries them.</td></tr>
              <tr><td><code>CatchFilter::watch_pad_output(output)</code></td><td>One <A href="/library/types/enums#pad-output"><code>PadOutput</code></A>.</td></tr>
              <tr><td><code>CatchFilter::watch_pad_outputs()</code></td><td>Everything the game sends the pad.</td></tr>
              <tr><td><code>CatchFilter::traffic(class, id)</code></td><td>One id in a <A href="/library/types/enums#traffic-class"><code>TrafficClass</code></A>: an interface or endpoint number.</td></tr>
              <tr><td><code>CatchFilter::traffic_class(class)</code></td><td>Every id in one traffic class, a blanket.</td></tr>
              <tr><td><code>CatchFilter::everything()</code></td><td>Every class, every id, both directions.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>.on_press() / .on_release()</code></td><td><code>CatchFilter</code></td><td>One edge, on the momentary classes.</td></tr>
              <tr><td><code>.inbound() / .outbound()</code></td><td><code>CatchFilter</code></td><td>One flow, on the traffic classes: IN is device to PC.</td></tr>
              <tr><td><code>.with_direction(dir)</code></td><td><code>CatchFilter</code></td><td>The <A href="/library/types/enums#direction"><code>Direction</code></A> directly. Defaults to <code>Both</code>.</td></tr>
              <tr><td><code>.with_capture(cap)</code></td><td><code>CatchFilter</code></td><td>A <A href="/library/types/enums#capture"><code>Capture</code></A>. Defaults to <code>Whole</code>. Traffic classes only.</td></tr>
              <tr><td><code>.class()</code></td><td><code>Option&lt;CatchClass&gt;</code></td><td>The class, or <code>None</code> for the wildcard.</td></tr>
              <tr><td><code>.id()</code></td><td><code>Option&lt;u16&gt;</code></td><td>The class-specific id, or <code>None</code> for a blanket.</td></tr>
              <tr><td><code>.direction() / .capture()</code></td><td><code>Direction / Capture</code></td><td>What the filter was narrowed to.</td></tr>
              <tr><td><code>.same_address(other)</code></td><td><code>bool</code></td><td>Whether both name the same box table entry, whatever their captures.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Matching order: an exact <code>(class, id)</code> before a class blanket, a class blanket
          before the wildcard, and a named direction before <code>Both</code>. The matching entry
          supplies the capture:
        </p>
        <pre class="diagram">{`catch_events([
    CatchFilter::everything().with_capture(Capture::First(16)),   // everything, 16 bytes
    CatchFilter::traffic(TrafficClass::VendorInterrupt, 3),       // except endpoint 3, in full
])

  packet on endpoint 3  ->  traffic(VendorInterrupt, 3)  resolves  ->  whole packet
  packet on endpoint 4  ->  everything()                 resolves  ->  First(16)`}</pre>
        <p>
          Capture isn't part of a filter's address. Two filters naming one entry at different lengths
          are one box entry, at the wider length. <code>same_address</code> compares addresses only;{' '}
          <code>==</code> compares everything.
        </p>
        <p>
          The table holds 32 entries. A larger subscription, an empty one, or a capture on an
          input class is refused before anything is sent (
          <A href="/library/types/errors"><code>Error</code></A>).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Class, TrafficClass};

// Press edges of every key, plus one control endpoint, plus bus context.
let stream = device.catch_events([
    CatchFilter::watch_class(Class::Key).on_press(),
    CatchFilter::traffic(TrafficClass::Control, 0),
    CatchFilter::traffic_class(TrafficClass::Bus),
])?;

// Dropping the stream clears the whole table.
drop(stream);`}</code></pre>
      </DocSection>
      <DocSection id="motion-event" title="MotionEvent" caption="One native relative-axis event">
        <p>
          The payload of a{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent::Motion</code></A>, read off an{' '}
          <A href="/library/catch#event-stream"><code>EventStream</code></A>. It holds the native delta
          at the merge point, <em>before</em> lock suppression or injection, so a locked or injected
          axis still reports it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the native report arrived, in box microseconds. <A href="/library/catch#timestamps">Catch timestamps</A> explains the clock.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td>Which chip's timer <code>ts_us</code> came from. Always <code>HostChip</code> here: native motion is stamped on the host chip as the real device's transfer completes.</td></tr>
              <tr><td><code>dx</code></td><td><code>i16</code></td><td>X motion this report (right positive).</td></tr>
              <tr><td><code>dy</code></td><td><code>i16</code></td><td>Y motion this report (down positive).</td></tr>
              <tr><td><code>dz</code></td><td><code>i16</code></td><td>Wheel motion this report (up positive).</td></tr>
              <tr><td><code>pan</code></td><td><code>i16</code></td><td>AC Pan (horizontal scroll) this report (right positive).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter};

let stream = device.catch_events([CatchFilter::watch_axes()])?;
if let CatchEvent::Motion(m) = stream.recv()? {
    println!("at {} us ({:?}): moved {} {}, wheel {}, pan {}", m.ts_us, m.clock, m.dx, m.dy, m.dz, m.pan);
}`}</code></pre>
      </DocSection>

      <DocSection id="usage-snapshot" title="UsageSnapshot" caption="One native held-usage snapshot">
        <p>
          The payload of a{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent::Usages</code></A>: every held{' '}
          <A href="/library/types/structs#usage"><code>Usage</code></A> of one class, captured before
          injection. A keyboard light is held while it's lit. Diff successive snapshots for press/release
          edges, or test one with <code>is_held</code>. A dropped frame self-corrects on the next.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the native report arrived, the PC wrote a keyboard's lights, or the box sent the starting state, in box microseconds. <A href="/library/catch#timestamps">Catch timestamps</A> explains the clock.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td>Which chip's timer <code>ts_us</code> came from: <code>DeviceChip</code> for a keyboard's lights, a starting state, and the releases on a bus reset or a configuration switch; <code>HostChip</code> for the rest.</td></tr>
              <tr><td><code>class</code></td><td><A href="/library/types/enums#class"><code>Class</code></A></td><td>The snapshot's class, set when <code>usages</code> is empty too.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td>The edge that produced it: <code>PRESS</code> or <code>RELEASE</code>. <code>Both</code> is the <A href="/library/catch#catch-events">state at the start</A>, which isn't an edge.</td></tr>
              <tr><td><code>usages</code></td><td><code>Vec&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code></td><td>The held usages, one class per event. Empty when none is held.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>is_held(usage)</code></td><td><code>bool</code></td><td>Whether <code>usage</code> is held. Takes any <code>impl Into&lt;Usage&gt;</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, CatchEvent, CatchFilter, Class};

let stream = device.catch_events([CatchFilter::watch_class(Class::Button)])?;
if let CatchEvent::Usages(s) = stream.recv()? {
    if s.is_held(Button::LEFT) {
        println!("left button held");
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="pad-axis-event" title="PadAxisEvent" caption="Sticks and triggers after a change">
        <p>
          The payload of a <A href="/library/types/enums#catch-event"><code>CatchEvent::PadAxes</code></A>.
          Each event carries all six axes, whichever changed. An axis the pad lacks reads <code>0</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the native report arrived, or the box sent the starting state, in box microseconds. <A href="/library/catch#timestamps">Catch timestamps</A> explains the clock.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td><code>DeviceChip</code> for a <A href="/library/catch#catch-events">starting state</A>, <code>HostChip</code> for the rest.</td></tr>
              <tr><td><code>left_x</code>, <code>left_y</code></td><td><code>i16</code></td><td>The left stick, right and down positive.</td></tr>
              <tr><td><code>right_x</code>, <code>right_y</code></td><td><code>i16</code></td><td>The right stick, right and down positive.</td></tr>
              <tr><td><code>left_trigger</code>, <code>right_trigger</code></td><td><code>u16</code></td><td>The triggers, <code>0</code> at rest to <code>65535</code> fully pulled.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter};

let stream = device.catch_events([CatchFilter::watch_pad_axes()])?;
if let CatchEvent::PadAxes(p) = stream.recv()? {
    println!("left {} {}, right trigger {}", p.left_x, p.left_y, p.right_trigger);
}`}</code></pre>
      </DocSection>
      <DocSection id="pad-motion-event" title="PadMotionEvent" caption="Gyro and accelerometer of one report">
        <p>
          The payload of a <A href="/library/types/enums#catch-event"><code>CatchEvent::PadMotion</code></A>,
          one for every native report that carries motion. An axis the pad lacks reads <code>0</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the native report arrived, in box microseconds. <A href="/library/catch#timestamps">Catch timestamps</A> explains the clock.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td>Always <code>HostChip</code>.</td></tr>
              <tr><td><code>gyro_x</code>, <code>gyro_y</code>, <code>gyro_z</code></td><td><code>i32</code></td><td>Turn rate, in thousandths of a degree a second.</td></tr>
              <tr><td><code>accel_x</code>, <code>accel_y</code>, <code>accel_z</code></td><td><code>i32</code></td><td>Acceleration, in millionths of g.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-touch-event" title="PadTouchEvent" caption="One finger on the touchpad">
        <p>
          The payload of a <A href="/library/types/enums#catch-event"><code>CatchEvent::PadTouch</code></A>.
          A finger landing or lifting also raises a{' '}
          <A href="/library/types/structs#usage-snapshot"><code>UsageSnapshot</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the native report arrived, or the box sent the starting state, in box microseconds. <A href="/library/catch#timestamps">Catch timestamps</A> explains the clock.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td><code>DeviceChip</code> for a <A href="/library/catch#catch-events">starting state</A>, <code>HostChip</code> for the rest.</td></tr>
              <tr><td><code>finger</code></td><td><A href="/library/types/enums#pad-touch"><code>PadTouch</code></A></td><td>Which finger.</td></tr>
              <tr><td><code>down</code></td><td><code>bool</code></td><td>Whether it is on the touchpad.</td></tr>
              <tr><td><code>at</code></td><td><A href="/library/types/structs#touch"><code>Touch</code></A></td><td>Its position, or the last one once it lifts.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-output-event" title="PadOutputEvent" caption="Motor, haptic, trigger effect or light the game set">
        <p>
          The payload of a <A href="/library/types/enums#catch-event"><code>CatchEvent::PadOutput</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the game's write arrived, in box microseconds.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td>Always <code>DeviceChip</code>.</td></tr>
              <tr><td><code>value</code></td><td><A href="/library/types/enums#pad-output-value"><code>PadOutputValue</code></A></td><td>What the game set, before a lock, a transform or an output changes it.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>output()</code> returns which{' '}
          <A href="/library/types/enums#pad-output"><code>PadOutput</code></A> it is.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter, PadOutputValue};

for event in &device.catch_events([CatchFilter::watch_pad_outputs()])? {
    if let CatchEvent::PadOutput(o) = event {
        match o.value {
            PadOutputValue::Motor { motor, level, .. } => println!("{motor:?} at {level}"),
            PadOutputValue::Effect { trigger, effect } => println!("{trigger:?}: {:?}", effect.kind),
            other => println!("{other:?}"),
        }
    }
}`}</code></pre>
      </DocSection>
      <DocSection id="pad-effect" title="PadEffect" caption="Trigger effect the game set">
        <p>
          The <code>effect</code> of a{' '}
          <A href="/library/types/enums#pad-output-value"><code>PadOutputValue::Effect</code></A>. A zone
          is a tenth of the trigger's travel, <code>0</code> at rest to <code>9</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><A href="/library/types/enums#pad-effect-kind"><code>PadEffectKind</code></A></td><td>Which effect.</td></tr>
              <tr><td><code>start</code>, <code>end</code></td><td><code>u8</code></td><td>The effect's first and last zone.</td></tr>
              <tr><td><code>strength</code></td><td><code>u8</code></td><td>The strongest zone's strength, <code>1</code> to <code>8</code>. <code>0</code> when the kind has none.</td></tr>
              <tr><td><code>hz</code></td><td><code>u8</code></td><td>The vibration's frequency. <code>0</code> for any other kind.</td></tr>
              <tr><td><code>raw</code></td><td><code>[u8; 11]</code></td><td>The effect as the game wrote it.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="trigger-effect" title="TriggerEffect" caption="Trigger effect an output sets">
        <pre class="api-signature">struct TriggerEffect {'{'} kind: PadEffectKind, start: u8, end: u8, strength: u8, hz: u8 {'}'}</pre>
        <p>
          What <A href="/library/output#trigger-effect"><code>output</code></A> takes on a{' '}
          <A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A>. That section lists its
          constructors and the range each number takes.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><A href="/library/types/enums#pad-effect-kind"><code>PadEffectKind</code></A></td><td>Which effect. Any but <code>Other</code>.</td></tr>
              <tr><td><code>start</code>, <code>end</code></td><td><code>u8</code></td><td>The first and last zone. A zone is a tenth of the trigger's travel, <code>0</code> at rest.</td></tr>
              <tr><td><code>strength</code></td><td><code>u8</code></td><td>The effect's strength, <code>1</code> to <code>8</code>.</td></tr>
              <tr><td><code>hz</code></td><td><code>u8</code></td><td>The frequency of a <code>Vibration</code>, <code>1</code> to <code>255</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="rgb" title="Rgb" caption="Colour of a pad's light">
        <pre class="api-signature">struct Rgb(u8, u8, u8)</pre>
        <p>
          What <A href="/library/output#values"><code>output</code></A> sets on{' '}
          <A href="/library/types/enums#pad-light"><code>PadLight::Colour</code></A>, and what{' '}
          <A href="/library/types/enums#pad-output-value"><code>PadOutputValue::Colour</code></A> carries.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>.0</code>, <code>.1</code>, <code>.2</code></td><td><code>u8</code></td><td>Red, green and blue, <code>0</code> to <code>255</code> each.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{PadLight, Rgb};

device.output(PadLight::Colour, Rgb(255, 96, 0))?;   // orange`}</code></pre>
      </DocSection>

      <DocSection id="input-event" title="InputEvent" caption="Decoded input and its timestamp">
        <pre class="api-signature">struct InputEvent {'{'} ts_us: u32, clock: ClockDomain, input: Input {'}'}</pre>
        <p>
          What <A href="/library/catch#input-events"><code>input_events</code></A> yields. The{' '}
          <A href="/library/types/enums#input"><code>Input</code></A> is an edge decoded from the
          held-usage snapshots, or the motion, pad values or finger one event carried.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the report arrived, or the box sent the <A href="/library/catch#catch-events">starting state</A>, in the stamping chip's microseconds.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td><code>DeviceChip</code> for what a starting state yields and the releases on a bus reset or a configuration switch, <code>HostChip</code> for the rest.</td></tr>
              <tr><td><code>input</code></td><td><A href="/library/types/enums#input"><code>Input</code></A></td><td>The decoded input.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Input};

for ev in device.input_events(CatchFilter::all_input())? {
    if let Input::Press(u) = ev.input {
        println!("{u:?} down at {}", ev.ts_us);
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="traffic-event" title="TrafficEvent" caption="Bytes off one pipe, with what was cut">
        <p>
          The payload of a{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent::Traffic</code></A>: one packet,
          one control transaction, or one bus event.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>ts_us</code></td><td><code>u32</code></td><td>When the tap fired, in the microseconds of the chip named by <code>clock</code>.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A></td><td>Which chip stamped it, by class and direction (<A href="/library/catch#timestamps">timestamps</A>).</td></tr>
              <tr><td><code>class</code></td><td><A href="/library/types/enums#catch-class"><code>CatchClass</code></A></td><td>Which address space the event came from.</td></tr>
              <tr><td><code>id</code></td><td><code>u16</code></td><td>The endpoint or interface number within that class.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td><code>Positive</code> = IN (device to PC), <code>Negative</code> = OUT (PC to device).</td></tr>
              <tr><td><code>flags</code></td><td><code>u8</code></td><td>Class-specific (see below). <code>0</code> for the classes that define none.</td></tr>
              <tr><td><code>true_len</code></td><td><code>u16</code></td><td>The packet's length <em>before</em> the <A href="/library/types/enums#capture"><code>Capture</code></A> cut it.</td></tr>
              <tr><td><code>bytes</code></td><td><code>Vec&lt;u8&gt;</code></td><td>What was captured, up to the entry's capture length.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>truncated()</code></td><td><code>bool</code></td><td>Whether the capture or the frame ceiling cut this packet: <code>bytes.len() &lt; true_len</code>.</td></tr>
              <tr><td><code>rule_acted()</code></td><td><code>bool</code></td><td>Whether a <A href="/library/advanced/rewrite">rewrite rule</A> at this event's class changed, dropped, answered or refused the packet. A <code>Pass</code> rule, or a <code>Patch</code> that changed nothing, leaves it false.</td></tr>
              <tr><td><code>setup()</code></td><td><code>Option&lt;&amp;[u8]&gt;</code></td><td>The 8-byte setup packet of a <code>Control</code> or <code>ClipTransfer</code> event. <code>None</code> for another class, or a capture cut shorter than the setup packet.</td></tr>
              <tr><td><code>data()</code></td><td><code>&amp;[u8]</code></td><td>The data stage of a <code>Control</code> event, the reply of a <code>ClipTransfer</code> one (empty on an OUT request with a data stage), the whole packet for any other class. Empty when the capture cut the setup packet short.</td></tr>
              <tr><td><code>control_status()</code></td><td><code>Option&lt;<A href="/library/types/enums#control-status">ControlStatus</A>&gt;</code></td><td>The handshake the game PC received, for a <code>Control</code> event.</td></tr>
              <tr><td><code>transfer_status()</code></td><td><code>Option&lt;<A href="/library/types/enums#transfer-status">TransferStatus</A>&gt;</code></td><td>How a <code>ClipTransfer</code> event's transfer ended: the status <A href="/library/advanced/transfer#transfer"><code>transfer</code></A> returns, or <code>NoAnswer</code> when no answer came in 4 s.</td></tr>
              <tr><td><code>zlp()</code></td><td><code>bool</code></td><td>Whether the event is a zero-length packet. An event is one packet, except a <code>HidIn</code> or <code>Emit</code> event on a HID endpoint, which carries a whole report of ≤64 bytes. On such an event with bytes, it means a zero-length packet ended the report after them.</td></tr>
              <tr><td><code>bulk_end_of_transfer()</code></td><td><code>bool</code></td><td>Whether a <code>VendorBulk</code> event is the last of its transfer.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          One event frame carries ≤180 bytes, so <code>Capture::Whole</code> still truncates a longer
          packet. <code>truncated()</code> reports it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Class</th><th>flags</th></tr></thead>
            <tbody>
              <tr><td><code>HidIn</code>, <code>Emit</code></td><td>b1 = a zero-length packet (on a HID endpoint, also one that ended the report after the event's bytes), read with <code>zlp()</code>. b7 = a rule acted on the packet, read with <code>rule_acted()</code>.</td></tr>
              <tr><td><code>HidOut</code>, <code>VendorInterrupt</code></td><td>b1 = a zero-length packet; b7 = a rule acted.</td></tr>
              <tr><td><code>VendorBulk</code></td><td>b0 = end of transfer, b1 = zero-length packet, b7 = a rule acted.</td></tr>
              <tr><td><code>Control</code></td><td>b0-b1 = the handshake the game PC received, read with <code>control_status()</code> (see <A href="/library/types/enums#control-status"><code>ControlStatus</code></A>). b7 = a rule acted.</td></tr>
              <tr><td><code>ClipTransfer</code></td><td>How the clip's transfer ended, read with <code>transfer_status()</code> (see <A href="/library/types/enums#transfer-status"><code>TransferStatus</code></A>).</td></tr>
              <tr><td><code>Bus</code></td><td>The <A href="/library/types/enums#bus-event"><code>BusEvent</code></A> kind.</td></tr>
              <tr><td>everything else</td><td><code>0</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A <code>Control</code> event is one transaction the game PC received on any control
          endpoint, raised when it ends. One the PC abandoned reads <code>Naked</code>. A request
          served from the box's value cache raises one too. A <code>ClipTransfer</code> event is one
          transfer a clip ran. In both, <code>bytes</code> is the 8-byte SETUP packet then the data,
          and{' '}
          <code>direction</code> is the data stage's direction.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>Control</code> data</th><th>Holds</th></tr></thead>
            <tbody>
              <tr><td>IN</td><td>The reply the game PC received: after a <code>ReplyPatch</code> or <code>ReplyReplace</code> rule, or an <code>Answer</code> rule's payload.</td></tr>
              <tr><td>OUT</td><td>The data stage the game PC sent, before a <code>Patch</code> or <code>Replace</code> rule rewrote it for the real device.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Capture, CatchEvent, CatchFilter, TrafficClass};

let stream = device.catch_events([CatchFilter::traffic(TrafficClass::VendorInterrupt, 3)
    .with_capture(Capture::First(16))])?;
if let CatchEvent::Traffic(t) = stream.recv()? {
    println!("ep 0x{:02X} {:?}: {:02X?}", t.id, t.direction, t.bytes);
    if t.truncated() {
        println!("  cut: {} of {} bytes", t.bytes.len(), t.true_len);
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="button" title="Button" caption="Button a command acts on">
        <pre class="api-signature">struct Button(pub u8)</pre>
        <p>
          The button an <A href="/native/commands/inject#inject"><code>INJECT</code></A> or{' '}
          <A href="/native/commands/lock#lock"><code>LOCK</code></A> command acts on, as an open
          numeric id. The five standard buttons are named constants, and the mouse may declare further
          ids (<A href="/library/requests#caps"><code>caps</code></A> <code>n_buttons</code>). A{' '}
          <code>Button</code> converts{' '}
          <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code> as class button,
          so <A href="/library/inject#inject"><code>inject</code></A> takes one directly.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Constant</th><th>id</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Button::LEFT</code></td><td><code>0</code></td><td>Left button.</td></tr>
              <tr><td><code>Button::RIGHT</code></td><td><code>1</code></td><td>Right button.</td></tr>
              <tr><td><code>Button::MIDDLE</code></td><td><code>2</code></td><td>Middle button.</td></tr>
              <tr><td><code>Button::SIDE1</code></td><td><code>3</code></td><td>First thumb button.</td></tr>
              <tr><td><code>Button::SIDE2</code></td><td><code>4</code></td><td>Second thumb button.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Button::new(id)</code></td><td><code>Button</code></td><td>Any 0-based id, named or not: <code>Button::new(5)</code> is the sixth button.</td></tr>
              <tr><td><code>Button::from_id(id)</code></td><td><code>Button</code></td><td>The same from a wire id byte. Total: every byte is a valid button.</td></tr>
              <tr><td><code>.as_id()</code></td><td><code>u8</code></td><td>The wire id byte.</td></tr>
              <tr><td><code>.0</code></td><td><code>u8</code></td><td>The id itself; the field is public.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Injecting a button the real device declares but never wires is descriptor-faithful: the
          box drives the full declared count, and one past it is a no-op.
        </p>
      </DocSection>
      <DocSection id="usage" title="Usage" caption="Momentary input: (class, id)">
        <pre class="api-signature">struct Usage {'{'} class: Class, id: u16 {'}'}</pre>
        <p>
          What <A href="/library/inject#inject"><code>inject</code></A> drives and{' '}
          <A href="/library/types/enums#lock-target"><code>LockTarget</code></A> addresses. An injection
          or a lock refuses a keyboard light. <code>Usage::new(class, id)</code> builds one by hand.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class</code></td><td><A href="/library/types/enums#class"><code>Class</code></A></td><td>The input class.</td></tr>
              <tr><td><code>id</code></td><td><code>u16</code></td><td>The id within the class.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Converts from</th><th><code>class</code></th><th><code>id</code></th></tr></thead>
            <tbody>
              <tr><td><A href="/library/types/structs#button"><code>Button</code></A></td><td><code>Button</code></td><td>the button id</td></tr>
              <tr><td><A href="/library/types/structs#key"><code>Key</code></A></td><td><code>Key</code></td><td>the HID keycode</td></tr>
              <tr><td><A href="/library/types/structs#media-key"><code>MediaKey</code></A></td><td><code>Media</code></td><td>the Consumer usage</td></tr>
              <tr><td><A href="/library/types/enums#pad-button"><code>PadButton</code></A></td><td><code>PadButton</code></td><td>the pad button id</td></tr>
              <tr><td><A href="/library/types/enums#pad-touch"><code>PadTouch</code></A></td><td><code>PadTouch</code></td><td>the finger, <code>0</code> or <code>1</code></td></tr>
              <tr><td><A href="/library/types/enums#key-light"><code>KeyLight</code></A></td><td><code>KeyLight</code></td><td>the light's LED usage</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Class, Key, Usage};

let from_button: Usage = Button::LEFT.into();      // Class::Button, id 0
let from_key: Usage = Key::A.into();               // Class::Key, id 0x04
let by_hand = Usage::new(Class::Media, 0x00E9);    // volume up
device.press(from_button)?;                         // press takes any impl Into<Usage>`}</code></pre>
      </DocSection>

      <DocSection id="key" title="Key" caption="HID keyboard keycode">
        <p>
          A newtype over a HID keyboard/keypad usage. It converts{' '}
          <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code>, so{' '}
          <A href="/library/inject#inject"><code>inject</code></A> and{' '}
          <A href="/library/inject#inject"><code>press</code></A> take one directly. Modifiers are the
          usages{' '}
          <code>0xE0</code>-<code>0xE7</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Item</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Key::A</code> .. <code>Key::LEFT_SHIFT</code></td><td><code>Key</code></td><td>Named consts for common keycodes and modifiers.</td></tr>
              <tr><td><code>new(u8)</code></td><td><code>Key</code></td><td>Wrap any raw HID keycode.</td></tr>
              <tr><td><code>usage()</code></td><td><code>u8</code></td><td>The raw keycode byte.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Key;

let a = Key::A;            // 0x04
let custom = Key::new(0x04);
assert_eq!(a.usage(), custom.usage());`}</code></pre>
      </DocSection>

      <DocSection id="media-key" title="MediaKey" caption="16-bit Consumer usage">
        <p>
          A newtype over a 16-bit Consumer usage. It converts{' '}
          <code>Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code>, so{' '}
          <A href="/library/inject#inject"><code>inject</code></A> and{' '}
          <A href="/library/inject#inject"><code>press</code></A> take one directly.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Item</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MediaKey::VOLUME_UP</code> .. <code>MediaKey::MUTE</code></td><td><code>MediaKey</code></td><td>Named consts for common media usages.</td></tr>
              <tr><td><code>new(u16)</code></td><td><code>MediaKey</code></td><td>Wrap any raw Consumer usage.</td></tr>
              <tr><td><code>usage()</code></td><td><code>u16</code></td><td>The raw Consumer usage.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::MediaKey;

let vol_up = MediaKey::VOLUME_UP;   // 0x00E9
let custom = MediaKey::new(0xE9);
assert_eq!(vol_up.usage(), custom.usage());`}</code></pre>
      </DocSection>

      <DocSection id="touch" title="Touch" caption="Finger's position across the touchpad">
        <pre class="api-signature">struct Touch {'{'} x: u16, y: u16 {'}'}</pre>
        <p>
          The <code>at</code> of a{' '}
          <A href="/library/types/structs#pad-touch-event"><code>PadTouchEvent</code></A> and an{' '}
          <A href="/library/types/enums#input"><code>Input::PadTouch</code></A>. <code>Touch::at(x, y)</code>{' '}
          builds one.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>x</code></td><td><code>u16</code></td><td><code>0</code> at the left edge, <code>65535</code> at the right.</td></tr>
              <tr><td><code>y</code></td><td><code>u16</code></td><td><code>0</code> at the top edge, <code>65535</code> at the bottom.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="kbd-caps" title="KbdCaps" caption="What the cloned keyboard can do">
        <p>
          Semantic capabilities from{' '}
          <A href="/library/requests#caps"><code>caps()</code></A>. Every field is
          zero when no keyboard is bound. <code>has_consumer</code> gates{' '}
          <A href="/library/inject#inject">media injection</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n_keys</code></td><td><code>u8</code></td><td>Keycode-array slots, or <code>0xFF</code> for an NKRO bitmap.</td></tr>
              <tr><td><code>nkro</code></td><td><code>bool</code></td><td>The keyboard reports an NKRO bitmap.</td></tr>
              <tr><td><code>has_consumer</code></td><td><code>bool</code></td><td>A Consumer collection is present (media keys injectable).</td></tr>
              <tr><td><code>has_system</code></td><td><code>bool</code></td><td>A system-control collection is present (relayed only).</td></tr>
              <tr><td><code>has_report_id</code></td><td><code>bool</code></td><td>The keyboard report sits behind a HID report ID.</td></tr>
              <tr><td><code>lights</code></td><td><code>u64</code></td><td>The lights the keyboard has, one bit per <A href="/library/types/enums#key-light"><code>KeyLight</code></A> id. <code>has_light(light)</code> reads one.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="catch-state" title="CatchState" caption="Live subscription table, read back">
        <pre class="api-signature">struct CatchState {'{'} table_full: bool, dropped: u32, clock: ClockEstimate, entries: Vec&lt;CatchEntry&gt; {'}'}</pre>
        <p>
          What <A href="/library/requests#query-catch"><code>query_catch()</code></A> returns.
          Subscribing has no reply, so this is the only view of what the box accepted.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>bool</code></td><td>At least one entry was refused because the 32-slot table was full.</td></tr>
              <tr><td><code>dropped</code></td><td><code>u32</code></td><td>Box-wide events shed under back-pressure, across every entry.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/library/types/structs#clock-estimate"><code>ClockEstimate</code></A></td><td>How the host chip's and device chip's timers relate.</td></tr>
              <tr><td><code>entries</code></td><td><code>Vec&lt;<A href="/library/types/structs#catch-entry">CatchEntry</A>&gt;</code></td><td>The live subscription table, one entry per accepted <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A>. Empty = catching nothing.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          An entry absent from <code>entries</code> was refused. If <code>table_full</code> is set,
          the reason was capacity rather than a malformed filter.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let c = device.query_catch()?;
if c.entries.is_empty() {
    println!("catching nothing");
}
if c.table_full {
    eprintln!("some filters were refused: the 32-entry table is full");
}
for e in &c.entries {
    println!("{:?} {:?} {:?} {:?} dropped={}",
             e.filter.class(), e.filter.id(), e.filter.direction(), e.filter.capture(), e.dropped);
}
println!("{} dropped box-wide", c.dropped);`}</code></pre>
      </DocSection>

      <DocSection id="catch-entry" title="CatchEntry" caption="One accepted subscription, and what it lost">
        <pre class="api-signature">struct CatchEntry {'{'} filter: CatchFilter, dropped: u16 {'}'}</pre>
        <p>
          One row of the box's subscription table in a{' '}
          <A href="/library/types/structs#catch-state"><code>CatchState</code></A>: the{' '}
          <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A> the box
          accepted, echoed back. A blanket comes back as one entry, not one row per id. A filter on
          a usage comes back as its whole class.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>filter</code></td><td><A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A></td><td>The subscription as the box holds it. Read it with <code>class()</code>, <code>id()</code>, <code>direction()</code>, <code>capture()</code>.</td></tr>
              <tr><td><code>dropped</code></td><td><code>u16</code></td><td>Events <em>this entry</em> could not queue.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The box-wide count on <A href="/library/types/structs#catch-state"><code>CatchState</code></A>{' '}
          shows that events are being lost. This one shows which entry lost them. Vendor bulk drops
          first, because its <A href="/library/catch#event-stream">queue</A> drains last.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let c = device.query_catch()?;
for e in c.entries.iter().filter(|e| e.dropped > 0) {
    eprintln!("{:?} {:?} lost {} events", e.filter.class(), e.filter.id(), e.dropped);
}`}</code></pre>
      </DocSection>

      <DocSection id="clock-estimate" title="ClockEstimate" caption="How the two chips' timers relate">
        <pre class="api-signature">struct ClockEstimate {'{'} offset_us: i32, rate_ppb: Option&lt;i32&gt;, delay_us: u16, age: Option&lt;Duration&gt; {'}'}</pre>
        <p>
          The <code>clock</code> field of a{' '}
          <A href="/library/types/structs#catch-state"><code>CatchState</code></A>, and the only
          thing that puts stamps from both{' '}
          <A href="/library/types/enums#clock-domain">clock domains</A> on one timeline.
        </p>
        <p>
          The box measures the difference with a four-timestamp exchange across the inter-chip link,
          stamping each frame as it reaches the wire rather than when it is queued. The two crystals
          drift by ≤20 µs/s.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>offset_us</code></td><td><code>i32</code></td><td>The host chip's clock minus the device chip's, in microseconds. Add it to a device-domain stamp to read it on the host's timeline. Subtract it to go the other way.</td></tr>
              <tr><td><code>rate_ppb</code></td><td><code>Option&lt;i32&gt;</code></td><td>How fast the two are drifting apart, in parts per billion, or <code>None</code> when the box has fitted no rate. <code>None</code> isn't a fitted <code>0</code>. On a link too busy for enough clean exchanges, no fit is made at all, and that is when assuming no drift costs the most.</td></tr>
              <tr><td><code>delay_us</code></td><td><code>u16</code></td><td>The best round trip measured in the window. The offset is accurate to ~half of it.</td></tr>
              <tr><td><code>age</code></td><td><code>Option&lt;Duration&gt;</code></td><td>How long ago the exchange ran. <code>None</code> = no estimate yet.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>error_bound_us()</code> is half <code>delay_us</code>.{' '}
          <code>drift_us_over(age)</code> extrapolates <code>rate_ppb</code>, returning 0 for a{' '}
          <code>None</code> rate.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let clock = device.query_catch()?.clock;
match clock.age {
    None => println!("no cross-chip estimate yet: compare stamps within one domain only"),
    Some(age) => {
        let offset_now = clock.offset_us as i64 + clock.drift_us_over(age);
        println!("offset {offset_now} us, +/- {} us", clock.error_bound_us());
    }
}`}</code></pre>
      </DocSection>
      <DocSection id="timeline" title="Timeline" caption="Box stamps on this machine's clock">
        <pre class="api-signature">struct Timeline {'{'} /* private */ {'}'}</pre>
        <p>
          A catch stamp counts microseconds on a chip that booted before this process did. It{' '}
          <A href="/library/types/enums#clock-domain">wraps, restarts at zero on reboot</A>, and
          has no relation to any clock here. Feed every event in as it arrives, in order.{' '}
          <code>reset</code> a domain whose chip restarted (a device-chip restart raises{' '}
          <A href="/library/types/structs#counters-snapshot"><code>restarts</code></A>).
        </p>
        <p>
          <code>&amp;event</code> is anything implementing <code>Timestamped</code>: an{' '}
          <A href="/library/types/structs#input-event"><code>InputEvent</code></A>, a{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent</code></A>, or one of its
          payload structs. The decoded and raw paths share one timeline.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>observe(&amp;event)</code></td><td><A href="/library/types/structs#stamped"><code>Stamped</code></A></td><td>Place an event on this machine's clock, taking the arrival as now.</td></tr>
              <tr><td><code>observe_at(&amp;event, now)</code></td><td><code>Stamped</code></td><td>The same with the arrival supplied, for replaying a capture.</td></tr>
              <tr><td><code>observe_stamp(ts_us, domain, now)</code></td><td><code>Stamped</code></td><td>The same from a stamp and domain held apart from an event.</td></tr>
              <tr><td><code>box_us(&amp;event)</code></td><td><code>u64</code></td><td>The stamp unwrapped past the rollover, monotonic within its domain.</td></tr>
              <tr><td><code>reset(domain)</code></td><td><code>()</code></td><td>Forget one domain's rollover count and floor, for a chip that rebooted.</td></tr>
              <tr><td><code>samples(domain)</code></td><td><code>u64</code></td><td>Events observed for a domain. The floor is a minimum over these.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Each domain is tracked separately, so both chips' stamps land on one comparable timeline.
        </p>
        <p>
          The mapping keeps a per-domain minimum of (elapsed here minus elapsed on the box), not
          an average. The error is one-sided: an event can arrive late but never early. The mapping
          improves as it runs and never steps backwards.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Timeline};

let mut input = device.input_events(CatchFilter::all_input())?;
let mut time = Timeline::new();
for ev in input.by_ref().take(20) {
    println!("{:?} at {:?}", ev.input, time.observe(&ev).host);
}`}</code></pre>
      </DocSection>

      <DocSection id="stamped" title="Stamped" caption="One event placed on this machine's clock">
        <pre class="api-signature">struct Stamped {'{'} host: Instant, box_us: u64, excess: Duration {'}'}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>host</code></td><td><code>Instant</code></td><td>When the event happened, on this machine's monotonic clock.</td></tr>
              <tr><td><code>box_us</code></td><td><code>u64</code></td><td>The event's stamp, unwrapped past the 32-bit rollover.</td></tr>
              <tr><td><code>excess</code></td><td><code>Duration</code></td><td>How much later than the measured floor this event arrived. Jitter, not latency: the constant part of the delay is unknowable here.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="transform" title="Transform" caption="One control given to another">
        <pre class="api-signature">{`struct Transform { op: TransformOp, source: LockTarget, dest: LockTarget,
                   level: i32, amount: i32 }`}</pre>
        <p>
          One entry in the table passed to{' '}
          <A href="/library/transform#transform"><code>transform</code></A>. Anything that converts into a{' '}
          <A href="/library/types/enums#lock-target"><code>LockTarget</code></A> names a control, and{' '}
          <A href="/library/transform#pairs">Pairs</A> lists what each pair does.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>Transform::remap(source, dest)</code></td><td><code>Transform</code></td><td>The destination gets the source, and the source reads as untouched.</td></tr>
              <tr><td><code>Transform::copy(source, dest)</code></td><td><code>Transform</code></td><td>The destination gets the source, and the source stays.</td></tr>
              <tr><td><code>Transform::swap(a, b)</code></td><td><code>Transform</code></td><td>Two controls of one kind exchanged.</td></tr>
              <tr><td><code>Transform::new(op, source, dest)</code></td><td><code>Transform</code></td><td>Any <A href="/library/types/enums#transform-op"><code>TransformOp</code></A>.</td></tr>
              <tr><td><code>.past(level: i32)</code></td><td><code>Transform</code></td><td>Sets <code>level</code>.</td></tr>
              <tr><td><code>.amount(amount: i32)</code></td><td><code>Transform</code></td><td>Sets <code>amount</code>.</td></tr>
              <tr><td><code>.scaled(factor: f64)</code></td><td><code>Transform</code></td><td>Sets <code>amount</code> from a factor: <code>0.5</code> halves, <code>-1.0</code> reverses. For a value or motion source.</td></tr>
              <tr><td><code>.key()</code></td><td><A href="/library/types/structs#transform-key"><code>TransformKey</code></A></td><td>The source, destination and level's sign that identify this entry.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>op</code></td><td><A href="/library/types/enums#transform-op"><code>TransformOp</code></A></td><td>What the transform does with its source.</td></tr>
              <tr><td><code>source</code></td><td><A href="/library/types/enums#lock-target"><code>LockTarget</code></A></td><td>The control it reads.</td></tr>
              <tr><td><code>dest</code></td><td><A href="/library/types/enums#lock-target"><code>LockTarget</code></A></td><td>The control it writes.</td></tr>
              <tr><td><code>level</code></td><td><code>i32</code></td><td>The value the source goes past to hold a switch down, or the mouse counts that make one press. <code>0</code> on a pair that takes none.</td></tr>
              <tr><td><code>amount</code></td><td><code>i32</code></td><td>What a switch source gives, or a factor in 65536ths. <code>0</code> on a pair that takes none.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Button, Key, PadAxis, PadMotor, Transform, TransformOp};

let swap = Transform::swap(Axis::X, Axis::Y);
assert_eq!(swap.op, TransformOp::Swap);

let side_key = Transform::remap(Button::SIDE2, Key::A);                    // the fifth button types 'A'
let rumble = Transform::copy(PadAxis::RightTrigger, PadMotor::Low).scaled(0.5);
assert_eq!(rumble.amount, 32768);                                          // half of 65536`}</code></pre>
      </DocSection>
      <DocSection id="transform-key" title="TransformKey" caption="Identity of one transform">
        <pre class="api-signature">struct TransformKey {'{'} source: LockTarget, dest: LockTarget, side: i8 {'}'}</pre>
        <p>
          What <A href="/library/types/structs#transform"><code>Transform::key</code></A> returns. Setting a
          second transform with the same key overwrites the first.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>source</code>, <code>dest</code></td><td><A href="/library/types/enums#lock-target"><code>LockTarget</code></A></td><td>The two controls.</td></tr>
              <tr><td><code>side</code></td><td><code>i8</code></td><td>The level's sign: <code>-1</code>, <code>1</code>, or <code>0</code> without one. Two transforms can share a source and destination, one on each side of <code>0</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="transforms" title="Transforms" caption="Transform table, read back">
        <pre class="api-signature">struct Transforms {'{'} table_full: bool, entries: Vec&lt;Transform&gt; {'}'}</pre>
        <p>
          What <A href="/library/transform#query-transforms"><code>query_transforms</code></A>{' '}
          returns: the held entries, as the commands that rebuild them. Every entry read back is a
          live one, and the table is re-asserted wholesale on reconnect.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>bool</code></td><td>A further entry was, or would be, refused: the table holds <code>Transforms::CAPACITY</code> (32).</td></tr>
              <tr><td><code>entries</code></td><td><code>Vec&lt;<A href="/library/types/structs#transform">Transform</A>&gt;</code></td><td>One per installed transform. The order has no effect: what each one gives a control is added.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Transforms;

let table = device.query_transforms()?;
println!("{}/{} transforms", table.entries.len(), Transforms::CAPACITY);
for t in &table.entries {
    println!("  {:?} {:?} -> {:?}", t.op, t.source, t.dest);
}`}</code></pre>
      </DocSection>
      <DocSection id="imperfect-status" title="ImperfectStatus" caption="Imperfect-clone state">
        <p>
          The imperfect-clone state from{' '}
          <A href="/library/options#query-imperfect"><code>query_imperfect()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>allowed</code></td><td><code>bool</code></td><td>The opt-in toggle: a real device the box can't clone faithfully is cloned anyway.</td></tr>
              <tr><td><code>over_capacity</code></td><td><code>bool</code></td><td>The attached real device has more IN endpoints live at once than the box has transmit FIFOs (4), or has &gt;6 HID interfaces. A real device refused for anything else, its audio included, reads false.</td></tr>
              <tr><td><code>clone_imperfect</code></td><td><code>bool</code></td><td>The live clone is imperfect: an opted-in real device the box can't clone faithfully, a forced rate, or an applied patch set. Also true with nothing cloned, if the box refused the attached device because it could only clone it imperfectly.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="emit-pace-status" title="EmitPaceStatus" caption="Emit-rate pacing and clone rate">
        <p>
          The emit-rate pacing state from{' '}
          <A href="/library/options#query-emit-pace"><code>query_emit_pace()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mode</code></td><td><A href="/library/types/enums#emit-pace"><code>EmitPace</code></A></td><td>The pace. <code>Fixed</code> carries the requested rate.</td></tr>
              <tr><td><code>resolved_hz</code></td><td><code>u16</code></td><td>The ceiling in effect (Hz). 0 = learnt/adaptive, or no device yet in <code>Interval</code>. Once the renderer is on with a profile, 1000 in place of 0.</td></tr>
              <tr><td><code>force_hz</code></td><td><code>Option&lt;u16&gt;</code></td><td>The forced wire rate requested. <code>None</code> keeps the native <code>bInterval</code>.</td></tr>
              <tr><td><code>advertised_hz</code></td><td><code>u16</code></td><td>What the clone's input endpoints advertise now, forced or native. 0 = no clone.</td></tr>
              <tr><td><code>force_active</code></td><td><code>bool</code></td><td>Whether a forced interval is written into the descriptor being served.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="render-status" title="RenderStatus" caption="Motion texture, and whether a profile armed">
        <p>
          The render state from{' '}
          <A href="/library/options#query-render"><code>query_render()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mode</code></td><td><A href="/library/types/enums#render-mode"><code>RenderMode</code></A></td><td>Rendering texture. <code>Off</code> is the paced fill.</td></tr>
              <tr><td><code>full</code></td><td><code>bool</code></td><td>Whether native motion is rendered instead of relayed.</td></tr>
              <tr><td><code>ready</code></td><td><code>bool</code></td><td>Whether a profile has armed for the attached real device. Nothing is rendered until it has.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="spread-status" title="SpreadStatus" caption="Spread percent and interval in effect">
        <p>
          The spread state from{' '}
          <A href="/library/options#query-spread"><code>query_spread()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>percent</code></td><td><code>u16</code></td><td>Share of the command interval a move is released across. <code>0</code> is the whole move on the next report.</td></tr>
              <tr><td><code>span_us</code></td><td><code>u32</code></td><td>The interval in effect, in microseconds. <code>0</code> whenever nothing is being spread.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="log-line" title="LogLine" caption="One line from the LOG stream">
        <p>
          One line from the box's <A href="/native/commands/admin#log"><code>LOG</code></A> stream,
          read off a <A href="/library/types/structs#logstream"><code>LogStream</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>level</code></td><td><A href="/library/types/enums#log-level"><code>LogLevel</code></A></td><td>Severity tag.</td></tr>
              <tr><td><code>text</code></td><td><code>String</code></td><td>The decoded message.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="port-info" title="PortInfo" caption="Discovered serial port">
        <p>
          A serial port that looks like a Medius box, from{' '}
          <A href="/library/connection#open"><code>find_medius()</code></A>.{' '}
          <code>serial</code> is the CH343 adapter's serial string, part of the box{' '}
          <A href="/library/discovery">identity</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>path</code></td><td><code>String</code></td><td>Serial port path.</td></tr>
              <tr><td><code>vid</code></td><td><code>u16</code></td><td>USB vendor id (<code>0x1A86</code>).</td></tr>
              <tr><td><code>pid</code></td><td><code>u16</code></td><td>USB product id (<code>0x55D3</code>).</td></tr>
              <tr><td><code>serial</code></td><td><code>Option&lt;String&gt;</code></td><td>The CH343 adapter's serial string, when it serves one.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="box-info" title="BoxInfo" caption="One discovered box">
        <p>
          One entry from <A href="/library/discovery#list"><code>Device::list()</code></A>, and the
          value <A href="/library/discovery#find-where"><code>find_where</code></A>'s predicate
          receives.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>port</code></td><td><A href="/library/types/structs#port-info"><code>PortInfo</code></A></td><td>The control port (path and CH343 serial).</td></tr>
              <tr><td><code>version</code></td><td><A href="/library/types/structs#version"><code>Version</code></A></td><td>The firmware version and control protocol, with the box MAC and <A href="/library/options#set-name">name</A>.</td></tr>
              <tr><td><code>device</code></td><td><code>Option&lt;<A href="/library/types/structs#device-info">DeviceInfo</A>&gt;</code></td><td>The real device it clones. <code>None</code> for a box whose <code>version.proto_ver</code> isn't <A href="/library/connection#zero-config"><code>PROTO_VER</code></A>. Opening that box returns <A href="/library/types/errors"><code>Error::BadProtoVer</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>id()</code></td><td><code>String</code></td><td>The box identity: the MAC hex, as passed to <A href="/library/discovery#open-by-id"><code>open_by_id</code></A>.</td></tr>
              <tr><td><code>name()</code></td><td><code>&amp;str</code></td><td>The box's human-readable <A href="/library/options#set-name">name</A> (from <code>version.name</code>), a display label rather than an opener key.</td></tr>
              <tr><td><code>serial()</code></td><td><code>Option&lt;&amp;str&gt;</code></td><td>The CH343 adapter's serial, when it has one.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="counters-snapshot" title="CountersSnapshot" caption="Link statistics snapshot">
        <p>
          Five running link totals from{' '}
          <A href="/library/diagnostics#counters"><code>counters()</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>frames_tx</code></td><td><code>u64</code></td><td>Frames sent to the box.</td></tr>
              <tr><td><code>frames_rx</code></td><td><code>u64</code></td><td>Frames received from the box.</td></tr>
              <tr><td><code>crc_drops</code></td><td><code>u64</code></td><td>Inbound frames dropped on a bad <A href="/native/frame#crc">checksum</A>.</td></tr>
              <tr><td><code>reconnects</code></td><td><code>u64</code></td><td>Times the library reopened the port.</td></tr>
              <tr><td><code>restarts</code></td><td><code>u64</code></td><td>Device-chip restarts the library <A href="/library/lifecycle#restart">recovered</A> from by re-sending the state it holds. A session release, counted in <A href="/library/types/structs#stats"><code>Stats::session</code></A>, leaves it alone.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="logstream" title="LogStream" caption="Receiver for the box LOG stream">
        <p>
          Receives the box's <A href="/native/commands/admin#log"><code>LOG</code></A> frames as{' '}
          <A href="/library/types/structs#log-line"><code>LogLine</code></A> values off a local channel, from{' '}
          <A href="/library/diagnostics#logs"><code>device.logs()</code></A>. No receive method
          touches the wire, and clones share the queue. Methods and an example are on{' '}
          <A href="/library/diagnostics#logs">Logs &amp; counters</A>.
        </p>
      </DocSection>

      <DocSection id="clip-settings" title="ClipSettings" caption="Persistent clip config, read back">
        <p>
          A clip's configuration from{' '}
          <A href="/library/requests#clip-config"><code>ClipHandle::query_config()</code></A>: the
          readback of the handle setters (<code>set_autolock</code>, <code>set_loop</code>,{' '}
          <code>set_retain</code>, <code>set_ride</code>, <code>finalize</code>,{' '}
          <code>bind_packet</code>). Control triggers read back in{' '}
          <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>autolock</code></td><td><code>Vec&lt;<A href="/library/types/enums#blanket">Blanket</A>&gt;</code></td><td>The <A href="/library/types/enums#blanket"><code>Blanket</code></A> groups auto-locked while playing (clip-owned, released on stop). Empty = no auto-lock. <code>PadMotion</code> and <code>PadTouch</code> share one setting, so both read back.</td></tr>
              <tr><td><code>loop_</code></td><td><code>bool</code></td><td>Playback restarts from the top instead of stopping at the end.</td></tr>
              <tr><td><code>retain</code></td><td><code>bool</code></td><td>The buffered content survives a stop, so a restart replays it instead of needing a fresh append.</td></tr>
              <tr><td><code>finalized</code></td><td><code>bool</code></td><td>The clip is sealed: no more appends, ready to replay as a fixed sequence.</td></tr>
              <tr><td><code>ride</code></td><td><code>bool</code></td><td>The clip's motion waits for native motion under <A href="/library/options#set-movement-riding">movement riding</A>. <code>false</code> (the default) plays it on the box's clock.</td></tr>
              <tr><td><code>packet_triggers</code></td><td><code>Vec&lt;<A href="/library/types/structs#clip-packet-trigger-entry">ClipPacketTriggerEntry</A>&gt;</code></td><td>The bound packet triggers (≤8), in the order the box holds them, each with its hit count.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let cfg = handle.query_config()?;
if cfg.loop_ && cfg.finalized {
    println!("sealed looping clip, auto-locking {:?}", cfg.autolock);
}
for e in &cfg.packet_triggers {
    println!("{:?} id {} -> {:?}, {} hits", e.trigger.class, e.trigger.id, e.trigger.action, e.hits);
}`}</code></pre>
      </DocSection>

      <DocSection id="clip-trigger" title="ClipTrigger" caption="One control binding that drives a clip">
        <pre class="api-signature">fn new(on: impl Into&lt;ClipSource&gt;, edge: Edge, action: ClipAction) -&gt; ClipTrigger</pre>
        <pre class="api-signature">fn past(self, level: i32) -&gt; ClipTrigger</pre>
        <pre class="api-signature">fn once_per_run(self) -&gt; ClipTrigger</pre>
        <pre class="api-signature">fn consume(self) -&gt; ClipTrigger</pre>
        <p>
          One control binding for a clip, handed to{' '}
          <A href="/library/clip#input-triggers"><code>ClipHandle::bind</code></A>. The box keeps ≤32 (
          <code>CLIP_TRIG_MAX</code>), keyed by source, edge and the level's sign.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>on</code></td><td><A href="/library/types/enums#clip-source"><code>ClipSource</code></A></td><td>What fires the trigger: a usage, a mouse axis, a pad control, an output the game sets, or a bus event.</td></tr>
              <tr><td><code>edge</code></td><td><A href="/library/types/enums#edge"><code>Edge</code></A></td><td>Which edge fires it: <code>Press</code>, <code>Release</code>, or <code>Both</code>.</td></tr>
              <tr><td><code>action</code></td><td><A href="/library/types/enums#clip-action"><code>ClipAction</code></A></td><td>The playback action to run (<code>Start</code>, <code>Stop</code>, <code>Toggle</code>, ...).</td></tr>
              <tr><td><code>level</code></td><td><code>i32</code></td><td>The value the source goes past, with its sign. <code>0</code> for a usage or a bus event, which take none. <code>.past(level)</code> sets it.</td></tr>
              <tr><td><code>consume</code></td><td><code>bool</code></td><td>Hide the control from the PC, or a pad output or a keyboard light from the real device, <A href="/library/clip#input-triggers">until it's back</A>. The <code>.consume()</code> builder sets it true.</td></tr>
              <tr><td><code>once_per_run</code></td><td><code>bool</code></td><td>On a mouse axis, run the action on the first of several native reports in a row that reach the level. <code>.once_per_run()</code> sets it true.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, ClipAction, ClipTrigger, Edge, PadAxis};

// Toggle the clip on a Side1 press, and suppress that press.
let trig = ClipTrigger::new(Button::SIDE1, Edge::Press, ClipAction::Toggle).consume();
handle.bind(trig)?;

// Start it once the right trigger is pulled past 30000 of 65535.
let pull = ClipTrigger::new(PadAxis::RightTrigger, Edge::Press, ClipAction::Start).past(30000);
handle.bind(pull)?;`}</code></pre>
      </DocSection>

      <DocSection id="clip-packet-trigger" title="ClipPacketTrigger" caption="One packet binding that drives a clip">
        <pre class="api-signature">fn new(class: TrafficClass, id: u16, direction: Direction, action: ClipAction) -&gt; ClipPacketTrigger</pre>
        <pre class="api-signature">fn matching(self, match_bytes: impl Into&lt;Vec&lt;u8&gt;&gt;, mask: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; ClipPacketTrigger</pre>
        <pre class="api-signature">fn consume(self) -&gt; ClipPacketTrigger</pre>
        <pre class="api-signature">fn once_per_run(self, selector_len: u8) -&gt; ClipPacketTrigger</pre>
        <p>
          One packet binding for a clip, handed to{' '}
          <A href="/library/clip#packet-triggers"><code>ClipHandle::bind_packet</code></A>. The box
          keeps ≤8 (<code>CLIP_PKT_TRIG_MAX</code>), keyed by{' '}
          <code>(class, id, direction, match_bytes, mask)</code>. They share 112 match bytes
          (<code>CLIP_PKT_MATCH_POOL</code>).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class</code></td><td><A href="/library/types/enums#traffic-class"><code>TrafficClass</code></A></td><td>The surface the packet crosses: <code>HidIn</code>, <code>HidOut</code>, <code>VendorInterrupt</code>, <code>VendorBulk</code>, <code>Control</code> or <code>Emit</code>.</td></tr>
              <tr><td><code>id</code></td><td><code>u16</code></td><td>The interface number for <code>HidIn</code>, the endpoint number for the rest, or <code>ClipPacketTrigger::ANY_ID</code> (<code>0xFFFF</code>) for every id of the class.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td>The flow the packet travels in: <code>IN</code>, <code>OUT</code> or <code>Both</code>. <code>With</code> and <code>Against</code> return <A href="/library/types/errors#errors"><code>Error::RelativeDirection</code></A>.</td></tr>
              <tr><td><code>action</code></td><td><A href="/library/types/enums#clip-action"><code>ClipAction</code></A></td><td>The playback action to run, on the frame clock's next tick.</td></tr>
              <tr><td><code>match_bytes</code>, <code>mask</code></td><td><code>Vec&lt;u8&gt;</code></td><td>The head bytes and their mask, of one length, ≤16 bytes (<code>PKT_MATCH_MAX</code>). A packet matches when <code>head[i] &amp; mask[i] == match_bytes[i]</code> for each byte. Empty matches every packet on the address. <code>.matching()</code> sets both.</td></tr>
              <tr><td><code>consume</code></td><td><code>bool</code></td><td>Drop every packet the trigger matches as the top-ranked trigger, ahead of the rewrite table. A consumed <code>HidIn</code> report is dropped whole. The box holds a consuming trigger only under the imperfect-clone opt-in. <code>.consume()</code> sets it true.</td></tr>
              <tr><td><code>once_per_run</code></td><td><code>bool</code></td><td>Run the action on the first packet of a run of matching ones (a plain trigger runs it on each). <code>.once_per_run(selector_len)</code> sets it true.</td></tr>
              <tr><td><code>selector_len</code></td><td><code>u8</code></td><td>With <code>once_per_run</code>, how many leading match bytes select the run's stream within the address, such as a report ID. The rest are the condition. <code>0</code> without.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{ClipAction, ClipPacketTrigger, Direction, TrafficClass};

// Report ID 7 on interface 2 carries a button in bit 5 of its second byte. Start once per hold.
let held = ClipPacketTrigger::new(TrafficClass::HidIn, 2, Direction::IN, ClipAction::Start)
    .matching([0x07, 0x20], [0xFF, 0x20])
    .once_per_run(1);
handle.bind_packet(&held)?;`}</code></pre>
      </DocSection>

      <DocSection id="clip-packet-trigger-entry" title="ClipPacketTriggerEntry" caption="One packet trigger the box holds, read back">
        <pre class="api-signature">struct ClipPacketTriggerEntry {'{'} trigger: ClipPacketTrigger, hits: u16 {'}'}</pre>
        <p>
          One row of{' '}
          <A href="/library/types/structs#clip-settings"><code>ClipSettings::packet_triggers</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>trigger</code></td><td><A href="/library/types/structs#clip-packet-trigger"><code>ClipPacketTrigger</code></A></td><td>The trigger, in the shape <code>bind_packet</code> takes, so a read entry replays as a bind.</td></tr>
              <tr><td><code>hits</code></td><td><code>u16</code></td><td>Packets the trigger has matched as the top-ranked trigger since it was bound or overwritten, saturating. A <code>once_per_run</code> trigger counts every packet of a run and runs its action on the first.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-status" title="ClipStatus" caption="Clip ring and playback state">
        <p>
          The clip ring depth and playback counters from{' '}
          <A href="/library/requests#clip-status"><code>ClipHandle::query_status()</code></A>. Pace top-ups off{' '}
          <code>free</code>. A <A href="/library/types/enums#clip-state"><code>ClipState::Faulted</code></A>{' '}
          state means re-sync (clear, then rebuild).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>state</code></td><td><A href="/library/types/enums#clip-state"><code>ClipState</code></A></td><td>The lifecycle state (idle / playing / paused / faulted).</td></tr>
              <tr><td><code>free</code></td><td><code>u32</code></td><td>Free bytes in the ring, the headroom for the next append.</td></tr>
              <tr><td><code>total</code></td><td><code>u32</code></td><td>The retained clip size in bytes. While streaming, the bytes buffered but not yet drained.</td></tr>
              <tr><td><code>played</code></td><td><code>u32</code></td><td>Bytes played from the clip start (retained progress; ~0 while streaming).</td></tr>
              <tr><td><code>ticks</code></td><td><code>u32</code></td><td>Content frames played since the box booted (gap runs are not counted).</td></tr>
              <tr><td><code>underruns</code></td><td><code>u16</code></td><td>Underrun episodes (the ring ran dry mid-playback).</td></tr>
              <tr><td><code>overruns</code></td><td><code>u16</code></td><td>Appends dropped because the ring was full.</td></tr>
              <tr><td><code>seq_gaps</code></td><td><code>u16</code></td><td>Append-sequence gaps seen (a dropped append frame).</td></tr>
              <tr><td><code>xfers</code></td><td><code>u16</code></td><td>Clip <A href="/library/clip#frame">transfers</A> the real device completed.</td></tr>
              <tr><td><code>xfer_errs</code></td><td><code>u16</code></td><td>Clip transfers that ended any other way: a refusal, no reply, no room in the box's queue, or dropped behind a transfer the real device didn't reply to.</td></tr>
              <tr><td><code>gated</code></td><td><code>u16</code></td><td>Raw reports and transfers the box discarded because the imperfect-clone opt-in was off.</td></tr>
              <tr><td><code>held</code></td><td><code>Vec&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code></td><td>The usages the clip holds pressed and <code>Device::press</code> doesn't, in one list like a <A href="/library/types/structs#usage-snapshot"><code>UsageSnapshot</code></A>. Test one with <code>is_held(usage)</code>. Pad values and outputs aren't listed.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="chip-firmware" title="ChipFirmware" caption="What one chip is running">
        <p>
          One chip's half of{' '}
          <A href="/library/requests#firmware-info"><code>firmware_info()</code></A>.{' '}
          <code>Display</code> renders it as <code>major.minor.patch</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>major</code>, <code>minor</code>, <code>patch</code></td><td><code>u8</code></td><td>The firmware version this chip is running.</td></tr>
              <tr><td><code>slot</code></td><td><code>u8</code></td><td>Which app slot it booted: <code>0</code> or <code>1</code>.</td></tr>
              <tr><td><code>state</code></td><td><A href="/library/types/enums#image-state"><code>ImageState</code></A></td><td>Whether that image is confirmed, on probation, or rolled back.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="firmware-info" title="FirmwareInfo" caption="Both chips, and what is staged">
        <p>
          Returned by <A href="/library/requests#firmware-info"><code>firmware_info()</code></A>.{' '}
          <code>any_pending()</code> is true while either chip is still on probation, which is when{' '}
          <A href="/library/update">an update</A> is refused.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>device</code></td><td><A href="/library/types/structs#chip-firmware"><code>ChipFirmware</code></A></td><td>The PC-facing chip.</td></tr>
              <tr><td><code>host</code></td><td><code>Option&lt;<A href="/library/types/structs#chip-firmware">ChipFirmware</A>&gt;</code></td><td><code>None</code> when the host chip has not replied over the inter-chip link.</td></tr>
              <tr><td><code>slot_size</code></td><td><code>u32</code></td><td>Usable bytes in a spare slot. The same on both chips.</td></tr>
              <tr><td><code>device_staged</code></td><td><code>bool</code></td><td>An image is written and waiting to be activated.</td></tr>
              <tr><td><code>host_staged</code></td><td><code>bool</code></td><td>The same, for the host chip.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="update-progress" title="UpdateProgress" caption="One acknowledged window">
        <p>
          Handed to the closure passed to{' '}
          <A href="/library/update#stage-firmware"><code>stage_firmware()</code></A>, once per
          acknowledged window rather than once per chunk.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>target</code></td><td><A href="/library/types/enums#update-target"><code>UpdateTarget</code></A></td><td>The chip being written.</td></tr>
              <tr><td><code>sent</code></td><td><code>usize</code></td><td>Bytes the box has acknowledged.</td></tr>
              <tr><td><code>total</code></td><td><code>usize</code></td><td>Bytes in the whole image.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>percent()</code></td><td><code>u8</code></td><td><code>sent</code> as a percentage of <code>total</code>. <code>100</code> when <code>total</code> is <code>0</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="setup" title="Setup" caption="Eight-byte USB setup packet">
        <pre class="api-signature">struct Setup {'{'} request_type: u8, request: u8, value: u16, index: u16, length: u16 {'}'}</pre>
        <p>
          What a <A href="/library/advanced/transfer#transfer"><code>transfer</code></A> carries. It
          is the <a href="https://www.usb.org/document-library/usb-20-specification" target="_blank" rel="noreferrer">USB §9.3</a>{' '}
          setup packet: <code>bmRequestType</code>, <code>bRequest</code>, <code>wValue</code>,{' '}
          <code>wIndex</code>, <code>wLength</code>, little-endian on the wire.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>request_type</code></td><td><code>u8</code></td><td><code>bmRequestType</code>: direction in bit 7 (set is device-to-host / IN), then type and recipient.</td></tr>
              <tr><td><code>request</code></td><td><code>u8</code></td><td><code>bRequest</code>: the request code.</td></tr>
              <tr><td><code>value</code></td><td><code>u16</code></td><td><code>wValue</code>: request-specific.</td></tr>
              <tr><td><code>index</code></td><td><code>u16</code></td><td><code>wIndex</code>: request-specific, often an interface or endpoint.</td></tr>
              <tr><td><code>length</code></td><td><code>u16</code></td><td><code>wLength</code>: the data-stage length. For an IN request, how many bytes to read back (the real device may send fewer, or more). For an OUT request, the length of the data passed.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`  byte   0            1          2   3     4   5     6   7
        +------------+----------+---------+---------+---------+
        |request_type| request  |  value  |  index  | length  |
        | bmRequest  | bRequest | wValue  | wIndex  | wLength |
        +------------+----------+---------+---------+---------+
                                 <-- LE -> <-- LE -> <-- LE ->`}</pre>
        <p>
          <code>Setup::new</code> builds one from its five fields, and <code>is_in</code> reads the
          direction bit. <code>to_bytes</code> gives the eight wire bytes (<code>&lt;BBHHH&gt;</code>,
          little-endian).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Setup;

// GET_DESCRIPTOR(Device): standard device-to-host request for the 18-byte device descriptor.
let setup = Setup::new(0x80, 0x06, 0x0100, 0x0000, 18);
assert!(setup.is_in());
assert_eq!(setup.to_bytes(), [0x80, 0x06, 0x00, 0x01, 0x00, 0x00, 0x12, 0x00]);`}</code></pre>
      </DocSection>
      <DocSection id="transfer-outcome" title="TransferOutcome" caption="Status, stage, and the native reply">
        <pre class="api-signature">struct TransferOutcome {'{'} status: TransferStatus, stage: TransferStage, data: Vec&lt;u8&gt; {'}'}</pre>
        <p>
          What <A href="/library/advanced/transfer#transfer"><code>transfer</code></A> returns. A
          non-<code>Ok</code> <A href="/library/types/enums#transfer-status"><code>status</code></A>{' '}
          is a result, not an error. <code>data</code> is meaningful on any status.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>status</code></td><td><A href="/library/types/enums#transfer-status"><code>TransferStatus</code></A></td><td>How the transfer ended.</td></tr>
              <tr><td><code>stage</code></td><td><A href="/library/types/enums#transfer-stage"><code>TransferStage</code></A></td><td>Where it ended: <code>Status</code> for a completed transfer.</td></tr>
              <tr><td><code>data</code></td><td><code>Vec&lt;u8&gt;</code></td><td>The IN data stage as the box received it, whole at any length. It includes bytes before a STALL, and bytes past <code>wLength</code> the real device sent in the packets a host asks for. For an OUT transfer or one with <code>wLength</code> 0, what the real device sent where the status stage was due (≤1 packet, usually none). A PC sees data past <code>wLength</code>, or in a status stage, as the transfer failing.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>.is_ok()</code></td><td><code>bool</code></td><td>Whether the transfer completed.</td></tr>
              <tr><td><code>.data()</code></td><td><code>&amp;[u8]</code></td><td>The returned data.</td></tr>
              <tr><td><code>.ok_data()</code></td><td><code>Option&lt;Vec&lt;u8&gt;&gt;</code></td><td>The data if the transfer completed, else <code>None</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="rewrite-rule" title="RewriteRule" caption="Rule set_rewrite installs">
        <pre class="api-signature">fn new(class: RewriteClass, id: u16, direction: Direction, action: RewriteAction) -&gt; RewriteRule</pre>
        <pre class="api-signature">fn matching(self, match_bytes: impl Into&lt;Vec&lt;u8&gt;&gt;, mask: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; RewriteRule</pre>
        <pre class="api-signature">fn at_offset(self, offset: u16) -&gt; RewriteRule</pre>
        <pre class="api-signature">fn with_payload(self, payload: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; RewriteRule</pre>
        <p>
          One entry in the table passed to{' '}
          <A href="/library/advanced/rewrite#set-rewrite"><code>set_rewrite</code></A>, built by
          chaining onto <code>new</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Field</th><th>Type</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><code>class</code></td><td><A href="/library/types/enums#rewrite-class"><code>RewriteClass</code></A></td><td>The traffic class the rule addresses.</td></tr>
              <tr><td><code>id</code></td><td><code>u16</code></td><td>The address within the class: an interface number or an endpoint number.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td>The flow the rule matches: <code>Both</code>, <code>Positive</code> (IN) or <code>Negative</code> (OUT). <code>With</code> and <code>Against</code> resolve at emit time, after a rule is addressed, so either returns <A href="/library/types/errors#errors"><code>Error::RelativeDirection</code></A>.</td></tr>
              <tr><td><code>action</code></td><td><A href="/library/types/enums#rewrite-action"><code>RewriteAction</code></A></td><td>What the rule does to a matched packet. An action that doesn't fit the class returns <A href="/library/types/errors#errors"><code>Error::RewriteActionClass</code></A>.</td></tr>
              <tr><td><code>offset</code></td><td><code>u16</code></td><td>Where a patching action writes. Other actions ignore it.</td></tr>
              <tr><td><code>match_bytes</code>, <code>mask</code></td><td><code>Vec&lt;u8&gt;</code></td><td>The head bytes and their mask, compared with the packet head byte for byte. They must be the same length, ≤16 bytes (<code>REWRITE_MATCH_MAX</code>), or the rule is an <A href="/library/types/errors#errors"><code>Error</code></A>. Empty matches every packet on the address, a zero-length one included. A non-empty match never matches a zero-length packet.</td></tr>
              <tr><td><code>payload</code></td><td><code>Vec&lt;u8&gt;</code></td><td>The bytes supplied by an action that carries one. A payload longer than the head the box holds for the class (64 bytes for a report class, an 8+2048-byte image for control) returns <A href="/library/types/errors#errors"><code>Error::RewritePayloadTooLarge</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="rewrite-table" title="RewriteTable" caption="Rewrite table, read back">
        <pre class="api-signature">struct RewriteTable {'{'} table_full: bool, generation: u8, entries: Vec&lt;RewriteEntry&gt; {'}'}</pre>
        <p>
          What <A href="/library/advanced/rewrite#query-rewrite"><code>query_rewrite</code></A>{' '}
          returns: a summary row per rule, without its match, mask, or payload bytes.{' '}
          <A href="/library/advanced/rewrite#query-rewrite-entry"><code>query_rewrite_entry</code></A>{' '}
          reads one in full.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Field</th><th>Type</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>bool</code></td><td>The box refused the last new rule or overwrite for lack of room: all 32 entries in use (<code>REWRITE_MAX_ENTRIES</code>), or no space left in the 2048-byte payload pool (<code>REWRITE_PAYLOAD_POOL</code>). The next change to the table, or a clear, resets it. An identical re-send leaves it set. <A href="/library/advanced/rewrite#set-rewrite"><code>set_rewrite</code></A> checks both limits before it sends.</td></tr>
              <tr><td><code>generation</code></td><td><code>u8</code></td><td>Goes up by one on a change to the table, or a clear or silence that empties it. An identical re-send leaves it. <code>reset</code>, detach, link loss, re-clone and opt-in off return it to 0. The crate's keepalive re-sends every held rule, whatever <code>generation</code> reads (native <A href="/native/commands/rewrite#lifecycle">lifecycle</A>).</td></tr>
              <tr><td><code>entries</code></td><td><code>Vec&lt;<A href="/library/types/structs#rewrite-entry">RewriteEntry</A>&gt;</code></td><td>One row per rule, in table order, not the most-specific-first order the box selects a match by. An overwrite moves a rule to the end.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/requests#health"><code>query_health</code></A> reports a non-empty table in
          its <A href="/library/types/structs#health"><code>rewrite_on</code></A> flag.
        </p>
      </DocSection>
      <DocSection id="rewrite-entry" title="RewriteEntry" caption="One row in a RewriteTable">
        <pre class="api-signature">struct RewriteEntry {'{'} class: RewriteClass, id: u16, direction: Direction, action: RewriteAction, match_len: u8, offset: u16, payload_len: u16, hits: u16 {'}'}</pre>
        <p>
          One rule's summary in a{' '}
          <A href="/library/types/structs#rewrite-table"><code>RewriteTable</code></A>: its address and
          action, the lengths of what it carries, and its hit count. The bytes come from{' '}
          <A href="/library/advanced/rewrite#query-rewrite-entry"><code>query_rewrite_entry</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Field</th><th>Type</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><code>class</code>, <code>id</code>, <code>direction</code>, <code>action</code></td><td>as set</td><td>The rule's address and action.</td></tr>
              <tr><td><code>match_len</code></td><td><code>u8</code></td><td>How many match and mask bytes the rule compares.</td></tr>
              <tr><td><code>offset</code></td><td><code>u16</code></td><td>The write offset for a patching action.</td></tr>
              <tr><td><code>payload_len</code></td><td><code>u16</code></td><td>How many payload bytes the rule carries.</td></tr>
              <tr><td><code>hits</code></td><td><code>u16</code></td><td>Packets the rule matched as the top-ranked rule since it was installed or last overwritten. A <code>Pass</code> rule counts too. Saturating.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="patch" title="Patch" caption="Descriptor overwrite set_patch stores">
        <pre class="api-signature">fn new(section: PatchSection, offset: u16, bytes: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; Patch</pre>
        <pre class="api-signature">fn in_config(cfg: u8, offset: u16, bytes: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; Patch</pre>
        <pre class="api-signature">fn in_interface(cfg: u8, interface: u8, offset: u16, bytes: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; Patch</pre>
        <pre class="api-signature">fn in_string(index: u8, bytes: impl Into&lt;Vec&lt;u8&gt;&gt;) -&gt; Patch</pre>
        <p>
          One entry in the set passed to{' '}
          <A href="/library/advanced/patch#set-patch"><code>set_patch</code></A>, with a constructor
          per section.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Field</th><th>Type</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><code>section</code></td><td><A href="/library/types/enums#patch-section"><code>PatchSection</code></A></td><td>The descriptor this patch targets.</td></tr>
              <tr><td><code>cfg</code></td><td><code>u8</code></td><td>The configuration index, for <code>Config</code> / <code>Report</code>. <code>0</code> is the first configuration, not <code>bConfigurationValue</code>.</td></tr>
              <tr><td><code>index</code></td><td><code>u8</code></td><td>The interface or string index, for <code>Report</code> / <code>String</code>.</td></tr>
              <tr><td><code>offset</code></td><td><code>u16</code></td><td>Where in the descriptor the overwrite starts. Ignored for <code>String</code>, which is replaced whole.</td></tr>
              <tr><td><code>bytes</code></td><td><code>Vec&lt;u8&gt;</code></td><td>The overwrite bytes. Empty removes the patch at this key.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="patch-set" title="PatchSet" caption="Stored patch set and its apply state">
        <pre class="api-signature">struct PatchSet {'{'} applied: bool, pending: bool, refused: bool, table_full: bool, entries: Vec&lt;PatchEntry&gt; {'}'}</pre>
        <p>
          What <A href="/library/advanced/patch#query-patches"><code>query_patches</code></A>{' '}
          returns, as four apply-state flags over a list of{' '}
          <A href="/library/types/structs#patch-entry"><code>PatchEntry</code></A>. The list is the
          stored set. <A href="/library/requests#health"><code>query_health</code></A> reports a
          patched clone in its <A href="/library/types/structs#health"><code>patch_on</code></A> flag.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Set when</th></tr></thead>
            <tbody>
              <tr><td><code>applied</code></td><td>The clone serves a non-empty patched set: the one it was presented with. A later store doesn't change it until the next presentation.</td></tr>
              <tr><td><code>pending</code></td><td>The stored set differs from the one the clone serves, in its patches, bytes or order: not applied yet, changed or emptied since, refused, or held back because the opt-in is off.</td></tr>
              <tr><td><code>refused</code></td><td>The stored set failed a clone or <A href="/native/commands/patch#ladder">consistency check</A> when the clone was last presented with it, and is unchanged since. The clone serves the native descriptors unpatched, and the box log names the check. A set change, a clear, a presentation that passes, or a detach resets it. A real device that fails unpatched is refused with this flag clear.</td></tr>
              <tr><td><code>table_full</code></td><td>The box refused the last new patch or overwrite for lack of room: 16 patches in use (<code>PATCH_MAX_ENTRIES</code>), or no space left in the 1024-byte pool. The next change to the set, or a clear, resets it.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`  set_patch --> stored set          (NVS, per VID:PID; pending while it differs from the served set)
                    |
                    |  apply_patch, the opt-in turning on, the real device attaching
                    v
                presented --- checks pass ---> applied   (the clone serves the patched set)
                    |
                    +-------- a check fails ---> refused   (served unpatched; the log names the check)`}</pre>
      </DocSection>
      <DocSection id="patch-entry" title="PatchEntry" caption="One row in a PatchSet">
        <pre class="api-signature">struct PatchEntry {'{'} section: PatchSection, cfg: u8, index: u8, offset: u16, len: u16 {'}'}</pre>
        <p>
          One patch's key and length in a{' '}
          <A href="/library/types/structs#patch-set"><code>PatchSet</code></A>, without its bytes.{' '}
          <A href="/library/advanced/patch#query-patch-entry"><code>query_patch_entry</code></A> reads
          one in full.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>section</code>, <code>cfg</code>, <code>index</code>, <code>offset</code></td><td>as set</td><td>The patch's key.</td></tr>
              <tr><td><code>len</code></td><td><code>u16</code></td><td>How many bytes the patch overwrites.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

    </>
  );
};

export default Structs;
