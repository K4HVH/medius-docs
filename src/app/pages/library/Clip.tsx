import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';
import { Anchor } from '../../shell/Anchor';

const Clip: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A <A href="/library/clip#builder"><code>ClipBuilder</code></A> builds per-frame input. The{' '}
          <A href="/library/clip#handle"><code>ClipHandle</code></A> from{' '}
          <A href="/library/clip#clip"><code>Device::clip()</code></A> loads it. The box drains it into
          the same injection state that <A href="/library/move"><code>move</code></A>,{' '}
          <A href="/library/inject"><code>inject</code></A> and{' '}
          <A href="/library/output"><code>output</code></A> feed.
        </p>
        <p>
          Playback is box-clocked, one entry a <A href="/native/commands/clip#tick">tick</A>, so it carries
          no host scheduling jitter. One clip covers mouse, keyboard, media, controller, outputs, raw
          reports, and control transfers. Backs the{' '}
          <A href="/native/commands/clip"><code>CLIP</code></A> commands.
        </p>
        <pre class="diagram">{`  1. build a clip with ClipBuilder
       clip.move_by(10, 0)
       clip.press(Button::LEFT)
       clip.gap(20)
       clip.release(...)

  2. drive playback through a ClipHandle
       handle = device.clip();
       handle.append(&clip)     -->  copy the entries into the box's ring
       handle.start()           -->  box plays one entry per native frame
       handle.query_status()    <--  ring depth + progress + playback state
       handle.stop()            -->  stop (retained: rewind; streaming: flush)

  or let the box play it on a control, a bus event or a matched packet, no host round-trip:
       handle.bind(ClipTrigger::new(Key::F1, Edge::Press, ClipAction::Start))
       handle.bind_packet(&ClipPacketTrigger::new(
           TrafficClass::HidIn, 2, Direction::IN, ClipAction::Start))`}</pre>
      </PageHeader>

      <DocSection id="clip" title="clip" caption="Open a clip handle">
        <pre class="api-signature">fn clip(&self) -&gt; ClipHandle</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          Returns a <A href="/library/clip#handle"><code>ClipHandle</code></A> bound to this box. Keep one
          per clip session: a new handle starts a new append count, so <code>clear</code> before appending
          through it.
        </p>
        <div class="callout callout--info">
          <p>
            A clip plays on any clone. The{' '}
            <A href="/library/guides/connection#keepalive">keepalive</A> holds a loaded clip, its
            settings and both kinds of trigger past the silence window. If the link is down for
            longer, the box clears them, and the clip and config need reloading. A device-chip restart
            or a <A href="/library/lifecycle#restart">released session</A> empties the ring. The
            library then re-sends the settings and triggers, and <A href="/library/clip#lost"><code>lost</code></A>{' '}
            flags the clip for reload.
          </p>
          <p>
            <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones(false)</code></A>{' '}
            causes a partial release. It drops consuming packet triggers and queued transfer items.
            Unless the toggle also re-presents the clone, it keeps the ring, its settings and every
            other trigger.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            The ring is 64 KiB with PSRAM and 8 KiB without. <code>ClipStatus::free</code> on a
            cleared ring is the size.
          </p>
        </div>
      </DocSection>

      <DocSection id="builder" title="ClipBuilder" caption="Build the entry stream">
        <pre class="api-signature">fn new() -&gt; ClipBuilder</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          Each method appends one per-frame entry. Cursor, wheel and pan motion is a relative delta. An
          edge, a controller value or an output stays until a later frame changes it.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Appends</th></tr>
            </thead>
            <tbody>
              <tr><td><code>gap(frames)</code></td><td>N idle frames (0 is a no-op).</td></tr>
              <tr><td><code>move_by(dx, dy)</code></td><td>a cursor-motion frame.</td></tr>
              <tr><td><code>wheel(dz)</code></td><td>a wheel frame.</td></tr>
              <tr><td><code>pan(dpan)</code></td><td>a pan (horizontal scroll) frame.</td></tr>
              <tr><td><code>press / force_release(usage)</code></td><td>a one-frame press or force-release of any <A href="/library/types/structs#usage"><code>Usage</code></A>, like <A href="/library/inject#inject"><code>Device::press</code></A>.</td></tr>
              <tr><td><code>release(target)</code></td><td>a one-frame soft-release, or the end of an output, like <A href="/library/inject#press"><code>Device::release</code></A>.</td></tr>
              <tr><td><code>edge(usage, action)</code></td><td>a one-edge frame for any <A href="/library/types/structs#usage"><code>Usage</code></A> with an explicit <A href="/library/types/enums#action"><code>Action</code></A>.</td></tr>
              <tr><td><code>move_stick / move_trigger / move_gyro / move_accel / move_finger</code></td><td>a frame carrying one controller value, with the arguments of the <A href="/library/move#move-stick"><code>Device</code> call</A> of that name.</td></tr>
              <tr><td><code>output(target, value)</code></td><td>a frame carrying one output, like <A href="/library/output#output"><code>Device::output</code></A>.</td></tr>
              <tr><td><code>raw(ep, direction, bytes)</code></td><td>a frame carrying one raw report.</td></tr>
              <tr><td><code>transfer(ep, setup, out)</code></td><td>a frame carrying one control transfer.</td></tr>
              <tr><td><code>frame(frame)</code></td><td>one frame carrying whatever a <A href="/library/clip#frame"><code>ClipFrame</code></A> holds.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          They take <code>&amp;mut self</code> and return <code>&amp;mut Self</code>, for chaining or a
          loop. <code>clear()</code> reuses the allocation, and <code>byte_len()</code> is
          the ring space the entries take. Each one-field call wraps <code>frame</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{ClipBuilder, Button, Key};

