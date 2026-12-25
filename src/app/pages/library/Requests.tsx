import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Requests: Component = () => {
  return (
    <>
      <PageHeader id="requests-overview">
        <p>
          Unlike the <A href="/native/injection#fire-and-forget">fire-and-forget</A> calls, queries
          block. Each sends one{' '}
          <A href="/native/commands/requests#requests"><code>QUERY</code></A> frame and waits for one{' '}
          <A href="/native/commands/requests#resp"><code>RESP</code></A> frame back. They are{' '}
          <A href="/library/requests#version"><code>query_version</code></A>,{' '}
          <A href="/library/requests#health"><code>query_health</code></A>,{' '}
          <A href="/library/requests#device-info"><code>device_info</code></A>,{' '}
          <A href="/library/requests#caps"><code>caps</code></A>,{' '}
          <A href="/library/requests#query-rate"><code>query_rate</code></A>,{' '}
          <A href="/library/requests#query-stats"><code>query_stats</code></A>,{' '}
          <A href="/library/requests#query-locks"><code>query_locks</code></A>,{' '}
          <A href="/library/requests#query-catch"><code>query_catch</code></A>,{' '}
          <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A>, and{' '}
          <A href="/library/requests#firmware-info"><code>firmware_info</code></A>, plus{' '}
          <A href="/library/requests#clip-status"><code>query_status</code></A> and{' '}
          <A href="/library/requests#clip-config"><code>query_config</code></A> on the{' '}
          <A href="/library/clip#handle">clip handle</A>.
        </p>
      </PageHeader>

      <DocSection id="version" title="query_version" caption="Firmware identity, round-trip">
        <pre class="api-signature">fn query_version(&self) -&gt; Result&lt;Version&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#version"><code>Version</code></A>. The box's{' '}
          <A href="/library/options#set-name">name</A> is its <code>name</code> field.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;          // or Device::open("/dev/ttyACM0")?
let v = device.query_version()?;
println!("{v}");                       // fw 3.6.0
println!("proto {}", v.proto_ver);     // proto 12
println!("name {}", v.name);           // Loki`}</code></pre>

        <div class="callout callout--info">
          <p>
            <A href="/library/connection#open"><code>Device::find()</code></A> already runs a version
            query in the handshake. <code>query_version</code> re-reads it.
          </p>
        </div>
      </DocSection>

      <DocSection id="health" title="query_health" caption="Status bits of the device-box-PC path">
        <pre class="api-signature">fn query_health(&self) -&gt; Result&lt;Health&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#health"><code>Health</code></A>, twelve booleans from
          one <code>u16</code> flags word. <code>link_up</code>, <code>clone_configured</code>, and one of{' '}
          <code>mouse_attached</code>, <code>kbd_attached</code> and <code>pad_attached</code> must be
          true for <A href="/native/injection">injected input</A> to be emitted.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let h = device.query_health()?;
if h.link_up && h.clone_configured && (h.mouse_attached || h.kbd_attached || h.pad_attached) {
    // chain is live, safe to inject
} else {
    eprintln!("not ready: {h:?}");
}`}</code></pre>
      </DocSection>

      <DocSection id="device-info" title="device_info" caption="Clone's USB identity, kind, product">
        <pre class="api-signature">fn device_info(&self) -&gt; Result&lt;DeviceInfo&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#device-info"><code>DeviceInfo</code></A>: the{' '}
          <code>vid</code>, <code>pid</code>, USB version, a{' '}
          <A href="/library/types/enums#device-kind"><code>DeviceKind</code></A>, and the{' '}
          <code>product</code> string the box read from the real device. With nothing cloned, every
          field is zero or empty. <code>Display</code> prints <code>VVVV:PPPP product</code>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, DeviceKind};

let device = Device::find()?;
let d = device.device_info()?;
if d.vid == 0 {
    eprintln!("nothing cloned yet");
} else {
    println!("{d}");                    // 046D:C08B G502
    println!("usb {:#06x}", d.bcd_usb);
    println!("kind={} serial={} bos={}", d.kind, d.has_serial, d.has_bos);
    if d.kind == DeviceKind::Mouse {
        // the clone is a mouse
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="caps" title="caps" caption="Feature-detect the clone">
        <pre class="api-signature">fn caps(&self) -&gt; Result&lt;Caps&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#caps"><code>Caps</code></A>: a{' '}
          <A href="/library/types/structs#mouse-caps"><code>mouse</code></A> part, a{' '}
          <A href="/library/types/structs#kbd-caps"><code>keyboard</code></A> part, a{' '}
          <A href="/library/types/structs#pad-caps"><code>pad</code></A> part, and change-driven flags
          for the first two. An absent part reads all-zero, and <code>has_mouse()</code>,{' '}
          <code>has_keyboard()</code> and <code>has_pad()</code> say which are bound.
        </p>
        <p>
          An <A href="/library/inject#inject"><code>inject</code></A>,{' '}
          <A href="/library/move">move</A> or <A href="/library/output"><code>output</code></A> for a
          control the clone lacks is dropped with no error, so check here first.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let caps = device.caps()?;
println!("{} buttons", caps.mouse.n_buttons);
if caps.mouse.has_wheel {
    device.wheel(1)?;
}
if caps.has_keyboard() && caps.keyboard.has_consumer {
    device.press(medius::MediaKey::MUTE)?;
}
if caps.keyboard.has_light(medius::KeyLight::CapsLock) {
    device.output(medius::KeyLight::CapsLock, true)?;
}
if caps.has_pad() && caps.pad.has_axis(medius::PadAxis::RightX) {
    device.move_stick(medius::PadStick::Right, 4200, 0)?;
}`}</code></pre>
      </DocSection>

      <DocSection id="query-rate" title="query_rate" caption="Live native report rate">
        <pre class="api-signature">fn query_rate(&self) -&gt; Result&lt;Rate&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#rate"><code>Rate</code></A>.{' '}
          <code>native_hz()</code> converts the period to hertz. It returns <code>None</code> while{' '}
          <code>native_period_us</code> is <code>0</code> (not learned yet). <code>confident</code> is
          true once the estimator window is full.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let r = device.query_rate()?;
match r.native_hz() {
    Some(hz) if r.confident => println!("{hz:.0} Hz"),
    Some(hz)                => println!("{hz:.0} Hz (still settling)"),
    None                    => println!("rate not learned yet"),
}`}</code></pre>
      </DocSection>

      <DocSection id="query-stats" title="query_stats" caption="Delivery counters">
        <pre class="api-signature">fn query_stats(&self) -&gt; Result&lt;Stats&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#stats"><code>Stats</code></A>. The library watches its{' '}
          <code>session</code> counter for <A href="/library/lifecycle#restart">session recovery</A>.
        </p>

        <div class="api-response-label">LOSSES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Counter above 0</th><th>Lost or held up</th></tr></thead>
            <tbody>
              <tr><td><code>tx_drops</code>, <code>tx_wedges</code></td><td>Native input, dropped or stalled on the way to the game PC</td></tr>
              <tr><td><code>link_rx_drops</code>, <code>host_rx_drops</code></td><td>Native input or injected motion, between the box's two chips</td></tr>
              <tr><td><code>relay_drops</code></td><td>Relayed traffic or a command, never native input</td></tr>
              <tr><td><code>audio_in_drops</code></td><td>Audio packets from the real device, such as a pad's microphone</td></tr>
              <tr><td><code>audio_out_drops</code></td><td>Audio packets to the real device, such as a pad's speaker</td></tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let s = device.query_stats()?;
println!("{} emits", s.inject_emits);
if s.tx_drops > 0 || s.tx_wedges > 0 {
    eprintln!("delivery degraded: {} drops, {} wedges", s.tx_drops, s.tx_wedges);
}
if s.link_rx_drops > 0 || s.host_rx_drops > 0 {
    eprintln!("input lost on the inter-chip link: {} into the device chip, {} into the host chip",
              s.link_rx_drops, s.host_rx_drops);
}
if s.relay_drops > 0 {
    println!("{} relayed packets shed under load", s.relay_drops);
}`}</code></pre>
      </DocSection>

      <DocSection id="query-locks" title="query_locks" caption="Active input scales">
        <pre class="api-signature">fn query_locks(&self) -&gt; Result&lt;Locks&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#locks"><code>Locks</code></A>: every direction{' '}
          <A href="/library/lock#scale"><code>scale</code></A> currently weighs.{' '}
          <code>scale_of(target, direction)</code> reads the percentage in effect, and{' '}
          <code>is_locked(target, direction)</code> reports a full block.{' '}
          <A href="/library/types/structs#locks">Locks</A> lists what a blanket, a media usage, and a
          vector-mode relative direction report.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Axis, Direction};

