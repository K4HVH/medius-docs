import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Transform: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A transform gives one control of the device to another: a side button to a key, a stick to the
          D-pad, a trigger to a motor. It needs no{' '}
          <A href="/library/options#allow-imperfect-clones">imperfect-clone opt-in</A>, and it's session
          state on the same lifecycle as a <A href="/library/lock"><code>lock</code></A>.
        </p>
        <pre class="diagram">{`  native report                                                            the PC

  every control --> lock / scale --> [ transforms ] --> + injection --> emitted report

                     remap   Side1 --> Key A        Side1 reads as up
                     copy    right trigger --> motor     the trigger stays
                     swap    X <-> Y`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>To...</th><th>Call</th></tr></thead>
            <tbody>
              <tr><td>remap, copy or swap with no level or amount</td><td><A href="/library/transform#helpers"><code>transform_remap</code></A>, <A href="/library/transform#helpers"><code>transform_copy</code></A>, <A href="/library/transform#helpers"><code>transform_swap</code></A></td></tr>
              <tr><td>remap, copy or swap past a level, or by an amount</td><td><A href="/library/transform#transform"><code>transform</code></A></td></tr>
              <tr><td>weigh or invert one control</td><td><A href="/library/lock#scale"><code>scale</code></A></td></tr>
              <tr><td>remove one or all</td><td><A href="/library/transform#untransform"><code>untransform</code></A>, <A href="/library/transform#untransform"><code>clear_transforms</code></A></td></tr>
              <tr><td>read what the box holds</td><td><A href="/library/transform#query-transforms"><code>query_transforms</code></A></td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="transform" title="transform" caption="One control given to another">
        <pre class="api-signature">fn transform(&self, t: &Transform) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>t</code></td><td><code>&<A href="/library/types/structs#transform">Transform</A></code></td><td>The <A href="/library/types/enums#transform-op">operation</A>, the source and destination <A href="/library/types/enums#lock-target">controls</A>, and the level or amount the <A href="/library/transform#pairs">pair</A> needs.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A transform with the same <A href="/library/types/structs#transform-key">key</A> as an earlier
          one replaces it. Every transform reads the native value after{' '}
          <A href="/library/lock"><code>lock</code></A>, so their order doesn't matter.
        </p>
        <div class="api-response-label">REFUSALS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Transform</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td>a <A href="/library/types/structs#usage"><code>Usage</code></A> no device has, such as key <code>0x00</code></td><td><A href="/library/types/errors#errors"><code>Error::UnknownId</code></A></td></tr>
              <tr><td>one control as both ends, a swap of two <A href="/library/transform#kinds">kinds</A>, or a control no transform takes</td><td><A href="/library/types/errors#errors"><code>Error::TransformOpFields</code></A></td></tr>
              <tr><td>a pair that needs a level or an amount and has none, or a pair given one it doesn't take</td><td><A href="/library/types/errors#errors"><code>Error::TransformValue</code></A></td></tr>
              <tr><td>a new one past <code>Transforms::CAPACITY</code> (32)</td><td><A href="/library/types/errors#errors"><code>Error::TransformTableFull</code></A></td></tr>
              <tr><td>a control the clone lacks</td><td><code>Ok</code>, but the box drops it, so it's absent from <A href="/library/transform#query-transforms"><code>query_transforms</code></A>. A key needs any keyboard, and a media usage any Consumer collection.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Device, PadAxis, PadMotor, Transform};

let device = Device::find()?;
device.transform(&Transform::swap(Axis::X, Axis::Y))?;                            // X and Y exchanged
device.transform(&Transform::remap(Axis::Wheel, Axis::Y).scaled(-20.0))?;         // a notch up moves 20 counts up
device.transform(&Transform::copy(PadAxis::RightTrigger, PadMotor::Low))?;        // the pull also drives the low motor`}</code></pre>
      </DocSection>

      <DocSection id="kinds" title="Kinds of control" caption="Switch, motion or value">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Kind</th><th>Controls</th><th>Number</th></tr></thead>
            <tbody>
              <tr><td>switch</td><td><A href="/library/types/structs#button"><code>Button</code></A>, <A href="/library/types/structs#key"><code>Key</code></A>, <A href="/library/types/structs#media-key"><code>MediaKey</code></A>, <A href="/library/types/enums#pad-button"><code>PadButton</code></A>, <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A>, <A href="/library/types/enums#key-light"><code>KeyLight</code></A></td><td>down or up, lit or dark</td></tr>
              <tr><td>motion</td><td><A href="/library/types/enums#axis"><code>Axis</code></A></td><td>counts in one native report</td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A>, <A href="/library/types/enums#pad-motion"><code>PadMotion</code></A>, <A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A>, <A href="/library/types/enums#pad-motor"><code>PadMotor</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight::Mute</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight::Guide</code></A></td><td>the control's value</td></tr>
              <tr><td>none (refused)</td><td><A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight::Colour</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight::Player</code></A></td><td>audio, or more than one number</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pairs" title="Pairs" caption="Result by source and destination kind">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Source</th><th>To a switch</th><th>To a value</th><th>To motion</th></tr></thead>
            <tbody>
              <tr><td>switch</td><td>down while the source is</td><td><code>amount</code> while the source is down</td><td><code>amount</code> counts a second while the source is down</td></tr>
              <tr><td>value</td><td>down while the source is past <code>level</code></td><td>source × factor</td><td>source × factor, in counts a second</td></tr>
              <tr><td>motion</td><td>one press for each <code>level</code> counts</td><td><A href="/native/commands/transform#pairs">counts a second</A> × factor</td><td>source × factor</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          What every transform gives a control is added to its native value. A switch is down if the native
          control or any transform holds it.
        </p>
        <div class="api-response-label">LEVEL AND AMOUNT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Set with</th><th>On</th><th>Rule</th></tr></thead>
            <tbody>
              <tr><td><code>past(level)</code></td><td>value to switch</td><td><code>16000</code> means <code>16000</code> and up, and <code>-16000</code> means <code>-16000</code> and down. The switch comes up once the value is under 15/16 of the level.</td></tr>
              <tr><td><code>past(level)</code></td><td>motion to switch</td><td>Counts in the level's direction add up, and counts the other way are taken off, down to 0. Up to 32 presses can wait to be emitted.</td></tr>
              <tr><td><code>past(level)</code></td><td>a remap</td><td>The remap takes only the level's side of the source, so four of them turn a stick into a D-pad.</td></tr>
              <tr><td><code>amount(n)</code></td><td>switch to value or motion</td><td>The destination's value, or its speed in counts a second. It has no default.</td></tr>
              <tr><td><code>scaled(factor)</code></td><td>value or motion to value or motion</td><td>Multiplies the raw numbers by <code>factor</code>, 1 unless set. At 1, a stick at <code>32767</code> pulls a trigger halfway. <code>scaled(0.5)</code> halves and <code>scaled(-1.0)</code> reverses. <code>amount(n)</code> sets the same factor in 65536ths. A swap uses it both ways.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Key, PadAxis, PadButton, PadMotion, Transform};