let mut clip = ClipBuilder::new();
for _ in 0..200 { clip.move_by(10, 0); }   // 200 box-timed frames of +10 dx
clip.press(Button::LEFT)                   // a click, held for 21 frames
    .gap(20)
    .release(Button::LEFT);
clip.press(Key::A)                         // then type 'a'
    .gap(3)
    .release(Key::A);`}</code></pre>
        <p>
          <code>frame</code> fills more than one field, so a move and an edge share one entry and one
          emitted report.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, ClipBuilder, ClipFrame, PadButton, PadMotor, PadStick};

let mut clip = ClipBuilder::new();

// move (+10, -4) AND press Left on the same frame
clip.frame(ClipFrame::new().move_by(10, -4).press(Button::LEFT));

// press once, keep moving while held, then release
clip.frame(ClipFrame::new().move_by(8, -2).press(Button::LEFT));
for _ in 0..60 { clip.move_by(8, -2); }   // Left stays down (edges are sticky)
clip.release(Button::LEFT);

// push the right stick, press a button and rumble on the same frame
clip.frame(
    ClipFrame::new()
        .move_stick(PadStick::Right, 4200, -900)
        .press(PadButton::RightShoulder)
        .output(PadMotor::Low, 40000),
);`}</code></pre>
      </DocSection>

      <DocSection id="frame" title="ClipFrame" caption="Build one multi-field frame">
        <pre class="api-signature">fn new() -&gt; ClipFrame</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          One frame carries any mix of motion, edges, controller values, outputs, raw reports, and
          control transfers, ≤512 encoded bytes (<code>CLIP_ENTRY_MAX</code>). Each method takes{' '}
          <code>self</code> and returns the frame.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Does</th></tr>
            </thead>
            <tbody>
              <tr><td><code>move_by(dx, dy)</code></td><td>Set the cursor motion, a relative delta.</td></tr>
              <tr><td><code>wheel(dz)</code> / <code>pan(dpan)</code></td><td>Set the wheel or the pan (horizontal scroll) motion.</td></tr>
              <tr><td><code>press / force_release(usage)</code></td><td>Add a press or force-release edge of any <A href="/library/types/structs#usage"><code>Usage</code></A>.</td></tr>
              <tr><td><code>release(target)</code></td><td>Add a soft-release edge, or end an output.</td></tr>
              <tr><td><code>edge(usage, action)</code></td><td>Add an edge with an explicit <A href="/library/types/enums#action"><code>Action</code></A>. A frame holds ≤8 (<code>CLIP_EDGES_MAX</code>).</td></tr>
              <tr><td><code>move_stick / move_trigger / move_gyro / move_accel / move_finger</code></td><td>Set a controller value, as the <A href="/library/move#move-stick"><code>Device</code> call</A> of that name does. A frame holds ≤16 (<code>CLIP_MOVES_MAX</code>).</td></tr>
              <tr><td><code>output(target, value)</code></td><td>Set an output, as <A href="/library/output#output"><code>Device::output</code></A> does. A frame holds ≤16 (<code>CLIP_OUTPUTS_MAX</code>), ended ones included.</td></tr>
              <tr><td><code>raw(ep, direction, bytes)</code></td><td>Add a raw report, as <A href="/library/advanced/raw#raw"><code>Device::raw</code></A> sends one. A frame holds ≤8 (<code>CLIP_RAW_MAX</code>), sent in order ahead of the frame's report.</td></tr>
              <tr><td><code>transfer(ep, setup, out)</code></td><td>Add a control transfer, as <A href="/library/advanced/transfer#transfer"><code>Device::transfer</code></A> runs one: <code>out</code> is <code>setup.length</code> bytes for an OUT request, empty for an IN one. The real device has 4 s to answer. Each reply is a <A href="/library/types/enums#traffic-class"><code>TrafficClass::ClipTransfer</code></A> catch event.</td></tr>
              <tr><td><code>byte_len()</code></td><td>The ring bytes the frame takes: ≤512 for a frame <code>append</code> accepts.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            Raw reports and transfers need{' '}
            <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones</code></A>{' '}
            on as the frame plays. With it off, the box discards them and counts each in{' '}
            <A href="/library/types/structs#clip-status"><code>ClipStatus::gated</code></A>.
          </p>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, ClipBuilder, ClipFrame, Direction, Setup};

