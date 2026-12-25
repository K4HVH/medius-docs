import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Output: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/output#output"><code>output</code></A> sets a pad's motors, trigger effects
          and lights, or a keyboard's lights. The value replaces the game PC's until{' '}
          <A href="/library/output#release"><code>release</code></A>. Each call queues one{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>{' '}
          <A href="/native/commands/output"><code>OUTPUT</code></A> frame.
        </p>
        <pre class="diagram">{`  the game writes 20000           -->  motor at 20000
  output(PadMotor::Low, 30000)    -->  motor at 30000
  the game writes 5000            --X  motor still at 30000
  release(PadMotor::Low)          -->  motor at 5000`}</pre>
      </PageHeader>

      <DocSection id="output" title="output" caption="Motors, trigger effects and lights">
        <pre class="api-signature">fn output(&self, target: impl Into&lt;OutputTarget&gt;, value: impl Into&lt;OutputValue&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>target</code></td><td><code>impl Into&lt;<A href="/library/types/enums#output-target">OutputTarget</A>&gt;</code></td><td>A <A href="/library/types/enums#pad-motor"><code>PadMotor</code></A>, <A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight</code></A> or <A href="/library/types/enums#key-light"><code>KeyLight</code></A>. One the device lacks is a no-op (<A href="/library/requests#caps"><code>caps</code></A> lists what it has). A <code>KeyLight::Other</code> outside <code>1</code> to <code>63</code> returns <code>Error::UnknownId</code>.</td></tr>
              <tr><td><code>value</code></td><td><code>impl Into&lt;<A href="/library/types/enums#output-value">OutputValue</A>&gt;</code></td><td>A value <A href="/library/output#values">the target takes</A>. Any other returns <A href="/library/types/errors#errors"><code>Error::OutputValue</code></A>, and no frame is sent.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>With an output in force</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td>the game writes to the same control</td><td>The box stores the value for <code>release</code>. The device doesn't get it.</td></tr>
              <tr><td><A href="/library/lock#pad"><code>scale</code></A> or <A href="/library/transform#transform"><code>transform</code></A> on the same control</td><td>Applies to the game's value. The device still gets the output.</td></tr>
              <tr><td><A href="/library/catch#catch-events"><code>catch_events</code></A> on the same control</td><td>Reports what the game writes, never the output.</td></tr>
              <tr><td>a <A href="/library/advanced/raw"><code>raw</code></A> packet sets the same motor or light</td><td>The device follows whichever reached it last.</td></tr>
              <tr><td>the game PC resets the bus</td><td>The output stays. The box drops the game's stored value, so a release before the next write gives <code>0</code>, off or dark.</td></tr>
              <tr><td><A href="/library/requests#health"><code>query_health</code></A></td><td>Reads <code>injection_active</code> set. No query lists the outputs in force.</td></tr>
              <tr><td>no pad connected to the dongle or puck</td><td>The box discards the output. The library <A href="/library/lifecycle#restart">sends it again</A> once a pad connects.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{KeyLight, PadLight, PadMotor, PadTrigger, Rgb, TriggerEffect};

device.output(PadMotor::Low, 30000)?;                                // rumble
device.output(PadTrigger::Right, TriggerEffect::weapon(2, 5, 8))?;   // resists, then gives way
device.output(PadLight::Colour, Rgb(255, 0, 0))?;                    // red
device.output(KeyLight::CapsLock, true)?;                            // lit, whatever the PC sets`}</code></pre>
      </DocSection>

      <DocSection id="values" title="Values" caption="Type and range for each target">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Target</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td><code class="nw">0</code> to <code class="nw">65535</code></td><td>The motor's level. <code>65535</code> is full strength.</td></tr>
              <tr><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td><A href="/library/output#trigger-effect"><code>TriggerEffect</code></A></td><td>How the trigger resists or vibrates.</td></tr>
              <tr><td><code>PadLight::Colour</code></td><td><A href="/library/types/structs#rgb"><code>Rgb</code></A></td><td>The light's colour.</td></tr>
              <tr><td><code>PadLight::Player</code></td><td><code class="nw">0</code> to <code class="nw">255</code></td><td>One bit per light, bit 0 the first. A pad that lights one at a time shows the lowest bit set.</td></tr>
              <tr><td><code>PadLight::Mute</code></td><td><code class="nw">0</code> to <code class="nw">2</code></td><td><code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td><code>PadLight::Guide</code></td><td><code class="nw">0</code> to <code class="nw">255</code></td><td>The guide light's brightness. <code>0</code> is off.</td></tr>
              <tr><td><A href="/library/types/enums#key-light"><code>KeyLight</code></A></td><td><code>bool</code></td><td><code>true</code> is lit, <code>false</code> is dark.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A <A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A> isn't a target, because a
          haptic actuator plays audio and has no level to set.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadLight;

device.output(PadLight::Player, 0b00100)?;  // the third player light
device.output(PadLight::Mute, 2)?;          // pulsing
device.output(PadLight::Guide, 128)?;       // half brightness`}</code></pre>
      </DocSection>

      <DocSection id="trigger-effect" title="TriggerEffect" caption="Constructors and their ranges">
        <p>
          A zone is a tenth of the trigger's travel, <code>0</code> at rest.{' '}
          <A href="/library/types/structs#trigger-effect"><code>TriggerEffect</code></A> has the fields.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Constructor</th><th><code>start</code></th><th><code>end</code></th><th><code>strength</code></th><th><code>hz</code></th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>off()</code></td><td>none</td><td>none</td><td>none</td><td>none</td><td>The trigger moves freely.</td></tr>
              <tr><td><code>feedback(start, end, strength)</code></td><td><code class="nw">0</code> to <code class="nw">9</code></td><td><code>start</code> to <code class="nw">9</code></td><td><code class="nw">1</code> to <code class="nw">8</code></td><td>none</td><td>Resists from <code>start</code> to <code>end</code>.</td></tr>
              <tr><td><code>weapon(start, end, strength)</code></td><td><code class="nw">2</code> to <code class="nw">7</code></td><td>after <code>start</code>, up to <code class="nw">8</code></td><td><code class="nw">1</code> to <code class="nw">8</code></td><td>none</td><td>Resists from <code>start</code> and gives way at <code>end</code>.</td></tr>
              <tr><td><code>vibration(start, end, strength, hz)</code></td><td><code class="nw">0</code> to <code class="nw">9</code></td><td><code>start</code> to <code class="nw">9</code></td><td><code class="nw">1</code> to <code class="nw">8</code></td><td><code class="nw">1</code> to <code class="nw">255</code></td><td>Vibrates from <code>start</code> to <code>end</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`  zone                      0  1  2  3  4  5  6  7  8  9
  feedback(3, 9, 4)                  ===================  resists
  weapon(2, 5, 8)                 =========|              gives way at 5
  vibration(6, 9, 5, 30)                      ~~~~~~~~~~  30 Hz`}</pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{PadTrigger, TriggerEffect};

device.output(PadTrigger::Left, TriggerEffect::feedback(3, 9, 4))?;
device.output(PadTrigger::Right, TriggerEffect::vibration(6, 9, 5, 30))?;
device.output(PadTrigger::Right, TriggerEffect::off())?;  // no effect, whatever the game sets`}</code></pre>
      </DocSection>

      <DocSection id="release" title="release" caption="Return of an output to the game">
        <pre class="api-signature">fn release(&self, target: impl Into&lt;ReleaseTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/types/enums#release-target"><code>ReleaseTarget</code></A> is an output, or a
          usage whose <A href="/library/inject#press">press</A> the call clears.
        </p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Event</th><th>Value the device gets</th></tr></thead>
            <tbody>
              <tr><td><code>release</code></td><td>The last one the game wrote to that control. If it never wrote one, <code>0</code>, off or dark.</td></tr>
              <tr><td><A href="/library/admin#reset"><code>reset</code></A>, or the box <A href="/native/injection#safety">clears injection</A></td><td>The same, for every output.</td></tr>
              <tr><td>the clone goes down for a re-clone or an update, or a <A href="/library/admin#reboot"><code>reboot</code></A></td><td><code>0</code> on every motor for 1 s, whatever the game writes.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{KeyLight, PadMotor};

device.output(PadMotor::Low, 30000)?;
device.release(PadMotor::Low)?;       // the game's level again
device.release(KeyLight::CapsLock)?;  // as the PC last set it`}</code></pre>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Outputs stay synchronous">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> has <code>output</code> and{' '}
          <code>release</code> with the same signatures and no <code>.await</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, PadMotor};

let dev = Device::find()?.into_async();
dev.output(PadMotor::High, 20000)?;  // no .await
dev.release(PadMotor::High)?;`}</code></pre>
      </DocSection>
    </>
  );
};

export default Output;
