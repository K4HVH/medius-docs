import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Mock: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A <code>MockBox</code> is an in-process fake Medius box behind the{' '}
          <code>mock</code> cargo feature.
        </p>
        <pre><code class="language-bash">cargo add medius --features mock</code></pre>
        <p>
          It's a cheap <code>Clone</code>: hand one to the{' '}
          <A href="/library/connection"><code>Device</code></A>, keep one to script and inspect.
        </p>
        <p>See also: <A href="/library/guides/testing#testing">testing with MockBox</A>.</p>
      </PageHeader>

      <DocSection id="create" title="Building a MockBox" caption="new, and cloning">
        <pre class="api-signature">fn new() -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <p>
          <code>new()</code> records every command and replies to every <code>QUERY</code> with
          defaults.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, MockBox};

let mock = MockBox::new();
let device = Device::with_mock(mock.clone());
// \`device\` drives the fake; \`mock\` still scripts and observes it.`}</code></pre>
      </DocSection>

      <DocSection id="wrap" title="Device wrapper" caption="with_mock, open_mock and open_mock_for_update">
        <pre class="api-signature">fn with_mock(mock: MockBox) -&gt; Device</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn open_mock(mock: MockBox) -&gt; Result&lt;Device&gt;</pre>
        <pre class="api-signature">fn open_mock_for_update(mock: MockBox) -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <div class="api-response-label">CONSTRUCTORS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Name</th>
                <th>Handshake</th>
                <th>Returns</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>with_mock</code></td>
                <td>No</td>
                <td><code>Device</code></td>
                <td>Wraps the fake.</td>
              </tr>
              <tr>
                <td><code>open_mock</code></td>
                <td>Yes</td>
                <td><A href="/library/types/errors"><code>Result&lt;Device&gt;</code></A></td>
                <td>Also runs the version handshake, so it can fail as a real port can.</td>
              </tr>
              <tr>
                <td><code>open_mock_for_update</code></td>
                <td>Yes</td>
                <td><A href="/library/types/errors"><code>Result&lt;Device&gt;</code></A></td>
                <td>Runs the handshake <A href="/library/update#open-for-update"><code>open_for_update</code></A> runs: a mock whose <code>with_version</code> names another protocol from 5 on opens update-only.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, MockBox};