let mut clip = ClipBuilder::new();
clip.frame(
    ClipFrame::new()
        .move_by(4, -2)
        .press(Button::LEFT)
        .raw(2, Direction::OUT, [0x10, 0xFF, 0x05])
        .transfer(0, Setup::new(0x21, 0x09, 0x0300, 0, 2), [0x04, 0x01]),
);
device.clip().append(&clip)?;`}</code></pre>
      </DocSection>

      <DocSection id="handle" title="ClipHandle" caption="Fill the ring, configure, and drive playback">
        <p>
          From <A href="/library/clip#clip"><code>Device::clip()</code></A>. Every method below is{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>.{' '}
          <A href="/library/requests#clip-status"><code>query_status</code></A> reads ring depth and
          playback state. <A href="/library/requests#clip-config"><code>query_config</code></A> reads
          the config back, and{' '}
          <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A> the
          control triggers.
        </p>
        <div class="api-response-label">LOAD AND SETTINGS</div>
        <div class="table-scroll">
        <table class="api-params">
          <thead>
            <tr><th>Method</th><th>Does</th></tr>
          </thead>
          <tbody>
            <tr><td><code>append(clip: &amp;ClipBuilder)</code></td><td>Send a <A href="/library/clip#builder"><code>ClipBuilder</code></A>'s entries to the ring. A large clip is split into whole-entry frames with contiguous append seqs. Every entry is checked first, so a <A href="/library/types/errors#errors">refusal</A> sends nothing.</td></tr>
            <tr><td><code>set_autolock(scope: &amp;[Blanket])</code></td><td>Which <A href="/library/lock#lock-all">groups</A> to lock while playing (clip-owned, released on stop).</td></tr>
            <tr><td><code>set_loop(on: bool)</code></td><td>Loop playback at the clip end (retained mode only).</td></tr>
            <tr><td><code>set_retain(on: bool)</code></td><td>Retain the clip so it can rewind and replay (<code>false</code> = streaming, the default). Set before the first <code>append</code>.</td></tr>
            <tr><td><code>set_ride(on: bool)</code></td><td>Make the clip's motion wait for native motion under <A href="/library/options#set-movement-riding">movement riding</A> (<code>false</code> = the box's clock, the default). Changeable mid-playback. With rendering on and a profile armed, it applies to wheel and pan only.</td></tr>
            <tr><td><code>finalize()</code></td><td>Close a retained clip: fix its end so it can replay and loop.</td></tr>
          </tbody>
        </table>
        </div>
        <div class="api-response-label">TRIGGERS</div>
        <div class="table-scroll">
        <table class="api-params">
          <thead>
            <tr><th>Method</th><th>Does</th></tr>
          </thead>
          <tbody>
            <tr><td><code>bind(trigger: <A href="/library/types/structs#clip-trigger">ClipTrigger</A>)</code></td><td>Add or overwrite a <A href="/library/clip#input-triggers">control trigger</A>: a control or a bus event drives an action on the box, no host round-trip.</td></tr>
            <tr><td><code>unbind(on: impl Into&lt;<A href="/library/types/enums#clip-source">ClipSource</A>&gt;, edge: <A href="/library/types/enums#edge">Edge</A>)</code></td><td>Remove the control triggers on that source and edge.</td></tr>
            <tr><td><code>unbind_past(on, edge, level: i32)</code></td><td>Remove only the one whose level has the sign of <code>level</code>.</td></tr>
            <tr><td><code>bind_packet(trigger: &amp;<A href="/library/types/structs#clip-packet-trigger">ClipPacketTrigger</A>)</code></td><td>Add or overwrite a <A href="/library/clip#packet-triggers">packet trigger</A>: a matched packet drives an action on the frame clock's next tick.</td></tr>
            <tr><td><code>unbind_packet(trigger: &amp;ClipPacketTrigger)</code></td><td>Remove the packet trigger with that trigger's key, ignoring its action, <code>consume</code>, <code>once_per_run</code> and <code>selector_len</code>. A key the box can't hold is refused, as <code>bind_packet</code> refuses it.</td></tr>
            <tr><td><code>clear_triggers()</code></td><td>Remove every trigger of both kinds.</td></tr>
          </tbody>
        </table>
        </div>
        <div class="api-response-label">ENGINE VERBS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Does</th></tr>
            </thead>
            <tbody>
              <tr><td><code>start()</code></td><td>Rewind to the clip start and play (resume from a pause).</td></tr>
              <tr><td><code>stop()</code></td><td>Stop, end the clip lock, and return each control the clip changed to its last live call, or to native. A streaming clip flushes; a retained clip rewinds and is kept.</td></tr>
              <tr><td><code>pause()</code> / <code>resume()</code></td><td>Halt mid-clip keeping the cursor and what the clip holds / continue from the paused cursor.</td></tr>
              <tr><td><code>restart()</code></td><td>Force a rewind and play, even mid-playback.</td></tr>
              <tr><td><code>toggle()</code></td><td>Play if idle/paused, stop if playing.</td></tr>
              <tr><td><code>clear()</code></td><td>Discard the loaded clip, free the ring, clear a fault.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            A dropped append or an overflow faults the clip (
            <A href="/library/types/enums#clip-state"><code>ClipState::Faulted</code></A>) and stops it.
            A faulted stream is missing entries: <code>clear</code> and rebuild.
          </p>
        </div>
      </DocSection>

      <DocSection id="lost" title="lost" caption="Whether the box dropped the loaded clip">
        <pre class="api-signature">fn lost(&self) -&gt; bool</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <div class="api-response-label">RETURNS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>When</th></tr></thead>
            <tbody>
              <tr><td><code>true</code></td><td>A clip appended since the last <code>clear</code> is gone from the box: its device chip restarted, the box <A href="/library/lifecycle#restart">released the session</A>, or a <A href="/library/lifecycle#reconnect">reconnect</A> found the ring empty. Goes true once the box can take a reload.</td></tr>
              <tr><td><code>false</code></td><td>Nothing appended, the clip still on the box, or an <code>append</code> or <code>clear</code> since.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A recovery restores the settings and triggers, not the ring's content. The caller rebuilds
          and appends the clip.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let handle = device.clip();
handle.append(&clip)?;

// later, from a loop that owns the clip
if handle.lost() {
    handle.append(&clip)?;   // reload; lost() reads false again
    handle.finalize()?;      // a retained clip only
}`}</code></pre>
      </DocSection>

      <DocSection id="modes" title="Streaming and retained" caption="Drain-and-discard, or keep-and-replay">
        <p>
          <A href="/library/clip#handle"><code>set_retain</code></A> picks the mode before the first{' '}
          <A href="/library/clip#handle"><code>append</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Aspect</th><th>Streaming (default)</th><th>Retained</th></tr>
            </thead>
            <tbody>
              <tr><td>Turn on</td><td>default</td><td><code>set_retain(true)</code> before the first <code>append</code></td></tr>
              <tr><td>Ring</td><td>each entry freed as it plays; unbounded</td><td>entries kept after playing, up to the ring size</td></tr>
              <tr><td>Top up mid-play</td><td>yes, appends to the tail in real time</td><td>until <code>finalize</code>, then sealed</td></tr>
              <tr><td>Replay</td><td>no, plays once</td><td>yes, rewinds and replays</td></tr>
              <tr><td>After the last entry</td><td>stays <code>Playing</code>, with <code>total</code> at <code>0</code></td><td><code>Idle</code> once <code>finalize</code>d, unless looping</td></tr>
              <tr><td><code>loop</code></td><td>not available</td><td>available once <code>finalize</code>d</td></tr>
              <tr><td><code>stop</code></td><td>flushes the buffer</td><td>rewinds and keeps the clip</td></tr>
              <tr><td>Best for</td><td>open-ended or generated input</td><td>a fixed macro replayed on a trigger</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`streaming (drain-and-discard)
    append --> [ e4 e3 e2 ] --> play --> freed     (unbounded, top up forever)
                   box reclaims each entry once played; no replay

retained (keep-and-replay, up to the ring size)
    append --> [ e0 e1 e2 e3 e4 ] --> finalize --> sealed
               base |--> play cursor --> end
                    +---- start / loop rewinds to base <----+`}</pre>
        <div class="callout callout--info">
          <p>
            The box ignores an <code>append</code> after <code>finalize</code>. To reload a retained clip,{' '}
            <A href="/library/clip#handle"><code>clear</code></A> it and build again.
          </p>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// Streaming: preload, play with auto-lock, then top up in real time, pacing against free.
