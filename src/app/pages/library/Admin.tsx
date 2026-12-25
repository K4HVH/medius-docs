import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Admin: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/admin#reboot"><code>reboot</code></A> restarts one of the two chips,{' '}
          <A href="/library/admin#factory-reset"><code>factory_reset</code></A> erases what the box keeps
          across a reboot, and <A href="/library/admin#reset"><code>reset</code></A> returns the box to{' '}
          <A href="/native/injection">passthrough</A>. All three are{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>: one frame, no reply.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let device = Device::find()?;   // first box on the system, handshake done
device.reset()?;                // back to passthrough`}</code></pre>
        <p>
          <A href="/library/lifecycle#reapply"><code>reapply</code></A> and{' '}
          <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> are on{' '}
          <A href="/library/lifecycle">Lifecycle</A>.
        </p>
      </PageHeader>

      <DocSection id="reset" title="reset" caption="Clear all injection, return to passthrough">
        <pre class="api-signature">fn reset(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>

        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>After reset</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Box accumulator</td>
                <td>Zeroed: the running total of injected motion and scroll not yet emitted to the PC.</td>
              </tr>
              <tr>
                <td>Box overrides</td>
                <td>All released. An <A href="/library/inject">override</A> holds one usage down or up.</td>
              </tr>
              <tr>
                <td>Game pad values</td>
                <td>All back to <code>0</code>, so every control reads its native value. The <A href="/library/move#move-stick">pad moves</A> set them.</td>
              </tr>
              <tr>
                <td>Outputs</td>
                <td>Every motor, trigger effect and light back to the value the game PC last wrote. <A href="/library/output"><code>output</code></A> sets them.</td>
              </tr>
              <tr>
                <td>Locks</td>
                <td>Every <A href="/library/lock#scale">scale</A> back to <code>100</code>, so all native input passes. The <A href="/native/commands/lock#bearing">bearing</A> is dropped.</td>
              </tr>
              <tr>
                <td>Rules</td>
                <td>Every <A href="/library/advanced/rewrite">rewrite rule</A> and <A href="/library/transform">transform</A> removed.</td>
              </tr>
              <tr>
                <td>Clip</td>
                <td>Stopped and emptied, its <A href="/library/clip#handle">settings</A> at their defaults, its triggers removed.</td>
              </tr>
              <tr>
                <td>Catch subscriptions</td>
                <td>Ended. An open <A href="/library/catch#input-stream"><code>InputStream</code></A> or <A href="/library/catch#event-stream"><code>EventStream</code></A> closes.</td>
              </tr>
              <tr>
                <td>LED overrides</td>
                <td>Both LEDs show the box's status again. <A href="/library/led"><code>led</code></A> sets them.</td>
              </tr>
              <tr>
                <td>Stored settings</td>
                <td>Kept: the name, the <A href="/library/options">options</A> and <A href="/library/advanced/patch">patches</A>. <A href="/library/admin#factory-reset"><code>factory_reset</code></A> erases them.</td>
              </tr>
              <tr>
                <td>Library held-state</td>
                <td>Cleared. A later <A href="/library/lifecycle#reapply"><code>reapply</code></A> or <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> re-asserts nothing. The box counts the reset as a <A href="/library/lifecycle#restart">session release</A>, and recovery from it restores nothing.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          Sends one <A href="/native/commands/admin#reset"><code>RESET</code></A> frame.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Button;

device.move_rel(40, 0)?;        // 40 right
device.press(Button::LEFT)?;    // hold left down
device.release(Button::LEFT)?;  // release it

device.reset()?;                // drop all of the above, back to passthrough`}</code></pre>
      </DocSection>

      <DocSection id="factory-reset" title="factory_reset" caption="Reset, erase the store, reboot">
        <pre class="api-signature">fn factory_reset(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Does what <A href="/library/admin#reset"><code>reset</code></A> does, then erases what the
          box keeps across a reboot and restarts it.
        </p>

        <div class="api-response-label">ERASED</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Stored</th><th>After</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Box name</td>
                <td>The MAC-derived default, as on a new box (<A href="/library/options#set-name"><code>set_name</code></A>).</td>
              </tr>
              <tr>
                <td><A href="/library/options">Options</A></td>
                <td>All eight at their defaults, imperfect-clone opt-in included.</td>
              </tr>
              <tr>
                <td>Learned per-device data</td>
                <td>Gone for every device the box has seen, <A href="/library/advanced/patch"><code>patch</code></A> sets included.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          Sends one <A href="/native/commands/admin#reset"><code>RESET</code></A> frame with its NVS
          flag. The clone re-enumerates on the game PC. The control port stays enumerated through the
          reboot, so the link stays up. Queries time out until the box replies, so poll one to know
          it is back.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.factory_reset()?;        // back to a box that has learned nothing`}</code></pre>
      </DocSection>

      <DocSection id="reboot" title="reboot" caption="Restart a chip, or boot it to download mode">
        <pre class="api-signature">fn reboot(&self, target: RebootTarget) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          <A href="/library/types/enums#reboot-target"><code>RebootTarget</code></A> picks the chip, and
          whether it comes back running firmware or in download mode. Its four variants and bytes
          are on <A href="/library/types/enums">Types</A>. The wire layout is on the native{' '}
          <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> command.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::RebootTarget;

device.reboot(RebootTarget::DeviceRun)?;   // restart the device chip`}</code></pre>

        <div class="callout callout--warning">
          <p>
            A <code>Download</code> variant leaves the chip in ROM download mode until reflashed or
            power-cycled. Meanwhile it presents no clone and doesn't reply on the control link. Send
            one only to flash.
          </p>
        </div>

        <div class="callout callout--info">
          <p>
            A rebooted device chip sends the ready hello. Once the clone is back, the library re-sends
            what it holds (<A href="/library/lifecycle#restart">session recovery</A>). If the link drops
            meanwhile, the reader thread's auto-reconnect brings it back, or{' '}
            <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> forces it.
          </p>
        </div>
        <p>
          A box already running Medius takes firmware over the open connection through the{' '}
          <A href="/library/update">update</A> calls. A <code>Download</code> reboot is only for a
          first install or a chip whose app won't boot.
        </p>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Still fire-and-forget, no await">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> re-exposes{' '}
          <code>reset</code>, <code>factory_reset</code> and <code>reboot</code> unchanged: no reply, so no <code>.await</code> and
          no{' '}
          <a href="https://docs.rs/futures/latest/futures/executor/fn.block_on.html" target="_blank" rel="noreferrer"><code>block_on</code></a>.
          Only calls that wait for a reply are async.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{AsyncDevice, RebootTarget};

let device = AsyncDevice::open("/dev/ttyACM0")?;
device.reset()?;                          // sync, no await
device.reboot(RebootTarget::HostRun)?;    // sync, no await`}</code></pre>
      </DocSection>
    </>
  );
};

export default Admin;