let device = Device::open_mock(MockBox::new())?;
device.move_rel(5, 5)?;`}</code></pre>

        <p>
          The <A href="/library/features/mock#silent">silent box</A> section lists the two ways{' '}
          <code>open_mock</code> can fail.
        </p>
      </DocSection>

      <DocSection id="responses" title="Scripting query replies" caption="with_* builders and set_* setters">
        <pre class="api-signature">fn with_version(self, version: Version) -&gt; MockBox</pre>
        <pre class="api-signature">fn set_version(&self, version: Version)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          A builder sets what a <A href="/library/requests">query</A> returns, and its setter changes it
          mid-test.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Query</th><th>Builder</th><th>Setter</th><th>Takes</th></tr></thead>
            <tbody>
              <tr><td><code>query_version</code></td><td><code>with_version</code></td><td><code>set_version</code></td><td><A href="/library/types/structs#version"><code>Version</code></A></td></tr>
              <tr><td><code>query_health</code></td><td><code>with_health</code></td><td><code>set_health</code></td><td><A href="/library/types/structs#health"><code>Health</code></A>, or <code>Health::from_flags</code> on the raw <code>u16</code></td></tr>
              <tr><td><code>device_info</code></td><td><code>with_device_info</code></td><td>-</td><td><A href="/library/types/structs#device-info"><code>DeviceInfo</code></A></td></tr>
              <tr><td><code>caps</code></td><td><code>with_caps</code>, <code>with_mouse_caps</code>, <code>with_kbd_caps</code>, <code>with_pad_caps</code></td><td>-</td><td><A href="/library/types/structs#caps"><code>Caps</code></A>, or its mouse, keyboard or controller part</td></tr>
              <tr><td><code>query_rate</code></td><td><code>with_rate</code></td><td>-</td><td><A href="/library/types/structs#rate"><code>Rate</code></A></td></tr>
              <tr><td><code>query_stats</code></td><td><code>with_stats</code></td><td>-</td><td><A href="/library/types/structs#stats"><code>Stats</code></A></td></tr>
              <tr><td><code>query_locks</code></td><td><code>with_locks</code></td><td><code>set_locks</code></td><td><A href="/library/types/structs#locks"><code>Locks</code></A>, in place of the locks your commands set</td></tr>
              <tr><td><code>query_catch</code></td><td><code>with_catch_state</code></td><td>-</td><td><A href="/library/types/structs#catch-state"><code>CatchState</code></A></td></tr>
              <tr><td><code>query_imperfect</code></td><td><code>with_imperfect</code>, <code>with_imperfect_status</code></td><td><code>set_imperfect_status</code></td><td><code>bool</code> for the opt-in alone, or <A href="/library/types/structs#imperfect-status"><code>ImperfectStatus</code></A></td></tr>
              <tr><td><code>query_movement_riding</code></td><td><code>with_movement_riding</code></td><td><code>set_movement_riding</code></td><td><code>Option&lt;Duration&gt;</code></td></tr>
              <tr><td><code>query_bearing</code></td><td><code>with_bearing</code></td><td><code>set_bearing</code></td><td><A href="/library/types/structs#bearing"><code>Bearing</code></A></td></tr>
              <tr><td><code>query_emit_pace</code></td><td><code>with_emit_pace</code></td><td><code>set_emit_pace</code></td><td><A href="/library/types/enums#emit-pace"><code>EmitPace</code></A></td></tr>
              <tr><td><code>query_emit_pace</code></td><td><code>with_rate_force</code></td><td><code>set_rate_force</code></td><td>the forced rate, <code>Option&lt;u16&gt;</code> in Hz; <code>Some(0)</code> is off</td></tr>
              <tr><td><code>query_emit_pace</code></td><td><code>with_advertised_hz</code></td><td>-</td><td>the clone's rate, <code>u16</code> in Hz; <code>0</code> is no clone</td></tr>
              <tr><td><code>query_render</code></td><td><code>with_render</code></td><td><code>set_render</code></td><td><A href="/library/types/enums#render-mode"><code>RenderMode</code></A> and <code>bool</code> for full rendering</td></tr>
              <tr><td><code>query_render</code></td><td><code>with_render_ready</code></td><td><code>set_render_ready</code></td><td><code>bool</code>, whether the box has a learnt profile</td></tr>
              <tr><td><code>query_spread</code></td><td><code>with_spread_learned</code></td><td><code>set_spread_learned</code></td><td>the learnt command interval, <code>u32</code> in microseconds; <code>0</code> is none</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Locks, options and transforms read back what your commands set. The default clone is a
          five-button mouse: before a lock or transform on any other control, declare it with{' '}
          <code>with_caps</code>, <code>with_kbd_caps</code> or <code>with_pad_caps</code>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Health, MockBox, Version};

let mock = MockBox::new()
    .with_version(Version { proto_ver: 12, fw_major: 5, fw_minor: 6, fw_patch: 7, mac: [0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc], name: "Loki".into() })
    .with_health(Health::from_flags(0x0F));
let device = Device::with_mock(mock.clone());

let v = device.query_version()?;
assert_eq!((v.fw_major, v.fw_minor, v.fw_patch), (5, 6, 7));
assert!(device.query_health()?.mouse_attached);

// Change it mid-test: flip a later query_health.
mock.set_health(Health::from_flags(0x00));
assert!(!device.query_health()?.mouse_attached);`}</code></pre>
      </DocSection>

      <DocSection id="inject" title="Pushing inbound frames" caption="push_log, push_raw, and the event pushes">
        <pre class="api-signature">fn push_log(&self, level: LogLevel, text: &str)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_raw(&self, bytes: &[u8])</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_motion(&self, seq: u8, ts_us: u32, dx: i16, dy: i16, dz: i16, dpan: i16)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_usages(&self, seq: u8, ts_us: u32, class: Class, direction: Direction, usages: &[Usage])</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_traffic(&self, seq: u8, ts_us: u32, clock: ClockDomain, class: CatchClass, id: u16, direction: Direction, flags: u8, true_len: u16, bytes: &[u8])</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_pad_axes(&self, seq: u8, event: PadAxisEvent)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_pad_motion(&self, seq: u8, event: PadMotionEvent)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_pad_touch(&self, seq: u8, event: PadTouchEvent)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn push_pad_output(&self, seq: u8, event: PadOutputEvent)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <p>
          Each puts bytes on the inbound stream as if the box sent them. The event calls share one{' '}
          <code>seq</code> counter, as on the wire.
        </p>

        <div class="api-response-label">METHODS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Raises</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>push_log</code></td>
                <td>a <A href="/library/types/structs#log-line"><code>LogLine</code></A> on <A href="/library/diagnostics#logs"><code>logs()</code></A></td>
                <td>-</td>
              </tr>
              <tr>
                <td><code>push_raw</code></td>
                <td>arbitrary bytes</td>
                <td>-</td>
              </tr>
              <tr>
                <td><code>push_motion</code></td>
                <td><code>Motion</code> on an <A href="/library/catch#event-stream"><code>EventStream</code></A></td>
                <td>Stamps itself <A href="/library/types/enums#clock-domain"><code>ClockDomain::HostChip</code></A>, the only domain the box stamps this frame in.</td>
              </tr>
              <tr>
                <td><code>push_usages</code></td>
                <td><code>Usages</code> on an <A href="/library/catch#event-stream"><code>EventStream</code></A></td>
                <td>Stamps itself <code>HostChip</code>, or <code>DeviceChip</code> for keyboard lights, and carries a <code>class</code>, so a test can push the empty snapshot.</td>
              </tr>
              <tr>
                <td><code>push_traffic</code></td>
                <td><code>Traffic</code> on an <A href="/library/catch#event-stream"><code>EventStream</code></A></td>
                <td><code>true_len</code> may differ from <code>bytes.len()</code>, to exercise <code>truncated()</code> with no real capture.</td>
              </tr>
              <tr>
                <td><code>push_pad_axes</code>, <code>push_pad_motion</code>, <code>push_pad_touch</code>, <code>push_pad_output</code></td>
                <td><code>PadAxes</code>, <code>PadMotion</code>, <code>PadTouch</code> and <code>PadOutput</code> on an <A href="/library/catch#event-stream"><code>EventStream</code></A></td>
                <td>Stamped with the event's <code>ts_us</code> and <code>clock</code>. When a finger lands or lifts, add the <code>push_usages</code> snapshot the box sends too.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          The event rows each name one{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent</code></A> variant. A push records no
          loss. To exercise loss handling, set <code>CatchState::dropped</code> with{' '}
          <code>with_catch_state</code>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use std::time::Duration;