// The left stick as a D-pad.
device.transform(&Transform::remap(PadAxis::LeftX, PadButton::DpadLeft).past(-16000))?;
device.transform(&Transform::remap(PadAxis::LeftX, PadButton::DpadRight).past(16000))?;
device.transform(&Transform::remap(PadAxis::LeftY, PadButton::DpadUp).past(-16000))?;
device.transform(&Transform::remap(PadAxis::LeftY, PadButton::DpadDown).past(16000))?;

// W pushes the left stick fully up.
device.transform(&Transform::remap(Key::W, PadAxis::LeftY).amount(-32768))?;
// Each notch up presses Page Up.
device.transform(&Transform::remap(Axis::Wheel, Key::PAGE_UP).past(1))?;
// Turning the pad at 30 degrees a second moves the cursor 600 counts a second.
device.transform(&Transform::copy(PadMotion::GyroY, Axis::X).scaled(-0.02))?;`}</code></pre>
      </DocSection>

      <DocSection id="helpers" title="transform_remap / transform_copy / transform_swap" caption="Transforms with no level or amount">
        <pre class="api-signature">fn transform_remap(&self, source: impl Into&lt;LockTarget&gt;, dest: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn transform_copy(&self, source: impl Into&lt;LockTarget&gt;, dest: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn transform_swap(&self, a: impl Into&lt;LockTarget&gt;, b: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Each sets the <A href="/library/types/structs#transform"><code>Transform</code></A> its matching
          constructor builds. A <A href="/library/transform#pairs">pair</A> that needs a level or an
          amount returns <A href="/library/types/errors#errors"><code>Error::TransformValue</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Button, Device, Key, PadAxis, PadButton, PadMotor};

let device = Device::find()?;
device.transform_remap(Button::SIDE1, Key::A)?;                       // side button types 'A'
device.transform_remap(PadButton::Back, PadButton::Start)?;           // Back presses Start
device.transform_copy(PadAxis::RightTrigger, PadMotor::Low)?;         // the trigger also drives the low motor
device.transform_swap(Axis::X, Axis::Y)?;                             // exchange the two axes
device.transform_swap(PadAxis::LeftTrigger, PadAxis::RightTrigger)?;  // exchange the triggers`}</code></pre>
      </DocSection>

      <DocSection id="untransform" title="untransform / clear_transforms" caption="Drop one entry or the whole table">
        <pre class="api-signature">fn untransform(&self, t: &Transform) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn clear_transforms(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Drops</th></tr></thead>
            <tbody>
              <tr><td><code>untransform</code>, no level in <code>t</code></td><td>Every transform with <code>t</code>'s source and destination, whatever its op.</td></tr>
              <tr><td><code>untransform</code>, a level in <code>t</code></td><td>Only the one whose level has the same sign.</td></tr>
              <tr><td><code>clear_transforms</code></td><td>The whole table.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{PadAxis, PadButton, Transform};

let left = Transform::remap(PadAxis::LeftX, PadButton::DpadLeft).past(-16000);
device.transform(&left)?;
device.untransform(&left)?;  // that side of the stick alone

device.untransform(&Transform::remap(PadAxis::LeftX, PadButton::DpadLeft))?;  // both sides
device.clear_transforms()?;                                                   // everything`}</code></pre>
      </DocSection>

      <DocSection id="query-transforms" title="query_transforms" caption="Active table">
        <pre class="api-signature">fn query_transforms(&self) -&gt; Result&lt;Transforms&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Returns a <A href="/library/types/structs#transforms"><code>Transforms</code></A>: what the
          box holds, and a full flag.{' '}
          <A href="/library/requests#health"><code>query_health</code></A> reports a non-empty table in
          its <A href="/library/types/structs#health"><code>transform_on</code></A> flag.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let table = device.query_transforms()?;
println!("{} transforms{}", table.entries.len(), if table.table_full { " (full)" } else { "" });
for t in &table.entries {
    println!("  {:?} {:?} -> {:?}, level {}, amount {}", t.op, t.source, t.dest, t.level, t.amount);
}`}</code></pre>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Transforms fire; query_transforms awaits">
        <p>
          Transforms carry no opt-in check, so <A href="/library/features/async"><code>AsyncDevice</code></A>{' '}
          keeps every setter synchronous. Only <code>query_transforms</code> is a future.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use futures::executor::block_on;
use medius::{AsyncDevice, Axis};

let device = AsyncDevice::open("/dev/ttyACM0")?;
device.transform_swap(Axis::X, Axis::Y)?;            // sync
let table = block_on(device.query_transforms())?;    // query awaits`}</code></pre>
      </DocSection>
    </>
  );
};

export default Transform;
