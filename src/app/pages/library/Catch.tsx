import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Catch: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/catch#input-events"><code>input_events</code></A> yields press and release
          edges, motion, and a game pad's values. <A href="/library/catch#catch-events"><code>catch_events</code></A> yields the raw
          frames underneath, and what the PC sends a pad or a keyboard's lights. Input is observed before any{' '}
          <A href="/library/lock"><code>lock</code></A> suppression or{' '}
          <A href="/library/inject">injection</A>. Dropping the stream, or <code>close()</code>,
          unsubscribes.
        </p>
        <p>
          A subscription is a table of{' '}
          <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A> entries, each addressed
          like a <A href="/library/lock"><code>lock</code></A>. Vendor bulk alone measures ~630&nbsp;kB/s
          on a 6&nbsp;Mbaud control link, so a filter can narrow to one endpoint.
        </p>
      </PageHeader>

      <DocSection id="input-events" title="input_events" caption="Subscribe to decoded input">
        <pre class="api-signature">fn input_events(&self, filters: impl IntoIterator&lt;Item = CatchFilter&gt;) -&gt; Result&lt;InputStream&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          The box sends held-usage <em>snapshots</em>. <code>input_events</code> diffs them into
          edges, and yields axis, motion and finger values as they arrive.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, CatchFilter, Input, Key};

let device = Device::find()?;
for ev in device.input_events([CatchFilter::watch(Key::F)])? {
    match ev.input {
        Input::Press(u) => println!("down {u:?}"),
        Input::Release(u) => println!("up {u:?}"),
        _ => {}
    }
}`}</code></pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Class, Input};

// a game pad's buttons, sticks and triggers
let filters = [CatchFilter::watch_class(Class::PadButton), CatchFilter::watch_pad_axes()];
for ev in device.input_events(filters)? {
    match ev.input {
        Input::Press(u) => println!("down {u:?}"),
        Input::PadAxes { right_x, right_y, .. } => println!("right stick {right_x}, {right_y}"),
        _ => {}
    }
}`}</code></pre>
        <div class="api-response-label">GAME PAD FILTERS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Filter</th><th>Yields</th></tr>
            </thead>
            <tbody>
              <tr><td><code>watch(PadButton::South)</code>, <code>watch_class(Class::PadButton)</code></td><td><code>Input::Press</code> and <code>Input::Release</code> for one button, or all</td></tr>
              <tr><td><code>watch_pad_axis(axis)</code>, <code>watch_pad_axes()</code></td><td><code>Input::PadAxes</code> when a watched stick or trigger moves</td></tr>
              <tr><td><code>watch_pad_motion()</code></td><td><code>Input::PadMotion</code> on every native report that carries it</td></tr>
              <tr><td><code>watch(PadTouch::First)</code>, <code>watch_class(Class::PadTouch)</code></td><td>for one finger, or both: <code>Input::PadTouch</code> when its contact or position changes, and <code>Input::Press</code> or <code>Input::Release</code> as it lands or lifts</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">STARTING STATE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Case</th><th>Yields</th></tr>
            </thead>
            <tbody>
              <tr><td>a watched usage is held as the stream opens</td><td>nothing, then <code>Input::Release</code> when it's let go</td></tr>
              <tr><td>the stream opens on a pad's sticks, triggers or fingers</td><td><code>Input::PadAxes</code> or <code>Input::PadTouch</code> with the current value</td></tr>
              <tr><td>the box dropped the subscription, the library sent it again, and a usage changed in between</td><td>one <code>Input::Press</code> or <code>Input::Release</code> for that usage</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Every filter must name an input class, and cover both edges of a usage or both signs of an
          axis. Anything else is <A href="/library/types/errors">refused</A>, a pad's outputs and a
          keyboard's lights included (<A href="/library/catch#catch-events"><code>catch_events</code></A>{' '}
          takes those).
        </p>
      </DocSection>

      <DocSection id="catch-events" title="catch_events" caption="Subscribe to the raw event stream">
        <pre class="api-signature">fn catch_events(&self, filters: impl IntoIterator&lt;Item = CatchFilter&gt;) -&gt; Result&lt;EventStream&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Each <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A> becomes one
          entry in the box's 32-entry table, sent as a separate frame. The returned{' '}
          <A href="/library/catch#event-stream"><code>EventStream</code></A> receives every event any
          of them matches.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>filters</code></td><td>anything iterable of <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A></td><td>The subscription table: one filter, an array, or a <code>Vec</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Capture, CatchEvent, CatchFilter, Device, TrafficClass};

