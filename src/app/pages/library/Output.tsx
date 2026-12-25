import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Output: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/output#output"><code>output</code></A> sets a motor, trigger effect or light
          on the real device. The value replaces the game's until{' '}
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
              <tr><td><code>target</code></td><td><code>impl Into&lt;<A href="/library/types/enums#output-target">OutputTarget</A>&gt;</code></td><td>A <A href="/library/types/enums#pad-motor"><code>PadMotor</code></A>, <A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A>, <A href="/library/types/enums#pad-light"><code>PadLight</code></A> or <A href="/library/types/enums#key-light"><code>KeyLight</code></A>.</td></tr>
              <tr><td><code>value</code></td><td><code>impl Into&lt;<A href="/library/types/enums#output-value">OutputValue</A>&gt;</code></td><td>A value <A href="/library/output#values">the target takes</A>. Any other returns <A href="/library/types/errors#errors"><code>Error::OutputValue</code></A>.</td></tr>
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
              <tr><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td><code class="nw">0</code> to <code class="nw">65535</code></td><td>Level. <code>65535</code> is full strength.</td></tr>
              <tr><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td><A href="/library/output#trigger-effect"><code>TriggerEffect</code></A></td><td>How the trigger resists or vibrates.</td></tr>
              <tr><td><code>PadLight::Colour</code></td><td><A href="/library/types/structs#rgb"><code>Rgb</code></A></td><td>Red, green and blue.</td></tr>
              <tr><td><code>PadLight::Player</code></td><td><code class="nw">0</code> to <code class="nw">255</code></td><td>One bit per light, bit 0 the first. A controller that lights one at a time shows the lowest bit set.</td></tr>
              <tr><td><code>PadLight::Mute</code></td><td><code class="nw">0</code> to <code class="nw">2</code></td><td><code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td><code>PadLight::Guide</code></td><td><code class="nw">0</code> to <code class="nw">255</code></td><td>Brightness. <code>0</code> is off.</td></tr>
              <tr><td><A href="/library/types/enums#key-light"><code>KeyLight</code></A></td><td><code>bool</code></td><td><code>true</code> is lit, <code>false</code> is dark.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::PadLight;

device.output(PadLight::Player, 0b00100)?;  // the third player light
device.output(PadLight::Mute, 2)?;          // pulsing
device.output(PadLight::Guide, 128)?;       // half brightness`}</code></pre>
      </DocSection>

      <DocSection id="trigger-effect" title="TriggerEffect" caption="Constructors and their ranges">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Constructor</th><th>Zones</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>off()</code></td><td></td><td>The trigger moves freely.</td></tr>
              <tr><td><code>feedback(start, end, strength)</code></td><td><code class="nw">0</code> to <code class="nw">9</code></td><td>Resists from <code>start</code> to <code>end</code>.</td></tr>
              <tr><td><code>weapon(start, end, strength)</code></td><td><code class="nw">2</code> to <code class="nw">8</code>, <code>end</code> after <code>start</code></td><td>Resists from <code>start</code> and gives way at <code>end</code>.</td></tr>
              <tr><td><code>vibration(start, end, strength, hz)</code></td><td><code class="nw">0</code> to <code class="nw">9</code></td><td>Vibrates from <code>start</code> to <code>end</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A zone is a tenth of the trigger's pull, <code>0</code> at rest. <code>strength</code> is{' '}
          <code class="nw">1</code> to <code class="nw">8</code>, and <code>hz</code>{' '}
          <code class="nw">1</code> to <code class="nw">255</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{PadTrigger, TriggerEffect};

device.output(PadTrigger::Left, TriggerEffect::feedback(3, 9, 4))?;
device.output(PadTrigger::Right, TriggerEffect::vibration(6, 9, 5, 30))?;
device.output(PadTrigger::Right, TriggerEffect::off())?;  // no effect, whatever the game sets`}</code></pre>
      </DocSection>

      <DocSection id="release" title="release" caption="Return of an output to the game">
        <pre class="api-signature">fn release(&self, target: impl Into&lt;ReleaseTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>target</code></td><td><code>impl Into&lt;<A href="/library/types/enums#release-target">ReleaseTarget</A>&gt;</code></td><td>An output, or a usage an <A href="/library/inject#inject"><code>inject</code></A> holds.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The real device goes back to the last value the game wrote, or to <code>0</code>, off or dark if it
          wrote none.
        </p>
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