let device = Device::find()?;
let locks = device.query_locks()?;
if locks.is_locked(Axis::X, Direction::Both) {
    println!("horizontal motion is blocked");
}
println!("opposing the injection at {}%", locks.scale_of(Axis::X, Direction::Against));`}</code></pre>
      </DocSection>

      <DocSection id="query-catch" title="query_catch" caption="Active catch subscription">
        <pre class="api-signature">fn query_catch(&self) -&gt; Result&lt;CatchState&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Returns a <A href="/library/types/structs#catch-state"><code>CatchState</code></A>: the
          live subscription table as a list of{' '}
          <A href="/library/types/structs#catch-entry"><code>CatchEntry</code></A>, the{' '}
          <code>table_full</code> flag, the box-wide <code>dropped</code> count, and a{' '}
          <A href="/library/types/structs#clock-estimate"><code>ClockEstimate</code></A> relating the
          two chips' timers.
        </p>
        <p>
          <A href="/library/catch#catch-events"><code>catch_events</code></A> gets no reply. To confirm
          each filter was accepted, compare the entries (the{' '}
          <code>class / id / direction / capture</code> the box accepted) with the{' '}
          <A href="/library/types/structs#catch-filter">filters</A> sent. A filter on
          one usage reads back as its whole class.
        </p>
        <p>
          A missing filter was refused. <code>table_full</code> says whether the cause was a full
          32-entry table or a malformed filter.
        </p>

        <p>
          A lost event counts against every entry it matched. Drops on an entry mean the
          subscription is too broad for the link.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Capture, CatchFilter, Class, Device, TrafficClass};

let device = Device::find()?;
// Bind the stream: dropping it unsubscribes, emptying the table.
let _events = device.catch_events([
    CatchFilter::watch_class(Class::Key),
    CatchFilter::traffic(TrafficClass::VendorBulk, 0x02).with_capture(Capture::First(16)),
])?;

let c = device.query_catch()?;
if c.table_full {
    eprintln!("the 32-entry table is full: some filters were refused");
}
for e in &c.entries {
    let f = e.filter;
    println!("{:?} {:?} capture={:?} dropped={}", f.class(), f.id(), f.capture(), e.dropped);
}
println!("{} dropped box-wide", c.dropped);
if let Some(age) = c.clock.age {
    println!("clocks differ by {} us (+/- {}, {age:?} old)", c.clock.offset_us, c.clock.delay_us / 2);
}`}</code></pre>
      </DocSection>

      <DocSection id="clip-status" title="query_status (clip)" caption="Clip ring depth, progress, playback state">
        <pre class="api-signature">fn query_status(&self) -&gt; Result&lt;ClipStatus&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          On the <A href="/library/clip#handle"><code>ClipHandle</code></A> from{' '}
          <A href="/library/clip#clip"><code>device.clip()</code></A>, not <code>Device</code>.
          Returns a <A href="/library/types/structs#clip-status"><code>ClipStatus</code></A>:{' '}
          <code>state</code> (including{' '}
          <A href="/library/types/enums#clip-state"><code>Faulted</code></A>), ring <code>free</code>,
          retained <code>played</code>/<code>total</code>, the playback counters, and the{' '}
          <code>held</code> usages. Backs{' '}
          <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let clip = device.clip();