let device = Device::find()?;
let events = device.catch_events([
    CatchFilter::everything().with_capture(Capture::First(16)),
    CatchFilter::traffic(TrafficClass::VendorInterrupt, 3),
])?;
for event in &events {
    if let CatchEvent::Traffic(t) = event {
        println!("{:?} {:#06x}: {} of {} bytes", t.class, t.id, t.bytes.len(), t.true_len);
    }
}
// dropping \`events\` unsubscribes`}</code></pre>
        <div class="api-response-label">STARTING STATE</div>
        <p>
          The box first sends the <A href="/native/commands/catch#start">state</A> of each class the
          filters cover. Until the real device reports a control, that control reads as released, or{' '}
          <code>0</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Filters on</th><th>First event</th></tr>
            </thead>
            <tbody>
              <tr><td>buttons, keys, media, pad buttons, fingers, keyboard lights</td><td>One <A href="/library/types/structs#usage-snapshot"><code>UsageSnapshot</code></A> a class, listing what's held or lit, and empty if nothing is. Its <code>direction</code> is <code>Direction::Both</code>.</td></tr>
              <tr><td>sticks and triggers</td><td>One <code>PadAxes</code> with all six.</td></tr>
              <tr><td>fingers</td><td>One <code>PadTouch</code> a finger, beside the snapshot.</td></tr>
              <tr><td>pad outputs</td><td>One <code>PadOutput</code> for each output the game has written. A haptic actuator sends none.</td></tr>
              <tr><td>motion, a pad's motion, traffic</td><td>None.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter, Class, Direction, KeyLight};