use medius::{CatchClass, CatchEvent, CatchFilter, Class, ClockDomain, Device, Direction, Key,
             LogLevel, MockBox, TrafficClass, Usage};

let mock = MockBox::new();
let device = Device::with_mock(mock.clone());
let rx = device.logs();

mock.push_log(LogLevel::Warn, "overheating");
let line = rx.recv_timeout(Duration::from_secs(1)).expect("a log line");
assert_eq!(line.text, "overheating");

// Feed the snapshot a Key subscription gets while A is held.
let stream = device.catch_events([
    CatchFilter::watch_class(Class::Key),
    CatchFilter::traffic_class(TrafficClass::VendorInterrupt),
])?;
mock.push_usages(0, 1_000, Class::Key, Direction::PRESS, &[Usage::from(Key::A)]);
assert!(matches!(stream.recv()?, CatchEvent::Usages(s) if s.is_held(Key::A)));

// Fake a truncated vendor-interrupt capture: 4 bytes captured of a 64-byte packet.
mock.push_traffic(
    1, 2_000, ClockDomain::HostChip, CatchClass::VendorInterrupt, 3, Direction::IN,
    0, 64, &[0x11, 0x22, 0x33, 0x44],
);
assert!(matches!(stream.recv()?, CatchEvent::Traffic(t) if t.truncated()));`}</code></pre>
      </DocSection>

      <DocSection id="inspect" title="Asserting what was sent" caption="recorded_frames, replied_frames, recorded, saw, clear_recorded">
        <pre class="api-signature">fn recorded_frames(&self) -&gt; Vec&lt;DecodedFrame&gt;</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn replied_frames(&self) -&gt; Vec&lt;DecodedFrame&gt;</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn recorded(&self) -&gt; usize</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn saw(&self, ty: FrameType) -&gt; bool</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn clear_recorded(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <div class="api-response-label">METHODS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Name</th>
                <th>Returns</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>recorded_frames</code></td>
                <td><A href="/library/types/frames"><code>Vec&lt;DecodedFrame&gt;</code></A></td>
                <td>Every command the host sent so far, decoded, in order.</td>
              </tr>
              <tr>
                <td><code>replied_frames</code></td>
                <td><code>Vec&lt;DecodedFrame&gt;</code></td>
                <td>Every reply the mock sent, decoded, in order.</td>
              </tr>
              <tr>
                <td><code>recorded</code></td>
                <td><code>usize</code></td>
                <td>Commands recorded so far.</td>
              </tr>
              <tr>
                <td><code>saw</code></td>
                <td><code>bool</code></td>
                <td>Whether the host sent at least one frame of the given type.</td>
              </tr>
              <tr>
                <td><code>clear_recorded</code></td>
                <td><code>()</code></td>
                <td>Drops the recorded history, so later asserts see only the next phase.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          A <A href="/library/types/frames"><code>DecodedFrame</code></A> from a{' '}
          <A href="/library/inject"><code>press(Button::LEFT)</code></A> is a{' '}
          <A href="/library/types/frames"><code>FrameType::Inject</code></A> frame with payload{' '}
          <code>[0, 0, 0, 1]</code> (class <code>0</code> = button, id <code>0</code>, action{' '}
          <code>1</code>).
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Device, FrameType, MockBox};

let mock = MockBox::new();
let device = Device::with_mock(mock.clone());

device.press(Button::LEFT)?;

let frames = mock.recorded_frames();
let inject = frames
    .iter()
    .find(|f| f.ty == FrameType::Inject)
    .expect("press recorded");
assert_eq!(inject.payload, vec![0, 0, 0, 1]);
assert!(mock.saw(FrameType::Inject));

mock.clear_recorded(); // next assertions start from an empty record`}</code></pre>
      </DocSection>

      <DocSection id="clip-packet" title="Clips and packet triggers" caption="Mock clip replies, and clip_packet">
        <pre class="api-signature">fn with_clip_status(self, clip: ClipStatus) -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn set_clip_status(&self, clip: ClipStatus)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn with_clip_settings(self, settings: ClipSettings) -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn set_clip_settings(&self, settings: ClipSettings)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn with_clip_triggers(self, triggers: Vec&lt;ClipTrigger&gt;) -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn set_clip_triggers(&self, triggers: Vec&lt;ClipTrigger&gt;)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">{`fn clip_packet(&self, class: TrafficClass, id: u16, direction: Direction, head: &[u8])
    -> (Option<ClipAction>, bool)`}</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <div class="api-response-label">METHODS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Name</th>
                <th>Returns</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>with_clip_status</code>, <code>set_clip_status</code></td>
                <td><code>MockBox</code>, nothing</td>
                <td>Set the <A href="/library/types/structs#clip-status"><code>ClipStatus</code></A> that <code>query_status</code> replies with.</td>
              </tr>
              <tr>
                <td><code>with_clip_settings</code>, <code>set_clip_settings</code></td>
                <td><code>MockBox</code>, nothing</td>
                <td>Set the <A href="/library/types/structs#clip-settings"><code>ClipSettings</code></A> that <code>query_config</code> replies with. Its packet triggers are bound in order, as <code>bind_packet</code> binds them, under the opt-in the mock holds at that moment. For a consuming trigger, script the opt-in first.</td>
              </tr>
              <tr>
                <td><code>with_clip_triggers</code>, <code>set_clip_triggers</code></td>
                <td><code>MockBox</code>, nothing</td>
                <td>Set the <A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A>s that <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A> replies with.</td>
              </tr>
              <tr>
                <td><code>clip_packet</code></td>
                <td><code>(Option&lt;ClipAction&gt;, bool)</code></td>
                <td>Run one packet through the <A href="/library/clip#packet-triggers">packet triggers</A>, as the box does. The most specific trigger the packet matches counts it in its <code>hits</code>. The action is <code>None</code> if no trigger matches, or if the matching trigger is <code>once_per_run</code> and the packet continues a run. The bool is whether that trigger consumes the packet.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Call</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>query_status</code></td><td>Replies with the scripted <A href="/library/types/structs#clip-status"><code>ClipStatus</code></A>.</td></tr>
              <tr><td><code>query_config</code></td><td>Replies with the scripted settings plus the mock's bound packet triggers, each with its <code>hits</code>.</td></tr>
              <tr><td><code>bind</code>, <code>unbind</code>, <code>unbind_past</code></td><td>Add to or remove from the triggers <code>query_clip_triggers</code> replies with.</td></tr>
              <tr><td><code>bind_packet</code>, <code>unbind_packet</code></td><td>Add to or remove from the mock's packet triggers, in the box's order. The box's checks apply, the 112-byte pool and the opt-in included.</td></tr>
              <tr><td><code>clear_triggers</code></td><td>Clears both kinds. <code>reset</code> clears the whole clip config.</td></tr>
              <tr><td><code>set_imperfect_status</code>, <code>with_imperfect</code>, <code>allow_imperfect_clones</code></td><td>With the opt-in off, the mock drops its consuming packet triggers, as the box does.</td></tr>
              <tr><td><code>append</code>, <code>clear</code></td><td>Add to <code>ClipStatus::total</code>, and set it back to 0. Nothing plays.</td></tr>
              <tr><td><code>set_retain</code>, <code>finalize</code>, the other engine verbs</td><td>Recorded frames. The <code>query_config</code> and <code>query_status</code> replies stay as scripted.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{ClipAction, ClipPacketTrigger, Device, Direction, MockBox, TrafficClass};

let mock = MockBox::new();
let device = Device::with_mock(mock.clone());

let held = ClipPacketTrigger::new(TrafficClass::HidIn, 2, Direction::IN, ClipAction::Start)
    .matching([0x07, 0x20], [0xFF, 0x20])
    .once_per_run(1);
device.clip().bind_packet(&held)?;

// The first report of the hold runs the action; the repeats continue the run.
let down = [0x07, 0x20, 0x00];
assert_eq!(mock.clip_packet(TrafficClass::HidIn, 2, Direction::IN, &down), (Some(ClipAction::Start), false));
assert_eq!(mock.clip_packet(TrafficClass::HidIn, 2, Direction::IN, &down), (None, false));

// The trigger was the top-ranked match for both packets, so both count.
assert_eq!(device.clip().query_config()?.packet_triggers[0].hits, 2);`}</code></pre>
      </DocSection>

      <DocSection id="transfer" title="Transfer replies" caption="with_transfer_reply, set_transfer_reply">
        <pre class="api-signature">fn with_transfer_reply(self, reply: TransferOutcome) -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn set_transfer_reply(&self, reply: TransferOutcome)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <p>
          Script the <A href="/library/types/structs#transfer-outcome"><code>TransferOutcome</code></A>{' '}
          a <A href="/library/advanced/transfer#reply"><code>transfer</code></A> brings back. The mock
          sends it in chunks of ≤448 bytes, one a frame, as the box does.
        </p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Opt-in</th><th>Reply</th></tr></thead>
            <tbody>
              <tr><td>off (the default)</td><td><code>Refused</code> in stage <code>Setup</code>, no data, as the box replies.</td></tr>
              <tr><td>on (<code>with_imperfect(true)</code>)</td><td>The scripted reply. Until one is set, <code>Ok</code> in stage <code>Status</code> with no data.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, MockBox, Setup, TransferOutcome, TransferStage, TransferStatus};

