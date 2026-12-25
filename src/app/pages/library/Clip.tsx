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
          Playback is box-clocked, so it carries no host scheduling jitter. One frame is one native report
          of the mouse, or of the pad when the pad is the primary device (4&nbsp;ms on a 250&nbsp;Hz pad).
          The <A href="/native/commands/clip#tick">tick</A> table covers the other devices.
        </p>
        <p>
          One clip covers mouse, keyboard, media, game pad, outputs, raw reports, and control transfers.
          It's sent as the <A href="/native/commands/clip"><code>CLIP</code></A> commands.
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

  or let the box play it on a native control, a bus event or a matched packet, no host round-trip:
       handle.bind(ClipTrigger::new(Key::F1, Edge::Press, ClipAction::Start))
       handle.bind_packet(&ClipPacketTrigger::new(
           TrafficClass::HidIn, 2, Direction::IN, ClipAction::Start))`}</pre>
      </PageHeader>

      <DocSection id="clip" title="clip" caption="Open a clip handle">
        <pre class="api-signature">fn clip(&self) -&gt; ClipHandle</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          Returns a <A href="/library/clip#handle"><code>ClipHandle</code></A> bound to this box. Each{' '}
          <code>clip()</code> call starts a new append count at 0, which only that handle's clones share,
          so <code>clear</code> before appending through a new handle.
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
          edge, a pad value and an output each stay until a later frame or a live command changes them,
          or the clip <A href="/library/clip#handle">stops</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Method</th><th>Appends</th></tr>
            </thead>
            <tbody>
              <tr><td><code>gap(frames)</code></td><td>N frames in which the clip adds nothing (0 is a no-op). What it holds stays held, and native input carries on.</td></tr>
              <tr><td><code>move_by(dx, dy)</code></td><td>a cursor-motion frame.</td></tr>
              <tr><td><code>wheel(dz)</code></td><td>a wheel frame.</td></tr>
              <tr><td><code>pan(dpan)</code></td><td>a pan (horizontal scroll) frame.</td></tr>
              <tr><td><code>press / force_release(usage)</code></td><td>a one-frame press or force-release of any <A href="/library/types/structs#usage"><code>Usage</code></A> (button, key, media, pad button or finger), like <A href="/library/inject#press"><code>Device::press</code></A>.</td></tr>
              <tr><td><code>release(target)</code></td><td>a frame that clears a press or ends an output, like <A href="/library/inject#press"><code>Device::release</code></A>.</td></tr>
              <tr><td><code>edge(usage, action)</code></td><td>a one-edge frame for any <A href="/library/types/structs#usage"><code>Usage</code></A> with an explicit <A href="/library/types/enums#action"><code>Action</code></A>.</td></tr>
              <tr><td><code>move_stick / move_trigger / move_gyro / move_accel / move_finger</code></td><td>a frame with one pad move, with the arguments of the <A href="/library/move#move-stick"><code>Device</code> call</A> of that name.</td></tr>
              <tr><td><code>output(target, value)</code></td><td>a frame that sets one output, like <A href="/library/output#output"><code>Device::output</code></A>.</td></tr>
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
        <pre><code class="language-rust">{`use medius::{Button, ClipBuilder, ClipFrame};

let mut clip = ClipBuilder::new();

// move (+10, -4) AND press Left on the same frame
clip.frame(ClipFrame::new().move_by(10, -4).press(Button::LEFT));

