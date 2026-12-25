import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Move: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> drives every motion. The rest
          wrap it. Each call queues one{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>{' '}
          <A href="/native/commands/move#move"><code>MOVE</code></A> frame.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Drive a...</th><th>Follows the <A href="/library/options">options</A></th><th>Next report</th></tr></thead>
            <tbody>
              <tr><td>cursor</td><td><A href="/library/move#move-rel"><code>move_rel</code></A></td><td><A href="/library/move#move-rel-now"><code>move_rel_now</code></A></td></tr>
              <tr><td>wheel</td><td><A href="/library/move#wheel"><code>wheel</code></A></td><td><A href="/library/move#wheel-now"><code>wheel_now</code></A></td></tr>
              <tr><td>pan</td><td><A href="/library/move#pan"><code>pan</code></A></td><td><A href="/library/move#pan-now"><code>pan_now</code></A></td></tr>
              <tr><td>stick</td><td><A href="/library/move#move-stick"><code>move_stick</code></A></td><td><A href="/library/move#move-stick-now"><code>move_stick_now</code></A></td></tr>
              <tr><td>trigger</td><td><A href="/library/move#move-trigger"><code>move_trigger</code></A></td><td><A href="/library/move#move-trigger-now"><code>move_trigger_now</code></A></td></tr>
              <tr><td>gyro</td><td><A href="/library/move#move-gyro"><code>move_gyro</code></A></td><td><A href="/library/move#move-gyro-now"><code>move_gyro_now</code></A></td></tr>
              <tr><td>accelerometer</td><td><A href="/library/move#move-accel"><code>move_accel</code></A></td><td><A href="/library/move#move-accel-now"><code>move_accel_now</code></A></td></tr>
              <tr><td>finger</td><td><A href="/library/move#move-finger"><code>move_finger</code></A></td><td><A href="/library/move#move-finger-now"><code>move_finger_now</code></A></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The right-hand calls emit the whole delta or value on the next report, whatever{' '}
          <A href="/library/options#set-movement-riding">movement riding</A>,{' '}
          <A href="/library/options#set-spread">spreading</A> and{' '}
          <A href="/library/options#set-render">rendering</A> are set to.{' '}
          <A href="/library/move#flush-motion"><code>flush_motion</code></A> and{' '}
          <A href="/library/move#discard-motion"><code>discard_motion</code></A> act on mouse motion
          still held from earlier moves.
        </p>
        <p>
          Every move but a finger's adds to native input. A <A href="/library/lock#lock"><code>lock</code></A> on the control
          makes the injected value the whole value.
        </p>
      </PageHeader>

      <DocSection id="move" title="move_axis" caption="Any motion, with its timing">
        <pre class="api-signature">fn move_axis(&self, motion: Motion, timing: MoveTiming, pending: PendingMotion) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>motion</code></td><td><A href="/library/types/enums#motion"><code>Motion</code></A></td><td>Axis and delta: <code>Cursor {'{'} dx, dy {'}'}</code>, <code>Wheel(dz)</code>, or <code>Pan(dz)</code>. A controller's <code>Stick</code>, <code>Trigger</code>, <code>Gyro</code>, <code>Accel</code> or <code>Finger</code>, with its value.</td></tr>
              <tr><td><code>timing</code></td><td><A href="/library/types/enums#move-timing"><code>MoveTiming</code></A></td><td>Ride native motion, or emit on the next report.</td></tr>
              <tr><td><code>pending</code></td><td><A href="/library/types/enums#pending-motion"><code>PendingMotion</code></A></td><td>Keep, flush or discard mouse motion already held for a ride.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Backs <A href="/native/commands/move#move"><code>MOVE</code></A>, whose{' '}
          <A href="/native/commands/move#flags">flags byte</A> holds the last two parameters. With{' '}
          <A href="/library/options#set-movement-riding">movement riding</A> off, a motion sent with{' '}
          <code>Now</code>, <code>Flush</code> or <code>Discard</code> still skips spreading and rendering.{' '}
          <code>Flush</code> and <code>Discard</code> then act on what those two hold of earlier moves.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Motion, MoveTiming, PendingMotion};