let mock = MockBox::new()
    .with_imperfect(true)
    .with_transfer_reply(TransferOutcome {
        status: TransferStatus::Stall,
        stage: TransferStage::Data,
        data: vec![0x09, 0x02, 0x22, 0x00],
    });
let device = Device::with_mock(mock);

let reply = device.transfer(0, Setup::new(0x80, 0x06, 0x0200, 0, 0xFFFF), &[])?;
assert_eq!((reply.status, reply.stage), (TransferStatus::Stall, TransferStage::Data));
assert_eq!(reply.data, [0x09, 0x02, 0x22, 0x00]);   // the bytes before the STALL`}</code></pre>
      </DocSection>

      <DocSection id="silent" title="Silent box" caption="silent, and the handshake failures">
        <pre class="api-signature">fn silent(self) -&gt; MockBox</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <p>
          <code>silent()</code> records commands and never replies to a query. The two{' '}
          <A href="/library/features/mock#wrap"><code>open_mock</code></A> failures are a silent box
          (<A href="/library/types/errors"><code>Error::NoReply</code></A>) and an unknown protocol
          version (<A href="/library/types/errors"><code>Error::BadProtoVer</code></A>).
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Error, MockBox, Version, PROTO_VER};

// A silent box sends no reply.
let err = Device::open_mock(MockBox::new().silent()).unwrap_err();
assert!(matches!(err, Error::NoReply));