// press once, keep moving while held, then release
clip.frame(ClipFrame::new().move_by(8, -2).press(Button::LEFT));
for _ in 0..60 { clip.move_by(8, -2); }   // Left stays down (edges are sticky)
clip.release(Button::LEFT);`}</code></pre>
      </DocSection>

      <DocSection id="frame" title="ClipFrame" caption="Build one multi-field frame">
        <pre class="api-signature">fn new() -&gt; ClipFrame</pre>
        <p><span class="api-badge api-badge--executed">No round-trip</span></p>
        <p>
          One frame carries any mix of motion, edges, pad moves, outputs, raw reports, and control
          transfers, ≤512 encoded bytes (<code>CLIP_ENTRY_MAX</code>). Each method takes{' '}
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
              <tr><td><code>release(target)</code></td><td>Add a soft-release edge of a <code>Usage</code>, or end an output.</td></tr>
              <tr><td><code>edge(usage, action)</code></td><td>Add an edge with an explicit <A href="/library/types/enums#action"><code>Action</code></A>. A frame holds ≤8 (<code>CLIP_EDGES_MAX</code>).</td></tr>
              <tr><td><code>move_stick(stick, x, y)</code> / <code>move_trigger(trigger, value)</code> / <code>move_gyro(x, y, z)</code> / <code>move_accel(x, y, z)</code> / <code>move_finger(finger, x, y)</code></td><td>Add a pad move, as the <A href="/library/move#move-stick"><code>Device</code> call</A> of that name makes one, but never spread. A frame holds ≤16 (<code>CLIP_MOVES_MAX</code>). They reach the PC in one report, with the frame's edges.</td></tr>
              <tr><td><code>output(target, value)</code></td><td>Set an output, as <A href="/library/output#output"><code>Device::output</code></A> does. A frame sets and ends ≤16 (<code>CLIP_OUTPUTS_MAX</code>).</td></tr>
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
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{ClipBuilder, ClipFrame, PadButton, PadMotor, PadStick};

// a game pad: push the right stick, press RightShoulder and rumble, then let all three go
let mut clip = ClipBuilder::new();
clip.frame(
    ClipFrame::new()
        .move_stick(PadStick::Right, 4200, -900)
        .press(PadButton::RightShoulder)
        .output(PadMotor::Low, 40000),
)
.gap(20)
.frame(
    ClipFrame::new()
        .move_stick(PadStick::Right, 0, 0)
        .release(PadButton::RightShoulder)
        .release(PadMotor::Low),
);`}</code></pre>
      </DocSection>

      <DocSection id="handle" title="ClipHandle" caption="Fill the ring, configure, and drive playback">
        <p>
          From <A href="/library/clip#clip"><code>Device::clip()</code></A>. Every method below is{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Query</th><th>Reads</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/library/requests#clip-status"><code>query_status()</code></A></td><td>ring depth and playback state</td></tr>
              <tr><td><A href="/library/requests#clip-config"><code>query_config()</code></A></td><td>the settings and the packet triggers</td></tr>
              <tr><td><A href="/library/requests#query-clip-triggers"><code>Device::query_clip_triggers()</code></A></td><td>the control triggers</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LOAD AND SETTINGS</div>
        <div class="table-scroll">
        <table class="api-params">
          <thead>
            <tr><th>Method</th><th>Does</th></tr>
          </thead>
          <tbody>
            <tr><td><code>append(clip: &amp;ClipBuilder)</code></td><td>Send a <A href="/library/clip#builder"><code>ClipBuilder</code></A>'s entries to the ring. A large clip is split into whole-entry frames with contiguous append seqs. Every entry is checked first, so a <A href="/library/types/errors#errors">refusal</A> sends nothing.</td></tr>
            <tr><td><code>set_autolock(scope: &amp;[Blanket])</code></td><td>Which <A href="/library/lock">input groups</A> to lock while the clip plays: any <A href="/library/types/enums#blanket"><code>Blanket</code></A> except <code>PadMotors</code>, which returns <A href="/library/types/errors#errors"><code>Error::AutolockBlanket</code></A>. <code>PadMotion</code> and <code>PadTouch</code> lock together. The box reads the scope as playback starts, so set it first.</td></tr>
            <tr><td><code>set_loop(on: bool)</code></td><td>Loop playback at the clip end (retained mode only).</td></tr>
            <tr><td><code>set_retain(on: bool)</code></td><td>Retain the clip so it can rewind and replay (<code>false</code> = streaming, the default). Ignored while the ring holds entries, so set it before the first <code>append</code>.</td></tr>
            <tr><td><code>set_ride(on: bool)</code></td><td>Make the clip's motion wait for native motion under <A href="/library/options#set-movement-riding">movement riding</A> (<code>false</code> = the box's clock, the default). Changeable mid-playback. With rendering on and a profile armed, it applies to wheel and pan only.</td></tr>
            <tr><td><code>finalize()</code></td><td>Close a retained clip: fix its end so it can replay and loop. It takes no more appends until <code>clear</code>.</td></tr>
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
            <tr><td><code>bind(trigger: <A href="/library/types/structs#clip-trigger">ClipTrigger</A>)</code></td><td>Add or overwrite a <A href="/library/clip#input-triggers">control trigger</A>: a native control, an output the game sets or a bus event drives an action on the box, no host round-trip.</td></tr>
            <tr><td><code>unbind(on: impl Into&lt;<A href="/library/types/enums#clip-source">ClipSource</A>&gt;, edge: <A href="/library/types/enums#edge">Edge</A>)</code></td><td>Remove the control triggers on that source and edge, whatever their level.</td></tr>
            <tr><td><code>unbind_past(on, edge, level: i32)</code></td><td>Remove the control trigger on that source and edge whose level has the sign of <code>level</code>.</td></tr>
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
              <tr><td><code>start()</code></td><td>Rewind to the clip start and play (resume from a pause). Does nothing while the clip plays, with the ring empty, or after a fault.</td></tr>
              <tr><td><code>stop()</code></td><td>Stop, end the clip lock, and let go of each control the clip changed. A streaming clip flushes; a retained clip rewinds and is kept.</td></tr>
              <tr><td><code>pause()</code> / <code>resume()</code></td><td>Halt mid-clip keeping the cursor, held input, pad values and outputs / continue from the paused cursor.</td></tr>
              <tr><td><code>restart()</code></td><td>Force a rewind and play, even mid-playback.</td></tr>
              <tr><td><code>toggle()</code></td><td>Play if idle/paused, stop if playing.</td></tr>
              <tr><td><code>clear()</code></td><td>Discard the loaded clip, free the ring, clear a fault, and undo <code>finalize</code>. The settings and triggers stay.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">AFTER A CLIP STOPS OR ENDS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Control the clip changed</th><th>Goes back to</th></tr>
            </thead>
            <tbody>
              <tr><td>usage</td><td>its last live <A href="/library/inject#inject"><code>inject</code></A>, or its native state without one</td></tr>
              <tr><td>pad value</td><td>its last live <A href="/library/move">move</A>, or <code>0</code> without one</td></tr>
              <tr><td>output</td><td>its last live <A href="/library/output"><code>output</code></A>, or what the game writes without one</td></tr>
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
              <tr><td><code>loop</code></td><td>not available</td><td>available once <code>finalize</code>d</td></tr>
              <tr><td><code>stop</code></td><td>flushes the buffer</td><td>rewinds and keeps the clip</td></tr>
              <tr><td>After the last entry</td><td>stays <code>Playing</code>, waiting for more, until <code>stop</code></td><td>returns to <code>Idle</code> once <code>finalize</code>d, unless looping</td></tr>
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
        <div class="api-response-label">WAITING FOR THE END</div>
        <p>
          There is no wait call, so poll{' '}
          <A href="/library/requests#clip-status"><code>query_status</code></A>. A query sent after{' '}
          <code>start</code> finds the clip playing, so <code>Idle</code> then means it has ended.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Clip</th><th>Played out when</th></tr>
            </thead>
            <tbody>
              <tr><td>streaming</td><td><code>total</code> reads <code>0</code>: the last entry has started. A trailing <code>gap</code> still has its frames to run.</td></tr>
              <tr><td>retained, <code>finalize</code>d</td><td><code>state</code> reads <code>Idle</code></td></tr>
              <tr><td>looping</td><td>never: <code>stop</code> it</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// Streaming: preload, play with auto-lock, top up while there's room, stop once played out.