for event in &device.catch_events([CatchFilter::watch_class(Class::KeyLight)])? {
    if let CatchEvent::Usages(lights) = event {
        let when = if lights.direction == Direction::Both { "at the start" } else { "now" };
        println!("Caps Lock {when}: {}", lights.is_held(KeyLight::CapsLock));
    }
}`}</code></pre>
        <p>
          The keepalive re-asserts the table. The table and the open stream survive a{' '}
          <A href="/library/lifecycle#reconnect">reconnect</A> and a{' '}
          <A href="/library/lifecycle#restart">session recovery</A>. The box clears it on control-PC
          silence, <A href="/library/admin#reset"><code>reset</code></A> (which ends the stream), inter-chip
          link loss, the real device detaching, and a re-clone. The wire layout is on the native{' '}
          <A href="/native/commands/catch#catch"><code>CATCH</code></A> command.
        </p>
      </DocSection>


      <DocSection id="input-stream" title="InputStream" caption="Receive decoded input">
        <p>
          Returned by <A href="/library/catch#input-events"><code>input_events</code></A>. One report
          can yield several <A href="/library/types/enums#input"><code>Input</code></A> values, so
          receives run one at a time. <code>held</code>, <code>dropped</code> and{' '}
          <code>is_connected</code> never wait for a receive. It is <code>Sync</code> and an{' '}
          <code>Iterator</code>.
        </p>
        <p>
          It reports only the usages <em>this</em> subscription addressed. The box's one table is the
          union of every subscription in the process, and the decoder filters the wider snapshots back
          down.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Returns</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>recv()</code></td><td><code>Result&lt;InputEvent&gt;</code></td><td>Block until the next decoded event.</td></tr>
              <tr><td><code>try_recv()</code></td><td><code>Option&lt;InputEvent&gt;</code></td><td>The next decoded event, or <code>None</code> if none is queued or another thread is receiving (never blocks).</td></tr>
              <tr><td><code>recv_timeout(dur)</code></td><td><code>Option&lt;InputEvent&gt;</code></td><td>Block up to <code>dur</code>, including any wait for another thread's receive. <code>None</code> on timeout.</td></tr>
              <tr><td><code>recv_async().await</code></td><td><code>Result&lt;InputEvent&gt;</code></td><td>Await the next decoded event (<code>async</code> feature). Takes <code>&amp;mut self</code>.</td></tr>
              <tr><td><code>is_connected()</code></td><td><code>bool</code></td><td>Whether the stream is still open, a dropped link included. <code>try_recv</code> and <code>recv_timeout</code> return <code>None</code> for both "nothing yet" and "nothing ever again".</td></tr>
              <tr><td><code>held(class)</code></td><td><code>Vec&lt;Usage&gt;</code></td><td>Usages held in one class, as this stream tracked them.</td></tr>
              <tr><td><code>dropped()</code></td><td><code>u64</code></td><td>Events lost host-side because this consumer fell behind.</td></tr>
              <tr><td><code>close()</code></td><td><code>()</code></td><td>End the subscription. Every blocked receive returns at once, and so does every later one. Queued events are dropped.</td></tr>
              <tr><td><code>closer()</code></td><td><A href="/library/catch#stream-closer"><code>StreamCloser</code></A></td><td>A handle that closes the stream from another thread.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="event-stream" title="EventStream" caption="Receive raw events">
        <p>
          Returned by <A href="/library/catch#catch-events"><code>catch_events</code></A>. Clones share
          the queue. The subscription ends when the stream and every clone drop, or on{' '}
          <code>close()</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Returns</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>recv()</code></td><td><code>Result&lt;CatchEvent&gt;</code></td><td>Block until the next event.</td></tr>
              <tr><td><code>try_recv()</code></td><td><code>Option&lt;CatchEvent&gt;</code></td><td>The next buffered event, or <code>None</code> (never blocks).</td></tr>
              <tr><td><code>recv_timeout(dur)</code></td><td><code>Option&lt;CatchEvent&gt;</code></td><td>Block up to <code>dur</code>; <code>None</code> on timeout.</td></tr>
              <tr><td><code>iter() / try_iter()</code></td><td><code>impl Iterator</code></td><td>Blocking, or drain what is buffered. The stream is itself an <code>Iterator</code>.</td></tr>
              <tr><td><code>recv_async().await</code></td><td><code>Result&lt;CatchEvent&gt;</code></td><td>Await the next event (<code>async</code> feature), runtime-agnostic.</td></tr>
              <tr><td><code>stream()</code></td><td><code>impl Stream</code></td><td>The same queue as a <code>futures</code> stream (<code>async</code> feature).</td></tr>
              <tr><td><code>is_connected()</code></td><td><code>bool</code></td><td>Whether the stream is still open, a dropped link included. A <code>None</code> from <code>try_recv</code> or <code>recv_timeout</code> can't tell.</td></tr>
              <tr><td><code>dropped()</code></td><td><code>u64</code></td><td>Events lost host-side because this consumer fell behind.</td></tr>
              <tr><td><code>close()</code></td><td><code>()</code></td><td>End the subscription for this stream and every clone. Every blocked receive returns at once, and so does every later one. Queued events are dropped.</td></tr>
              <tr><td><code>closer()</code></td><td><A href="/library/catch#stream-closer"><code>StreamCloser</code></A></td><td>A handle that closes the stream from another thread.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Each event is a <A href="/library/types/enums#catch-event"><code>CatchEvent</code></A>{' '}
          variant. <code>class()</code>, <code>id()</code>, <code>direction()</code>,{' '}
          <code>ts_us()</code>, <code>clock()</code> and <code>bytes()</code> read the same fields
          on any of them.
        </p>
        <div class="callout callout--info">
          <p>
            The buffer is bounded and lossy: a slow consumer drops the <em>oldest</em> events. The
            box's drop counts, box-wide and per entry, are on{' '}
            <A href="/library/requests#query-catch"><code>query_catch</code></A>.
          </p>
        </div>
        <p>
          The box drains through strict-priority queues. Under a busy mouse, vendor bulk can go
          entirely undrained, since the control link can't carry bulk plus input.
        </p>
        <pre class="diagram">{`  Button Key Media Axis Bus    -->  [ queue 0 ]  --+
  KeyLight, every pad class                        |
  HidIn HidOut                                     |
  VendorInterrupt Emit         -->  [ queue 1 ]  --+--->  control link, 6 Mbaud
  Control ClipTransfer         -->  [ queue 2 ]  --+
  VendorBulk                   -->  [ queue 3 ]  --+

  each queue drains fully before the next`}</pre>
      </DocSection>

      <DocSection id="stream-closer" title="StreamCloser" caption="Close a stream from another thread">
        <pre class="api-signature">fn closer(&self) -&gt; StreamCloser</pre>
        <pre class="api-signature">fn close(&self)</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          Get one from <code>InputStream</code>, <code>EventStream</code> or{' '}
          <A href="/library/diagnostics#logs"><code>LogStream</code></A>, for a thread that holds none
          of the stream's handles. Its <code>close()</code> works like the stream's{' '}
          <code>close()</code>. It holds the stream weakly, so it keeps no subscription alive and
          does nothing once every handle has dropped. It is <code>Clone</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Device};

let device = Device::find()?;
let input = device.input_events(CatchFilter::all_input())?;
let closer = input.closer();
let reader = std::thread::spawn(move || {
    for ev in input {
        println!("{ev:?}");
    }
});
closer.close(); // the loop ends at once
reader.join().unwrap();`}</code></pre>
      </DocSection>

      <DocSection id="traffic" title="Traffic" caption="Truncation, control transactions, bus events">
        <p>
          A <A href="/library/types/structs#traffic-event"><code>TrafficEvent</code></A> carries the
          address, the bytes, and <code>true_len</code> (the length before capture cut it). Only{' '}
          <code>truncated()</code> tells a trimmed packet from a short one.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Capture, CatchEvent, CatchFilter, TrafficClass};