use medius::{Blanket, ClipState};
use std::time::Duration;

let handle = device.clip();              // device: an open Device
handle.set_autolock(&[Blanket::Aim])?;   // lock only X and Y while playing
handle.append(&clip)?;                   // preload (clip: a ClipBuilder; chunks: more of them, an iterator)
handle.start()?;

let mut next = chunks.next();
loop {
    let s = handle.query_status()?;
    if s.state != ClipState::Playing { break; }        // stopped, paused or faulted
    match &next {
        Some(c) if s.free as usize > c.byte_len() => {
            handle.append(c)?;                         // stream more while there's room
            next = chunks.next();
        }
        None if s.total == 0 => break,                 // every entry has played
        _ => {}
    }
    std::thread::sleep(Duration::from_millis(5));
}
handle.stop()?;`}</code></pre>
      </DocSection>

      <DocSection id="triggers" title="Triggers" caption="Run a clip action on a control, a bus event or a packet">
        <p>
          A trigger runs one{' '}
          <A href="/library/types/enums#clip-action"><code>ClipAction</code></A> on the box, with no
          host round-trip. One set holds both kinds.
        </p>
        <pre class="diagram">{`  a control or a bus event        a packet at a traffic surface
        |                         HidIn, HidOut, VendorInterrupt,
        |                         VendorBulk, Control, Emit
        v                               |
  [ control triggers ]  32              v
    bind, unbind                  [ packet triggers ]  8
        |                           bind_packet, unbind_packet
        | action                        | action       | packet
        v                               v              v
        +-----> ClipAction <------------+        [ rewrite table ]
                run on the box                     reads it next, unless
                                                   the trigger consumed it
                                                       |
                                                       v
                                                   delivered`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Aspect</th><th>Control trigger</th><th>Packet trigger</th></tr>
            </thead>
            <tbody>
              <tr><td>Type</td><td><A href="/library/types/structs#clip-trigger"><code>ClipTrigger</code></A></td><td><A href="/library/types/structs#clip-packet-trigger"><code>ClipPacketTrigger</code></A></td></tr>
              <tr><td>Fires on</td><td>a press or a release, a number going past a level or back, or a bus event</td><td>a packet on a traffic surface, by a masked head compare</td></tr>
              <tr><td>Key</td><td>source, edge and the level's sign</td><td>class, id, direction, match and mask</td></tr>
              <tr><td>Box capacity</td><td>32 (<code>CLIP_TRIG_MAX</code>)</td><td>8, with 112 match bytes between them</td></tr>
              <tr><td><code>.consume()</code></td><td>hides the control until it's back</td><td>drops every packet the trigger matches as the top-ranked trigger. Needs the imperfect-clone opt-in.</td></tr>
              <tr><td>Calls</td><td><code>bind</code>, <code>unbind</code>, <code>unbind_past</code></td><td><code>bind_packet</code>, <code>unbind_packet</code></td></tr>
              <tr><td>Reads back in</td><td><A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A></td><td><A href="/library/types/structs#clip-settings"><code>packet_triggers</code></A>, each with its <code>hits</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            The <A href="/library/guides/connection#keepalive">keepalive</A> holds bound triggers
            past the silence window, and a reconnect reads the set back. A drop shorter than the
            window leaves every trigger bound; a longer one clears the set.
          </p>
        </div>

        <Anchor id="input-triggers" label="CONTROL TRIGGERS">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Part</th><th>Meaning</th><th>Example</th></tr>
              </thead>
              <tbody>
                <tr><td>source</td><td>the <A href="/library/types/enums#clip-source">control or bus event</A>. The id <code>0xFFFF</code> is any usage of a class.</td><td><code>Key::F1</code></td></tr>
                <tr><td>edge</td><td>which transition fires it: press or past the level, release or back from it, or both. <A href="/library/types/enums#axis"><code>Axis</code></A> and bus events have one.</td><td><code>Edge::Press</code></td></tr>
                <tr><td>action</td><td>the engine verb to run</td><td><code>ClipAction::Start</code></td></tr>
                <tr><td>level</td><td>the <A href="/library/transform#kinds">number</A> to go past: <code>-16000</code> is <code>-16000</code> and down. Every source but a usage or a bus event needs one, or <code>bind</code> returns <A href="/library/types/errors#errors"><code>Error::ClipTrigger</code></A>.</td><td><code>.past(16000)</code></td></tr>
                <tr><td>consume</td><td>hides the control from the press until it's back: an output or a light from the real device, anything else from the PC</td><td><code>.consume()</code></td></tr>
                <tr><td>once per run</td><td>on an <A href="/library/types/enums#axis"><code>Axis</code></A>, fires once for native reports in a row that reach the level</td><td><code>.once_per_run()</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A native edge runs only the most specific match: <code>Key::F1</code> before an any-key
            trigger. The box drops a new trigger past 32 with no reply.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Goal</th><th>Bind</th></tr>
              </thead>
              <tbody>
                <tr><td>Hold to play</td><td><code>F1 Press -&gt; Start</code> and <code>F1 Release -&gt; Stop</code></td></tr>
                <tr><td>Toggle play/stop on one key</td><td><code>Side1 Press -&gt; Toggle</code></td></tr>
                <tr><td>Separate play and stop keys</td><td><code>F1 Press -&gt; Start</code> and <code>F2 Press -&gt; Stop</code></td></tr>
                <tr><td>Play while a trigger is pulled</td><td><code>RightTrigger Press past 30000 -&gt; Start</code> and <code>RightTrigger Release past 30000 -&gt; Stop</code></td></tr>
                <tr><td>Pause, then resume</td><td><code>F3 Press -&gt; Pause</code> and <code>F4 Press -&gt; Resume</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-rust">{`use medius::{Axis, Button, ClipAction, ClipTrigger, Edge, Key, PadAxis};