let s = clip.query_status()?;
if s.state == medius::ClipState::Faulted { clip.clear()?; }
println!("{} free, {} played", s.free, s.played);`}</code></pre>
      </DocSection>

      <DocSection id="clip-config" title="query_config (clip)" caption="Clip config readback">
        <pre class="api-signature">fn query_config(&self) -&gt; Result&lt;ClipSettings&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          Also on <A href="/library/clip#handle"><code>ClipHandle</code></A>. Reads the config view of
          the same <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A> frame as{' '}
          <A href="/library/requests#clip-status"><code>query_status</code></A>. Returns a{' '}
          <A href="/library/types/structs#clip-settings"><code>ClipSettings</code></A>: auto-lock, loop,
          retain, ride, the finalized flag, and the{' '}
          <A href="/library/clip#packet-triggers">packet triggers</A>, each with its <code>hits</code>.
          Every setting round-trips.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
let cfg = device.clip().query_config()?;
println!("{} packet triggers, loop={}", cfg.packet_triggers.len(), cfg.loop_);`}</code></pre>
      </DocSection>

      <DocSection id="query-clip-triggers" title="query_clip_triggers" caption="Control triggers the box holds">
        <pre class="api-signature">fn query_clip_triggers(&self) -&gt; Result&lt;Vec&lt;ClipTrigger&gt;&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          On <code>Device</code>, not <code>ClipHandle</code>. Returns each{' '}
          <A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A> the box holds, as{' '}
          <A href="/library/clip#input-triggers"><code>bind</code></A> takes it, in the order they were
          bound. Backs{' '}
          <A href="/native/commands/requests#clip-triggers"><code>QUERY(CLIP_TRIGGERS)</code></A>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;