use medius::{Blanket, ClipState};
use std::time::Duration;

let handle = device.clip();              // device: an open Device
handle.clear()?;
handle.set_autolock(&[Blanket::Aim])?;   // lock only X and Y while playing
handle.append(&chunks[0])?;              // preload (chunks: a Vec<ClipBuilder>)
handle.start()?;

let mut next = 1;
loop {
    let s = handle.query_status()?;
    if s.state != ClipState::Playing { break; }        // stopped, paused or faulted
    if next < chunks.len() {
        if s.free as usize >= chunks[next].byte_len() {
            handle.append(&chunks[next])?;             // stream more while there's room
            next += 1;
        }
    } else if s.total == 0 {
        break;                                         // every entry has played
    }
    std::thread::sleep(Duration::from_millis(5));
}
handle.stop()?;                          // ends the auto-lock and lets go of what the clip held`}</code></pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// Retained: play once, wait for the end, play again.
use medius::ClipState;
use std::time::Duration;

let handle = device.clip();
handle.clear()?;
handle.set_retain(true)?;                // before the first append
handle.append(&clip)?;
handle.finalize()?;

for _ in 0..2 {
    handle.start()?;
    while handle.query_status()?.state == ClipState::Playing {
        std::thread::sleep(Duration::from_millis(5));
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="triggers" title="Triggers" caption="Run a clip action on a control, a bus event or a packet">
        <p>
          A trigger runs one{' '}
          <A href="/library/types/enums#clip-action"><code>ClipAction</code></A> on the box, with no
          host round-trip.
        </p>
        <pre class="diagram">{`  a native control, the           a packet at a traffic surface
  game's output, or               HidIn, HidOut, VendorInterrupt,
  a bus event                     VendorBulk, Control, Emit
        |                               |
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
              <tr><td>Fires on</td><td>a usage's edge, a value going past a level, or a bus event. <code>Usage::new(class, 0xFFFF)</code> is any usage of its class.</td><td>a packet on a traffic surface, by a masked head compare</td></tr>
              <tr><td>Key</td><td>source, edge and the level's sign</td><td>class, id, direction, match and mask</td></tr>
              <tr><td>Box capacity</td><td>32 (<code>CLIP_TRIG_MAX</code>)</td><td>8, with 112 match bytes between them</td></tr>
              <tr><td><code>.consume()</code></td><td>hides the control from its receiver: the PC for input, the real device for an output or a light</td><td>drops every packet the trigger matches as the top-ranked trigger. Needs the imperfect-clone opt-in.</td></tr>
              <tr><td>Calls</td><td><code>bind</code>, <code>unbind</code>, <code>unbind_past</code></td><td><code>bind_packet</code>, <code>unbind_packet</code></td></tr>
              <tr><td>Reads back in</td><td><A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A></td><td><A href="/library/requests#clip-config"><code>query_config</code></A>, each with its <code>hits</code></td></tr>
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
                <tr><th>Source</th><th><code>Edge::Press</code></th><th><code>Edge::Release</code></th><th><code>.past(level)</code></th></tr>
              </thead>
              <tbody>
                <tr><td>any <A href="/library/types/structs#usage"><code>Usage</code></A>, a keyboard light included</td><td>pressed, lit</td><td>released, dark</td><td>refused</td></tr>
                <tr><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A>, <A href="/library/types/enums#pad-motion"><code>PadMotion</code></A>, <A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A></td><td>the native value goes past the level</td><td>it comes back</td><td>needed</td></tr>
                <tr><td><A href="/library/types/enums#pad-output"><code>PadOutput</code></A></td><td>what the game writes goes past the level</td><td>it comes back</td><td>needed</td></tr>
                <tr><td><A href="/library/types/enums#axis"><code>Axis</code></A></td><td>a native report moves that many counts or more, in the level's direction</td><td>refused</td><td>needed</td></tr>
                <tr><td><A href="/library/types/enums#bus-event-kind"><code>BusEventKind</code></A></td><td>the event</td><td>the event</td><td>refused</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A trigger bound while its control is already down, or past the level, fires the next time the
            control goes down or past.
          </p>
          <div class="api-response-label">LEVEL</div>
          <p>The sign picks the side, so a level of <code>0</code> is refused.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Call</th><th>Past</th><th>Back</th></tr>
              </thead>
              <tbody>
                <tr><td><code>.past(16000)</code></td><td><code>16000</code> and up</td><td>under <code>15000</code>, 15/16 of the level</td></tr>
                <tr><td><code>.past(-16000)</code></td><td><code>-16000</code> and down</td><td>above <code>-15000</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">PAD OUTPUTS</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Output</th><th>Value compared with the level</th></tr>
              </thead>
              <tbody>
                <tr><td>motor</td><td>its level</td></tr>
                <tr><td>haptic actuator</td><td>the loudest audio sample</td></tr>
                <tr><td>trigger effect</td><td>its strength</td></tr>
                <tr><td>colour light</td><td>the brightest of red, green and blue</td></tr>
                <tr><td>player lights</td><td>the mask</td></tr>
                <tr><td>mute light</td><td>the mode</td></tr>
                <tr><td>guide light</td><td>the brightness</td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">CONSUME</div>
          <p>
            <code>.consume()</code> acts on an <code>Edge::Press</code> trigger alone, and is refused on a bus
            event. A usage with either edge already locked is left to that lock.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Source</th><th>Hidden from</th><th>Until</th></tr>
              </thead>
              <tbody>
                <tr><td>button, key, media, pad button, finger</td><td>the PC</td><td>it's released</td></tr>
                <tr><td>keyboard light</td><td>the real keyboard, which keeps it dark</td><td>the PC turns it off</td></tr>
                <tr><td><code>PadAxis</code>, <code>PadMotion</code>, <code>PadTouchAxis</code></td><td>the PC</td><td>it comes back from the level</td></tr>
                <tr><td><code>PadOutput</code></td><td>the real pad, which gets <code>0</code> or off</td><td>it comes back from the level</td></tr>
                <tr><td><code>Axis</code></td><td>the PC, on that axis</td><td>a native report that doesn't reach the level</td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">REPEATS AND RANK</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Case</th><th>Runs</th></tr>
              </thead>
              <tbody>
                <tr><td>an <code>Axis</code> trigger with <code>.once_per_run()</code></td><td>once for native reports in a row that reach the level. Only an <code>Axis</code> takes it.</td></tr>
                <tr><td>an <code>Axis</code> trigger without it</td><td>on every native report that reaches the level</td></tr>
                <tr><td><code>Edge::Both</code></td><td>on each edge. Only a usage takes it.</td></tr>
                <tr><td>several triggers on one usage's edge</td><td>one of them: an exact id over <code>0xFFFF</code>, then an exact edge over <code>Both</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">COMBINATIONS</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Goal</th><th>Bind</th></tr>
              </thead>
              <tbody>
                <tr><td>Hold to play</td><td><code>F1 Press -&gt; Start</code> and <code>F1 Release -&gt; Stop</code></td></tr>
                <tr><td>Toggle play/stop on one key</td><td><code>Side1 Press -&gt; Toggle</code></td></tr>
                <tr><td>Separate play and stop keys</td><td><code>F1 Press -&gt; Start</code> and <code>F2 Press -&gt; Stop</code></td></tr>
                <tr><td>Pause, then resume</td><td><code>F3 Press -&gt; Pause</code> and <code>F4 Press -&gt; Resume</code></td></tr>
                <tr><td>Play while a trigger is pulled</td><td><code>RightTrigger Press past 30000 -&gt; Start</code> and <code>RightTrigger Release past 30000 -&gt; Stop</code></td></tr>
                <tr><td>Play when the game rumbles the pad</td><td><code>MotorLow Press past 1 -&gt; Start</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">REFUSED</div>
          <p>
            <code>bind</code> returns{' '}
            <A href="/library/types/errors#errors"><code>Error::ClipTrigger</code></A> for anything the
            tables refuse, or <code>Error::UnknownId</code> for a usage no device has, before anything is
            sent. The box drops a new trigger past 32 with no reply, so compare{' '}
            <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A> with what
            was bound.
          </p>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-rust">{`use medius::{Axis, BusEventKind, Button, ClipAction, ClipTrigger, Edge, Key, PadAxis};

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

// Or a trigger pulled past 30000 of 65535, the wheel turned up, or the PC waking up:
clip.bind(ClipTrigger::new(PadAxis::RightTrigger, Edge::Press, ClipAction::Start).past(30000))?;
clip.bind(ClipTrigger::new(Axis::Wheel, Edge::Press, ClipAction::Toggle).past(1).once_per_run())?;
clip.bind(ClipTrigger::new(BusEventKind::Resume, Edge::Press, ClipAction::Restart))?;

// Take one off again:
clip.unbind(PadAxis::RightTrigger, Edge::Press)?;`}</code></pre>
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
                <tr><td>action</td><td>the engine verb to run, on the frame clock's next tick: within one frame of the matching packet</td></tr>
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