let filter = CatchFilter::traffic_class(TrafficClass::VendorInterrupt)
    .with_capture(Capture::First(16));
for event in &device.catch_events([filter])? {
    if let CatchEvent::Traffic(t) = event {
        if t.truncated() {
            println!("ep {:#06x}: {} of {} bytes", t.id, t.bytes.len(), t.true_len);
        }
    }
}`}</code></pre>
        <p>
          <A href="/library/types/structs#traffic-event"><code>TrafficEvent</code></A> lists what{' '}
          <code>flags</code> carries per class.{' '}
          <code>control_status()</code>, <code>rule_acted()</code>, <code>transfer_status()</code>,{' '}
          <code>zlp()</code>, <code>bulk_end_of_transfer()</code> and{' '}
          <A href="/library/types/enums#bus-event"><code>bus_event()</code></A> read it.
        </p>
        <p>
          A <code>Control</code> event is one transaction the game PC received, on any control
          endpoint, raised when it ends. One the PC abandoned reads <code>Naked</code>. A{' '}
          <code>Control</code> or <code>ClipTransfer</code> event carries <code>[setup 8][data...]</code>,
          split by <code>setup()</code> and <code>data()</code>.
        </p>
      </DocSection>

      <DocSection id="timestamps" title="Timestamps" caption="Two chips, two clocks, one host timeline">
        <p>
          Every event carries <code>ts_us</code> and the{' '}
          <A href="/library/types/enums#clock-domain"><code>ClockDomain</code></A> that produced it.
          The two chips boot independently, so a stamp is only meaningful within its domain.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Domain</th><th>Stamped</th><th>Covers</th></tr></thead>
            <tbody>
              <tr><td><code>ClockDomain::HostChip</code></td><td>in USB interrupt context, the instant the real device's transfer completed</td><td>motion, usages except <code>KeyLight</code>, <code>PadAxis</code>, <code>PadMotion</code>, <code>PadTouch</code>, <code>HidIn</code>, native vendor IN</td></tr>
              <tr><td><code>ClockDomain::DeviceChip</code></td><td>at the tap on the device chip, or as it sends a starting state</td><td>every <A href="/library/catch#catch-events">starting state</A>, <code>HidOut</code>, every OUT direction, <code>PadOutput</code>, <code>KeyLight</code>, the snapshot that empties a class on a bus reset or a configuration switch, a <A href="/library/advanced/raw">raw</A> vendor IN packet, <code>Control</code>, <code>Emit</code>, <code>Bus</code>, <code>ClipTransfer</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Stamps are <code>u32</code> microseconds from that chip's boot, so they{' '}
          <A href="/library/types/enums#clock-domain">wrap and restart at zero on reboot</A>.{' '}
          <A href="/library/types/structs#timeline"><code>Timeline</code></A> handles domains, wrap and
          reboot, and turns an{' '}
          <A href="/library/types/structs#input-event"><code>InputEvent</code></A> or a raw{' '}
          <A href="/library/types/enums#catch-event"><code>CatchEvent</code></A> into an{' '}
          <code>Instant</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchFilter, Input, Key, Timeline};

let mut input = device.input_events([CatchFilter::watch(Key::F)])?;
let mut time = Timeline::new();
for ev in input.by_ref().take(20) {
    let at = time.observe(&ev);
    if let Input::Press(u) = ev.input {
        println!("{u:?} down at {:?}, {:?} above the floor", at.host, at.excess);
    }
}`}</code></pre>
        <p>
          <A href="/library/requests#query-catch"><code>query_catch</code></A> returns a{' '}
          <A href="/library/types/structs#clock-estimate"><code>ClockEstimate</code></A>: the box's
          offset between its two chips, the drift rate, and the round trip bounding the error.
        </p>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Subscribing fires, the stream awaits">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> keeps{' '}
          <code>catch_events</code> and <code>input_events</code> synchronous, and the streams offer{' '}
          <code>recv_async().await</code>. <code>query_catch</code> is a future.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{AsyncDevice, CatchFilter, Key};

let device = AsyncDevice::open("/dev/ttyACM0")?;
let mut input = device.input_events([CatchFilter::watch(Key::F)])?;  // sync, no await
let edge = input.recv_async().await?;                                // stream awaits`}</code></pre>
      </DocSection>
    </>
  );
};

export default Catch;
