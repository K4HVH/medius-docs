import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Raw: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <code>raw</code> sends <code>bytes</code> verbatim on one cloned endpoint, named by number and
          direction: <code>IN</code> emits toward the game PC, <code>OUT</code> writes to the real
          device. It bypasses the semantic model and never merges with native motion.
        </p>
        <p>
          The write is stateless: the next native or box report overwrites it. <code>raw</code> bypasses the{' '}
          <A href="/library/advanced/rewrite">rewrite rules</A> and the clip's{' '}
          <A href="/library/clip#packet-triggers">packet triggers</A>. A raw <code>IN</code> report
          takes a poll to itself, since no native report carries it. If the real device reports on
          that endpoint at every poll, the raw report is emitted within two native reports.
        </p>
        <pre class="diagram">{`  real device            the box  (host chip  |  device chip = the clone)         game PC

  HID report  ---IN--->  [ HID_IN ]--> renderer --> [ EMIT ]---interrupt-IN---->  reads report
                                                                    ^
                                                                    +-- raw(n, IN)   <== a report toward the PC

  relayed     <--OUT---  [ HID_OUT ]<-- relay <--------------- interrupt-OUT <--  writes report
                         (VEND_INTR / VEND_BULK)                ^
                                                                +-- raw(n, OUT)  <== a report toward the real device

  control     <-- EP0 -> [ CONTROL ]<-- proxy ------------------- EP0 <-------->  class, vendor requests
  enumerate   descriptor patches overwrite what the clone presents`}</pre>
        <div class="callout callout--warning">
          <p>
            The advanced control layer needs{' '}
            <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones</code></A>.
            With it off, the box drops a <code>raw</code> frame with no reply, so the call still returns{' '}
            <code>Ok</code>.
          </p>
        </div>
      </PageHeader>

      <DocSection id="raw" title="raw" caption="One report on one endpoint, fire-and-forget">
        <pre class="api-signature">fn raw(&self, ep: u8, direction: Direction, bytes: &[u8]) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>ep</code></td><td><code>u8</code></td><td>Cloned endpoint number, 0-15.</td></tr>
              <tr><td><code>direction</code></td><td><A href="/library/types/enums#direction"><code>Direction</code></A></td><td><code>IN</code> emits toward the game PC, <code>OUT</code> writes to the real device. <code>Both</code> returns <A href="/library/types/errors#errors"><code>Error::RawDirection</code></A>, and <code>With</code> or <code>Against</code> returns <A href="/library/types/errors#errors"><code>Error::RelativeDirection</code></A>.</td></tr>
              <tr><td><code>bytes</code></td><td><code>&amp;[u8]</code></td><td>The report, sent as given, ≤510 bytes. An interrupt report must fit one packet. A bulk payload is split per <A href="/library/advanced/raw#size">packet size</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Direction};

let device = Device::find()?;
device.allow_imperfect_clones(true)?;
device.raw(1, Direction::IN, &[0x00, 0x01, 0x00, 0x00])?;  // one report on interrupt-IN endpoint 1`}</code></pre>
      </DocSection>

      <DocSection id="size" title="Packet size" caption="Bounded by the endpoint">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Endpoint type</th><th>Over the limit</th></tr></thead>
            <tbody>
              <tr><td>Interrupt</td><td>Dropped by the box if longer than one packet (the endpoint's <code>wMaxPacketSize</code>), <code>IN</code> or <code>OUT</code>. On a HID <code>IN</code> endpoint whose largest Input report is longer than <code>wMaxPacketSize</code>, a full packet gets a zero-length packet after it (as a native report of that length does), so the PC's read ends there.</td></tr>
              <tr><td>Bulk</td><td>Split at <code>wMaxPacketSize</code> in either direction. A short packet ends the payload, or a zero-length packet if the payload is an exact multiple of <code>wMaxPacketSize</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            An advanced control layer frame carries ≤512 payload bytes (the{' '}
            <A href="/native/frame#layout">frame limit</A>). The C and Python buffers
            (<code>MEDIUS_MAX_DEV_PAYLOAD</code>) are the same size. <code>raw</code> spends two on endpoint and
            direction, leaving 510. The wire layout is on the native{' '}
            <A href="/native/commands/raw#packets"><code>RAW</code></A> command.
          </p>
        </div>
      </DocSection>

      <DocSection id="vs-inject" title="Raw vs injection" caption="Bytes or semantic input">
        <p>
          For a standard input in the native report, use{' '}
          <A href="/library/inject"><code>inject</code></A> and{' '}
          <A href="/library/move"><code>move_rel</code></A>. They describe an input that the box
          renders into a faithful report. <code>raw</code> sends bytes untouched.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Aspect</th><th><A href="/library/inject"><code>inject</code></A> / <A href="/library/move"><code>move_rel</code></A></th><th><code>raw</code></th></tr></thead>
            <tbody>
              <tr><td>Addresses</td><td>An axis or usage, by <A href="/library/types/enums#axis">semantic</A> id</td><td>An endpoint, by number and direction</td></tr>
              <tr><td>On the wire</td><td>Merged into the native report, clamped to the field width, paced to the native report rate</td><td>The bytes as given, one report</td></tr>
              <tr><td>State</td><td>Held until cleared</td><td>Stateless; the next native or box report overwrites it</td></tr>
              <tr><td>Rewrite rules, packet triggers</td><td>Apply</td><td>Bypassed</td></tr>
              <tr><td>Gate</td><td>Always available</td><td>Imperfect-clone opt-in</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>raw</code> is for a vendor packet no HID field describes, a byte sequence the real device
          expects on an OUT endpoint, or a report shape the semantic core does not model.
        </p>
      </DocSection>

      <DocSection id="gate" title="Imperfect-clone gate" caption="One opt-in enables the whole layer">
        <p>
          <A href="/library/advanced/rewrite#set-rewrite"><code>set_rewrite</code></A> and{' '}
          <A href="/library/advanced/patch#apply-patch"><code>apply_patch</code></A> read the opt-in
          before sending. <code>raw</code> runs per report, so it sends without reading the opt-in.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Error</th><th>Returned on</th></tr></thead>
            <tbody>
              <tr><td><A href="/library/types/errors#errors"><code>ImperfectRequired</code></A></td><td><code>set_rewrite</code> or <code>apply_patch</code>, when the box reports the opt-in off. Turn it on with <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones(true)</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The opt-in is a persistent <A href="/library/options">box option</A>, read back with{' '}
          <A href="/library/options#query-imperfect"><code>query_imperfect</code></A>. The native{' '}
          <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A> sets the same
          gate.
        </p>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="raw is a future over the same send">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> makes <code>raw</code> a
          future. The send stays fire-and-forget.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use futures::executor::block_on;
use medius::{AsyncDevice, Direction};

let device = AsyncDevice::open("/dev/ttyACM0")?;
device.allow_imperfect_clones(true)?;
block_on(device.raw(1, Direction::IN, &[0x00, 0x01, 0x00, 0x00]))?;`}</code></pre>
      </DocSection>
    </>
  );
};

export default Raw;