let clip = device.clip();
clip.set_retain(true)?;      // set the mode before loading
clip.append(&recording)?;
clip.finalize()?;            // close it so it can replay

// Hold-to-play: F1 down starts, F1 up stops. The press binding's consume locks F1
// for the whole hold; the release binding needs none.
clip.bind(ClipTrigger::new(Key::F1, Edge::Press, ClipAction::Start).consume())?;
clip.bind(ClipTrigger::new(Key::F1, Edge::Release, ClipAction::Stop))?;

// Or one side-button that toggles play/stop:
clip.bind(ClipTrigger::new(Button::SIDE1, Edge::Press, ClipAction::Toggle))?;

// Or the right trigger pulled past 30000 of 65535, or a notch up on the wheel:
clip.bind(ClipTrigger::new(PadAxis::RightTrigger, Edge::Press, ClipAction::Start).past(30000))?;
clip.bind(ClipTrigger::new(Axis::Wheel, Edge::Press, ClipAction::Toggle).past(1))?;`}</code></pre>
        </Anchor>

        <Anchor id="packet-triggers" label="PACKET TRIGGERS">
          <p>
            A packet trigger is clip config. It shares the clip's lifetime (held by the keepalive,
            cleared with the clip on a <A href="/native/commands/clip#ctrl">hard stop</A>) and its
            read-back. It sits beside the <A href="/library/advanced/rewrite">rewrite table</A> and
            reads each packet as it arrived, independent of the table. One packet can both fire a
            trigger and have a rule act on it.
          </p>
          <p>
            <A href="/library/catch#catch-events"><code>catch_events</code></A> shows the address and
            bytes to match: a{' '}
            <code>HidIn</code> event's <code>id</code> is the interface number and its{' '}
            <code>bytes</code> are the report. The box's rules are on{' '}
            <A href="/native/commands/clip#packet-triggers"><code>CLIP_TRIGGER</code></A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Part</th><th>Meaning</th></tr>
              </thead>
              <tbody>
                <tr><td>address</td><td>the <A href="/library/types/enums#traffic-class"><code>TrafficClass</code></A>, the id within it (the interface number for <code>HidIn</code>, the endpoint number for the rest, or <code>ANY_ID</code>), and the <A href="/library/types/enums#direction"><code>Direction</code></A></td></tr>
                <tr><td>action</td><td>the engine verb to run, on the frame clock's next tick: within one frame of the matching packet, 1&nbsp;ms at the default pace</td></tr>
                <tr><td><code>.matching()</code></td><td>head bytes and their mask, of one length, ≤16 bytes. Without it, every packet on the address matches.</td></tr>
                <tr><td><code>.consume()</code></td><td>drop every packet the trigger matches as the top-ranked trigger, whether or not the action runs on it. A consumed <code>HidIn</code> report is dropped whole, motion and buttons included. A release edge in it is emitted with the next report.</td></tr>
                <tr><td><code>.once_per_run()</code></td><td>run the action on the first packet of a run of matching ones. The first <code>selector_len</code> match bytes select the stream (a report ID, say), and the rest are the condition.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Trigger</th><th>Needs the opt-in</th><th>Reason</th></tr>
              </thead>
              <tbody>
                <tr><td>a trigger that watches</td><td>no</td><td>It alters no byte the PC or the real device receives.</td></tr>
                <tr><td>a trigger that consumes</td><td>yes</td><td>It drops traffic, as a <code>Drop</code> rewrite rule does.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Goal</th><th>Bind</th></tr>
              </thead>
              <tbody>
                <tr><td>Hold a vendor button to play</td><td>two <code>once_per_run</code> triggers: the pressed bytes to <code>Start</code>, the released bytes to <code>Stop</code></td></tr>
                <tr><td>Keep that button from the PC</td><td><code>.consume()</code> on the pressed trigger, under <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones(true)</code></A></td></tr>
                <tr><td>Restart when the PC writes a report</td><td><code>HidOut</code> or <code>Control</code>, <code>Direction::OUT</code>, to <code>Restart</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="callout callout--info">
            <p>
              A run starts on the first matching packet the trigger reads. If a trigger's condition
              already holds when it is bound, it fires on the next packet of its stream. So on a real
              device that reports every poll, a release trigger bound with the button up fires once. Bind
              the press trigger first and the release trigger while the button is held, or accept the
              one action.
            </p>
          </div>
          <div class="api-response-label">RANK</div>
          <p>
            Of the triggers a packet matches, only the most specific acts on it: an exact{' '}
            <code>id</code> over <code>ANY_ID</code>, more masked bits over fewer, <code>IN</code> or{' '}
            <code>OUT</code> over <code>Both</code>, then the one bound earlier. <code>hits</code>{' '}
            counts only packets matched as the top-ranked trigger. An outranked trigger's{' '}
            <code>hits</code> stays still, though it keeps tracking its run.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Report</th><th>Top-ranked trigger</th><th>Result</th></tr>
              </thead>
              <tbody>
                <tr><td><code>07 20 ..</code></td><td><code>[07 20]/[FF 20]</code>, 9 masked bits</td><td>its action runs and the report is relayed</td></tr>
                <tr><td><code>07 00 ..</code></td><td>a consuming <code>[07]/[FF]</code>, 8 masked bits</td><td>its action runs and the report is dropped</td></tr>
                <tr><td><code>08 20 ..</code></td><td>neither</td><td>the report is relayed</td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">REFUSED</div>
          <p>
            <code>bind_packet</code> returns{' '}
            <A href="/library/types/errors#errors"><code>Error::ClipPacketTrigger</code></A> before
            anything is sent, and <code>reason</code> says which check failed. A <code>With</code> or{' '}
            <code>Against</code> direction returns <code>Error::RelativeDirection</code>.
          </p>
          <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Trigger</th><th>Reason</th></tr>
            </thead>
            <tbody>
              <tr><td><code>Bus</code> or <code>ClipTransfer</code> as the class</td><td>Neither is a surface packets cross.</td></tr>
              <tr><td>a match and a mask of different lengths, or &gt;16 bytes (<code>PKT_MATCH_MAX</code>)</td><td>The box compares them byte for byte over the packet head.</td></tr>
              <tr><td>a match bit outside its mask</td><td>No packet can match it.</td></tr>
              <tr><td><code>Direction::OUT</code> on <code>HidIn</code> or <code>Emit</code>, <code>Direction::IN</code> on <code>HidOut</code></td><td>The class never carries that flow.</td></tr>
              <tr><td><code>.consume()</code> on <code>Control</code></td><td>A control transfer always runs to completion.</td></tr>
              <tr><td><code>.once_per_run()</code> on <code>Control</code>, with <code>ANY_ID</code>, or with <code>Direction::Both</code></td><td>A run is over one stream.</td></tr>
              <tr><td><code>.once_per_run()</code> with a selector ≥ the match length, or condition bytes with no masked bit</td><td>The bytes past the selector are the condition. A condition every packet meets never ends its run.</td></tr>
            </tbody>
          </table>
          </div>
          <div class="callout callout--warning">
            <p>
              The box makes three checks that <code>bind_packet</code> can't: a consuming trigger needs{' '}
              <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones(true)</code></A>,
              the set holds 8 triggers (<code>CLIP_PKT_TRIG_MAX</code>), and their match bytes share
              a pool of 112 (<code>CLIP_PKT_MATCH_POOL</code>). A bind the box refuses leaves the set
              as it was: a new key isn't held, and a held key keeps its old trigger. Compare what{' '}
              <A href="/library/requests#clip-config"><code>query_config</code></A> reads back with what
              was bound. Turning the opt-in off removes the consuming triggers.
            </p>
          </div>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-rust">{`use medius::{ClipAction, ClipPacketTrigger, Direction, TrafficClass};