device.move_axis(Motion::Cursor { dx: 20, dy: 20 }, MoveTiming::Ride, PendingMotion::Keep)?;
device.move_axis(Motion::Wheel(1), MoveTiming::Ride, PendingMotion::Keep)?;
// Send this one now, and the held motion with it.
device.move_axis(Motion::Cursor { dx: 5, dy: 0 }, MoveTiming::Now, PendingMotion::Flush)?;`}</code></pre>
      </DocSection>

      <DocSection id="move-rel" title="move_rel" caption="Relative cursor motion">
        <pre class="api-signature">fn move_rel(&self, dx: i16, dy: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Cursor</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>dx</code></td><td><code>i16</code></td><td>Horizontal offset in mouse counts. Positive right, negative left.</td></tr>
              <tr><td><code>dy</code></td><td><code>i16</code></td><td>Vertical offset in mouse counts. Positive down, negative up.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>dx</code> and <code>dy</code> span the full <code>i16</code> range
          (<code>-32768 to 32767</code>). The OS pointer speed and acceleration curve scale counts to
          pixels.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_rel(20, 20)?;  // right and down
device.move_rel(-40, 0)?;  // left
device.move_rel(0, -10)?;  // up`}</code></pre>
      </DocSection>

      <DocSection id="wheel" title="wheel" caption="Wheel scroll">
        <pre class="api-signature">fn wheel(&self, delta: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          A wrapper over <A href="/library/move#move"><code>move_axis</code></A> with{' '}
          <code>Motion::Wheel</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>delta</code></td><td><code>i16</code></td><td>Scroll steps. Positive up, negative down.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>delta</code> spans the full <code>i16</code> range (<code>-32768 to 32767</code>). It
          feeds the same <A href="/native/injection#state">accumulator</A> as cursor motion, which
          paces large values across reports.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.wheel(3)?;   // up three notches
device.wheel(-1)?;  // down one notch`}</code></pre>
      </DocSection>

      <DocSection id="pan" title="pan" caption="AC Pan (horizontal scroll)">
        <pre class="api-signature">fn pan(&self, delta: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Pan</code>, a full
          peer of <A href="/library/move#wheel"><code>wheel</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>delta</code></td><td><code>i16</code></td><td>Pan steps (horizontal scroll). Positive right, negative left.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>delta</code> spans the full <code>i16</code> range (<code>-32768 to 32767</code>). It
          feeds the same <A href="/native/injection#state">accumulator</A> as the wheel, which paces
          large values across reports. It works only on a real device whose descriptor declares AC Pan
          (check <A href="/library/requests#caps"><code>caps</code></A>).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.pan(3)?;   // pan right
device.pan(-1)?;  // pan left`}</code></pre>
      </DocSection>

      <DocSection id="move-stick" title="move_stick" caption="Stick position">
        <pre class="api-signature">fn move_stick(&self, stick: PadStick, x: i32, y: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Stick</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>stick</code></td><td><A href="/library/types/enums#pad-stick"><code>PadStick</code></A></td><td>The left or right stick.</td></tr>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Added to the native X. The full stick is -32768 to 32767, positive right.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Added to the native Y. Positive down.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The sum is clamped to the full stick. It holds until the next <code>move_stick</code>, and
          <code>0, 0</code> gives the stick back.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadStick;

device.move_stick(PadStick::Right, 12000, -4000)?;  // right and up of native
device.move_stick(PadStick::Right, 0, 0)?;          // native again`}</code></pre>
      </DocSection>

      <DocSection id="move-trigger" title="move_trigger" caption="Trigger pull">
        <pre class="api-signature">fn move_trigger(&self, trigger: PadTrigger, value: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Trigger</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>trigger</code></td><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td>The left or right trigger.</td></tr>
              <tr><td><code>value</code></td><td><code>i32</code></td><td>Added to the native pull. The full trigger is 0 to 65535, positive pulled further.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The sum is clamped to the full trigger. It holds until the next <code>move_trigger</code>, and
          <code>0</code> gives the trigger back.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadTrigger;

device.move_trigger(PadTrigger::Right, 65535)?;  // fully pulled
device.move_trigger(PadTrigger::Right, 0)?;      // native again`}</code></pre>
      </DocSection>

      <DocSection id="move-gyro" title="move_gyro" caption="Rate of turn">
        <pre class="api-signature">fn move_gyro(&self, x: i32, y: i32, z: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Gyro</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Pitch, in thousandths of a degree a second. Positive raises the far edge.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Yaw. Positive turns left.</td></tr>
              <tr><td><code>z</code></td><td><code>i32</code></td><td>Roll. Positive raises the right side.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The rates are added to the native ones and hold until the next <code>move_gyro</code>.{' '}
          <code>0, 0, 0</code> gives the gyro back.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_gyro(0, 30_000, 0)?;  // turns left at 30 degrees a second
device.move_gyro(0, 0, 0)?;       // native again`}</code></pre>
      </DocSection>

      <DocSection id="move-accel" title="move_accel" caption="Acceleration">
        <pre class="api-signature">fn move_accel(&self, x: i32, y: i32, z: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Accel</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Millionths of g. Positive right.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Positive up.</td></tr>
              <tr><td><code>z</code></td><td><code>i32</code></td><td>Positive towards the user.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Added and held as <A href="/library/move#move-gyro"><code>move_gyro</code></A> is. The native
          reading includes gravity: about 1000000 on Y with the controller flat.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_accel(500_000, 0, 0)?;  // 0.5 g to the right
device.move_accel(0, 0, 0)?;        // native again`}</code></pre>
      </DocSection>

      <DocSection id="move-finger" title="move_finger" caption="Finger position on the touchpad">
        <pre class="api-signature">fn move_finger(&self, finger: PadTouch, x: u16, y: u16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/move#move"><code>move_axis</code></A> with <code>Motion::Finger</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>finger</code></td><td><A href="/library/types/enums#pad-touch"><code>PadTouch</code></A></td><td>The first or second finger.</td></tr>
              <tr><td><code>x</code></td><td><code>u16</code></td><td>0 at the left edge, 65535 at the right.</td></tr>
              <tr><td><code>y</code></td><td><code>u16</code></td><td>0 at the top edge, 65535 at the bottom.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/inject#press"><code>press</code></A> puts the finger down at that point, or at the
          touchpad's centre if no call has set one. A call while it's down slides it there.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadTouch;

device.move_finger(PadTouch::First, 30000, 20000)?;  // where it lands
device.press(PadTouch::First)?;
device.move_finger(PadTouch::First, 40000, 20000)?;  // slides right
device.release(PadTouch::First)?;`}</code></pre>
      </DocSection>

      <DocSection id="move-rel-now" title="move_rel_now" caption="Cursor motion that bypasses riding">
        <pre class="api-signature">fn move_rel_now(&self, dx: i16, dy: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>dx</code></td><td><code>i16</code></td><td>Horizontal offset in mouse counts. Positive right, negative left.</td></tr>
              <tr><td><code>dy</code></td><td><code>i16</code></td><td>Vertical offset in mouse counts. Positive down, negative up.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-rel"><code>move_rel</code></A> with{' '}
          <code>MoveTiming::Now</code>: the delta is emitted on the box's next mouse report instead of
          riding native motion, and held motion stays held.
        </p>
        <p>
          The box emits a report for the delta on the first poll that no native report can be ready
          for. If a native report reaches the box first, that report carries the delta. But if it
          already carries injected motion and the real device leaves polls free, the delta takes a
          separate poll.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use std::time::Duration;

device.set_movement_riding(Some(Duration::from_millis(20)))?;
device.move_rel(100, 0)?;      // rides native motion, dropped without it
device.move_rel_now(100, 0)?;  // emits either way`}</code></pre>
      </DocSection>

      <DocSection id="wheel-now" title="wheel_now" caption="Scroll that bypasses riding">
        <pre class="api-signature">fn wheel_now(&self, delta: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>delta</code></td><td><code>i16</code></td><td>Scroll steps. Positive scrolls up, negative scrolls down.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#wheel"><code>wheel</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.wheel_now(-1)?;  // one notch down, on the next report`}</code></pre>
      </DocSection>

      <DocSection id="pan-now" title="pan_now" caption="Pan that bypasses riding">
        <pre class="api-signature">fn pan_now(&self, delta: i16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>delta</code></td><td><code>i16</code></td><td>Pan steps (horizontal scroll). Positive pans right, negative pans left.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#pan"><code>pan</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.pan_now(-1)?;  // one step left, on the next report`}</code></pre>
      </DocSection>

      <DocSection id="move-stick-now" title="move_stick_now" caption="Stick position that bypasses spreading">
        <pre class="api-signature">fn move_stick_now(&self, stick: PadStick, x: i32, y: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>stick</code></td><td><A href="/library/types/enums#pad-stick"><code>PadStick</code></A></td><td>The left or right stick.</td></tr>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Added to the native X. Positive right, negative left.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Added to the native Y. Positive down, negative up.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-stick"><code>move_stick</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadStick;

device.move_stick_now(PadStick::Left, 0, -65535)?;  // fully up, on the next report`}</code></pre>
      </DocSection>

      <DocSection id="move-trigger-now" title="move_trigger_now" caption="Trigger pull that bypasses spreading">
        <pre class="api-signature">fn move_trigger_now(&self, trigger: PadTrigger, value: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>trigger</code></td><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td>The left or right trigger.</td></tr>
              <tr><td><code>value</code></td><td><code>i32</code></td><td>Added to the native pull. Positive pulled further.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-trigger"><code>move_trigger</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadTrigger;

device.move_trigger_now(PadTrigger::Right, 65535)?;  // fully pulled, on the next report`}</code></pre>
      </DocSection>

      <DocSection id="move-gyro-now" title="move_gyro_now" caption="Rate of turn that bypasses spreading">
        <pre class="api-signature">fn move_gyro_now(&self, x: i32, y: i32, z: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Pitch, in thousandths of a degree a second. Positive raises the far edge.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Yaw. Positive turns left.</td></tr>
              <tr><td><code>z</code></td><td><code>i32</code></td><td>Roll. Positive raises the right side.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-gyro"><code>move_gyro</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_gyro_now(0, 30_000, 0)?;  // turns left at 30 degrees a second, from the next report`}</code></pre>
      </DocSection>

      <DocSection id="move-accel-now" title="move_accel_now" caption="Acceleration that bypasses spreading">
        <pre class="api-signature">fn move_accel_now(&self, x: i32, y: i32, z: i32) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>x</code></td><td><code>i32</code></td><td>Millionths of g. Positive right.</td></tr>
              <tr><td><code>y</code></td><td><code>i32</code></td><td>Positive up.</td></tr>
              <tr><td><code>z</code></td><td><code>i32</code></td><td>Positive towards the user.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-accel"><code>move_accel</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_accel_now(500_000, 0, 0)?;  // 0.5 g to the right, on the next report`}</code></pre>
      </DocSection>

      <DocSection id="move-finger-now" title="move_finger_now" caption="Finger position that bypasses spreading">
        <pre class="api-signature">fn move_finger_now(&self, finger: PadTouch, x: u16, y: u16) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>finger</code></td><td><A href="/library/types/enums#pad-touch"><code>PadTouch</code></A></td><td>The first or second finger.</td></tr>
              <tr><td><code>x</code></td><td><code>u16</code></td><td>0 at the left edge, 65535 at the right.</td></tr>
              <tr><td><code>y</code></td><td><code>u16</code></td><td>0 at the top edge, 65535 at the bottom.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/move#move-finger"><code>move_finger</code></A> with <code>MoveTiming::Now</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadTouch;

device.move_finger_now(PadTouch::First, 40000, 20000)?;  // there on the next report`}</code></pre>
      </DocSection>

      <DocSection id="flush-motion" title="flush_motion" caption="Emit what riding holds">
        <pre class="api-signature">fn flush_motion(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Accumulator</th><th>After flush</th></tr></thead>
            <tbody>
              <tr><td>Riding</td><td>Emptied into the immediate accumulator, regardless of the ride window. Emits no motion itself.</td></tr>
              <tr><td>Immediate</td><td>Gains that amount, emitted on the box's next mouse report.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`for _ in 0..10 {
    device.move_rel(4, 0)?;   // accumulates, waiting for native motion
}
device.flush_motion()?;       // 40 counts, now`}</code></pre>
      </DocSection>

      <DocSection id="discard-motion" title="discard_motion" caption="Drop what riding holds">
        <pre class="api-signature">fn discard_motion(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>State</th><th>After discard</th></tr></thead>
            <tbody>
              <tr><td>Riding accumulator</td><td>Zeroed; never reaches the game PC.</td></tr>
              <tr><td>Immediate accumulator</td><td>Untouched, so a move sent with <code>MoveTiming::Now</code> is still emitted.</td></tr>
              <tr><td><A href="/native/commands/lock#bearing">Bearing</A></td><td>Cleared on the mouse axes, so every <code>With</code> / <code>Against</code> scale on one stops applying until the box injects again.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Unlike <A href="/library/admin#reset"><code>reset</code></A>, no held usage or lock is released.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_rel(400, 0)?;   // queued
device.discard_motion()?;   // it never reaches the game PC`}</code></pre>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Motion stays synchronous">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> keeps every motion verb
          synchronous: no <code>.await</code>, same signatures.{' '}
          <a href="https://docs.rs/futures/latest/futures/executor/fn.block_on.html" target="_blank" rel="noreferrer"><code>block_on</code></a>{' '}
          is only for async queries.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let dev = Device::find()?.into_async();
dev.move_rel(40, 0)?;  // no .await
dev.wheel(1)?;`}</code></pre>
      </DocSection>
    </>
  );
};

export default Move;
