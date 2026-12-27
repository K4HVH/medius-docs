import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Transform: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A transform gives one control the clone declares to another. Unlike the{' '}
          <A href="/library/advanced/raw">advanced control layer</A>, it needs no{' '}
          <A href="/library/options#allow-imperfect-clones">imperfect-clone opt-in</A>.
        </p>
        <p>
          Transforms run before rendering, so <A href="/library/inject">injection</A>, riding and
          rendering act on the transformed value. They are session state on the same lifecycle as a{' '}
          <A href="/library/lock"><code>lock</code></A>.
        </p>
        <pre class="diagram">{`  native report --> lock --> [ transform ] --> render --> emit
                    weigh      remap   Side1 --> A            Side1 reads as up
                               copy    trigger --> motor      the trigger stays
                               swap    X <-> Y`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>To...</th><th>Call</th></tr></thead>
            <tbody>
              <tr><td>give a control to another</td><td><A href="/library/transform#helpers"><code>transform_remap</code></A></td></tr>
              <tr><td>give it and keep it too</td><td><A href="/library/transform#helpers"><code>transform_copy</code></A></td></tr>
              <tr><td>exchange two</td><td><A href="/library/transform#helpers"><code>transform_swap</code></A></td></tr>
              <tr><td>do any of these with a level or an amount</td><td><A href="/library/transform#transform"><code>transform</code></A></td></tr>
              <tr><td>weigh or invert a control in place</td><td><A href="/library/lock#scale"><code>scale</code></A></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          All are <A href="/native/injection#fire-and-forget">fire-and-forget</A>: one frame, no reply.{' '}
          <A href="/library/transform#query-transforms"><code>query_transforms</code></A> reads the
          active table.
        </p>
      </PageHeader>

      <DocSection id="transform" title="transform" caption="Install or overwrite one transform">
        <pre class="api-signature">fn transform(&self, t: &Transform) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>t</code></td><td><A href="/library/types/structs#transform"><code>&Transform</code></A></td><td>The <A href="/library/types/enums#transform-op">operation</A>, the source and destination <A href="/library/types/enums#lock-target">controls</A>, and the level or amount the <A href="/library/transform#pairs">pair</A> takes. If a level or amount is missing or unused, the call returns <A href="/library/types/errors#errors"><code>Error::TransformValue</code></A>. If one control is both ends, or the transform would set a <A href="/library/transform#kinds">haptic</A>, it returns <A href="/library/types/errors#errors"><code>Error::TransformOpFields</code></A>. Installing one past <code>Transforms::CAPACITY</code> (32) returns <code>Error::TransformTableFull</code>. A transform the box refuses is absent from <A href="/library/transform#query-transforms"><code>query_transforms</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Entries are keyed by <A href="/library/types/structs#transform-key">source, destination and the
          level's sign</A>, and setting an existing key overwrites that entry. Each reads the native value
          and adds to its destination, so their order doesn't matter.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Device, PadAxis, PadMotor, Transform};

let device = Device::find()?;
device.transform(&Transform::swap(Axis::X, Axis::Y))?;                      // X and Y exchanged
device.transform(&Transform::remap(Axis::Wheel, Axis::Y).scaled(-20.0))?;   // a notch up moves 20 counts up
device.transform(&Transform::copy(PadAxis::RightTrigger, PadMotor::Low))?;  // the pull also drives a motor`}</code></pre>
      </DocSection>

      <DocSection id="kinds" title="Kinds of control" caption="Switch, motion or value">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Kind</th><th>Control</th><th>Number</th></tr></thead>
            <tbody>
              <tr><td>switch</td><td><A href="/library/types/structs#usage"><code>Usage</code></A>: a button, key, media usage, finger or keyboard light</td><td>down or up, lit or dark</td></tr>
              <tr><td>motion</td><td><A href="/library/types/enums#axis"><code>Axis</code></A></td><td>counts in one native report</td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A></td><td>a stick axis <code class="nw">-32768</code> to <code class="nw">32767</code>, a trigger <code class="nw">0</code> to <code class="nw">65535</code></td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-motion"><code>PadMotion</code></A></td><td>thousandths of a degree a second, or millionths of g</td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A></td><td><code class="nw">-32768</code> to <code class="nw">32767</code> from the touchpad's centre</td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td>level, <code class="nw">0</code> to <code class="nw">65535</code></td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#lock-target"><code>LockTarget::PadEffect</code></A></td><td>strength, <code class="nw">0</code> to <code class="nw">8</code></td></tr>
              <tr><td>value</td><td><A href="/library/types/enums#pad-light"><code>PadLight</code></A></td><td>what <A href="/library/output#values"><code>output</code></A> sets; for <code>Colour</code>, its brightest part</td></tr>
              <tr><td>value, as a source only</td><td><A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A></td><td>the loudest audio sample, <code class="nw">0</code> to <code class="nw">32768</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pairs" title="Pairs" caption="Result by source and destination kind">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Source</th><th>To a switch</th><th>To a value</th><th>To motion</th></tr></thead>
            <tbody>
              <tr><td>switch</td><td>down while the source is</td><td><code>amount</code> while down</td><td><code>amount</code> counts a second while down</td></tr>
              <tr><td>value</td><td>down while past <code>level</code></td><td>source × factor</td><td>source × factor, in counts a second</td></tr>
              <tr><td>motion</td><td>one press for each <code>level</code> counts</td><td>counts a second × factor</td><td>source × factor</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LEVEL AND AMOUNT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>past(level)</code></td><td>The value past which the switch is down or, from a mouse axis, the counts for each press. Its sign picks the side: <code>-16000</code> is <code>-16000</code> and down, and a remap leaves the other side on the source.</td></tr>
              <tr><td><code>amount(n)</code></td><td>What a switch gives while it's down: the destination's value, or its speed.</td></tr>
              <tr><td><code>scaled(factor)</code></td><td>The factor, <code>1</code> unless set. It multiplies raw numbers, so at <code>1</code> a stick at <code>32767</code> pulls a trigger halfway.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A swap runs both ways, and each way takes the setting it uses. Between a value and motion, the way
          back takes the factor's inverse.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Key, PadAxis, PadButton, Transform};

// Two sides of the left stick as the D-pad's left and right.
device.transform(&Transform::remap(PadAxis::LeftX, PadButton::DpadLeft).past(-16000))?;
device.transform(&Transform::remap(PadAxis::LeftX, PadButton::DpadRight).past(16000))?;
// W pushes the left stick fully up.
device.transform(&Transform::remap(Key::W, PadAxis::LeftY).amount(-32768))?;
// Each notch up presses Page Up.
device.transform(&Transform::remap(Axis::Wheel, Key::PAGE_UP).past(1))?;
// The right stick moves the cursor, and the mouse moves the stick.
device.transform(&Transform::swap(PadAxis::RightX, Axis::X).scaled(0.05))?;`}</code></pre>
      </DocSection>

      <DocSection id="helpers" title="transform_remap / transform_copy / transform_swap" caption="One call each, with no level or amount">
        <pre class="api-signature">fn transform_remap(&self, source: impl Into&lt;LockTarget&gt;, dest: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn transform_copy(&self, source: impl Into&lt;LockTarget&gt;, dest: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn transform_swap(&self, a: impl Into&lt;LockTarget&gt;, b: impl Into&lt;LockTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Each installs the <A href="/library/types/structs#transform"><code>Transform</code></A> its
          matching constructor builds, and refuses on the same terms as{' '}
          <A href="/library/transform#transform"><code>transform</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Button, Device, Direction, Key, PadAxis, PadMotor};

let device = Device::find()?;
device.transform_swap(Axis::X, Axis::Y)?;                      // exchange the two axes
device.transform_remap(Button::SIDE2, Key::A)?;                // fifth button emits 'A' on the keyboard interface
device.transform_copy(PadAxis::RightTrigger, PadMotor::Low)?;  // the trigger also drives a motor
device.scale(Axis::Y, Direction::Both, -100)?;                 // Y inverted`}</code></pre>
      </DocSection>

      <DocSection id="untransform" title="untransform / clear_transforms" caption="Drop one entry or the whole table">
        <pre class="api-signature">fn untransform(&self, t: &Transform) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn clear_transforms(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <code>untransform</code> drops the entries with this source and destination, whatever their op. If{' '}
          <code>t</code> has a level, it drops only the one on that side of 0.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, Transform};

let swap = Transform::swap(Axis::X, Axis::Y);
device.transform(&swap)?;
device.untransform(&swap)?;   // the same key, dropped
device.clear_transforms()?;   // or drop everything`}</code></pre>
      </DocSection>

      <DocSection id="query-transforms" title="query_transforms" caption="Active table">
        <pre class="api-signature">fn query_transforms(&self) -&gt; Result&lt;Transforms&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Returns a <A href="/library/types/structs#transforms"><code>Transforms</code></A>: the held
          entries, and a full flag.{' '}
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