// A box on an unknown protocol version fails the handshake.
let mock = MockBox::new().with_version(Version {
    proto_ver: PROTO_VER + 1,
    fw_major: 0,
    fw_minor: 0,
    fw_patch: 0,
    mac: [0; 6],
    name: String::new(),
});
let err = Device::open_mock(mock).unwrap_err();
assert!(matches!(err, Error::BadProtoVer { got } if got == PROTO_VER + 1));`}</code></pre>
      </DocSection>

      <DocSection id="restart" title="Restart and release" caption="restart, link_lost, detach, attach">
        <pre class="api-signature">fn restart(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn link_lost(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn detach(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <pre class="api-signature">fn attach(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>

        <p>
          <code>restart</code>, <code>link_lost</code> and <code>detach</code> drop the mock's session
          state as the box does (locks, held input, rewrite rules, transforms, the clip and its config).
          Each keeps what the mock stores and triggers the same{' '}
          <A href="/library/lifecycle#restart">session recovery</A>.
        </p>

        <div class="api-response-label">METHODS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Simulates</th><th>Detected by</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>restart</code></td>
                <td>A device-chip boot. A <code>RESET</code> with its store flag and <code>reboot(RebootTarget::DeviceRun)</code> restart the mock too. <code>reboot(RebootTarget::HostRun)</code> restarts the host chip alone: it counts one in <code>host_restarts</code> and releases nothing.</td>
                <td>The hello, sent now and again on the next frame the mock receives. <code>session</code> and <code>host_restarts</code> go back to 0.</td>
              </tr>
              <tr>
                <td><code>link_lost</code></td>
                <td>The inter-chip link dropping and coming back. The clone stays up.</td>
                <td><A href="/library/types/structs#stats"><code>Stats::session</code></A> moving.</td>
              </tr>
              <tr>
                <td><code>detach</code></td>
                <td>The real device detaching. The clone is down until <code>attach</code>.</td>
                <td><code>session</code> moving. The recovery waits for a clone.</td>
              </tr>
              <tr>
                <td><code>attach</code></td>
                <td>The real device attaching again. The clone comes up with nothing to release.</td>
                <td>A clone for the recovery to re-send to.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          As on the box, <code>session</code> counts a release only if a command other than a{' '}
          <code>QUERY</code> arrived since it last counted one.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Device, Direction, MockBox};
use std::time::Duration;

let mock = MockBox::new();
let device = Device::open_mock(mock.clone())?;
device.scale(Axis::X, Direction::Both, 40)?;
let scale_x = || device.query_locks().map(|l| l.scale_of(Axis::X, Direction::Positive));

mock.detach();                      // the clone goes down, and the scale with it
assert_eq!(scale_x()?, 100);
mock.attach();                      // a new clone: the library re-sends the scale
while scale_x()? != 40 {
    std::thread::sleep(Duration::from_millis(5));
}
assert_eq!(device.counters().restarts, 0);   // a release, not a restart

mock.restart();                     // a boot: the hello, and the same recovery
while device.counters().restarts == 0 {
    std::thread::sleep(Duration::from_millis(5));
}
assert_eq!(scale_x()?, 40);`}</code></pre>
      </DocSection>

      <DocSection id="update" title="Firmware updates" caption="refuse_next_activate, reboot_after_activate">
        <pre class="api-signature">fn refuse_next_activate(&self, status: UpdateStatus)</pre>
        <pre class="api-signature">fn reboot_after_activate(&self, unanswered: u32, pending: u32)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Simulates</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>refuse_next_activate</code></td>
                <td>The next <A href="/native/commands/update#activate"><code>ACTIVATE</code></A> refused with <code>status</code>. The staged image is kept.</td>
              </tr>
              <tr>
                <td><code>reboot_after_activate</code></td>
                <td>The reboot after each accepted activate. The first <code>unanswered</code> firmware queries get no reply, and the device chip then reads on probation for the next <code>pending</code> queries.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, MockBox, UpdateStatus, UpdateTarget};

let image = vec![0u8; 4096];
let mock = MockBox::new();
let device = Device::with_mock(mock.clone());
mock.refuse_next_activate(UpdateStatus::LINK_DOWN);
assert!(device.update_firmware(UpdateTarget::Host, &image, &mut |_| {}).is_err());

mock.reboot_after_activate(1, 2);
device.update_firmware(UpdateTarget::Device, &image, &mut |_| {})?;
assert!(!device.wait_firmware_confirmed()?.any_pending());`}</code></pre>
      </DocSection>
    </>
  );
};

export default Mock;
