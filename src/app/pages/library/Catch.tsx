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
          edges, motion and controller values.{' '}
          <A href="/library/catch#catch-events"><code>catch_events</code></A> yields the raw frames
          underneath, and the outputs the game sets. Input is observed before any{' '}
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
          edges.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Filter</th><th>Yields</th></tr></thead>
            <tbody>
              <tr><td><code>watch(usage)</code>, <code>watch_class(class)</code></td><td><code>Input::Press</code>, <code>Input::Release</code></td></tr>
              <tr><td><code>watch(finger)</code>, <code>watch_class(Class::PadTouch)</code></td><td>the same, and <code>Input::PadTouch</code> with the position</td></tr>
              <tr><td><code>watch_axis(axis)</code>, <code>watch_axes()</code></td><td><code>Input::Motion</code></td></tr>
              <tr><td><code>watch_pad_axis(axis)</code>, <code>watch_pad_axes()</code></td><td><code>Input::PadAxes</code></td></tr>
              <tr><td><code>watch_pad_motion(axis)</code>, <code>watch_pad_motions()</code></td><td><code>Input::PadMotion</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, CatchFilter, Input, Key};

let device = Device::find()?;
for ev in device.input_events([CatchFilter::watch(Key::F), CatchFilter::watch_pad_axes()])? {
    match ev.input {
        Input::Press(u) => println!("down {u:?}"),
        Input::Release(u) => println!("up {u:?}"),
        Input::PadAxes { right_x, right_y, .. } => println!("right stick {right_x},{right_y}"),
        _ => {}
    }
}`}</code></pre>
        <p>
          Every filter must name an input class and cover both edges or signs. Anything else is{' '}
          <A href="/library/types/errors">refused</A>. Without the release edge, a fresh press can't be
          told from a chord. To watch presses, match on <code>Input::Press</code>.
        </p>
      </DocSection>

      <DocSection id="catch-events" title="catch_events" caption="Subscribe to the raw event stream">
        <pre class="api-signature">fn catch_events(&self, filters: impl IntoIterator&lt;Item = CatchFilter&gt;) -&gt; Result&lt;EventStream&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Each <A href="/library/types/structs#catch-filter"><code>CatchFilter</code></A> becomes one
          entry in the box's 32-entry table, sent as a separate frame. The returned{' '}
          <A href="/library/catch#event-stream"><code>EventStream</code></A> receives the{' '}
          <A href="/library/catch#start">starting state</A>, then every event any of them matches.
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
        <p>
          The subscription survives a <A href="/library/lifecycle#reconnect">reconnect</A> and a{' '}
          <A href="/library/lifecycle#restart">session recovery</A>.{' '}
          <A href="/library/admin#reset"><code>reset</code></A> ends the stream.
        </p>
      </DocSection>

      <DocSection id="start" title="Starting state" caption="First events on a new stream">
        <p>
          A stream starts with what each class it watches holds now. An{' '}
          <A href="/library/catch#input-stream"><code>InputStream</code></A> gives a press for each held
          usage.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Watching</th><th>First event</th></tr></thead>
            <tbody>
              <tr><td>usages</td><td>One <A href="/library/types/structs#usage-snapshot"><code>UsageSnapshot</code></A> a class, with <code>direction</code> <code>Both</code>.</td></tr>
              <tr><td>sticks and triggers</td><td>One <A href="/library/types/structs#pad-axis-event"><code>PadAxisEvent</code></A>.</td></tr>
              <tr><td>fingers</td><td>One <A href="/library/types/structs#pad-touch-event"><code>PadTouchEvent</code></A> a finger.</td></tr>
              <tr><td>controller outputs</td><td>One <A href="/library/types/structs#pad-output-event"><code>PadOutputEvent</code></A> for each the game has set. A haptic has none.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SOURCE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>When</th><th>The state is</th></tr></thead>
            <tbody>
              <tr><td>no other stream watches the class</td><td>Sent by the box, on <code>ClockDomain::DeviceChip</code>.</td></tr>
              <tr><td>another stream already watches it</td><td>The class's last event, with that event's stamp and clock.</td></tr>
              <tr><td>after a <A href="/library/lifecycle#reconnect">reconnect</A> or <A href="/library/lifecycle#restart">session recovery</A></td><td>Sent again by the box, for every stream.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{CatchEvent, CatchFilter, Device, Direction, KeyLight};

let device = Device::find()?;
for event in &device.catch_events([CatchFilter::watch(KeyLight::CapsLock)])? {
    if let CatchEvent::Usages(s) = event {
        let when = if s.direction == Direction::Both { "at the start" } else { "now" };
        println!("Caps Lock is {} {when}", if s.is_held(KeyLight::CapsLock) { "on" } else { "off" });
    }
}`}</code></pre>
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
              <tr><td><code>recv()</code></td><td><code>Result&lt;InputEvent&gt;</code></td><td>Block until the next event.</td></tr>
              <tr><td><code>try_recv()</code></td><td><code>Option&lt;InputEvent&gt;</code></td><td>The next decoded event, or <code>None</code> if none is queued or another thread is receiving (never blocks).</td></tr>
              <tr><td><code>recv_timeout(dur)</code></td><td><code>Option&lt;InputEvent&gt;</code></td><td>Block up to <code>dur</code>, including any wait for another thread's receive. <code>None</code> on timeout.</td></tr>
              <tr><td><code>recv_async().await</code></td><td><code>Result&lt;InputEvent&gt;</code></td><td>Await the next event (<code>async</code> feature). Takes <code>&amp;mut self</code>.</td></tr>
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
  KeyLight Pad*                                    |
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
              <tr><td><code>ClockDomain::HostChip</code></td><td>in USB interrupt context, the instant the real device's transfer completed</td><td>motion, usages, controller values, <code>HidIn</code>, native vendor IN</td></tr>
              <tr><td><code>ClockDomain::DeviceChip</code></td><td>at the tap on the device chip</td><td><code>PadOutput</code>, <code>KeyLight</code>, a <A href="/library/catch#start">starting state</A> the box sends, <code>HidOut</code>, every OUT direction, a <A href="/library/advanced/raw">raw</A> vendor IN packet, <code>Control</code>, <code>Emit</code>, <code>Bus</code>, <code>ClipTransfer</code></td></tr>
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