device.allow_imperfect_clones(true)?;   // first: a consuming trigger needs it
let clip = device.clip();

// Interface 2 is a vendor-page HID interface. Report ID 7 carries a button in bit 5 of its
// second byte, repeated every poll while held, so the report ID is the selector.
let held = ClipPacketTrigger::new(TrafficClass::HidIn, 2, Direction::IN, ClipAction::Start)
    .matching([0x07, 0x20], [0xFF, 0x20])
    .once_per_run(1)
    .consume();                   // the press never reaches the PC: needs the opt-in
let let_go = ClipPacketTrigger::new(TrafficClass::HidIn, 2, Direction::IN, ClipAction::Stop)
    .matching([0x07, 0x00], [0xFF, 0x20])
    .once_per_run(1);
clip.bind_packet(&held)?;
clip.bind_packet(&let_go)?;       // bound with the button up: one Stop on the next report

// A SET_REPORT on EP0 restarts the clip. A trigger that only watches needs no opt-in.
let set_report = ClipPacketTrigger::new(TrafficClass::Control, 0, Direction::OUT, ClipAction::Restart)
    .matching([0x21, 0x09], [0xFF, 0xFF]);
clip.bind_packet(&set_report)?;

// A refused bind leaves the set unchanged: compare the read-back with what was bound.
let bound = clip.query_config()?.packet_triggers;
for t in [&held, &let_go, &set_report] {
    match bound.iter().find(|e| &e.trigger == t) {
        Some(e) => println!("{:?} id {} -> {:?}, {} hits", t.class, t.id, t.action, e.hits),
        None => println!("the box did not take {t:?}"),
    }
}

clip.unbind_packet(&let_go)?;   // by key: action, consume, once_per_run and selector_len are ignored
clip.clear_triggers()?;         // both kinds`}</code></pre>
        </Anchor>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="AsyncClipHandle: control fires, queries await">
        <p>
          <A href="/library/features/async"><code>AsyncDevice::clip()</code></A> returns an{' '}
          <code>AsyncClipHandle</code> that keeps <code>append</code>, the settings, both kinds of
          trigger, the engine verbs and <code>lost</code> synchronous.{' '}
          <code>query_status().await</code> and <code>query_config().await</code> are futures.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?.into_async();
let handle = device.clip();
handle.append(&clip)?;          // sync, no await
handle.start()?;                // sync
let s = handle.query_status().await?;   // the query awaits`}</code></pre>
      </DocSection>
    </>
  );
};

export default Clip;