for t in device.query_clip_triggers()? {
    println!("{:?} {:?}, level {} -> {:?}", t.on, t.edge, t.level, t.action);
}`}</code></pre>
      </DocSection>

      <DocSection id="firmware-info" title="firmware_info" caption="Both chips' versions, slots, staged images">
        <pre class="api-signature">fn firmware_info(&self) -&gt; Result&lt;FirmwareInfo&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Returns a <A href="/library/types/structs#firmware-info"><code>FirmwareInfo</code></A>{' '}
          (backs <A href="/native/commands/requests#firmware"><code>QUERY(FIRMWARE)</code></A>).
          The other firmware calls are on <A href="/library/update">Update</A>.
        </p>
        <p>
          It's the only call that reports the host chip's version.{' '}
          <A href="/library/requests#version"><code>query_version</code></A> reports the device chip
          alone.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let fw = device.firmware_info()?;
println!("device {}", fw.device);
match fw.host {
    Some(h) => println!("host {h}"),
    None => println!("host chip not replying"),
}`}</code></pre>
      </DocSection>

      <DocSection id="async" title="Async queries" caption="Same queries on AsyncDevice">
        <pre class="api-signature">async fn query_version(&self) -&gt; Result&lt;Version&gt;</pre>
        <pre class="api-signature">async fn query_health(&self) -&gt; Result&lt;Health&gt;</pre>
        <pre class="api-signature">async fn device_info(&self) -&gt; Result&lt;DeviceInfo&gt;</pre>
        <pre class="api-signature">async fn caps(&self) -&gt; Result&lt;Caps&gt;</pre>
        <pre class="api-signature">async fn query_rate(&self) -&gt; Result&lt;Rate&gt;</pre>
        <pre class="api-signature">async fn query_stats(&self) -&gt; Result&lt;Stats&gt;</pre>
        <pre class="api-signature">async fn query_locks(&self) -&gt; Result&lt;Locks&gt;</pre>
        <pre class="api-signature">async fn query_catch(&self) -&gt; Result&lt;CatchState&gt;</pre>
        <pre class="api-signature">async fn query_clip_triggers(&self) -&gt; Result&lt;Vec&lt;ClipTrigger&gt;&gt;</pre>
        <pre class="api-signature">async fn query_imperfect(&self) -&gt; Result&lt;ImperfectStatus&gt;</pre>
        <pre class="api-signature">async fn query_movement_riding(&self) -&gt; Result&lt;Option&lt;Duration&gt;&gt;</pre>
        <pre class="api-signature">async fn query_bearing(&self) -&gt; Result&lt;Bearing&gt;</pre>
        <pre class="api-signature">async fn query_emit_pace(&self) -&gt; Result&lt;EmitPaceStatus&gt;</pre>
        <pre class="api-signature">async fn query_render(&self) -&gt; Result&lt;RenderStatus&gt;</pre>
        <pre class="api-signature">async fn query_spread(&self) -&gt; Result&lt;SpreadStatus&gt;</pre>
        <pre class="api-signature">async fn query_exact_polling(&self) -&gt; Result&lt;bool&gt;</pre>
        <pre class="api-signature">async fn query_transforms(&self) -&gt; Result&lt;Transforms&gt;</pre>
        <pre class="api-signature">async fn query_status(&self) -&gt; Result&lt;ClipStatus&gt;</pre>
        <pre class="api-signature">async fn query_config(&self) -&gt; Result&lt;ClipSettings&gt;</pre>
        <pre class="api-signature">async fn firmware_info(&self) -&gt; Result&lt;FirmwareInfo&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <pre><code class="language-bash">cargo add medius --features async</code></pre>

        <p>
          With the <code>async</code> feature, <code>Device::into_async()</code> yields an{' '}
          <A href="/library/features/async"><code>AsyncDevice</code></A> whose queries are futures.
          Any executor drives them (no tokio needed), such as{' '}
          <a
            href="https://docs.rs/futures/latest/futures/executor/fn.block_on.html"
            target="_blank"
            rel="noreferrer"
          ><code>futures::executor::block_on</code></a>.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use futures::executor::block_on;
use medius::Device;

let device = Device::find()?.into_async();
let v = block_on(device.query_version())?;
let h = block_on(device.query_health())?;
println!("{v} link_up={}", h.link_up);`}</code></pre>
      </DocSection>

    </>
  );
};

export default Requests;
